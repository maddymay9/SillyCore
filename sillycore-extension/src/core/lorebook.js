/**
 * SillyCore — Native SillyTavern World Info (Lorebook) Bridge
 *
 * Imports directly from SillyTavern's core scripts/world-info.js when running inside ST.
 * Completely eliminates TavernHelper's fragile global worldbook functions.
 */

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
      note: 'กำลังรันในโหมด Preview Workbench (เมื่อติดตั้งใน SillyTavern จะเชื่อมต่อ scripts/world-info.js อัตโนมัติ)',
    };
  }
  const names = Array.isArray(wi?.world_names) ? [...wi.world_names] : [];
  return {
    environment: 'sillytavern',
    nativeBridgeReady: Boolean(wi && typeof wi.loadWorldInfo === 'function'),
    worldCount: names.length,
    worldNames: names,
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
  let target = entries.find(e => e.comment === comment);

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
