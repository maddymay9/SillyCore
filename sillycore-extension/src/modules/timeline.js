/**
 * SillyCore — Timeline v3 Full Engine (Phase 4.1)
 *
 * Capabilities:
 *  - Vertical Chronological Turn Digests (Piggyback + Separate Lane AI Scan + Manual)
 *  - Arc Rollup (0-API Local Rollup + AI Chapter Synthesis) to condense long campaigns without losing plots
 *  - Safe Rolling /hide Engine: Archives raw messages into IndexedDB BEFORE setting ST msg.is_system=true,
 *    with 1-Click Undo (/unhide) & Zero-Cost Thai BM25 Recall across all hidden messages!
 *  - Structured Memory Anchor Manager (Pin / Resolve / Importance / Filter / Delete)
 *  - Unified Token-Budgeted Timeline Directive (Active Arcs + Pinned Anchors + BM25 Auto-Recall)
 */

import { storage } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import {
  MEMORY_ANCHOR_TYPES,
  tokenizeThaiAware,
  estimateTokensFast,
  buildAutoRecallContext,
} from '../core/memorySearch.js';
import { readActiveLorebookContext, isLorebookReadEnabled, exportEntriesToLorebook } from '../core/lorebook.js';

export const TIMELINE_SCAN_DEPTHS = [5, 10, 15, 20, 30, 50];

export function ensureTimelineShape(raw = {}) {
  const t = raw && typeof raw === 'object' ? raw : {};
  return {
    turns: Array.isArray(t.turns) ? t.turns : [],
    arcs: Array.isArray(t.arcs) ? t.arcs : [],
    anchors: Array.isArray(t.anchors) ? t.anchors : [],
    hiddenRanges: Array.isArray(t.hiddenRanges) ? t.hiddenRanges : [],
    config: {
      keepRecentVisible: Number(t.config?.keepRecentVisible) || 12,
      scanDepth: Number(t.config?.scanDepth) || 10,
      tokenBudget: Number(t.config?.tokenBudget) || 520,
      autoRollupEvery: Number(t.config?.autoRollupEvery) || 10,
      includeActiveArcs: t.config?.includeActiveArcs !== false,
    },
  };
}

export function createTurnDigest(input = {}) {
  return {
    id: input.id || `turn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    storyDate: String(input.storyDate || '').trim() || 'ช่วงเวลาปัจจุบัน',
    location: String(input.location || '').trim(),
    summary: String(input.summary || '').trim(),
    mood: String(input.mood || '').trim(),
    msgRange: input.msgRange || '',
    arcId: input.arcId || '',
    createdAt: input.createdAt || Date.now(),
  };
}

export function createStoryArc(input = {}) {
  return {
    id: input.id || `arc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: String(input.title || 'บทใหม่').trim(),
    storySpan: String(input.storySpan || '').trim(),
    summary: String(input.summary || '').trim(),
    keyHighlights: Array.isArray(input.keyHighlights) ? input.keyHighlights.filter(Boolean) : [],
    turnIds: Array.isArray(input.turnIds) ? input.turnIds : [],
    active: input.active !== false,
    createdAt: input.createdAt || Date.now(),
  };
}

export function createMemoryAnchor(input = {}) {
  const text = String(input.text || '').trim();
  return {
    id: input.id || `anc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    type: MEMORY_ANCHOR_TYPES[input.type] ? input.type : 'milestone',
    text,
    importance: Math.max(1, Math.min(3, Number(input.importance) || 2)),
    status: input.status === 'resolved' ? 'resolved' : 'open',
    storyDate: String(input.storyDate || '').trim() || 'บันทึกเอง',
    speaker: String(input.speaker || '').trim(),
    pinned: Boolean(input.pinned),
    tags: Array.isArray(input.tags) && input.tags.length ? input.tags : tokenizeThaiAware(text).slice(0, 6),
    source: input.source || 'anchor',
    createdAt: input.createdAt || Date.now(),
  };
}

/**
 * 0-API Local Arc Rollup: Condense unrolled chronological turns into a compact Story Arc chapter.
 * Preserves original turns linked by arcId so players can always expand and inspect details!
 */
export function createLocalArcRollup(rawTimeline, { title = '', turnIds = null } = {}) {
  const tl = ensureTimelineShape(rawTimeline);
  const targets = Array.isArray(turnIds) && turnIds.length
    ? tl.turns.filter((t) => turnIds.includes(t.id))
    : tl.turns.filter((t) => !t.arcId);

  if (!targets.length) {
    return { timeline: tl, arc: null, rolledCount: 0 };
  }

  const ordered = [...targets].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const firstDate = ordered[0]?.storyDate || '';
  const lastDate = ordered[ordered.length - 1]?.storyDate || '';
  const span = firstDate && lastDate && firstDate !== lastDate ? `${firstDate} → ${lastDate}` : firstDate || 'ช่วงเหตุการณ์ล่าสุด';
  const arcIndex = tl.arcs.length + 1;

  const arcTitle = String(title || '').trim() || `บทที่ ${arcIndex}: ${ordered[0]?.location || span}`;
  const highlights = ordered
    .map((t) => t.summary)
    .filter(Boolean)
    .slice(0, 6);

  const summary = highlights.join(' • ');
  const rolledIds = ordered.map((t) => t.id);

  const arc = createStoryArc({
    title: arcTitle,
    storySpan: span,
    summary,
    keyHighlights: highlights,
    turnIds: rolledIds,
    active: true,
  });

  const rolledSet = new Set(rolledIds);
  const nextTurns = tl.turns.map((t) => (rolledSet.has(t.id) ? { ...t, arcId: arc.id } : t));

  return {
    timeline: {
      ...tl,
      arcs: [arc, ...tl.arcs],
      turns: nextTurns,
    },
    arc,
    rolledCount: rolledIds.length,
  };
}

/**
 * Unroll an arc back into standalone unrolled turns (safe undo for Arc Rollup).
 */
export function deleteStoryArc(rawTimeline, arcId = '') {
  const tl = ensureTimelineShape(rawTimeline);
  return {
    ...tl,
    arcs: tl.arcs.filter((a) => a.id !== arcId),
    turns: tl.turns.map((t) => (t.arcId === arcId ? { ...t, arcId: '' } : t)),
  };
}

/**
 * Safe Rolling /hide calculation preview (0 API, pure math — works in both ST & Preview Workbench).
 */
export function computeSafeHidePlan(chatMessages = [], keepRecentVisible = 12) {
  const list = Array.isArray(chatMessages) ? chatMessages : [];
  const keep = Math.max(4, Math.min(40, Number(keepRecentVisible) || 12));
  const visibleIndices = [];
  let alreadyHiddenCount = 0;

  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (!m) continue;
    if (m.is_system) {
      alreadyHiddenCount += 1;
    } else {
      visibleIndices.push(i);
    }
  }

  const hideCount = Math.max(0, visibleIndices.length - keep);
  const toHideIndices = hideCount > 0 ? visibleIndices.slice(0, hideCount) : [];
  const estimatedSavedTokens = toHideIndices.reduce((sum, idx) => sum + estimateTokensFast(list[idx]?.mes || ''), 0);

  return {
    totalMessages: list.length,
    visibleCount: visibleIndices.length,
    alreadyHiddenCount,
    keepRecentVisible: keep,
    hideCount,
    fromIndex: toHideIndices.length ? toHideIndices[0] : -1,
    toIndex: toHideIndices.length ? toHideIndices[toHideIndices.length - 1] : -1,
    toHideIndices,
    estimatedSavedTokens,
  };
}

/**
 * Execute Safe Rolling /hide in SillyTavern:
 * 1) Snapshots full raw text into SillyCore IndexedDB Hidden Archive FIRST (never loses memory!)
 * 2) Marks chat[idx].is_system = true (native ST /hide mechanism) & saves chat
 * 3) Records reversible batch in chatState.timeline.hiddenRanges for 1-Click Undo
 */
export async function executeSafeRollingHideST({ chatId, keepRecentVisible = 12 } = {}) {
  const ctx = typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() : null;
  const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
  const plan = computeSafeHidePlan(chat, keepRecentVisible);
  if (!plan.hideCount) {
    return { hiddenCount: 0, savedTokens: 0, range: null };
  }

  const archivedItems = [];
  for (const idx of plan.toHideIndices) {
    const msg = chat[idx];
    if (!msg) continue;
    const text = String(msg.mes || '').trim();
    if (text) {
      archivedItems.push({
        id: `hid_${chatId}_${idx}_${Date.now()}`,
        messageIndex: idx,
        speaker: msg.name || (msg.is_user ? 'ผู้เล่น' : 'ตัวละคร'),
        isUser: Boolean(msg.is_user),
        storyDate: `แชท #${idx + 1}`,
        text,
        tags: tokenizeThaiAware(text).slice(0, 8),
        archivedAt: Date.now(),
      });
    }
    msg.is_system = true;
  }

  // Step 1: Persist to Zero-Cost Searchable Hidden Archive BEFORE touching UI
  if (archivedItems.length) {
    await storage.archiveHiddenMessages(chatId, archivedItems);
  }

  // Step 2: Save chat state + reversible batch log
  const chatState = await storage.loadChatState(chatId);
  const tl = ensureTimelineShape(chatState.timeline);
  const rangeRecord = {
    id: `hr_${Date.now()}`,
    fromIndex: plan.fromIndex,
    toIndex: plan.toIndex,
    indices: plan.toHideIndices,
    count: plan.hideCount,
    savedTokens: plan.estimatedSavedTokens,
    archivedAt: Date.now(),
  };
  tl.hiddenRanges.unshift(rangeRecord);
  tl.config.keepRecentVisible = keepRecentVisible;
  chatState.timeline = tl;
  await storage.saveChatState(chatId, chatState);

  // Step 3: Persist ST chat & refresh message visibility in DOM
  if (typeof ctx?.saveChat === 'function') {
    await ctx.saveChat();
  }
  if (typeof document !== 'undefined') {
    for (const idx of plan.toHideIndices) {
      const domMsg = document.querySelector(`.mes[mesid="${idx}"]`);
      if (domMsg) domMsg.setAttribute('is_system', 'true');
    }
  }

  return {
    hiddenCount: plan.hideCount,
    savedTokens: plan.estimatedSavedTokens,
    range: rangeRecord,
  };
}

/**
 * 1-Click Undo (/unhide) for a Safe Rolling Hide batch in SillyTavern.
 */
export async function undoHiddenRangeST({ chatId, rangeId } = {}) {
  const chatState = await storage.loadChatState(chatId);
  const tl = ensureTimelineShape(chatState.timeline);
  const target = tl.hiddenRanges.find((r) => r.id === rangeId);
  if (!target) return { restoredCount: 0 };

  const ctx = typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() : null;
  const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
  const indices = Array.isArray(target.indices)
    ? target.indices
    : Array.from({ length: Math.max(0, (target.toIndex || 0) - (target.fromIndex || 0) + 1) }, (_, i) => (target.fromIndex || 0) + i);

  let restored = 0;
  for (const idx of indices) {
    if (chat[idx]) {
      chat[idx].is_system = false;
      restored += 1;
    }
    if (typeof document !== 'undefined') {
      const domMsg = document.querySelector(`.mes[mesid="${idx}"]`);
      if (domMsg) domMsg.setAttribute('is_system', 'false');
    }
  }

  tl.hiddenRanges = tl.hiddenRanges.filter((r) => r.id !== rangeId);
  chatState.timeline = tl;
  await storage.saveChatState(chatId, chatState);

  if (typeof ctx?.saveChat === 'function') {
    await ctx.saveChat();
  }

  return { restoredCount: restored };
}

/**
 * Build Unified Token-Budgeted Timeline Prompt Directive:
 *  - Condensed Active Story Arcs (Long-term Narrative Spine)
 *  - Zero-Cost Thai BM25 Auto-Recall (Pinned Open Anchors + Context-Matched Memories + Hidden Archive)
 */
export function buildTimelineDirective(rawTimeline = {}, recentText = '', hiddenArchive = [], options = {}) {
  const tl = ensureTimelineShape(rawTimeline);
  const tokenBudget = Number(options.tokenBudget || tl.config.tokenBudget || 520);
  const includeHidden = options.includeHidden !== false;
  const includeActiveArcs = options.includeActiveArcs ?? tl.config.includeActiveArcs !== false;

  const sections = [];
  let usedTokens = 0;

  // 1. Active Story Arcs (reserve up to 40% of budget)
  const activeArcs = includeActiveArcs ? tl.arcs.filter((a) => a.active !== false) : [];
  if (activeArcs.length) {
    const arcBudget = Math.floor(tokenBudget * 0.42);
    const arcLines = ['[SillyCore Story Arcs — บทสรุปเหตุการณ์ที่ผ่านมา]'];
    let arcTokens = estimateTokensFast(arcLines[0]);
    for (const arc of activeArcs.slice(0, 5)) {
      const line = `- ${arc.title}${arc.storySpan ? ` (${arc.storySpan})` : ''}: ${arc.summary}`;
      const t = estimateTokensFast(line);
      if (arcTokens + t > arcBudget) break;
      arcLines.push(line);
      arcTokens += t;
    }
    if (arcLines.length > 1) {
      sections.push(arcLines.join('\n'));
      usedTokens += arcTokens;
    }
  }

  // 2. Zero-Cost Thai BM25 Auto-Recall across Anchors + Unrolled Turns + Hidden Archive
  const unrolledTurnDocs = tl.turns
    .filter((t) => !t.arcId && t.summary)
    .slice(0, 12)
    .map((t) => ({
      id: t.id,
      type: 'milestone',
      text: `${t.location ? `[${t.location}] ` : ''}${t.summary}`,
      storyDate: t.storyDate,
      importance: 1,
      status: 'open',
      pinned: false,
      source: 'turn',
    }));

  const corpus = [
    ...tl.anchors,
    ...unrolledTurnDocs,
    ...(includeHidden
      ? (hiddenArchive || []).map((h) => ({ ...h, source: 'hidden_archive', type: 'milestone' }))
      : []),
  ];

  const remainingBudget = Math.max(160, tokenBudget - usedTokens);
  const recall = buildAutoRecallContext(recentText, corpus, {
    tokenBudget: remainingBudget,
    topK: Number(options.topK || 6),
    includeHidden,
  });

  if (recall.text) {
    sections.push(recall.text);
  }

  const fullText = sections.join('\n\n').trim();
  return {
    text: fullText,
    tokens: estimateTokensFast(fullText),
    activeArcCount: activeArcs.length,
    recalledCount: recall.items.length,
    recalledItems: recall.items,
  };
}

/**
 * Sync Timeline v3 directive into SillyCore Unified Injector.
 */
export async function syncTimelineInjection(chatId, { enabled = true, recentText = '' } = {}) {
  if (!enabled) {
    injector.clearModulePrompt('timeline_recall');
    return { text: '', tokens: 0, activeArcCount: 0, recalledCount: 0 };
  }
  const settings = storage.getGlobalSettings();
  const chatState = await storage.loadChatState(chatId);
  const hidden = settings.memory?.includeHiddenArchive !== false ? await storage.getHiddenArchive(chatId) : [];
  const built = buildTimelineDirective(chatState.timeline, recentText, hidden, {
    tokenBudget: settings.memory?.recallTokenBudget || chatState.timeline?.config?.tokenBudget || 520,
    topK: settings.memory?.recallTopK || 6,
    includeHidden: settings.memory?.includeHiddenArchive !== false,
  });

  injector.setModulePrompt('timeline_recall', built.text, {
    enabled: Boolean(built.text),
    depth: 2,
    label: `Timeline v3 (${built.activeArcCount} Arcs · ${built.recalledCount} Recall)`,
  });
  return built;
}

/**
 * Separate-Lane AI Scanner: Summarizes recent chat turns into a chronological turn digest + structured anchors.
 */
export async function scanTimelineSeparateLane({ apiConfig, chatId, chatMessages = [], scanDepth = 10 } = {}) {
  const depth = Math.max(3, Math.min(50, Number(scanDepth) || 10));
  const recent = (chatMessages || [])
    .filter((m) => m && !m.is_system && m.mes)
    .slice(-depth)
    .map((m, idx) => `#${idx + 1} ${m.is_user ? 'ผู้เล่น' : m.name || 'AI'}: ${String(m.mes).slice(0, 480)}`)
    .join('\n');

  if (!recent.trim()) throw new Error('ยังไม่มีข้อความแชทล่าสุดให้สรุปไทม์ไลน์');

  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'timeline')) {
    const lb = await readActiveLorebookContext({
      chatText: recent,
      maxTokens: Math.min(1800, Number(settings.lorebook?.readTokenBudget) || 1400),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const systemPrompt =
    'คุณคือผู้บันทึกไทม์ไลน์และความทรงจำสำหรับนิยาย RP ภาษาไทย ตอบเป็น JSON ล้วนเท่านั้น ' +
    'ห้ามแต่งเติมข้อมูลนอกบริบท เน้นจับคำสัญญา คำพูดสำคัญ แผนการ ธุรกิจ การเปลี่ยนแปลง และคำสั่งกำกับของผู้เล่นไม่ให้ตกหล่น';

  const userPrompt = `วิเคราะห์บทสนทนาล่าสุดแล้วสรุปเป็น JSON ตามโครงสร้างนี้เท่านั้น:
{
  "storyDate": "วัน/เวลาในเรื่อง เช่น วันที่ 2 · 21:00 น.",
  "location": "สถานที่หลักของช่วงนี้",
  "mood": "บรรยากาศสั้นๆ",
  "summary": "สรุปเหตุการณ์ช่วงนี้ 1-2 ประโยคภาษาไทยกระชับชัดเจน",
  "anchors": [
    { "type": "promise|quote|plan|directive|change|npc|milestone", "text": "รายละเอียดสำคัญที่ห้ามลืม", "importance": 1-3 }
  ]
}
${lorebookText ? `\n[ACTIVE LOREBOOK — ข้อมูลอ้างอิง]\n${lorebookText}\n` : ''}
บทสนทนา (${depth} ข้อความล่าสุด):
${recent}`;

  const res = await runSeparateLaneRequest({
    apiConfig,
    lane: 'scanner',
    moduleId: 'timeline',
    systemPrompt,
    userPrompt,
    maxTokens: 2048,
    temperature: 0.3,
  });

  const parsedRes = parseTolerantJSON(res?.content || '');
  const parsed = parsedRes?.ok ? parsedRes.data : null;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('AI ตอบกลับไม่เป็นรูปแบบ JSON ที่อ่านได้');
  }

  const chatState = await storage.loadChatState(chatId);
  const tl = ensureTimelineShape(chatState.timeline);

  let addedTurn = null;
  if (parsed.summary) {
    addedTurn = createTurnDigest({
      storyDate: parsed.storyDate || chatState.storyClock?.time || 'ช่วงล่าสุด',
      location: parsed.location || chatState.storyClock?.location || '',
      mood: parsed.mood || '',
      summary: parsed.summary,
    });
    tl.turns.unshift(addedTurn);
  }

  let addedAnchors = 0;
  if (Array.isArray(parsed.anchors)) {
    for (const a of parsed.anchors) {
      const txt = String(a?.text || '').trim();
      if (!txt) continue;
      const dup = tl.anchors.some((ex) => ex.text.trim() === txt);
      if (dup) continue;
      tl.anchors.unshift(
        createMemoryAnchor({
          type: a.type,
          text: txt,
          importance: a.importance || 2,
          storyDate: parsed.storyDate || chatState.storyClock?.time || 'สแกน AI',
          pinned: Number(a.importance) >= 3,
        })
      );
      addedAnchors += 1;
    }
  }

  if (parsed.storyDate) {
    chatState.storyClock = {
      ...(chatState.storyClock || {}),
      time: parsed.storyDate,
      location: parsed.location || chatState.storyClock?.location || '',
    };
  }

  chatState.timeline = tl;
  await storage.saveChatState(chatId, chatState);

  return { addedTurn, addedAnchors, timeline: tl };
}

/**
 * Separate-Lane AI Arc Rollup: Synthesizes unrolled chronological turns into a cohesive Chapter Arc.
 */
export async function rollupArcSeparateLane({ apiConfig, chatId, customTitle = '' } = {}) {
  const chatState = await storage.loadChatState(chatId);
  const tl = ensureTimelineShape(chatState.timeline);
  const unrolled = tl.turns.filter((t) => !t.arcId);
  if (!unrolled.length) {
    throw new Error('ยังไม่มีเหตุการณ์ที่รอการย่อเป็นบท (Arc)');
  }

  const ordered = [...unrolled].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const digestLines = ordered
    .map((t, i) => `${i + 1}. [${t.storyDate}] (${t.location || 'ฉาก'}) ${t.summary}`)
    .join('\n');

  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'timeline')) {
    const lb = await readActiveLorebookContext({
      chatText: digestLines,
      maxTokens: Math.min(1600, Number(settings.lorebook?.readTokenBudget) || 1200),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const res = await runSeparateLaneRequest({
    apiConfig,
    lane: 'scanner',
    moduleId: 'timeline',
    systemPrompt: 'คุณคือบรรณาธิการสรุปบทนิยายภาษาไทย ตอบเป็น JSON ล้วน กระชับ ไม่เสียปมสำคัญ',
    userPrompt: `ย่อลำดับเหตุการณ์ต่อไปนี้เป็น 1 บท (Story Arc) ในรูปแบบ JSON:
{
  "title": "ชื่อบทภาษาไทยที่น่าจดจำ",
  "summary": "สรุปสาระสำคัญของบทนี้ 2-3 ประโยค ครบปมสำคัญและจุดเปลี่ยน",
  "keyHighlights": ["ประเด็นสำคัญ 1", "ประเด็นสำคัญ 2", "ประเด็นสำคัญ 3"]
}
${customTitle ? `ชื่อบทที่ผู้เล่นต้องการ: ${customTitle}` : ''}
${lorebookText ? `\n[ACTIVE LOREBOOK — ข้อมูลอ้างอิง]\n${lorebookText}\n` : ''}
เหตุการณ์ที่ต้องการย่อ:
${digestLines}`,
    maxTokens: 1600,
    temperature: 0.35,
  });

  const parsedRes = parseTolerantJSON(res?.content || '');
  const parsed = parsedRes?.ok ? parsedRes.data : null;
  const local = createLocalArcRollup(tl, {
    title: parsed?.title || customTitle,
    turnIds: ordered.map((t) => t.id),
  });

  if (local.arc && parsed?.summary) {
    local.arc.summary = String(parsed.summary).trim();
    if (Array.isArray(parsed.keyHighlights) && parsed.keyHighlights.length) {
      local.arc.keyHighlights = parsed.keyHighlights.map((s) => String(s).trim()).filter(Boolean).slice(0, 6);
    }
  }

  chatState.timeline = local.timeline;
  await storage.saveChatState(chatId, chatState);
  return { arc: local.arc, rolledCount: local.rolledCount };
}

/**
 * Export Story Arcs & Pinned/Open Memory Anchors into Native ST Lorebook
 * (or portable ST World Info JSON in Preview Workbench).
 */
export function buildTimelineLorebookEntries(rawTimeline) {
  const tl = ensureTimelineShape(rawTimeline);
  const entries = [];

  for (const arc of tl.arcs || []) {
    if (!arc?.title) continue;
    const highlights = Array.isArray(arc.keyHighlights) && arc.keyHighlights.length
      ? `\nประเด็นสำคัญ:\n${arc.keyHighlights.map((h) => `- ${h}`).join('\n')}`
      : '';
    entries.push({
      comment: `[Story Arc] ${arc.title}`,
      keys: [arc.title, ...(tokenizeThaiAware(arc.title).slice(0, 4))],
      content: `${arc.storySpan ? `ช่วงเวลา: ${arc.storySpan}\n` : ''}${arc.summary || ''}${highlights}`,
      constant: arc.active !== false,
    });
  }

  const importantAnchors = (tl.anchors || []).filter((a) => a.pinned || a.status !== 'resolved').slice(0, 15);
  if (importantAnchors.length) {
    entries.push({
      comment: '[Timeline Anchors] คำสัญญาและปมสำคัญ',
      keys: ['สัญญา', 'แผนการ', 'ความทรงจำ', 'ปมเรื่อง', ...importantAnchors.flatMap((a) => (a.tags || []).slice(0, 2)).slice(0, 8)],
      content: importantAnchors
        .map((a) => `- [${a.type || 'anchor'}${a.storyDate ? ` · ${a.storyDate}` : ''}] ${a.text}`)
        .join('\n'),
      constant: true,
    });
  }

  return entries;
}

export async function exportTimelineToLorebook(rawTimeline, worldName = '') {
  return exportEntriesToLorebook(worldName, buildTimelineLorebookEntries(rawTimeline));
}
