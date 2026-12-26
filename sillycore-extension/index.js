/**
 * SillyCore — Native SillyTavern Third-Party Extension Entry Point
 * Zero build step (Vanilla ES Modules). Registered via manifest.json.
 */

import { APP_VERSION, hasUnseenUpdate } from './src/core/changelog.js';
import { storage } from './src/core/storage.js';
import { eventBus } from './src/core/eventBus.js';
import { injector } from './src/core/injector.js';
import { buildPiggybackDirective, extractPiggybackBlock, applyPiggybackPayload } from './src/core/piggyback.js';
import { buildAutoRecallContext } from './src/core/memorySearch.js';
import { SillyCorePanel } from './src/ui/panel.js';

let _panel = null;

function getContext() {
  return window.SillyTavern?.getContext?.() || null;
}

function getCurrentChatId() {
  const ctx = getContext();
  return ctx?.chatId || ctx?.getCurrentChatId?.() || 'default';
}

function syncPiggybackPrompt() {
  const settings = storage.getGlobalSettings();
  const pb = buildPiggybackDirective(settings.modules, settings.piggyback);
  injector.setModulePrompt('piggyback_sync', pb.text, {
    enabled: pb.modules.length > 0,
    depth: 1,
    label: `Piggyback Sync (${pb.modules.join(', ')})`,
  });
}

async function syncAutoMemoryRecall() {
  const settings = storage.getGlobalSettings();
  if (!settings.modules.timeline?.enabled || !settings.memory?.autoRecallEnabled) {
    injector.clearModulePrompt('timeline_recall');
    return;
  }
  const ctx = getContext();
  const chat = Array.isArray(ctx?.chat) ? ctx.chat : [];
  const recentText = chat
    .slice(-3)
    .map(m => m?.mes || '')
    .join('\n');

  const chatId = getCurrentChatId();
  const chatState = await storage.loadChatState(chatId);
  const hidden = settings.memory.includeHiddenArchive ? await storage.getHiddenArchive(chatId) : [];

  const corpus = [
    ...(chatState.timeline?.anchors || []),
    ...hidden.map(h => ({ ...h, source: 'hidden_archive', type: 'milestone' })),
  ];

  const recall = buildAutoRecallContext(recentText, corpus, {
    tokenBudget: settings.memory.recallTokenBudget,
    topK: settings.memory.recallTopK,
    includeHidden: settings.memory.includeHiddenArchive,
  });

  injector.setModulePrompt('timeline_recall', recall.text, {
    enabled: Boolean(recall.text),
    depth: 2,
    label: 'Timeline Zero-Cost Recall',
  });
}

async function handleAssistantMessage(messageIndex) {
  const ctx = getContext();
  const chat = ctx?.chat;
  if (!Array.isArray(chat)) return;

  const idx = typeof messageIndex === 'number' ? messageIndex : chat.length - 1;
  const msg = chat[idx];
  if (!msg || msg.is_user || !msg.mes) return;

  const settings = storage.getGlobalSettings();
  const extracted = extractPiggybackBlock(msg.mes);
  if (!extracted.found) return;

  const chatId = getCurrentChatId();
  const swipeId = msg.swipe_id || 0;

  if (extracted.parseOk && extracted.parsed) {
    await applyPiggybackPayload({
      chatId,
      messageId: idx,
      swipeId,
      payload: extracted.parsed,
    });
  }

  // Cleanly strip <sillycore_sync> from stored message so it doesn't waste future input tokens
  if (settings.piggyback?.stripFromChat) {
    msg.mes = extracted.cleanMessage;
    if (Array.isArray(msg.swipes) && typeof msg.swipes[swipeId] === 'string') {
      msg.swipes[swipeId] = extracted.cleanMessage;
    }
    if (typeof ctx.saveChat === 'function') {
      ctx.saveChat();
    }
  }

  await syncAutoMemoryRecall();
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
  item.addEventListener('click', () => _panel?.open());
  extensionsMenu.appendChild(item);
}

function initSillyCore() {
  const ctx = getContext();
  if (!ctx) return;

  storage.loadGlobalSettings();
  _panel = new SillyCorePanel({ getCurrentChatId });

  mountMenuButton();
  syncPiggybackPrompt();
  syncAutoMemoryRecall();

  eventBus.on('module:toggled', () => {
    syncPiggybackPrompt();
    syncAutoMemoryRecall();
  });

  const { eventSource, event_types } = ctx;
  if (eventSource && event_types) {
    if (event_types.CHAT_CHANGED) {
      eventSource.on(event_types.CHAT_CHANGED, async () => {
        const chatId = getCurrentChatId();
        eventBus.emit('chat:changed', { chatId });
        syncPiggybackPrompt();
        await syncAutoMemoryRecall();
      });
    }
    if (event_types.MESSAGE_RECEIVED) {
      eventSource.on(event_types.MESSAGE_RECEIVED, (msgId) => {
        handleAssistantMessage(msgId).catch(err => console.error('[SillyCore]', err));
      });
    }
    if (event_types.GENERATION_STARTED) {
      eventSource.on(event_types.GENERATION_STARTED, () => {
        syncPiggybackPrompt();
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

// Standard SillyTavern jQuery bootstrap
if (typeof window !== 'undefined' && typeof window.jQuery === 'function') {
  window.jQuery(() => {
    initSillyCore();
  });
}
