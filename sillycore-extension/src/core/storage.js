/**
 * SillyCore — 3-Mode Performance-First Storage Adapter
 *
 * Modes:
 *  - 'indexeddb'   (Default — fastest, zero settings.json bloat, async per-record writes)
 *  - 'hybrid'      (IndexedDB primary + lightweight pointer/summary synced to ST chatMetadata)
 *  - 'server_file' (IndexedDB local cache + ST server file upload/download for PC <-> Mobile sync)
 */

import { APP_VERSION } from './changelog.js';
import { buildDefaultModuleStates } from './modulesRegistry.js';
import { eventBus } from './eventBus.js';

export const EXTENSION_KEY = 'sillycore';
const DB_NAME = 'SillyCoreDB_v1';
const DB_VERSION = 1;
const LOCAL_SETTINGS_FALLBACK_KEY = 'sillycore_global_settings_v1';

export const STORAGE_MODES = {
  indexeddb: {
    id: 'indexeddb',
    label: 'IndexedDB ล้วน (แนะนำ — ลื่นสุด)',
    description: 'เก็บข้อมูล RP แยกตามแชทแบบ Async ไม่ทำให้ settings.json หรือไฟล์แชท ST หน่วง ย้ายเครื่องผ่าน Export/Import JSON',
  },
  hybrid: {
    id: 'hybrid',
    label: 'ลูกผสม (IndexedDB + Light Chat Metadata)',
    description: 'เก็บข้อมูลเต็มใน IndexedDB และซิงก์เฉพาะข้อมูลสรุปน้ำหนักเบา (<1 KB) ลง chatMetadata ของแชท',
  },
  server_file: {
    id: 'server_file',
    label: 'ST Server File Sync (ซิงก์ข้าม PC / มือถือ)',
    description: 'ใช้ IndexedDB เป็นแคชและซิงก์ไฟล์ JSON แยกต่อแชทไว้บนเซิร์ฟเวอร์ ST โดยไม่ทำให้ไฟล์แชทหลักบวม',
  },
};

export function createDefaultGlobalSettings() {
  return {
    schemaVersion: 1,
    lastSeenVersion: '',
    theme: 'slate',
    language: 'th',
    storageMode: 'indexeddb',
    showQuickBar: true,
    // Dual-Lane & Piggyback config
    api: {
      laneMode: 'profile', // 'profile' | 'custom' | 'native'
      bgProfileId: '',
      bgApiUrl: '',
      bgApiKey: '',
      bgModel: '',
      maxTokens: 1200,
      temperature: 0.4,
    },
    piggyback: {
      stripFromChat: true,
      hideDuringStream: true,
      keepSwipeSnapshots: true,
      maxOutputHintTokens: 320,
    },
    memory: {
      autoRecallEnabled: true,
      recallTokenBudget: 480,
      recallTopK: 6,
      includeHiddenArchive: true,
    },
    enhance: {
      presetId: 'slow_burn',
      supportsCoT: false,
      thinkDepth: 'normal',
      customNote: '',
    },
    modules: buildDefaultModuleStates(),
  };
}

export function createDefaultChatState(chatId = 'default') {
  return {
    chatId,
    updatedAt: Date.now(),
    storyClock: {
      date: '',
      time: '',
      dayCount: 1,
      location: '',
    },
    timeline: {
      turns: [],
      arcs: [],
      anchors: [],
      hiddenRanges: [],
    },
    directorBeats: [],
    world: {
      liveScene: {
        location: '',
        weather: '',
        outfits: {},
        statuses: {},
      },
      knowledgeBase: [],
    },
    relations: {
      npcs: {},
      history: [],
    },
    phone: {
      rooms: [],
      feed: [],
      shopping: [],
      notes: [],
      bank: [],
      calendar: [],
    },
    prose: {
      bannedPermanent: [],
      hotPhrases: [],
    },
  };
}

function getSTContextSafe() {
  try {
    if (typeof window !== 'undefined' && window.SillyTavern?.getContext) {
      return window.SillyTavern.getContext();
    }
  } catch {
    // Running in standalone workbench sandbox
  }
  return null;
}

class SillyCoreStorageAdapter {
  constructor() {
    this._dbPromise = null;
    this._memFallback = new Map();
    this._globalSettings = null;
  }

  _hasIndexedDB() {
    return typeof indexedDB !== 'undefined';
  }

  async _openDB() {
    if (!this._hasIndexedDB()) return null;
    if (this._dbPromise) return this._dbPromise;

    this._dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('chats')) {
          db.createObjectStore('chats', { keyPath: 'chatId' });
        }
        if (!db.objectStoreNames.contains('memoryArchive')) {
          const store = db.createObjectStore('memoryArchive', { keyPath: 'key' });
          store.createIndex('byChat', 'chatId', { unique: false });
        }
        if (!db.objectStoreNames.contains('snapshots')) {
          const store = db.createObjectStore('snapshots', { keyPath: 'key' });
          store.createIndex('byChat', 'chatId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    }).catch((err) => {
      console.warn('[SillyCore Storage] IndexedDB unavailable, falling back to memory map:', err);
      this._dbPromise = null;
      return null;
    });

    return this._dbPromise;
  }

  async _idbGet(storeName, key) {
    const db = await this._openDB();
    if (!db) return this._memFallback.get(`${storeName}:${key}`) ?? null;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  async _idbPut(storeName, value) {
    const db = await this._openDB();
    const key = value.chatId || value.key;
    if (!db) {
      this._memFallback.set(`${storeName}:${key}`, structuredClone(value));
      return true;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const req = tx.objectStore(storeName).put(value);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async _idbGetAllByChat(storeName, chatId) {
    const db = await this._openDB();
    if (!db) {
      const out = [];
      for (const [k, v] of this._memFallback.entries()) {
        if (k.startsWith(`${storeName}:`) && v?.chatId === chatId) out.push(v);
      }
      return out;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const index = tx.objectStore(storeName).index('byChat');
      const req = index.getAll(chatId);
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  /**
   * Load lightweight Global Settings from ST extensionSettings (or localStorage in preview).
   */
  loadGlobalSettings() {
    const defaults = createDefaultGlobalSettings();
    const ctx = getSTContextSafe();

    let saved = null;
    if (ctx?.extensionSettings) {
      saved = ctx.extensionSettings[EXTENSION_KEY] || null;
    } else if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(LOCAL_SETTINGS_FALLBACK_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch {
        saved = null;
      }
    }

    const merged = {
      ...defaults,
      ...(saved || {}),
      api: { ...defaults.api, ...(saved?.api || {}) },
      piggyback: { ...defaults.piggyback, ...(saved?.piggyback || {}) },
      memory: { ...defaults.memory, ...(saved?.memory || {}) },
      enhance: { ...defaults.enhance, ...(saved?.enhance || {}) },
      modules: { ...defaults.modules, ...(saved?.modules || {}) },
    };

    this._globalSettings = merged;
    if (ctx?.extensionSettings) {
      ctx.extensionSettings[EXTENSION_KEY] = merged;
    }
    return merged;
  }

  getGlobalSettings() {
    if (!this._globalSettings) return this.loadGlobalSettings();
    return this._globalSettings;
  }

  /**
   * @param {Record<string, any> | null} [partial]
   */
  saveGlobalSettings(partial = null) {
    const current = this.getGlobalSettings();
    const next = partial ? { ...current, ...partial } : current;
    this._globalSettings = next;

    const ctx = getSTContextSafe();
    if (ctx?.extensionSettings) {
      ctx.extensionSettings[EXTENSION_KEY] = next;
      if (typeof ctx.saveSettingsDebounced === 'function') {
        ctx.saveSettingsDebounced();
      }
    } else if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(LOCAL_SETTINGS_FALLBACK_KEY, JSON.stringify(next));
      } catch (err) {
        console.warn('[SillyCore Storage] localStorage save failed:', err);
      }
    }
    return next;
  }

  setStorageMode(mode) {
    if (!STORAGE_MODES[mode]) return;
    this.saveGlobalSettings({ storageMode: mode });
    eventBus.emit('storage:modeChanged', { mode });
  }

  markVersionSeen(version = APP_VERSION) {
    return this.saveGlobalSettings({ lastSeenVersion: version });
  }

  /**
   * Load chat-scoped heavy RP state from IndexedDB (or server_file cache).
   */
  async loadChatState(chatId = 'default') {
    const safeId = String(chatId || 'default');
    const existing = await this._idbGet('chats', safeId);
    if (existing) return existing;

    // Optional server_file fetch when running inside SillyTavern
    const settings = this.getGlobalSettings();
    if (settings.storageMode === 'server_file') {
      const remote = await this._tryLoadServerFile(safeId);
      if (remote) {
        await this._idbPut('chats', remote);
        return remote;
      }
    }

    return createDefaultChatState(safeId);
  }

  async saveChatState(chatId, state) {
    const safeId = String(chatId || 'default');
    const record = {
      ...state,
      chatId: safeId,
      updatedAt: Date.now(),
    };

    await this._idbPut('chats', record);

    const settings = this.getGlobalSettings();

    // Hybrid mode: sync only a tiny (<500 byte) pointer/summary to ST chatMetadata
    if (settings.storageMode === 'hybrid') {
      const ctx = getSTContextSafe();
      if (ctx?.chatMetadata) {
        ctx.chatMetadata.sillycore_light = {
          chatId: safeId,
          updatedAt: record.updatedAt,
          storyClock: record.storyClock,
          anchorCount: record.timeline?.anchors?.length || 0,
          turnCount: record.timeline?.turns?.length || 0,
        };
        if (typeof ctx.saveMetadata === 'function') {
          ctx.saveMetadata();
        }
      }
    }

    // Server File mode: non-blocking upload to ST user files endpoint
    if (settings.storageMode === 'server_file') {
      this._trySaveServerFile(safeId, record).catch(() => {});
    }

    return record;
  }

  /**
   * Store hidden raw chat messages so Thai BM25 Recall can search them even after /hide!
   */
  async archiveHiddenMessage(chatId, msg) {
    const safeId = String(chatId || 'default');
    const record = {
      key: `${safeId}::msg::${msg.messageId}`,
      chatId: safeId,
      messageId: msg.messageId,
      speaker: msg.speaker || '',
      text: msg.text || '',
      storyDate: msg.storyDate || '',
      archivedAt: Date.now(),
    };
    await this._idbPut('memoryArchive', record);
    return record;
  }

  async getHiddenArchive(chatId) {
    return this._idbGetAllByChat('memoryArchive', String(chatId || 'default'));
  }

  /**
   * Swipe-Aware State Snapshots: binds state to (chatId, messageId, swipeId)
   */
  async saveSwipeSnapshot(chatId, messageId, swipeId, snapshotData) {
    const safeId = String(chatId || 'default');
    const record = {
      key: `${safeId}::${messageId}::${swipeId}`,
      chatId: safeId,
      messageId,
      swipeId,
      snapshotData,
      savedAt: Date.now(),
    };
    await this._idbPut('snapshots', record);
    return record;
  }

  async loadSwipeSnapshot(chatId, messageId, swipeId) {
    const safeId = String(chatId || 'default');
    const rec = await this._idbGet('snapshots', `${safeId}::${messageId}::${swipeId}`);
    return rec?.snapshotData ?? null;
  }

  /**
   * Chat Branching Support: clone memory & state from source chat into a new branch chat
   */
  async cloneChatData(fromChatId, toChatId) {
    const source = await this.loadChatState(fromChatId);
    const cloned = structuredClone(source);
    cloned.chatId = String(toChatId);
    cloned.updatedAt = Date.now();
    await this.saveChatState(toChatId, cloned);

    const archived = await this.getHiddenArchive(fromChatId);
    for (const item of archived) {
      await this.archiveHiddenMessage(toChatId, item);
    }
    return cloned;
  }

  /**
   * Export clean portable JSON bundle (never includes API keys unless explicitly requested)
   */
  async exportBundle(chatId, { includeApiKey = false } = {}) {
    const settings = structuredClone(this.getGlobalSettings());
    if (!includeApiKey && settings.api) {
      settings.api.bgApiKey = '';
    }
    const chatState = await this.loadChatState(chatId);
    const hiddenArchive = await this.getHiddenArchive(chatId);
    return {
      format: 'sillycore-native-v1',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      settings,
      chatState,
      hiddenArchive,
    };
  }

  async importBundle(bundle, targetChatId = null) {
    if (!bundle || bundle.format !== 'sillycore-native-v1') {
      throw new Error('ไฟล์นี้ไม่ใช่รูปแบบสำรองข้อมูล SillyCore Native v1');
    }
    if (bundle.settings) {
      const current = this.getGlobalSettings();
      const merged = {
        ...current,
        ...bundle.settings,
        api: {
          ...current.api,
          ...(bundle.settings.api || {}),
          // Preserve local key if imported file stripped it
          bgApiKey: bundle.settings.api?.bgApiKey || current.api.bgApiKey,
        },
      };
      this.saveGlobalSettings(merged);
    }
    if (bundle.chatState) {
      const cid = targetChatId || bundle.chatState.chatId || 'default';
      await this.saveChatState(cid, bundle.chatState);
      if (Array.isArray(bundle.hiddenArchive)) {
        for (const item of bundle.hiddenArchive) {
          await this.archiveHiddenMessage(cid, item);
        }
      }
    }
    return true;
  }

  async _trySaveServerFile(chatId, record) {
    const ctx = getSTContextSafe();
    if (!ctx || typeof fetch !== 'function') return;
    const safeName = `sillycore_${chatId.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
    const headers = typeof ctx.getRequestHeaders === 'function' ? ctx.getRequestHeaders() : { 'Content-Type': 'application/json' };
    const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(record))));
    await fetch('/api/files/upload', {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: safeName, data: encoded }),
    });
  }

  async _tryLoadServerFile(chatId) {
    const ctx = getSTContextSafe();
    if (!ctx || typeof fetch !== 'function') return null;
    try {
      const safeName = `sillycore_${chatId.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`;
      const res = await fetch(`/user/files/${encodeURIComponent(safeName)}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }
}

export const storage = new SillyCoreStorageAdapter();
