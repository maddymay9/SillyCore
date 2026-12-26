/**
 * SillyCore — Single-Pass Piggyback Sync Engine
 *
 * Combines all enabled modules configured in 'piggyback' mode into one compact
 * <sillycore_sync> JSON block at the end of the main model's reply:
 *  1. Builds minimal directive ONLY for active piggyback modules
 *  2. Extracts & repairs JSON from <sillycore_sync>...</sillycore_sync>
 *  3. Strips the tag cleanly from the chat message (saving future input tokens)
 *  4. Applies updates atomically & saves Swipe-Aware Snapshots (chatId, messageId, swipeId)
 */

import { getActivePiggybackModules } from './modulesRegistry.js';
import { estimateTokensFast } from './memorySearch.js';
import { storage } from './storage.js';
import { eventBus } from './eventBus.js';

export const SYNC_TAG = 'sillycore_sync';
const SYNC_REGEX = /<sillycore_sync>([\s\S]*?)<\/sillycore_sync>/i;
const SYNC_PARTIAL_REGEX = /<sillycore_sync>[\s\S]*$/i;

/**
 * Build the compact Piggyback instruction prompt for enabled piggyback modules.
 */
export function buildPiggybackDirective(moduleStates = {}, options = {}) {
  const active = getActivePiggybackModules(moduleStates);
  if (!active.length) {
    return { text: '', tokens: 0, modules: [] };
  }

  const schemaFields = active
    .map(m => m.piggybackSchemaHint)
    .filter(Boolean)
    .join(',\n  ');

  const maxHint = options.maxOutputHintTokens || 320;
  const text = [
    '[SillyCore Single-Pass State Sync]',
    'หลังจากเขียนเนื้อเรื่องจบสมบูรณ์แล้ว ให้แนบบล็อก JSON สั้นกระชับไว้ท้ายสุดของคำตอบภายในแท็ก <sillycore_sync>...</sillycore_sync> เท่านั้น (ไม่เกิน ~' + maxHint + ' tokens, ห้ามใส่ markdown fence ภายในแท็ก, ใส่เฉพาะฟิลด์ที่เปลี่ยนแปลงจริงในเทิร์นนี้):',
    '<sillycore_sync>',
    '{',
    '  ' + schemaFields,
    '}',
    '</sillycore_sync>',
  ].join('\n');

  return {
    text,
    tokens: estimateTokensFast(text),
    modules: active.map(m => m.id),
  };
}

/**
 * Tolerant JSON parser that handles trailing commas, smart quotes, or code fences inside the tag.
 */
export function parseTolerantJSON(rawStr = '') {
  if (!rawStr || typeof rawStr !== 'string') return { ok: false, error: 'Empty sync block', data: null };
  let cleaned = rawStr
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/i, '')
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/,\s*([}\]])/g, '$1')
    .trim();

  try {
    return { ok: true, data: JSON.parse(cleaned), error: null };
  } catch (firstErr) {
    // Attempt extracting outermost braces
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        const sliced = cleaned.slice(start, end + 1).replace(/,\s*([}\]])/g, '$1');
        return { ok: true, data: JSON.parse(sliced), error: null };
      } catch (secondErr) {
        return { ok: false, error: secondErr.message, data: null };
      }
    }
    return { ok: false, error: firstErr.message, data: null };
  }
}

/**
 * Extract <sillycore_sync> block from a raw AI response and return clean story text + parsed JSON.
 */
export function extractPiggybackBlock(rawMessage = '') {
  const str = String(rawMessage || '');
  const match = str.match(SYNC_REGEX);

  if (!match) {
    // Handle truncated streaming/max-token case where closing tag was cut off
    const partialMatch = str.match(/<sillycore_sync>([\s\S]+)$/i);
    if (partialMatch) {
      const parsed = parseTolerantJSON(partialMatch[1]);
      return {
        found: true,
        truncated: true,
        cleanMessage: str.replace(SYNC_PARTIAL_REGEX, '').trimEnd(),
        rawBlock: partialMatch[1].trim(),
        parsed: parsed.data,
        parseOk: parsed.ok,
        parseError: parsed.error,
      };
    }
    return {
      found: false,
      truncated: false,
      cleanMessage: str,
      rawBlock: '',
      parsed: null,
      parseOk: false,
      parseError: null,
    };
  }

  const rawBlock = match[1].trim();
  const parsed = parseTolerantJSON(rawBlock);
  const cleanMessage = str.replace(SYNC_REGEX, '').trimEnd();

  return {
    found: true,
    truncated: false,
    cleanMessage,
    rawBlock,
    parsed: parsed.data,
    parseOk: parsed.ok,
    parseError: parsed.error,
  };
}

/**
 * Apply parsed Piggyback payload into ChatState atomically and persist a Swipe-Aware Snapshot.
 * @param {{ chatId: string, messageId: number, swipeId?: number, payload: any, chatState?: any }} params
 */
export async function applyPiggybackPayload({ chatId, messageId, swipeId = 0, payload, chatState = null }) {
  if (!payload || typeof payload !== 'object') return { applied: [], state: chatState };

  const next = structuredClone(chatState || (await storage.loadChatState(chatId)));
  const applied = [];

  // 1. Timeline Turn + Structured Anchors + Unified Story Clock
  if (payload.timeline && typeof payload.timeline === 'object') {
    const tl = payload.timeline;
    if (tl.storyTime || tl.location) {
      next.storyClock = {
        ...next.storyClock,
        time: tl.storyTime || next.storyClock.time,
        location: tl.location || next.storyClock.location,
      };
      eventBus.emit('timeline:dateChanged', next.storyClock);
    }

    if (tl.summary) {
      next.timeline.turns.push({
        id: `turn_${messageId}_${swipeId}_${Date.now()}`,
        messageId,
        swipeId,
        summary: tl.summary,
        storyTime: tl.storyTime || next.storyClock.time,
        location: tl.location || next.storyClock.location,
        createdAt: Date.now(),
      });
    }

    if (Array.isArray(tl.anchors)) {
      for (const a of tl.anchors) {
        if (!a?.text) continue;
        const anchor = {
          id: `anc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          type: a.type || 'milestone',
          text: String(a.text).trim(),
          importance: Math.min(3, Math.max(1, Number(a.importance) || 1)),
          status: 'open',
          messageId,
          swipeId,
          storyDate: tl.storyTime || next.storyClock.time || '',
          tags: Array.isArray(a.tags) ? a.tags : [],
          pinned: Number(a.importance) >= 3,
          createdAt: Date.now(),
        };
        next.timeline.anchors.push(anchor);
        eventBus.emit('timeline:memoryAdded', { anchor });
      }
    }
    applied.push('timeline');
  }

  // 2. World Live Scene State (replace stale scene values cleanly)
  if (payload.world && typeof payload.world === 'object') {
    const w = payload.world;
    if (w.location) next.world.liveScene.location = w.location;
    if (w.weather) next.world.liveScene.weather = w.weather;
    if (Array.isArray(w.outfitChanges)) {
      for (const item of w.outfitChanges) {
        if (item?.who && item?.outfit) next.world.liveScene.outfits[item.who] = item.outfit;
      }
    }
    if (Array.isArray(w.statusChanges)) {
      for (const item of w.statusChanges) {
        if (item?.who && item?.status) next.world.liveScene.statuses[item.who] = item.status;
      }
    }
    applied.push('world');
  }

  // 3. Relations with Delta Guard (+/-10 max per turn) + Reason Log
  if (Array.isArray(payload.relations)) {
    for (const rel of payload.relations) {
      if (!rel?.npc) continue;
      const npcName = String(rel.npc).trim();
      const existing = next.relations.npcs[npcName] || {
        name: npcName,
        mood: '',
        axes: { affection: 50, trust: 50 },
        lastThought: '',
      };
      if (rel.mood) existing.mood = rel.mood;
      if (rel.hiddenThought) existing.lastThought = rel.hiddenThought;
      if (rel.delta && typeof rel.delta === 'object') {
        for (const [axis, rawDelta] of Object.entries(rel.delta)) {
          const clampedDelta = Math.max(-10, Math.min(10, Number(rawDelta) || 0));
          const prevVal = existing.axes[axis] ?? 50;
          existing.axes[axis] = Math.max(0, Math.min(100, prevVal + clampedDelta));
        }
      }
      next.relations.npcs[npcName] = existing;
      next.relations.history.push({
        messageId,
        swipeId,
        npc: npcName,
        delta: rel.delta || {},
        reason: rel.reason || '',
        timestamp: Date.now(),
      });
    }
    applied.push('relations');
  }

  // Save state & Swipe-Aware Snapshot
  await storage.saveChatState(chatId, next);
  await storage.saveSwipeSnapshot(chatId, messageId, swipeId, {
    storyClock: next.storyClock,
    liveScene: next.world.liveScene,
    relationsNpcs: next.relations.npcs,
    anchorCount: next.timeline.anchors.length,
    turnCount: next.timeline.turns.length,
    applied,
  });

  eventBus.emit('piggyback:parsed', { chatId, messageId, swipeId, payload, applied });
  return { applied, state: next };
}
