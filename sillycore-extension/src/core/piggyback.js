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

  // 2. World Live Scene State + Deduplicated Atlas Sync
  if (payload.world && typeof payload.world === 'object') {
    const w = payload.world;
    if (w.location) {
      next.world.liveScene.location = w.location;
      if (!Array.isArray(next.world.locations)) next.world.locations = [];
      const norm = String(w.location)
        .trim()
        .replace(/^["'“”‘’「」『』()\[\]\s]+|["'“”‘’「」『』()\[\]\s]+$/g, '')
        .replace(/^(ณ|ที่|บริเวณ|ภายใน|ตรง)\s+/i, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();
      const matched = next.world.locations.find((loc) => {
        const lNorm = String(loc?.name || '')
          .trim()
          .replace(/^["'“”‘’「」『』()\[\]\s]+|["'“”‘’「」『』()\[\]\s]+$/g, '')
          .replace(/^(ณ|ที่|บริเวณ|ภายใน|ตรง)\s+/i, '')
          .replace(/\s+/g, ' ')
          .toLowerCase();
        return lNorm && lNorm === norm;
      });
      if (matched) {
        if (w.weather && (!matched.description || w.weather.length > matched.description.length)) {
          matched.description = w.weather;
        }
        matched.updatedAt = Date.now();
        next.world.currentLocationId = matched.id;
      } else if (norm) {
        const created = {
          id: `loc_pb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: String(w.location).trim(),
          parentId: '',
          description: String(w.weather || '').trim(),
          present: [],
          pinned: false,
          iconType: 'room',
          updatedAt: Date.now(),
        };
        next.world.locations.push(created);
        next.world.currentLocationId = created.id;
      }
    }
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
    // Live NPC Token Auto-Placement (respects manual override AND lockedNpcPositions)
    const normFn = (val = '') =>
      String(val || '')
        .trim()
        .replace(/^["'“”‘’「」『』()\[\]\s]+|["'“”‘’「」『』()\[\]\s]+$/g, '')
        .replace(/^(ณ|ที่|บริเวณ|ภายใน|ตรง)\s+/i, '')
        .replace(/\s+/g, ' ')
        .toLowerCase();

    if (Array.isArray(w.npcPlacements) && next.world.autoPlaceMode !== 'manual') {
      if (!Array.isArray(next.world.locations)) next.world.locations = [];
      const lockedSet = new Set(Array.isArray(next.world.lockedNpcPositions) ? next.world.lockedNpcPositions : []);
      for (const pl of w.npcPlacements) {
        const who = String(pl?.who || pl?.name || '').trim();
        const at = String(pl?.at || pl?.location || '').trim();
        if (!who || !at || lockedSet.has(who)) continue;
        const atNorm = normFn(at);
        if (!atNorm) continue;
        let targetLoc = next.world.locations.find((loc) => normFn(loc?.name) === atNorm);
        if (!targetLoc) {
          targetLoc = {
            id: `loc_pb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            name: at,
            parentId: '',
            description: '',
            present: [],
            pinned: false,
            iconType: 'room',
            updatedAt: Date.now(),
          };
          next.world.locations.push(targetLoc);
        }
        for (const loc of next.world.locations) {
          if (!Array.isArray(loc.present)) loc.present = [];
          loc.present = loc.present.filter((p) => String(p || '').trim() !== who);
        }
        if (!targetLoc.present.includes(who)) targetLoc.present.push(who);
        targetLoc.updatedAt = Date.now();
      }
      next.world.npcPlacementsUpdatedAt = Date.now();
    }

    // Room Dropped Items (Phase 5.5)
    if (Array.isArray(w.droppedItems) && w.droppedItems.length) {
      if (!Array.isArray(next.world.locations)) next.world.locations = [];
      if (!Array.isArray(next.world.inventory)) next.world.inventory = [];
      for (const d of w.droppedItems) {
        const itemName = String(d?.item || d?.name || '').trim();
        const atName = String(d?.at || d?.location || '').trim();
        if (!itemName) continue;
        const atNorm = normFn(atName);
        const targetLoc =
          (atNorm && next.world.locations.find((loc) => normFn(loc?.name) === atNorm)) ||
          next.world.locations.find((loc) => loc.id === next.world.currentLocationId);
        if (!targetLoc) continue;
        const itemNorm = normFn(itemName);
        const existing = next.world.inventory.find(
          (it) => it && it.locationId === targetLoc.id && normFn(it.name) === itemNorm
        );
        if (!existing) {
          next.world.inventory.unshift({
            id: `inv_pb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            name: itemName,
            description: String(d?.description || '').trim(),
            owner: 'วางในห้อง',
            kind: 'item',
            qty: Math.max(1, Number(d?.qty) || 1),
            equipped: false,
            severity: 'mild',
            locationId: targetLoc.id,
            updatedAt: Date.now(),
          });
        }
      }
    }
    applied.push('world');
  }

  // 3. Relations v3 with Delta Guard (configurable maxDelta, -2000..2000 3-axis) + Diary & Reason Log
  if (Array.isArray(payload.relations)) {
    const globalSettings = storage.getGlobalSettings();
    const maxDelta = Math.max(20, Math.min(400, Number(globalSettings?.relations?.maxDelta) || 120));
    const axisLabels = { intimacy: 'ความสนิทสนม', romance: 'ความโรแมนติก', trust: 'ความไว้วางใจ' };

    for (const rel of payload.relations) {
      if (!rel?.npc) continue;
      const npcName = String(rel.npc).trim();
      const existing = next.relations.npcs[npcName] || {
        name: npcName,
        role: 'love_interest',
        mood: 'สงบ',
        axes: { intimacy: 0, romance: 0, trust: 0 },
        loveLanguagePrimary: 'acts',
        loveLanguageSecondary: 'time',
        secrets: [],
        diary: [],
        lastThought: '',
        updatedAt: Date.now(),
      };
      if (!existing.axes) existing.axes = { intimacy: 0, romance: 0, trust: 0 };
      if (!Array.isArray(existing.diary)) existing.diary = [];
      if (!Array.isArray(existing.activeMoods)) existing.activeMoods = [];
      if (!Array.isArray(existing.milestones)) existing.milestones = [];
      if (rel.mood) existing.mood = rel.mood;
      if (rel.hiddenThought) existing.lastThought = rel.hiddenThought;

      if (rel.activeMood?.label) {
        existing.activeMoods = [
          {
            id: `mood_pb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            label: String(rel.activeMood.label).trim(),
            intensity: Math.max(10, Math.min(100, Number(rel.activeMood.intensity) || 65)),
            turnsLeft: Math.max(1, Math.min(8, Number(rel.activeMood.turnsLeft) || 3)),
            thought: String(rel.activeMood.thought || rel.hiddenThought || '').trim(),
            tone: 'warm',
          },
          ...existing.activeMoods.filter((m) => m.label !== rel.activeMood.label),
        ].slice(0, 4);
      }

      if (rel.milestone?.text || typeof rel.milestone === 'string') {
        const msText = String(typeof rel.milestone === 'string' ? rel.milestone : rel.milestone.text).trim();
        if (msText) {
          existing.milestones.unshift({
            id: `ms_pb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            text: msText,
            tag: 'piggyback',
            storyTime: next.storyClock?.time || 'ล่าสุด',
            pinned: true,
            createdAt: Date.now(),
          });
          existing.milestones = existing.milestones.slice(0, 20);
        }
      }

      const changes = [];
      if (rel.delta && typeof rel.delta === 'object') {
        const normalized = {
          intimacy: Number(rel.delta.intimacy ?? rel.delta.affection ?? 0) || 0,
          romance: Number(rel.delta.romance ?? 0) || 0,
          trust: Number(rel.delta.trust ?? 0) || 0,
        };
        for (const axisId of ['intimacy', 'romance', 'trust']) {
          if (axisId === 'romance' && existing.role === 'supporting') {
            existing.axes.romance = 0;
            continue;
          }
          const rawDelta = normalized[axisId];
          if (!rawDelta) continue;
          const clampedDelta = Math.max(-maxDelta, Math.min(maxDelta, Math.round(rawDelta)));
          const before = Number(existing.axes[axisId]) || 0;
          const after = Math.max(-2000, Math.min(2000, before + clampedDelta));
          existing.axes[axisId] = after;
          changes.push({
            axisId,
            label: axisLabels[axisId],
            before,
            after,
            delta: after - before,
            clamped: Math.abs(rawDelta) > maxDelta,
          });
        }
      }

      if (changes.length || rel.reason) {
        existing.diary.unshift({
          id: `rd_pb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          reason: rel.reason || 'อัปเดตผ่าน Piggyback',
          changes,
          mood: existing.mood,
          createdAt: Date.now(),
        });
        existing.diary = existing.diary.slice(0, 30);
      }

      existing.updatedAt = Date.now();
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

  // 3b. NPC ↔ NPC Relationship Web Links (deduplicated canonical pairs + two-sided feelingAB/feelingBA + pin lock protection)
  if (Array.isArray(payload.npcLinks) && payload.npcLinks.length) {
    if (!Array.isArray(next.relations.links)) next.relations.links = [];
    const validTypes = new Set(['ally', 'friend', 'family', 'rival', 'romance', 'tension', 'secret']);
    const normFeeling = (f, fallbackType) => {
      if (!f || typeof f !== 'object') return null;
      const fType = validTypes.has(f.type) ? f.type : fallbackType;
      const fLabel = String(f.label || '').trim().slice(0, 32);
      const fNote = String(f.note || '').trim().slice(0, 220);
      const fStrength = Math.max(-100, Math.min(100, Math.round(Number(f.strength) || 0)));
      if (!fLabel && !fNote && !f.type) return null;
      return { type: fType, label: fLabel, note: fNote, strength: fStrength };
    };
    for (const raw of payload.npcLinks) {
      const from = String(raw?.from || '').trim();
      const to = String(raw?.to || '').trim();
      if (!from || !to || from === to) continue;
      const [a, b] = [from, to].sort((x, y) => x.localeCompare(y, 'th'));
      const flipped = from !== a;
      const type = validTypes.has(raw.type) ? raw.type : 'friend';
      const label = String(raw.label || '').trim().slice(0, 36);
      const strength = Math.max(-100, Math.min(100, Math.round(Number(raw.strength) || 35)));
      const note = String(raw.note || '').trim().slice(0, 420);
      const fAB = normFeeling(flipped ? raw.feelingBA : raw.feelingAB, type);
      const fBA = normFeeling(flipped ? raw.feelingAB : raw.feelingBA, type);
      const existing = next.relations.links.find((l) => {
        const [ea, eb] = [String(l.from || ''), String(l.to || '')].sort((x, y) => x.localeCompare(y, 'th'));
        return ea === a && eb === b;
      });
      if (existing) {
        if (existing.pinned) continue; // Respect user Pin/Lock!
        existing.type = type;
        if (label) existing.label = label;
        existing.strength = strength;
        if (note) existing.note = note;
        if (fAB) existing.feelingAB = fAB;
        if (fBA) existing.feelingBA = fBA;
        existing.updatedAt = Date.now();
      } else {
        next.relations.links.push({
          id: `nlnk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          from: a,
          to: b,
          type,
          label,
          strength,
          note,
          feelingAB: fAB,
          feelingBA: fBA,
          pinned: false,
          updatedAt: Date.now(),
        });
      }
    }
    if (!applied.includes('relations')) applied.push('relations');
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
