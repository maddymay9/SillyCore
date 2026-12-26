/**
 * SillyCore — Unified Prompt Injector & Live Token Inspector
 *
 * Strictly enforces Zero-Overhead Master Switches:
 *  - If a module is disabled, its ST extension prompt slot is cleared immediately (0 tokens).
 *  - Tracks every active injected block + token estimate for the Unified Injection Inspector.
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
    } else {
      this._slots.set(moduleId, {
        moduleId,
        slotKey,
        label: label || moduleId,
        text: trimmed,
        tokens,
        position,
        depth,
        updatedAt: Date.now(),
      });
    }

    // Push to native SillyTavern setExtensionPrompt
    const ctx = getSTContextSafe();
    if (typeof ctx?.setExtensionPrompt === 'function') {
      try {
        ctx.setExtensionPrompt(slotKey, trimmed, position, depth, false, role);
      } catch (err) {
        console.warn(`[SillyCore Injector] setExtensionPrompt failed for ${slotKey}:`, err);
      }
    }

    eventBus.emit('injection:updated', {
      moduleId,
      tokens,
      totalTokens: this.getTotalTokens(),
    });
  }

  clearModulePrompt(moduleId) {
    this.setModulePrompt(moduleId, '', { enabled: false });
  }

  clearAll() {
    for (const moduleId of [...this._slots.keys()]) {
      this.clearModulePrompt(moduleId);
    }
  }

  getSnapshot() {
    const items = [...this._slots.values()].sort((a, b) => b.tokens - a.tokens);
    const totalTokens = items.reduce((sum, i) => sum + i.tokens, 0);
    return { items, totalTokens };
  }

  getTotalTokens() {
    let total = 0;
    for (const slot of this._slots.values()) total += slot.tokens;
    return total;
  }
}

export const injector = new SillyCoreInjector();
