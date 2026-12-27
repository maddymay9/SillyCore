/**
 * SillyCore — Native SillyTavern Third-Party Extension Entry Point (v0.2.0)
 * Zero build step (Vanilla ES Modules). Registered via manifest.json.
 */

import { APP_VERSION, hasUnseenUpdate } from './src/core/changelog.js';
import { storage } from './src/core/storage.js';
import { eventBus } from './src/core/eventBus.js';
import { injector } from './src/core/injector.js';
import { buildPiggybackDirective, extractPiggybackBlock, applyPiggybackPayload } from './src/core/piggyback.js';
import { syncEnhanceInjection, handleEnhanceAutoClear } from './src/modules/enhance.js';
import { tickBeatQueue } from './src/modules/director.js';
import { syncRelationsInjection, tickAllActiveMoods } from './src/modules/relations.js';
import { syncWorldInjection } from './src/modules/worldState.js';
import { syncProseInjection, tickProseCoolingPool } from './src/modules/prose.js';
import { syncTimelineInjection } from './src/modules/timeline.js';
import { syncPhoneInjection } from './src/modules/phone.js';
import { scheduleAutoScanAfterTurn, clearPendingAutoScan } from './src/core/autoScanScheduler.js';
import { SillyCorePanel } from './src/ui/panel.js';
import { SillyCoreQuickBar } from './src/ui/quickBar.js';

let _panel = null;
let _quickBar = null;

function getContext() {
  return window.SillyTavern?.getContext?.() || null;
}

function getCurrentChatId() {
  const ctx = getContext();
  return ctx?.chatId || ctx?.getCurrentChatId?.() || 'default';
}

async function syncAllDirectives() {
  const settings = storage.getGlobalSettings();
  const chatId = getCurrentChatId();

  // 1. Piggyback Sync
  const pb = buildPiggybackDirective(settings.modules, settings.piggyback);
  injector.setModulePrompt('piggyback_sync', pb.text, {
    enabled: pb.modules.length > 0,
    depth: 1,
    label: `Piggyback Sync (${pb.modules.join(', ')})`,
  });

  // 2. Enhance v2 (1-Click Scene Preset + CoT Safety Guard)
  syncEnhanceInjection({
    enabled: Boolean(settings.modules.enhance?.enabled),
    enhanceConfig: settings.enhance,
  });

  // 3. Phase 3 Stateful Directives (Relations Cues + World State + Prose Top-N Cap)
  await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled) });
  await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
  syncProseInjection({
    enabled: Boolean(settings.modules.prose?.enabled),
    proseConfig: settings.prose,
  });

  // 4. Phase 4.2 Phone Smart Unread Injection
  await syncPhoneInjection(chatId, { enabled: Boolean(settings.modules.phone?.enabled) });

  // 5. Refresh Quick-Bar Mini HUD
  _quickBar?.sync();
}

async function syncAutoMemoryRecall() {
  const settings = storage.getGlobalSettings();
  if (!settings.modules.timeline?.enabled || !settings.memory?.autoRecallEnabled) {
    injector.clearModulePrompt('timeline_recall');
    _quickBar?.sync();
    return;
  }
  const ctx = getContext();
  const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
  const recentText = chat
    .filter((m) => m && !m.is_system)
    .slice(-3)
    .map((m) => m?.mes || '')
    .join('\n');

  const chatId = getCurrentChatId();
  await syncTimelineInjection(chatId, { enabled: true, recentText });
  _quickBar?.sync();
}

async function handleAssistantMessage(messageIndex) {
  const ctx = getContext();
  const chat = ctx?.chat;
  if (!Array.isArray(chat)) return;

  const idx = typeof messageIndex === 'number' ? messageIndex : chat.length - 1;
  const msg = chat[idx];
  if (!msg || msg.is_user || !msg.mes) return;

  const settings = storage.getGlobalSettings();
  const chatId = getCurrentChatId();
  const swipeId = msg.swipe_id || 0;

  // 1. Piggyback extraction & strip
  const extracted = extractPiggybackBlock(msg.mes);
  if (extracted.found) {
    if (extracted.parseOk && extracted.parsed) {
      await applyPiggybackPayload({
        chatId,
        messageId: idx,
        swipeId,
        payload: extracted.parsed,
      });
    }
    if (settings.piggyback?.stripFromChat) {
      msg.mes = extracted.cleanMessage;
      if (Array.isArray(msg.swipes) && typeof msg.swipes[swipeId] === 'string') {
        msg.swipes[swipeId] = extracted.cleanMessage;
      }
      if (typeof ctx.saveChat === 'function') {
        ctx.saveChat();
      }
    }
  }

  // 2. Director Beat Queue countdown
  if (settings.modules.director?.enabled) {
    await tickBeatQueue(chatId, true);
  }

  // 3. Enhance Auto-Clear (1-turn one-shot directive)
  if (settings.modules.enhance?.enabled && settings.enhance?.autoClear) {
    handleEnhanceAutoClear(settings.enhance);
  }

  // 4. Prose v2 Cooling Pool countdown ticker
  if (settings.modules.prose?.enabled && settings.prose?.coolingPool?.length) {
    const nextProse = tickProseCoolingPool(settings.prose);
    storage.saveGlobalSettings({ prose: nextProse });
  }

  // 5. Relations v3.5 Active Temporary Moods turn decay
  if (settings.modules.relations?.enabled) {
    const chatState = await storage.loadChatState(chatId);
    const ticked = tickAllActiveMoods(chatState.relations?.npcs || {});
    if (ticked.changed) {
      chatState.relations.npcs = ticked.npcs;
      await storage.saveChatState(chatId, chatState);
    }
  }

  // 6. Re-sync Relations, World, Prose & Auto-Recall directives after Piggyback updates
  await syncAllDirectives();
  await syncAutoMemoryRecall();

  // 7. Phase 5.3 Unified Auto-Scan Scheduler (debounced, sequential on Scanner Lane)
  scheduleAutoScanAfterTurn({
    chatId,
    getChatMessages: () => getContext()?.chat || [],
    onComplete: async () => {
      await syncAllDirectives();
      await syncAutoMemoryRecall();
    },
  });
}

function mountMenuButton() {
  const extensionsMenu = document.getElementById('extensionsMenu');
  if (!extensionsMenu || document.getElementById('sillycore-menu-item')) return;

  const settings = storage.getGlobalSettings();
  const unseen = hasUnseenUpdate(settings.lastSeenVersion);

  const item = document.createElement('div');
  item.id = 'sillycore-menu-item';
  item.className = 'list-group-item flex-container flexGap5 interactable';
  item.tabIndex = 0;
  item.innerHTML = `
    <i class="fa-solid fa-layer-group"></i>
    <span>SillyCore <small style="opacity:0.7">v${APP_VERSION}${unseen ? ' · ใหม่' : ''}</small></span>
  `;
  item.addEventListener('click', () => _panel?.open('home'));
  extensionsMenu.appendChild(item);
}

function initSillyCore() {
  const ctx = getContext();
  if (!ctx) return;

  storage.loadGlobalSettings();
  _panel = new SillyCorePanel({ getCurrentChatId });
  _quickBar = new SillyCoreQuickBar({ onOpenPane: (pane) => _panel?.open(pane) });

  mountMenuButton();
  syncAllDirectives();
  syncAutoMemoryRecall();

  eventBus.on('module:toggled', () => {
    syncAllDirectives();
    syncAutoMemoryRecall();
  });
  eventBus.on('injection:updated', () => {
    _quickBar?.sync();
  });

  const { eventSource, event_types } = ctx;
  if (eventSource && event_types) {
    if (event_types.CHAT_CHANGED) {
      eventSource.on(event_types.CHAT_CHANGED, async () => {
        clearPendingAutoScan();
        const chatId = getCurrentChatId();
        eventBus.emit('chat:changed', { chatId });
        syncAllDirectives();
        await syncAutoMemoryRecall();
      });
    }
    if (event_types.MESSAGE_RECEIVED) {
      eventSource.on(event_types.MESSAGE_RECEIVED, (msgId) => {
        handleAssistantMessage(msgId).catch((err) => console.error('[SillyCore]', err));
      });
    }
    if (event_types.GENERATION_STARTED) {
      eventSource.on(event_types.GENERATION_STARTED, () => {
        syncAllDirectives();
        syncAutoMemoryRecall().catch(() => {});
      });
    }
    if (event_types.MESSAGE_SWIPED) {
      eventSource.on(event_types.MESSAGE_SWIPED, async (msgId) => {
        const chatId = getCurrentChatId();
        const msg = ctx.chat?.[msgId];
        const swipeId = msg?.swipe_id || 0;
        const snap = await storage.loadSwipeSnapshot(chatId, msgId, swipeId);
        eventBus.emit('turn:swiped', { chatId, messageId: msgId, swipeId, snapshot: snap });
      });
    }
  }

  console.info(`[SillyCore] Native Extension v${APP_VERSION} initialized.`);
}

if (typeof window !== 'undefined' && typeof window.jQuery === 'function') {
  window.jQuery(() => {
    initSillyCore();
  });
}
