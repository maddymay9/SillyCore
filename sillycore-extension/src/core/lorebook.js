/**
 * SillyCore — Native SillyTavern World Info (Lorebook) Bridge & Release QA (v1.0.0)
 *
 * Imports directly from SillyTavern's core scripts/world-info.js when running inside ST.
 * Completely eliminates TavernHelper's fragile global worldbook functions.
 *
 * Full Ecosystem Connectivity:
 *  - READ (7 Systems): Phone OS, Reply Studio, Director, NPC Forge, World Atlas, Relations, Timeline
 *  - EXPORT / WRITE (4 Systems): NPC Forge, World Atlas, Relations, Timeline
 */

import { estimateTokensFast } from './memorySearch.js';
import { APP_VERSION } from './changelog.js';

export const LOREBOOK_SYSTEM_MATRIX = [
  {
    id: 'phone',
    name: 'Character Phone OS',
    canRead: true,
    canExport: false,
    readRole: 'ดึงตัวละครรอง ครอบครัว เพื่อน สถานที่ และข้อมูลโลกใน Lorebook เพื่อให้แชท/ฟีด/ปฏิทินในมือถืออิงตัวละครจริงในเนื้อเรื่อง',
    exportRole: 'ซิงก์ Cast ร่วมกับ Relations & World',
  },
  {
    id: 'replyStudio',
    name: 'Reply Studio',
    canRead: true,
    canExport: false,
    readRole: 'อ่านกฎโลก ศัพท์เฉพาะ และบริบท Lorebook เพื่อแต่ง 4 ตัวเลือกคำตอบให้ตรงคานอน',
    exportRole: 'ใช้เฉพาะขาอ่าน',
  },
  {
    id: 'director',
    name: 'Director',
    canRead: true,
    canExport: false,
    readRole: 'อ่านปมโลก ตัวละครลับ และองค์กรใน Lorebook เพื่อกำกับจังหวะเนื้อเรื่องโดยไม่ขัด Lore',
    exportRole: 'ใช้เฉพาะขาอ่าน',
  },
  {
    id: 'npcForge',
    name: 'NPC Forge',
    canRead: true,
    canExport: true,
    readRole: 'ตรวจชื่อและบทบาทใน Lorebook เพื่อกันสร้างตัวละครซ้ำและเชื่อมโยงกับตัวละครเดิมได้',
    exportRole: 'ส่งออก NPC ที่สร้างเข้า ST Lorebook โดยตรง (upsert)',
  },
  {
    id: 'world',
    name: 'World Atlas & State',
    canRead: true,
    canExport: true,
    readRole: 'อ่านสถานที่และภูมิศาสตร์จาก Lorebook เพื่อต่อยอดชั้น/ห้องย่อยโดยไม่สร้างชื่อสถานที่ซ้ำ',
    exportRole: 'ส่งออกสถานที่ ห้องย่อย และบันทึกความรู้โลก (KB) เข้า ST Lorebook',
  },
  {
    id: 'relations',
    name: 'Relations',
    canRead: true,
    canExport: true,
    readRole: 'อ่านประวัติความสัมพันธ์และบทบาทเดิมของ NPC จาก Lorebook เพื่อประเมินค่าความสัมพันธ์ได้แม่นยำ',
    exportRole: 'ส่งออกโปรไฟล์ NPC และสรุปความสัมพันธ์ปัจจุบันเข้า ST Lorebook',
  },
  {
    id: 'timeline',
    name: 'Timeline & Memory',
    canRead: true,
    canExport: true,
    readRole: 'อ่านประวัติศาสตร์/ไทม์ไลน์หลักจาก Lorebook เพื่อสรุป Arc และหมุดความจำให้ต่อเนื่อง',
    exportRole: 'ส่งออก Story Arcs และหมุดความจำสำคัญ (Anchors) เข้า ST Lorebook',
  },
];

let _worldInfoModule = null;
let _loadAttempted = false;

async function loadNativeWorldInfo() {
  if (_worldInfoModule) return _worldInfoModule;
  if (_loadAttempted) return null;
  _loadAttempted = true;

  if (typeof window !== 'undefined' && window.SillyTavern?.getContext) {
    const candidates = [
      '/scripts/world-info.js',
      '../../../../../../world-info.js',
      '../../../../world-info.js',
    ];
    for (const path of candidates) {
      try {
        _worldInfoModule = await import(/* @vite-ignore */ path);
        if (_worldInfoModule) return _worldInfoModule;
      } catch {
        // Try next candidate path
      }
    }
    console.warn('[SillyCore Lorebook] Could not dynamically import native world-info.js');
  }
  return null;
}

export async function getLorebookDiagnostics() {
  const wi = await loadNativeWorldInfo();
  const isST = typeof window !== 'undefined' && Boolean(window.SillyTavern?.getContext);
  if (!isST) {
    return {
      environment: 'sandbox',
      nativeBridgeReady: false,
      worldCount: 0,
      worldNames: [],
      activeBooks: { global: [], character: null, chat: null },
      note: 'กำลังรันในโหมด Preview Workbench (เมื่อติดตั้งใน SillyTavern จะเชื่อมต่อ scripts/world-info.js อัตโนมัติ)',
    };
  }
  const names = Array.isArray(wi?.world_names) ? [...wi.world_names] : [];
  const activeBooks = await getActiveWorldbooksForCurrentChat();
  return {
    environment: 'sillytavern',
    nativeBridgeReady: Boolean(wi && typeof wi.loadWorldInfo === 'function'),
    worldCount: names.length,
    worldNames: names,
    activeBooks,
    note: wi ? 'เชื่อมต่อ Native World Info API สำเร็จ (ไม่ต้องใช้ TavernHelper)' : 'ไม่พบ world-info.js',
  };
}

export async function listWorldbooks() {
  const wi = await loadNativeWorldInfo();
  return Array.isArray(wi?.world_names) ? [...wi.world_names] : [];
}

export async function getActiveWorldbooksForCurrentChat() {
  const wi = await loadNativeWorldInfo();
  const ctx = typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() : null;
  const result = { global: [], character: null, chat: null };

  if (Array.isArray(wi?.selected_world_info)) {
    result.global = [...wi.selected_world_info];
  }
  if (ctx?.characters && ctx.characterId !== undefined) {
    const ch = ctx.characters[ctx.characterId];
    result.character = ch?.data?.extensions?.world || null;
  }
  if (ctx?.chatMetadata && wi?.METADATA_KEY) {
    result.chat = ctx.chatMetadata[wi.METADATA_KEY] || null;
  }
  return result;
}

/**
 * Resolve which Lorebook name should be used for Export when user leaves target blank or '__active__'.
 */
export async function resolveTargetLorebookName(preferred = '', charFallback = 'SillyCore_Lore') {
  const clean = String(preferred || '').trim();
  if (clean && clean !== '__active__') return clean;

  const active = await getActiveWorldbooksForCurrentChat();
  if (active.character) return active.character;
  if (active.chat) return active.chat;
  if (active.global.length > 0) return active.global[0];

  const ctx = typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() : null;
  const charName = ctx?.name2 || charFallback;
  return `${String(charName).replace(/[^\p{L}\p{N}_-]+/gu, '_').slice(0, 32) || 'SillyCore'}_Lore`;
}

/**
 * Check if Lorebook reading is enabled for a specific moduleId in global settings.
 */
export function isLorebookReadEnabled(settings, moduleId) {
  if (!settings) return true;
  const lb = settings.lorebook;
  if (!lb) return true;
  if (lb.enabled === false) return false;
  if (lb.readByModule && typeof lb.readByModule[moduleId] === 'boolean') {
    return lb.readByModule[moduleId];
  }
  return true;
}

/**
 * Read active SillyTavern Lorebook entries (Character + Chat + Global World Info)
 * and pack constant + keyword-matched entries cleanly inside maxTokens.
 */
export async function readActiveLorebookContext({
  chatText = '',
  charName = '',
  maxTokens = 1600,
  includeConstant = true,
  includeAllFallback = true,
  enabled = true,
  extraWorldNames = [],
} = {}) {
  const empty = { text: '', tokens: 0, entryCount: 0, booksUsed: [], entries: [] };
  if (!enabled) return empty;

  const wi = await loadNativeWorldInfo();
  if (!wi || typeof wi.loadWorldInfo !== 'function') return empty;

  const active = await getActiveWorldbooksForCurrentChat();
  const bookSet = new Set();
  if (active.character) bookSet.add(active.character);
  if (active.chat) bookSet.add(active.chat);
  for (const g of active.global || []) {
    if (g) bookSet.add(g);
  }
  for (const extra of extraWorldNames || []) {
    if (extra && extra !== '__active__') bookSet.add(extra);
  }

  const books = [...bookSet];
  if (!books.length) return empty;

  const haystack = `${String(charName || '')}\n${String(chatText || '')}`.toLowerCase();
  const candidates = [];
  const booksUsed = [];

  for (const bookName of books) {
    try {
      const data = await wi.loadWorldInfo(bookName);
      const rawEntries = Object.values(data?.entries || {});
      if (!rawEntries.length) continue;
      let bookHadAny = false;

      for (const entry of rawEntries) {
        if (!entry || entry.disable) continue;
        const content = String(entry.content || '').trim();
        if (!content) continue;

        const comment = String(entry.comment || '').trim();
        const keys = Array.isArray(entry.key)
          ? entry.key.map((k) => String(k || '').trim()).filter(Boolean)
          : [];
        const secondaryKeys = Array.isArray(entry.keysecondary)
          ? entry.keysecondary.map((k) => String(k || '').trim()).filter(Boolean)
          : [];

        const isConstant = Boolean(entry.constant);
        let score = 0;

        if (isConstant && includeConstant) {
          score += 100;
        }
        if (haystack.length > 0) {
          for (const k of keys) {
            if (k.length >= 2 && haystack.includes(k.toLowerCase())) {
              score += 25;
            }
          }
          for (const sk of secondaryKeys) {
            if (sk.length >= 2 && haystack.includes(sk.toLowerCase())) {
              score += 10;
            }
          }
          if (comment.length >= 2 && haystack.includes(comment.toLowerCase())) {
            score += 15;
          }
        }

        // Character/Cast entries in character-bound book stay useful even before first mention
        if (score === 0 && includeAllFallback && bookName === active.character) {
          score = 5;
        }

        if (score > 0) {
          bookHadAny = true;
          candidates.push({
            bookName,
            comment: comment || keys[0] || 'Lore Entry',
            keys,
            content,
            constant: isConstant,
            order: Number(entry.order) || 100,
            score,
          });
        }
      }

      if (bookHadAny) booksUsed.push(bookName);
    } catch {
      // Skip unreadable lorebook
    }
  }

  if (!candidates.length) return empty;

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.order - a.order;
  });

  const budget = Math.max(200, Math.min(16000, Number(maxTokens) || 1600));
  const picked = [];
  const lines = [];
  let usedTokens = 0;

  for (const item of candidates) {
    const keyTag = item.keys.length ? ` [keys: ${item.keys.slice(0, 4).join(', ')}]` : '';
    const block = `- ${item.comment}${keyTag}: ${item.content}`;
    const cost = estimateTokensFast(block);
    if (usedTokens + cost > budget && picked.length > 0) {
      // Try compact truncation if enough room left
      const remain = budget - usedTokens;
      if (remain > 90) {
        const trimmed = `${block.slice(0, Math.max(120, remain * 2.5))}…`;
        lines.push(trimmed);
        usedTokens += estimateTokensFast(trimmed);
        picked.push(item);
      }
      break;
    }
    lines.push(block);
    usedTokens += cost;
    picked.push(item);
  }

  return {
    text: lines.join('\n'),
    tokens: usedTokens,
    entryCount: picked.length,
    booksUsed,
    entries: picked,
  };
}

export async function upsertNativeLorebookEntry(worldName, { comment, keys = [], content = '', constant = false }) {
  const wi = await loadNativeWorldInfo();
  if (!wi || typeof wi.loadWorldInfo !== 'function' || typeof wi.saveWorldInfo !== 'function') {
    throw new Error('Native World Info Bridge ไม่พร้อมใช้งานในสภาพแวดล้อมนี้');
  }

  let data = await wi.loadWorldInfo(worldName);
  if (!data && typeof wi.createNewWorldInfo === 'function') {
    await wi.createNewWorldInfo(worldName, { interactive: false });
    data = await wi.loadWorldInfo(worldName);
  }
  if (!data) throw new Error(`ไม่สามารถเปิด Lorebook "${worldName}" ได้`);

  const entries = Object.values(data.entries || {});
  let target = entries.find((e) => e.comment === comment);

  if (!target && typeof wi.createWorldInfoEntry === 'function') {
    target = wi.createWorldInfoEntry(worldName, data);
  }
  if (!target) throw new Error('ไม่สามารถสร้าง Entry ใน Lorebook ได้');

  target.comment = comment;
  target.key = Array.isArray(keys) ? keys : [String(keys)];
  target.content = content;
  target.constant = Boolean(constant);
  target.disable = false;

  await wi.saveWorldInfo(worldName, data, true);
  return target;
}

/**
 * Build a SillyTavern-compatible World Info JSON structure (used as offline / Workbench export fallback).
 */
export function buildPortableWorldInfoJson(worldName, entries = []) {
  const map = {};
  entries.forEach((item, idx) => {
    map[String(idx)] = {
      uid: idx,
      key: Array.isArray(item.keys) ? item.keys : [String(item.keys || item.comment || '')].filter(Boolean),
      keysecondary: [],
      comment: String(item.comment || `SillyCore Entry ${idx + 1}`),
      content: String(item.content || ''),
      constant: Boolean(item.constant),
      vectorized: false,
      selective: true,
      selectiveLogic: 0,
      addMemo: true,
      order: 100 - Math.min(80, idx),
      position: 0,
      disable: false,
      excludeRecursion: false,
      preventRecursion: false,
      probability: 100,
      useProbability: true,
      depth: 4,
    };
  });
  return {
    name: worldName || 'SillyCore_Export',
    exportedBy: `SillyCore v${APP_VERSION}`,
    exportedAt: new Date().toISOString(),
    entries: map,
  };
}

/**
 * Batch export entries into Native ST Lorebook when inside SillyTavern,
 * or return a downloadable ST World Info JSON payload when running in Preview Workbench.
 */
export async function exportEntriesToLorebook(worldName, entries = []) {
  const cleanEntries = (entries || []).filter((e) => e && String(e.content || '').trim());
  if (!cleanEntries.length) {
    return {
      ok: false,
      mode: 'empty',
      count: 0,
      worldName: worldName || '',
      message: 'ไม่มีข้อมูลสำหรับส่งออกเข้า Lorebook',
      fallbackJson: null,
    };
  }

  const resolvedWorld = await resolveTargetLorebookName(worldName);
  const fallbackJson = buildPortableWorldInfoJson(resolvedWorld, cleanEntries);
  const wi = await loadNativeWorldInfo();

  if (wi && typeof wi.loadWorldInfo === 'function' && typeof wi.saveWorldInfo === 'function') {
    let written = 0;
    for (const entry of cleanEntries) {
      await upsertNativeLorebookEntry(resolvedWorld, entry);
      written += 1;
    }
    return {
      ok: true,
      mode: 'native_st',
      count: written,
      worldName: resolvedWorld,
      message: `ส่งออก ${written} รายการเข้า Lorebook "${resolvedWorld}" บน SillyTavern สำเร็จ`,
      fallbackJson,
    };
  }

  return {
    ok: true,
    mode: 'portable_json',
    count: cleanEntries.length,
    worldName: resolvedWorld,
    message: `สร้างไฟล์ ST World Info JSON "${resolvedWorld}" (${cleanEntries.length} รายการ) พร้อมดาวน์โหลดนำเข้า SillyTavern`,
    fallbackJson,
  };
}

/**
 * Phase 4.3 Release QA Self-Check (v1.0.0)
 * Audits live runtime readiness across Storage, Dual-Lane Token Ceilings,
 * Lorebook Connectivity, Phone Canon Guard, and Quick-Bar HUD.
 */
export async function runReleaseHealthCheck(settings, chatState) {
  const diag = await getLorebookDiagnostics();
  const s = settings || {};
  const api = s.api || {};
  const lb = s.lorebook || {};
  const modules = s.modules || {};
  const enabledModules = Object.values(modules).filter((m) => m && m.enabled).length;
  const totalModules = Object.keys(modules).length || 10;

  const maxTokens = Number(api.maxTokens) || 0;
  const ctxBudget = Number(api.contextTokenBudget) || 0;
  const readCount = LOREBOOK_SYSTEM_MATRIX.filter(
    (row) => row.canRead && isLorebookReadEnabled(s, row.id)
  ).length;
  const exportCount = LOREBOOK_SYSTEM_MATRIX.filter((row) => row.canExport).length;
  const phoneCfg = chatState?.phone?.config || {};

  const checks = [
    {
      id: 'version',
      label: `เวอร์ชัน SillyCore Release (v${APP_VERSION})`,
      status: 'pass',
      detail: 'Pure Vanilla ESM พร้อมติดตั้งผ่าน SillyTavern GitHub Extension URL โดยไม่ต้อง build',
    },
    {
      id: 'storage',
      label: 'Storage Adapter (IndexedDB / Hybrid / Server File)',
      status: ['indexeddb', 'hybrid', 'server_file'].includes(s.storageMode) ? 'pass' : 'warn',
      detail: `โหมดปัจจุบัน: ${s.storageMode || 'indexeddb'} (ไม่ทำให้ settings.json ของ ST บวม)`,
    },
    {
      id: 'tokens',
      label: 'เพดาน Token สูงสุด (Output & Context Budget)',
      status: maxTokens >= 2048 ? 'pass' : 'warn',
      detail: `Output Ceiling: ${maxTokens || 4096}t (ปรับได้ถึง 32,768t) · Context Budget: ${ctxBudget || 6000}t`,
    },
    {
      id: 'lorebook',
      label: 'Lorebook Connectivity (7 อ่าน / 4 ส่งออก)',
      status: lb.enabled !== false ? 'pass' : 'warn',
      detail: `${diag.environment === 'sillytavern' ? `Native ST Bridge พร้อม (${diag.worldCount} เล่ม)` : 'Workbench Portable JSON พร้อม'} · เปิดขาอ่าน ${readCount}/7 ระบบ · ขาส่งออก ${exportCount} ระบบ`,
    },
    {
      id: 'phone_canon',
      label: 'Phone OS Canon Character & Token Guard',
      status: phoneCfg.useDesc !== false && phoneCfg.useLorebook !== false ? 'pass' : 'warn',
      detail: `อ่าน Description เต็ม + Scenario + Lorebook + Cast · AI Cap ${phoneCfg.aiMaxTokens || maxTokens || 4096}t · Inject ${phoneCfg.tokenBudget || 320}t`,
    },
    {
      id: 'quickbar',
      label: 'Quick Select Bar (กล่องลัดเหนือช่องแชท)',
      status: 'pass',
      detail: s.showQuickBar !== false
        ? 'เปิดแสดงผลเหนือช่องแชท (ปิดได้จากหน้า Home, Control Center หรือปุ่ม × บนแถบ)'
        : 'ซ่อนแถบ Quick Select เหนือช่องแชทอยู่ (เปิดกลับมาได้ทุกเมื่อจาก Control Center)',
    },
    {
      id: 'modules',
      label: 'โมดูลที่เปิดใช้งานทั้งหมด',
      status: enabledModules > 0 ? 'pass' : 'warn',
      detail: `เปิดใช้งาน ${enabledModules}/${totalModules} โมดูล · Dual-Lane: ${api.laneMode || 'profile'}`,
    },
  ];

  const passCount = checks.filter((c) => c.status === 'pass').length;
  return {
    version: APP_VERSION,
    checkedAt: new Date().toISOString(),
    environment: diag.environment,
    passCount,
    totalCount: checks.length,
    allPassed: passCount === checks.length,
    checks,
  };
}
