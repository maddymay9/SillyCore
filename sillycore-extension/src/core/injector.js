/**
 * SillyCore — Unified Prompt Injector & Live Token Inspector (Phase 5.4)
 *
 * Strictly enforces Zero-Overhead Master Switches & Interactive Inspector Controls:
 *  - If a module is disabled or muted for the next turn, its ST extension prompt slot is cleared immediately (0 tokens sent).
 *  - Tracks every active + muted block, combined payload preview, and token estimate for the Unified Injection Inspector.
 */

import { estimateTokensFast } from './memorySearch.js';
import { eventBus } from './eventBus.js';

const SLOT_PREFIX = 'SillyCore_';

function getSTContextSafe() {
  try {
    if (typeof window !== 'undefined' && window.SillyTavern?.getContext) {
      return window.SillyTavern.getContext();
    }
  } catch {
    // Sandbox mode
  }
  return null;
}

class SillyCoreInjector {
  constructor() {
    this._slots = new Map();
    this._muted = new Set();
  }

  _pushToST(slotKey, text, position = 1, depth = 2, role = 0) {
    const ctx = getSTContextSafe();
    if (typeof ctx?.setExtensionPrompt === 'function') {
      try {
        ctx.setExtensionPrompt(slotKey, text, position, depth, false, role);
      } catch (err) {
        console.warn(`[SillyCore Injector] setExtensionPrompt failed for ${slotKey}:`, err);
      }
    }
  }

  /**
   * Set or clear a module's prompt injection.
   * position: 1 = in_chat (depth), 0 = in_prompt (system)
   */
  setModulePrompt(moduleId, text, { enabled = true, position = 1, depth = 2, role = 0, label = '' } = {}) {
    const slotKey = `${SLOT_PREFIX}${moduleId}`;
    const trimmed = enabled ? String(text || '').trim() : '';
    const tokens = trimmed ? estimateTokensFast(trimmed) : 0;

    if (!trimmed) {
      this._slots.delete(moduleId);
      this._muted.delete(moduleId);
      this._pushToST(slotKey, '', position, depth, role);
    } else {
      const slot = {
        moduleId,
        slotKey,
        label: label || moduleId,
        text: trimmed,
        tokens,
        position,
        depth,
        role,
        updatedAt: Date.now(),
      };
      this._slots.set(moduleId, slot);
      const isMuted = this._muted.has(moduleId);
      this._pushToST(slotKey, isMuted ? '' : trimmed, position, depth, role);
    }

    eventBus.emit('injection:updated', {
      moduleId,
      tokens: this._muted.has(moduleId) ? 0 : tokens,
      totalTokens: this.getTotalTokens(),
    });
  }

  /**
   * Temporarily mute or restore a slot from the next turn's prompt payload
   * without losing its cached text inside the Inspector.
   */
  muteSlot(moduleId, muted = true) {
    const slot = this._slots.get(moduleId);
    if (!slot) return false;
    if (muted) {
      this._muted.add(moduleId);
      this._pushToST(slot.slotKey, '', slot.position, slot.depth, slot.role);
    } else {
      this._muted.delete(moduleId);
      this._pushToST(slot.slotKey, slot.text, slot.position, slot.depth, slot.role);
    }
    eventBus.emit('injection:updated', {
      moduleId,
      muted: Boolean(muted),
      tokens: muted ? 0 : slot.tokens,
      totalTokens: this.getTotalTokens(),
    });
    return true;
  }

  /**
   * Remove a single injected block immediately from both Inspector and ST.
   */
  deleteSlot(moduleId) {
    const slot = this._slots.get(moduleId);
    const slotKey = slot?.slotKey || `${SLOT_PREFIX}${moduleId}`;
    const pos = slot?.position ?? 1;
    const depth = slot?.depth ?? 2;
    const role = slot?.role ?? 0;
    this._slots.delete(moduleId);
    this._muted.delete(moduleId);
    this._pushToST(slotKey, '', pos, depth, role);
    eventBus.emit('injection:updated', {
      moduleId,
      deleted: true,
      tokens: 0,
      totalTokens: this.getTotalTokens(),
    });
    return true;
  }

  clearModulePrompt(moduleId) {
    this.setModulePrompt(moduleId, '', { enabled: false });
  }

  clearAll() {
    for (const moduleId of [...this._slots.keys()]) {
      this.clearModulePrompt(moduleId);
    }
    this._muted.clear();
  }

  getCombinedPromptPreview() {
    const active = [...this._slots.values()]
      .filter((s) => !this._muted.has(s.moduleId))
      .sort((a, b) => a.position - b.position || b.depth - a.depth || b.tokens - a.tokens);
    if (!active.length) return '';
    return active
      .map((s) => `─── [${s.slotKey} · ${s.position === 0 ? 'System' : `In-Chat D${s.depth}`} · ${s.tokens}t] ───\n${s.text}`)
      .join('\n\n');
  }

  getSnapshot() {
    const all = [...this._slots.values()].sort((a, b) => b.tokens - a.tokens);
    const items = [];
    const mutedItems = [];
    for (const slot of all) {
      if (this._muted.has(slot.moduleId)) {
        mutedItems.push({ ...slot, muted: true });
      } else {
        items.push({ ...slot, muted: false });
      }
    }
    const totalTokens = items.reduce((sum, i) => sum + i.tokens, 0);
    const mutedTokens = mutedItems.reduce((sum, i) => sum + i.tokens, 0);
    return {
      items,
      mutedItems,
      totalTokens,
      mutedTokens,
      combinedPreview: this.getCombinedPromptPreview(),
    };
  }

  getTotalTokens() {
    let total = 0;
    for (const slot of this._slots.values()) {
      if (!this._muted.has(slot.moduleId)) total += slot.tokens;
    }
    return total;
  }
}

export const injector = new SillyCoreInjector();
