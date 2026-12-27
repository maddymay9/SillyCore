/**
 * SillyCore — Unified Auto-Scan Scheduler (Phase 5.3)
 *
 * Runs opt-in background scanning tasks sequentially on the configured Scanner Lane:
 *  - 'relations'     → Relations v3.5 affinity & mood delta analysis
 *  - 'relations_web' → Relations v4 NPC↔NPC relationship web links
 *  - 'world'         → World Atlas v4 scene coordinates, inventory & KB sync
 *  - 'timeline'      → Timeline v2 turn summary & memory anchor extraction
 *
 * Design guarantees:
 *  - Opt-in per task (default enabled: false so upgrades never burn tokens unexpectedly)
 *  - Per-chat message cursor (`chatState.autoScanCursor`) prevents cross-chat mix-ups
 *  - Strict sequential execution + per-chat lock prevents parallel request bursts on mobile
 *  - Debounced post-turn scheduling cleanly cancelled on chat switch or overlapping turn
 */

import { storage } from './storage.js';
import { eventBus } from './eventBus.js';
import { analyzeRelationsSeparateLane, analyzeNpcLinksSeparateLane } from '../modules/relations.js';
import { scanWorldSeparateLane } from '../modules/worldState.js';
import { scanTimelineSeparateLane } from '../modules/timeline.js';
import { scanLocalThaiProseHeat, applyProseAutoHeatToCoolingPool, syncProseInjection } from '../modules/prose.js';

export const AUTO_SCAN_EVERY_OPTIONS = [1, 2, 3, 4, 5, 8, 10];

export const AUTO_SCAN_TASKS = [
  {
    id: 'relations',
    moduleId: 'relations',
    label: 'Relations · วิเคราะห์ความสัมพันธ์',
    shortLabel: 'ค่าความสัมพันธ์',
    desc: 'อัปเดตค่าความสนิท ความรัก ความไว้ใจ และอารมณ์ชั่วคราวของตัวละครอัตโนมัติ',
    defaultEveryN: 3,
    lane: 'scanner',
  },
  {
    id: 'relations_web',
    moduleId: 'relations',
    label: 'Relations Web · สแกนใย NPC',
    shortLabel: 'ใยความสัมพันธ์',
    desc: 'ค้นหาและอัปเดตเส้นใยความสัมพันธ์ระหว่าง NPC ↔ NPC ในผังใยอัตโนมัติ',
    defaultEveryN: 5,
    lane: 'scanner',
  },
  {
    id: 'world',
    moduleId: 'world',
    label: 'World Atlas · สแกนฉาก & ไอเทม',
    shortLabel: 'พิกัด & ไอเทม',
    desc: 'อัปเดตสถานที่ปัจจุบัน ตัวละครในฉาก ไอเทม และคลังความรู้โลกอัตโนมัติ',
    defaultEveryN: 3,
    lane: 'scanner',
  },
  {
    id: 'timeline',
    moduleId: 'timeline',
    label: 'Timeline · สรุปเหตุการณ์ & สมอ',
    shortLabel: 'ไทม์ไลน์',
    desc: 'ย่อเหตุการณ์ล่าสุดและปักหมุดความจำสำคัญลง Timeline อัตโนมัติ',
    defaultEveryN: 4,
    lane: 'scanner',
  },
  {
    id: 'prose',
    moduleId: 'prose',
    label: 'Prose · จับคำซ้ำภาษาไทย (0 API)',
    shortLabel: 'คำซ้ำ Prose',
    desc: 'สแกนคำซ้ำซากภาษาไทยในเครื่องฟรี (0 API) และย้ายคำร้อนเข้า Cooling Pool เมื่อเปิด Auto-Apply',
    defaultEveryN: 3,
    lane: 'local',
  },
];

const _runningChats = new Set();
const _pendingTimers = new Map();

export function getAutoScanTaskMeta(taskId) {
  return AUTO_SCAN_TASKS.find((t) => t.id === taskId) || null;
}

export function countValidChatMessages(chatMessages = []) {
  if (!Array.isArray(chatMessages)) return 0;
  return chatMessages.filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim()).length;
}

export function ensureAutoScanConfig(autoScan) {
  const src = autoScan || {};
  const srcTasks = src.tasks || {};
  const tasks = {};
  for (const meta of AUTO_SCAN_TASKS) {
    const raw = srcTasks[meta.id] || {};
    tasks[meta.id] = {
      enabled: Boolean(raw.enabled),
      everyN: Math.max(1, Math.min(20, Number(raw.everyN) || meta.defaultEveryN)),
      lastRunAt: Number(raw.lastRunAt) || 0,
      lastStatus: String(raw.lastStatus || ''),
      lastMessage: String(raw.lastMessage || ''),
    };
  }
  return {
    enabled: src.enabled !== false,
    debounceMs: Math.max(300, Math.min(10000, Number(src.debounceMs) || 1200)),
    tasks,
  };
}

export function computeNextScanCountdown(taskCfg, chatMsgCount = 0, lastCursor = 0) {
  const everyN = Math.max(1, Math.min(20, Number(taskCfg?.everyN) || 3));
  const safeCount = Math.max(0, Number(chatMsgCount) || 0);
  const safeCursor = Math.max(0, Number(lastCursor) || 0);
  // If chat was rewound/deleted shorter than cursor, reset delta gracefully
  const elapsed = safeCount >= safeCursor ? safeCount - safeCursor : safeCount;
  const remaining = Math.max(0, everyN - elapsed);
  const due = elapsed >= everyN && safeCount > 0;
  return {
    due,
    elapsed,
    remaining,
    everyN,
    progressPct: Math.min(100, Math.round((elapsed / everyN) * 100)),
  };
}

export function getDueAutoScanTasks({ settings, chatState, chatMsgCount = 0 }) {
  const autoScan = ensureAutoScanConfig(settings?.autoScan);
  if (!autoScan.enabled) return [];
  const cursors = chatState?.autoScanCursor || {};
  const dueIds = [];

  for (const meta of AUTO_SCAN_TASKS) {
    const modEnabled = Boolean(settings?.modules?.[meta.moduleId]?.enabled);
    if (!modEnabled) continue;
    const tCfg = autoScan.tasks[meta.id];
    if (!tCfg?.enabled) continue;
    const cd = computeNextScanCountdown(tCfg, chatMsgCount, cursors[meta.id] || 0);
    if (cd.due) dueIds.push(meta.id);
  }
  return dueIds;
}

export function clearPendingAutoScan(chatId = null) {
  if (chatId) {
    const t = _pendingTimers.get(chatId);
    if (t) {
      clearTimeout(t);
      _pendingTimers.delete(chatId);
    }
    return;
  }
  for (const t of _pendingTimers.values()) clearTimeout(t);
  _pendingTimers.clear();
}

export function isAutoScanRunning(chatId = 'default') {
  return _runningChats.has(String(chatId || 'default'));
}

async function executeSingleTask({ taskId, chatId, chatMessages, settings }) {
  const apiConfig = settings.api || {};
  if (taskId === 'relations') {
    const depth = Number(settings.relations?.scanDepth) || 6;
    const maxDelta = Number(settings.relations?.maxDelta) || 120;
    const res = await analyzeRelationsSeparateLane({ apiConfig, chatId, chatMessages, scanDepth: depth, maxDelta });
    return `อัปเดต ${res?.length || 0} ตัวละคร`;
  }
  if (taskId === 'relations_web') {
    const depth = Math.max(8, Number(settings.relations?.scanDepth) || 12);
    const res = await analyzeNpcLinksSeparateLane({ apiConfig, chatId, chatMessages, scanDepth: depth, scopeMode: 'recent' });
    return `อัปเดตใย ${res?.count || 0} เส้น`;
  }
  if (taskId === 'world') {
    const depth = Number(settings.world?.scanDepth) || 10;
    const res = await scanWorldSeparateLane({ apiConfig, chatId, chatMessages, scanDepth: depth });
    const locName =
      res?.currentLocationName ||
      res?.world?.locations?.find((l) => l.id === res?.world?.currentLocationId)?.name ||
      res?.world?.liveScene?.location ||
      'ฉากล่าสุด';
    const placedHint = res?.placedCount ? ` · วาง NPC ${res.placedCount}` : '';
    return `สแกนพิกัด ${locName}${placedHint}`;
  }
  if (taskId === 'timeline') {
    const depth = Math.max(6, Number(settings.timeline?.scanDepth) || 8);
    const res = await scanTimelineSeparateLane({ apiConfig, chatId, chatMessages, scanDepth: depth });
    return res?.addedAnchors ? `เพิ่มสรุป + ${res.addedAnchors} สมอ` : 'อัปเดตสรุปไทม์ไลน์แล้ว';
  }
  if (taskId === 'prose') {
    const proseCfg = settings.prose || {};
    const heat = scanLocalThaiProseHeat(chatMessages, proseCfg);
    const chatState = await storage.loadChatState(chatId);
    chatState.prose = {
      ...(chatState.prose || {}),
      hotPhrases: heat.hits,
      lastScannedAt: Date.now(),
    };
    await storage.saveChatState(chatId, chatState);

    let appliedCount = 0;
    if (proseCfg.autoApplyEnabled && heat.hits.length) {
      const applied = applyProseAutoHeatToCoolingPool(proseCfg, heat.hits);
      if (applied.added.length) {
        appliedCount = applied.added.length;
        storage.saveGlobalSettings({ prose: applied.proseConfig });
        syncProseInjection({ enabled: Boolean(settings.modules?.prose?.enabled), proseConfig: applied.proseConfig });
      }
    }
    eventBus.emit('prose:updated', { chatId, hits: heat.hits, appliedCount });
    return appliedCount
      ? `พบ ${heat.hits.length} คำ · พักอัตโนมัติ ${appliedCount} คำ (0 API)`
      : `สแกนคำซ้ำ ${heat.scannedMessages} ข้อความ · พบ ${heat.hits.length} คำ (0 API)`;
  }
  throw new Error(`ไม่รู้จักงาน Auto-Scan: ${taskId}`);
}

/**
 * Run specified (or currently due) Auto-Scan tasks sequentially on the Scanner Lane.
 */
export async function runAutoScanQueue({ chatId = 'default', chatMessages = [], taskIds = null, force = false } = {}) {
  const safeChatId = String(chatId || 'default');
  if (_runningChats.has(safeChatId)) {
    return { skipped: true, reason: 'busy', results: [] };
  }

  const settings = storage.getGlobalSettings();
  const autoScan = ensureAutoScanConfig(settings.autoScan);
  const msgCount = countValidChatMessages(chatMessages);
  const chatState = await storage.loadChatState(safeChatId);
  const targets = Array.isArray(taskIds) && taskIds.length
    ? taskIds
    : force
      ? AUTO_SCAN_TASKS.filter((m) => settings.modules?.[m.moduleId]?.enabled).map((m) => m.id)
      : getDueAutoScanTasks({ settings, chatState, chatMsgCount: msgCount });

  if (!targets.length) {
    return { skipped: true, reason: 'no_due_tasks', results: [] };
  }

  _runningChats.add(safeChatId);
  const results = [];
  eventBus.emit('autoscan:started', { chatId: safeChatId, taskIds: targets });

  try {
    for (const taskId of targets) {
      const meta = getAutoScanTaskMeta(taskId);
      if (!meta) continue;
      let status = 'ok';
      let message = '';
      try {
        message = await executeSingleTask({ taskId, chatId: safeChatId, chatMessages, settings });
      } catch (err) {
        status = 'error';
        message = String(err?.message || 'สแกนไม่สำเร็จ').slice(0, 120);
      }

      const now = Date.now();
      // Persist cursor per chat so switching chats never mixes up cadence
      const latestChat = await storage.loadChatState(safeChatId);
      latestChat.autoScanCursor = { ...(latestChat.autoScanCursor || {}), [taskId]: msgCount };
      await storage.saveChatState(safeChatId, latestChat);

      // Persist last status on global task metadata
      const latestSettings = storage.getGlobalSettings();
      const latestAuto = ensureAutoScanConfig(latestSettings.autoScan);
      latestAuto.tasks[taskId] = {
        ...latestAuto.tasks[taskId],
        lastRunAt: now,
        lastStatus: status,
        lastMessage: message,
      };
      storage.saveGlobalSettings({ autoScan: latestAuto });

      results.push({ taskId, status, message, at: now });
      eventBus.emit('autoscan:updated', { chatId: safeChatId, taskId, status, message, at: now });
    }
  } finally {
    _runningChats.delete(safeChatId);
    eventBus.emit('autoscan:cycleDone', { chatId: safeChatId, results });
  }

  return { skipped: false, results };
}

/**
 * Debounced post-turn scheduler hook invoked after an assistant message settles.
 */
export function scheduleAutoScanAfterTurn({ chatId = 'default', getChatMessages, onComplete } = {}) {
  const safeChatId = String(chatId || 'default');
  const settings = storage.getGlobalSettings();
  const autoScan = ensureAutoScanConfig(settings.autoScan);
  if (!autoScan.enabled) return false;

  const hasAnyEnabled = AUTO_SCAN_TASKS.some((m) => settings.modules?.[m.moduleId]?.enabled && autoScan.tasks[m.id]?.enabled);
  if (!hasAnyEnabled) return false;

  clearPendingAutoScan(safeChatId);
  const timer = setTimeout(async () => {
    _pendingTimers.delete(safeChatId);
    try {
      const chatMessages = typeof getChatMessages === 'function' ? getChatMessages() : [];
      const res = await runAutoScanQueue({ chatId: safeChatId, chatMessages });
      if (!res.skipped && typeof onComplete === 'function') {
        await onComplete(res);
      }
    } catch (err) {
      console.warn('[SillyCore Auto-Scan]', err);
    }
  }, autoScan.debounceMs);

  _pendingTimers.set(safeChatId, timer);
  return true;
}

/**
 * Update a single Auto-Scan task preference safely and persist.
 */
export function updateAutoScanTask(taskId, patch = {}) {
  const settings = storage.getGlobalSettings();
  const autoScan = ensureAutoScanConfig(settings.autoScan);
  if (!autoScan.tasks[taskId]) return autoScan;
  autoScan.tasks[taskId] = {
    ...autoScan.tasks[taskId],
    ...patch,
    everyN: Math.max(1, Math.min(20, Number(patch.everyN ?? autoScan.tasks[taskId].everyN) || 3)),
  };
  storage.saveGlobalSettings({ autoScan });
  eventBus.emit('autoscan:configChanged', { taskId, config: autoScan.tasks[taskId] });
  return autoScan;
}
