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
    sfx: {
      enabled: false, // Off by default — Optional Tactile SFX
      volume: 0.35,
    },
    // Dual SillyCore Lanes config (Phase 5.3 — Scanner Lane & Studio Lane)
    api: {
      laneMode: 'profile', // legacy fallback: 'profile' | 'custom' | 'native'
      bgProfileId: '',
      bgApiUrl: '',
      bgApiKey: '',
      bgModel: '',
      maxTokens: 4096, // User-configurable global ceiling up to 32768
      contextTokenBudget: 6000, // Shared Canon/Context budget (1500-32000)
      temperature: 0.4,
      lanes: {
        scanner: {
          laneMode: 'profile', // 'profile' | 'custom' | 'native'
          profileId: '',
          apiUrl: '',
          apiKey: '',
          model: '',
          maxTokens: 2048,
          temperature: 0.25,
        },
        studio: {
          sameAsScanner: true,
          laneMode: 'profile', // 'profile' | 'custom' | 'native'
          profileId: '',
          apiUrl: '',
          apiKey: '',
          model: '',
          maxTokens: 4096,
          temperature: 0.65,
        },
      },
      laneOverrides: {}, // Per-module lane override: '' (default) | 'scanner' | 'studio' | 'native'
    },
    // Unified Auto-Scan Scheduler (Phase 5.3 → 5.5 — runs sequentially; Prose runs locally at 0 API cost)
    autoScan: {
      enabled: true,
      debounceMs: 1200,
      tasks: {
        relations: { enabled: false, everyN: 3, lastRunAt: 0, lastStatus: '', lastMessage: '' },
        relations_web: { enabled: false, everyN: 5, lastRunAt: 0, lastStatus: '', lastMessage: '' },
        world: { enabled: false, everyN: 3, lastRunAt: 0, lastStatus: '', lastMessage: '' },
        timeline: { enabled: false, everyN: 4, lastRunAt: 0, lastStatus: '', lastMessage: '' },
        prose: { enabled: false, everyN: 3, lastRunAt: 0, lastStatus: '', lastMessage: '' },
      },
    },
    lorebook: {
      enabled: true,
      targetWorldName: '', // '' or '__active__' uses Character/Chat active Lorebook
      readTokenBudget: 1800, // 300-12000
      filterMode: 'auto', // 'auto' | 'selective'
      selectedBooks: [], // Active book whitelist when filterMode === 'selective'
      priorityBooks: [], // High-priority books (boosted & protected from early trim)
      excludedBooks: [], // Explicitly muted books even in 'auto' mode
      readByModule: {
        phone: true,
        replyStudio: true,
        director: true,
        npcForge: true,
        world: true,
        relations: true,
        timeline: true,
      },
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
    replyStudio: {
      count: 4,
      tokens: 150,
      perspective: 'first',
      customStyles: '',
      scanDepth: 6,
      voiceSamples: 5,
    },
    director: {
      mode: 'inject', // 'event' | 'general' | 'inject' | 'custom' | 'plot_push'
      pov: 'user', // 'user' | 'char' | 'god'
      timeskip: true,
      scanDepth: 15,
      count: 4,
      maxTokens: 4096,
      length: 'medium', // 'short' | 'medium' | 'long' | 'epic' | 'custom'
      lengthCustom: '',
      customText: '',
      includeTimelineHooks: true,
      pacing: 'rising', // 'calm' | 'rising' | 'tense' | 'climax' | 'cooldown'
      autoPacingHint: true,
      selectedHookIds: [],
    },
    enhance: {
      presetId: 'slow_burn', // 'none' | 'slow_burn' | 'high_drama' | 'mystery' | 'action' | 'slice_of_life'
      focusTargets: ['emotion', 'sensory'],
      supportsCoT: false,
      thinkDepth: 'normal', // 'light' | 'normal' | 'deep' | 'extreme'
      autoClear: false,
      customNote: '',
      presetName: '',
      presetModules: [],
    },
    npcForge: {
      count: 2,
      scanDepth: 12,
      spawnStyle: 'ai', // 'ai' | 'custom'
      spawnText: '',
      loreTarget: '', // '' | '__active__' | bookName
    },
    relations: {
      scanDepth: 6,
      maxDelta: 120,
      focusChar: '',
    },
    world: {
      scanDepth: 10,
    },
    prose: {
      scanDepth: 8,
      topNCap: 6,
      autoScanEnabled: true,
      autoScanFreq: 3,
      autoApplyEnabled: false,
      autoApplyThreshold: 3,
      coolingTurns: 5,
      bannedPermanent: [
        { phrase: 'ขบกรามแน่น', alt: 'แสดงความตึงผ่านจังหวะหยุดนิ่งหรือน้ำเสียงแทน' },
        { phrase: 'ลมหายใจอุ่นร้อน', alt: 'บรรยายระยะใกล้หรือบรรยากาศรอบตัวแทน' },
      ],
      coolingPool: [],
      whitelist: [],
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
    directorHistory: [],
    world: {
      liveScene: {
        location: '',
        weather: '',
        outfits: {},
        statuses: {},
      },
      autoPlaceMode: 'auto',
      lockedNpcPositions: [],
      knowledgeBase: [],
    },
    relations: {
      npcs: {},
      links: [],
      webPositions: {},
      history: [],
    },
    phone: {
      ownerName: 'คุณ',
      rooms: [],
      searchHistory: [],
      feed: [],
      shopCatalog: [],
      orders: [],
      bank: {
        accountName: 'บัญชีหลัก',
        currency: '฿',
        balance: 5000,
        cardLast4: '4092',
        transactions: [],
      },
      calendar: [],
      config: {
        smartUnreadInjection: true,
        injectUnreadChats: true,
        injectUpcomingCalendar: true,
        injectRecentFeed: true,
        injectRecentShopBank: true,
        tokenBudget: 320,
        aiMaxTokens: 4096,
        contextTokenBudget: 6000,
        scanDepth: 8,
        useDesc: true,
        useLorebook: true,
        autoSyncBagOnBuy: true,
        autoSyncTimelineOnEvent: true,
      },
    },
    prose: {
      bannedPermanent: [],
      hotPhrases: [],
    },
    autoScanCursor: {
      relations: 0,
      relations_web: 0,
      world: 0,
      timeline: 0,
      prose: 0,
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
      sfx: { ...defaults.sfx, ...(saved?.sfx || {}) },
      api: {
        ...defaults.api,
        ...(saved?.api || {}),
        lanes: {
          scanner: {
            ...defaults.api.lanes.scanner,
            ...(saved?.api?.lanes?.scanner || {}),
          },
          studio: {
            ...defaults.api.lanes.studio,
            ...(saved?.api?.lanes?.studio || {}),
          },
        },
        laneOverrides: {
          ...defaults.api.laneOverrides,
          ...(saved?.api?.laneOverrides || {}),
        },
      },
      autoScan: {
        ...defaults.autoScan,
        ...(saved?.autoScan || {}),
        tasks: {
          relations: { ...defaults.autoScan.tasks.relations, ...(saved?.autoScan?.tasks?.relations || {}) },
          relations_web: { ...defaults.autoScan.tasks.relations_web, ...(saved?.autoScan?.tasks?.relations_web || {}) },
          world: { ...defaults.autoScan.tasks.world, ...(saved?.autoScan?.tasks?.world || {}) },
          timeline: { ...defaults.autoScan.tasks.timeline, ...(saved?.autoScan?.tasks?.timeline || {}) },
          prose: { ...defaults.autoScan.tasks.prose, ...(saved?.autoScan?.tasks?.prose || {}) },
        },
      },
      lorebook: {
        ...defaults.lorebook,
        ...(saved?.lorebook || {}),
        selectedBooks: Array.isArray(saved?.lorebook?.selectedBooks) ? saved.lorebook.selectedBooks : defaults.lorebook.selectedBooks,
        priorityBooks: Array.isArray(saved?.lorebook?.priorityBooks) ? saved.lorebook.priorityBooks : defaults.lorebook.priorityBooks,
        excludedBooks: Array.isArray(saved?.lorebook?.excludedBooks) ? saved.lorebook.excludedBooks : defaults.lorebook.excludedBooks,
        readByModule: {
          ...defaults.lorebook.readByModule,
          ...(saved?.lorebook?.readByModule || {}),
        },
      },
      piggyback: { ...defaults.piggyback, ...(saved?.piggyback || {}) },
      memory: { ...defaults.memory, ...(saved?.memory || {}) },
      replyStudio: { ...defaults.replyStudio, ...(saved?.replyStudio || {}) },
      director: { ...defaults.director, ...(saved?.director || {}) },
      enhance: { ...defaults.enhance, ...(saved?.enhance || {}) },
      npcForge: { ...defaults.npcForge, ...(saved?.npcForge || {}) },
      relations: { ...defaults.relations, ...(saved?.relations || {}) },
      world: { ...defaults.world, ...(saved?.world || {}) },
      prose: { ...defaults.prose, ...(saved?.prose || {}) },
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
      if (settings.api.lanes?.scanner) settings.api.lanes.scanner.apiKey = '';
      if (settings.api.lanes?.studio) settings.api.lanes.studio.apiKey = '';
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
          // Preserve local keys if imported file stripped them
          bgApiKey: bundle.settings.api?.bgApiKey || current.api.bgApiKey,
          lanes: {
            scanner: {
              ...(current.api?.lanes?.scanner || {}),
              ...(bundle.settings.api?.lanes?.scanner || {}),
              apiKey: bundle.settings.api?.lanes?.scanner?.apiKey || current.api?.lanes?.scanner?.apiKey || '',
            },
            studio: {
              ...(current.api?.lanes?.studio || {}),
              ...(bundle.settings.api?.lanes?.studio || {}),
              apiKey: bundle.settings.api?.lanes?.studio?.apiKey || current.api?.lanes?.studio?.apiKey || '',
            },
          },
        },
        autoScan: {
          ...(current.autoScan || {}),
          ...(bundle.settings.autoScan || {}),
          tasks: {
            ...(current.autoScan?.tasks || {}),
            ...(bundle.settings.autoScan?.tasks || {}),
          },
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
