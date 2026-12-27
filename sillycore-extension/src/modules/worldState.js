/**
 * SillyCore — World State v3.6 (Always-On Deep Spatial Atlas + Strict Anti-Duplicate Engine + Tactical Bag)
 *
 * Upgrades in v3.6:
 *  - Unlimited Multi-Level Hierarchy (e.g. บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องครัว › ระเบียงหลังบ้าน)
 *  - Strict Anti-Duplicate Location Engine (normalizeLocationName, findDuplicateLocation, upsertWorldLocation,
 *    deduplicateWorldLocations) enforced on Manual Add, AI Scan, AI Room Suggestions, and Piggyback Sync
 *  - Always-On Compact Location Atlas Injection (alwaysInjectAtlas = true by default) with 3 density modes
 *    ('tree_compact' | 'current_and_pinned' | 'full_descriptions') + Spatial Consistency Rule for AI
 *  - Retains all v3.5 Tactical Bag & Status features (Fast Travel narration, Consume item, Owner filters, KB)
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { storage } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { estimateTokensFast, tokenizeThaiAware } from '../core/memorySearch.js';
import { eventBus } from '../core/eventBus.js';
import { readActiveLorebookContext, isLorebookReadEnabled, exportEntriesToLorebook } from '../core/lorebook.js';

export const WORLD_CATEGORIES = [
  { id: 'location', label: 'สถานที่', contextual: true },
  { id: 'wardrobe', label: 'เสื้อผ้า/การแต่งกาย', contextual: true },
  { id: 'health', label: 'ร่างกาย/สุขภาพ', contextual: false },
  { id: 'item', label: 'สิ่งของ/อุปกรณ์', contextual: false },
  { id: 'environment', label: 'บรรยากาศ/สิ่งแวดล้อม', contextual: true },
  { id: 'other', label: 'อื่นๆ / ข้อมูลโลก', contextual: false },
];

export const WORLD_SCAN_DEPTHS = [5, 8, 12, 20, 30];

export const ATLAS_INJECT_MODES = [
  {
    id: 'tree_compact',
    label: 'ผังแผนที่ทั้งหมดแบบกระชับ (แนะนำ)',
    desc: 'ส่งโครงสร้างโซน›ชั้น›ห้องทุกจุด + รายละเอียดเต็มของฉากปัจจุบันและจุดปักหมุด (~120-260 tokens)',
  },
  {
    id: 'full_descriptions',
    label: 'ผังแผนที่พร้อมรายละเอียดทุกห้อง',
    desc: 'ส่งคำอธิบายของทุกโซนและห้องย่อยทั้งหมด เหมาะกับโลกที่แต่งผังบ้าน/เมืองละเอียดมาก',
  },
  {
    id: 'current_and_pinned',
    label: 'เฉพาะพิกัดปัจจุบัน + จุดปักหมุด',
    desc: 'ประหยัด Token สูงสุด ส่งเฉพาะฉากปัจจุบัน เส้นทางแม่ และสถานที่ที่ปักหมุดไว้',
  },
];

/**
 * Normalize a Thai/English location name for strict duplicate detection.
 * Strips decorative quotes/brackets, collapses whitespace, lowercases EN, and strips redundant Thai lead-ins.
 * @param {string} name
 */
export function normalizeLocationName(name = '') {
  return String(name || '')
    .trim()
    .replace(/^["'“”‘’「」『』()\[\]\s]+|["'“”‘’「」『』()\[\]\s]+$/g, '')
    .replace(/^(ณ|ที่|บริเวณ|ภายใน|ตรง)\s+/i, '')
    .replace(/["'“”‘’「」『』]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

/**
 * Find an existing location matching the same normalized name (global strict uniqueness — no duplicate names!).
 * @param {any[]} locations
 * @param {string} name
 * @param {string} [excludeId]
 */
export function findDuplicateLocation(locations = [], name = '', excludeId = '') {
  const targetNorm = normalizeLocationName(name);
  if (!targetNorm) return null;
  for (const loc of locations || []) {
    if (!loc || loc.id === excludeId) continue;
    if (normalizeLocationName(loc.name) === targetNorm) {
      return loc;
    }
  }
  return null;
}

export function createWorldLocation({
  name = '',
  parentId = '',
  description = '',
  present = [],
  pinned = false,
  iconType = 'room',
} = {}) {
  return {
    id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: String(name || 'สถานที่ใหม่').trim(),
    parentId: parentId || '',
    description: String(description || '').trim(),
    present: Array.isArray(present) ? present.filter(Boolean) : [],
    pinned: Boolean(pinned),
    iconType, // 'zone' | 'room' | 'cafe' | 'lab' | 'outdoor' | 'floor'
    updatedAt: Date.now(),
  };
}

export function createWorldInventoryItem({
  name = '',
  description = '',
  owner = 'ฉากกลาง',
  kind = 'item', // 'item' | 'body' | 'wardrobe' | 'environment'
  qty = 1,
  equipped = false,
  severity = 'mild', // for body: 'mild' | 'moderate' | 'severe'
  locationId = '', // Optional: when set, item is dropped/placed in this room on Blueprint Map
} = {}) {
  const cleanLocId = String(locationId || '').trim();
  return {
    id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: String(name || 'รายการใหม่').trim(),
    description: String(description || '').trim(),
    owner: String(owner || (cleanLocId ? 'วางในห้อง' : 'ฉากกลาง')).trim(),
    kind,
    qty: Math.max(1, Number(qty) || 1),
    equipped: cleanLocId ? false : Boolean(equipped),
    severity,
    locationId: cleanLocId,
    updatedAt: Date.now(),
  };
}

export function createWorldKbEntry({ category = 'location', name = '', description = '', owner = '', active = true } = {}) {
  return {
    id: `wkb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    category,
    name: String(name || 'รายการใหม่').trim(),
    description: String(description || '').trim(),
    owner: String(owner || '').trim(),
    active: Boolean(active),
    updatedAt: Date.now(),
  };
}

/**
 * Deduplicate any duplicate-named locations inside a world state (merging descriptions, present list, and reparenting children).
 * @param {any[]} locations
 * @param {string} currentLocationId
 */
export function deduplicateWorldLocations(locations = [], currentLocationId = '') {
  const kept = [];
  const byNorm = new Map();
  const idRemap = new Map();
  let mergedCount = 0;

  for (const raw of locations || []) {
    if (!raw?.name) continue;
    const norm = normalizeLocationName(raw.name);
    if (!norm) continue;
    const existing = byNorm.get(norm);
    if (!existing) {
      const clone = { ...raw, present: Array.isArray(raw.present) ? [...raw.present] : [] };
      byNorm.set(norm, clone);
      kept.push(clone);
    } else {
      mergedCount += 1;
      idRemap.set(raw.id, existing.id);
      if (raw.description && (!existing.description || raw.description.length > existing.description.length)) {
        existing.description = raw.description;
      }
      if (!existing.parentId && raw.parentId && raw.parentId !== existing.id) {
        existing.parentId = raw.parentId;
      }
      if (raw.pinned) existing.pinned = true;
      const mergedPresent = new Set([...(existing.present || []), ...(Array.isArray(raw.present) ? raw.present : [])]);
      existing.present = Array.from(mergedPresent);
      existing.updatedAt = Math.max(existing.updatedAt || 0, raw.updatedAt || Date.now());
    }
  }

  // Reparent children pointing to merged IDs & prevent self-loops
  for (const loc of kept) {
    if (loc.parentId && idRemap.has(loc.parentId)) {
      loc.parentId = idRemap.get(loc.parentId);
    }
    if (loc.parentId === loc.id) {
      loc.parentId = '';
    }
  }

  const nextCurrentId = idRemap.has(currentLocationId) ? idRemap.get(currentLocationId) : currentLocationId;
  return { locations: kept, currentLocationId: nextCurrentId, mergedCount };
}

/**
 * Ensure legacy world objects seamlessly gain v3.6 atlas + always-on injection + inventory arrays.
 * @param {any} rawWorld
 */
export function ensureWorldStateShape(rawWorld = {}) {
  const base = rawWorld && typeof rawWorld === 'object' ? rawWorld : {};
  const liveScene = {
    location: '',
    weather: '',
    outfits: {},
    statuses: {},
    ...(base.liveScene || {}),
  };

  let locations = Array.isArray(base.locations) ? [...base.locations] : [];
  if (!locations.length && liveScene.location) {
    locations.push(
      createWorldLocation({
        name: liveScene.location,
        description: liveScene.weather || '',
        pinned: true,
        iconType: 'zone',
      })
    );
  }

  let currentLocationId = base.currentLocationId || locations[0]?.id || '';
  if (currentLocationId && !locations.some((l) => l.id === currentLocationId)) {
    currentLocationId = locations[0]?.id || '';
  }

  let inventory = Array.isArray(base.inventory) ? [...base.inventory] : [];
  if (!inventory.length) {
    for (const [who, val] of Object.entries(liveScene.outfits || {})) {
      if (val) {
        inventory.push(createWorldInventoryItem({ name: `ชุดของ${who}`, description: String(val), owner: who, kind: 'wardrobe' }));
      }
    }
    for (const [who, val] of Object.entries(liveScene.statuses || {})) {
      if (val) {
        inventory.push(createWorldInventoryItem({ name: String(val), description: `สถานะปัจจุบันของ${who}`, owner: who, kind: 'body' }));
      }
    }
  }

  return {
    liveScene,
    locations,
    currentLocationId,
    travelNarration: base.travelNarration !== false,
    alwaysInjectAtlas: base.alwaysInjectAtlas !== false, // ON by default so AI always knows your spatial map!
    atlasInjectMode: ['tree_compact', 'full_descriptions', 'current_and_pinned'].includes(base.atlasInjectMode)
      ? base.atlasInjectMode
      : 'tree_compact',
    autoPlaceMode: base.autoPlaceMode === 'manual' ? 'manual' : 'auto',
    lockedNpcPositions: Array.isArray(base.lockedNpcPositions)
      ? Array.from(new Set(base.lockedNpcPositions.map((n) => String(n || '').trim()).filter(Boolean)))
      : [],
    npcPlacementsUpdatedAt: Number(base.npcPlacementsUpdatedAt) || 0,
    inventory,
    knowledgeBase: Array.isArray(base.knowledgeBase) ? base.knowledgeBase : [],
  };
}

/**
 * Upsert a location into the World Atlas with strict anti-duplicate protection.
 * If a location with the same normalized name already exists, merges richer details instead of creating a duplicate!
 * @param {any} worldData
 * @param {{ name: string, parentId?: string, description?: string, present?: string[], pinned?: boolean, iconType?: string }} input
 * @param {{ mergeOnDuplicate?: boolean }} [opts]
 */
export function upsertWorldLocation(worldData, input = {}, { mergeOnDuplicate = true, respectNpcLocks = false } = {}) {
  const w = ensureWorldStateShape(worldData);
  const cleanName = String(input.name || '').trim();
  if (!cleanName) return { world: w, node: null, wasMerged: false, duplicateBlocked: false };

  const lockedSet = new Set(w.lockedNpcPositions || []);
  const incomingPresent = Array.isArray(input.present)
    ? Array.from(new Set(input.present.map((p) => String(p || '').trim()).filter(Boolean)))
    : [];

  // Filter out locked NPCs if respectNpcLocks is true (unless they are already in the target room)
  const existing = findDuplicateLocation(w.locations, cleanName);
  const movablePresent = respectNpcLocks
    ? incomingPresent.filter((who) => !lockedSet.has(who) || (existing?.present || []).includes(who))
    : incomingPresent;
  const movableSet = new Set(movablePresent);

  if (existing) {
    if (!mergeOnDuplicate) {
      return { world: w, node: existing, wasMerged: false, duplicateBlocked: true };
    }
    const mergedPresent = Array.from(new Set([...(existing.present || []), ...movablePresent]));
    const updatedNode = {
      ...existing,
      description: input.description?.trim() ? input.description.trim() : existing.description,
      parentId: existing.parentId || (input.parentId && input.parentId !== existing.id ? input.parentId : ''),
      present: mergedPresent,
      pinned: existing.pinned || Boolean(input.pinned),
      updatedAt: Date.now(),
    };
    // Enforce strict 1-NPC-1-room: remove moved NPCs from every other room
    const nextLocations = w.locations.map((l) => {
      if (l.id === existing.id) return updatedNode;
      if (!movableSet.size || !Array.isArray(l.present) || !l.present.length) return l;
      const cleaned = l.present.filter((p) => !movableSet.has(String(p || '').trim()));
      return cleaned.length !== l.present.length ? { ...l, present: cleaned } : l;
    });
    return {
      world: { ...w, locations: nextLocations },
      node: updatedNode,
      wasMerged: true,
      duplicateBlocked: false,
    };
  }

  const created = createWorldLocation({
    name: cleanName,
    parentId: input.parentId || '',
    description: input.description || '',
    present: movablePresent,
    pinned: Boolean(input.pinned),
    iconType: input.iconType || (input.parentId ? 'room' : 'zone'),
  });
  // Enforce strict 1-NPC-1-room when placing NPCs into a brand new room
  const cleanedExisting = movableSet.size
    ? w.locations.map((l) => {
        if (!Array.isArray(l.present) || !l.present.length) return l;
        const cleaned = l.present.filter((p) => !movableSet.has(String(p || '').trim()));
        return cleaned.length !== l.present.length ? { ...l, present: cleaned } : l;
      })
    : w.locations;
  return {
    world: { ...w, locations: [...cleanedExisting, created] },
    node: created,
    wasMerged: false,
    duplicateBlocked: false,
  };
}

/**
 * Resolve full breadcrumb path for unlimited depth e.g. "บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องครัว"
 * @param {any[]} locations
 * @param {string} locId
 */
export function getLocationBreadcrumb(locations = [], locId = '') {
  const list = Array.isArray(locations) ? locations : locations?.locations || [];
  const map = new Map(list.map((l) => [l.id, l]));
  const chain = [];
  let cur = map.get(locId);
  let guard = 0;
  while (cur && guard < 10) {
    chain.unshift(cur.name);
    cur = cur.parentId ? map.get(cur.parentId) : null;
    guard += 1;
  }
  return chain.join(' › ');
}

/**
 * Get ancestor ID set for a location (including itself) — used to prioritize descriptions in prompt injection.
 */
export function getLocationAncestorIds(locations = [], locId = '') {
  const list = Array.isArray(locations) ? locations : locations?.locations || [];
  const map = new Map(list.map((l) => [l.id, l]));
  const ids = new Set();
  let cur = map.get(locId);
  let guard = 0;
  while (cur && guard < 10) {
    ids.add(cur.id);
    cur = cur.parentId ? map.get(cur.parentId) : null;
    guard += 1;
  }
  return ids;
}

/**
 * Flatten hierarchical locations into an ordered DFS list with depth level (0 = root zone, 1 = floor/wing, 2+ = sub-room).
 * Safe against orphans and cycles.
 * @param {any[]} locations
 */
export function flattenLocationTree(locations = []) {
  const list = Array.isArray(locations) ? locations : [];
  const byId = new Map(list.map((l) => [l.id, l]));
  const childrenMap = new Map();
  const roots = [];

  for (const loc of list) {
    if (loc.parentId && byId.has(loc.parentId) && loc.parentId !== loc.id) {
      if (!childrenMap.has(loc.parentId)) childrenMap.set(loc.parentId, []);
      childrenMap.get(loc.parentId).push(loc);
    } else {
      roots.push(loc);
    }
  }

  const out = [];
  const visited = new Set();
  function walk(node, depth) {
    if (!node || visited.has(node.id) || depth > 8) return;
    visited.add(node.id);
    const kids = childrenMap.get(node.id) || [];
    out.push({ node, depth, childCount: kids.length });
    for (const child of kids) {
      walk(child, depth + 1);
    }
  }

  for (const r of roots) walk(r, 0);
  // Safety catch for any cyclic islands
  for (const loc of list) {
    if (!visited.has(loc.id)) walk(loc, 0);
  }
  return out;
}

/**
 * Check if setting candidateParentId as parent of locId would create a cycle.
 */
export function wouldCreateLocationCycle(locations = [], locId = '', candidateParentId = '') {
  if (!candidateParentId || !locId) return false;
  if (candidateParentId === locId) return true;
  const ancestors = getLocationAncestorIds(locations, candidateParentId);
  return ancestors.has(locId);
}

/**
 * Compute total recursive descendant count for each location node (0 API).
 * @param {any[]} locations
 * @returns {Map<string, number>}
 */
export function getLocationDescendantCounts(locations = []) {
  const list = Array.isArray(locations) ? locations : [];
  const byId = new Map(list.map((l) => [l.id, l]));
  const childrenMap = new Map();
  for (const loc of list) {
    if (loc.parentId && byId.has(loc.parentId) && loc.parentId !== loc.id) {
      if (!childrenMap.has(loc.parentId)) childrenMap.set(loc.parentId, []);
      childrenMap.get(loc.parentId).push(loc.id);
    }
  }
  const memo = new Map();
  function count(id, stack = new Set()) {
    if (memo.has(id)) return memo.get(id);
    if (stack.has(id)) return 0;
    stack.add(id);
    const kids = childrenMap.get(id) || [];
    let total = kids.length;
    for (const k of kids) total += count(k, stack);
    memo.set(id, total);
    return total;
  }
  for (const loc of list) count(loc.id);
  return memo;
}

/**
 * Flatten hierarchical locations while respecting collapsed parent IDs.
 * @param {any[]} locations
 * @param {Set<string>|string[]} collapsedIds
 */
export function filterVisibleLocationTree(locations = [], collapsedIds = []) {
  const collapsed = collapsedIds instanceof Set ? collapsedIds : new Set(Array.isArray(collapsedIds) ? collapsedIds : []);
  const list = Array.isArray(locations) ? locations : [];
  const byId = new Map(list.map((l) => [l.id, l]));
  const childrenMap = new Map();
  const roots = [];

  for (const loc of list) {
    if (loc.parentId && byId.has(loc.parentId) && loc.parentId !== loc.id) {
      if (!childrenMap.has(loc.parentId)) childrenMap.set(loc.parentId, []);
      childrenMap.get(loc.parentId).push(loc);
    } else {
      roots.push(loc);
    }
  }

  const descCounts = getLocationDescendantCounts(list);
  const out = [];
  const visited = new Set();
  const hiddenByCollapse = new Set();

  function markHiddenDescendants(parentId, guard = new Set()) {
    const kids = childrenMap.get(parentId) || [];
    for (const k of kids) {
      if (guard.has(k.id)) continue;
      guard.add(k.id);
      hiddenByCollapse.add(k.id);
      markHiddenDescendants(k.id, guard);
    }
  }

  function walk(node, depth) {
    if (!node || visited.has(node.id) || depth > 8) return;
    visited.add(node.id);
    const kids = childrenMap.get(node.id) || [];
    const isCollapsed = kids.length > 0 && collapsed.has(node.id);
    out.push({
      node,
      depth,
      childCount: kids.length,
      descendantCount: descCounts.get(node.id) || 0,
      isCollapsed,
    });
    if (isCollapsed) {
      markHiddenDescendants(node.id);
    } else {
      for (const child of kids) {
        walk(child, depth + 1);
      }
    }
  }

  for (const r of roots) walk(r, 0);
  for (const loc of list) {
    if (!visited.has(loc.id) && !hiddenByCollapse.has(loc.id)) walk(loc, 0);
  }
  return out;
}

/**
 * Zero-API Thai/English architectural room glyph classifier.
 */
export function inferLocationGlyphKey(name = '', description = '', depth = 0) {
  const hay = `${name} ${description}`.toLowerCase();
  if (/ครัว|อาหาร|กิน|กาแฟ|ชง|เตา|kitchen|dining|pantry/.test(hay)) {
    if (/คาเฟ่|ร้าน|กาแฟ|บาร์|cafe|shop|bar/.test(hay) && !/ครัว|kitchen/.test(hay)) return 'cafe';
    return 'kitchen';
  }
  if (/นอน|เตียง|bedroom|suite|master/.test(hay)) return 'bedroom';
  if (/นั่งเล่น|รับแขก|โซฟา|โถง|living|lounge|hall|lobby/.test(hay)) return 'living';
  if (/น้ำ|อาบ|สุขา|bath|shower|spa|onsen/.test(hay)) return 'bath';
  if (/คาเฟ่|ร้าน|บาร์|ตลาด|cafe|coffee|market|shop|bakery/.test(hay)) return 'cafe';
  if (/สวน|ระเบียง|ดาดฟ้า|ริมน้ำ|ทะเล|ป่า|ชายหาด|ท่าเรือ|garden|balcony|roof|park|pier/.test(hay)) return 'garden';
  if (/ทำงาน|ออฟฟิศ|หนังสือ|เรียน|ห้องสมุด|ทดลอง|office|study|library|lab|studio/.test(hay)) return 'office';
  if (/เก็บของ|ลับ|ใต้ดิน|คลัง|เอกสาร|storage|vault|secret|basement/.test(hay)) return 'secret';
  if (/ถนน|ซอย|สถานี|เมือง|หมู่บ้าน|street|station|city|town|district/.test(hay)) return 'street';
  if (/ชั้น\s*\d|floor|level|ปีก|โซน|wing/.test(hay) || depth === 1) return 'floor';
  if (/บ้าน|ทาวน์เฮ้าส์|คอนโด|หอ|คฤหาสน์|โรงแรม|อาคาร|ตึก|house|home|villa|hotel|tower/.test(hay) || depth === 0) return 'house';
  return 'room';
}

/**
 * Crisp 20x20 inline SVG path data for each architectural room glyph (0 API).
 */
export function getLocationGlyphSvgPaths(glyphKey = 'room') {
  switch (glyphKey) {
    case 'house':
      return '<path d="M3 10.5L12 3l9 7.5M5.5 9.5V20h13V9.5M9.5 20v-5.5h5V20" />';
    case 'floor':
      return '<path d="M3 8l9-4 9 4-9 4-9-4zM3 13l9 4 9-4M3 17.5l9 4 9-4" />';
    case 'kitchen':
      return '<path d="M5 4v16M9 4v6a2 2 0 0 1-4 0V4M16 4v16M16 4c2.5 0 4 2 4 5s-1.5 5-4 5" />';
    case 'bedroom':
      return '<path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M6 9V7a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 12 7v2" />';
    case 'living':
      return '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M2.5 11.5h19v5h-19zM5 16.5V19M19 16.5V19" />';
    case 'bath':
      return '<path d="M4 12h16v2a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-2zM7 12V6a2 2 0 0 1 4 0" />';
    case 'cafe':
      return '<path d="M4 9h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9zM16 10h2.5a2.5 2.5 0 0 1 0 5H16M7 4.5c0 1.2 1 1.5 1 2.5M11 4.5c0 1.2 1 1.5 1 2.5" />';
    case 'garden':
      return '<path d="M12 21v-8M12 13C7 13 4 9.5 4 5c4.5 0 8 3 8 8zM12 13c5 0 8-3.5 8-8-4.5 0-8 3-8 8z" />';
    case 'office':
      return '<path d="M4 5h16v10H4zM2 18h20M9 15v3M15 15v3" />';
    case 'secret':
      return '<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5zM12 14.5v2.5" />';
    case 'street':
      return '<path d="M12 3l7 18-7-4-7 4 7-18z" />';
    default:
      return '<path d="M5 3h14v18H5zM14.5 12h.5" />';
  }
}

/**
 * Zero-API Deterministic Architectural Spatial Map Layout Engine.
 * Computes Zone Compound bounds, positioned interactive room nodes, and smooth curved connector edges.
 * @param {any[]} locations
 * @param {{ collapsedIds?: Set<string>|string[], currentLocationId?: string, inventory?: any[] }} [opts]
 */
export function computeVisualBlueprintLayout(locations = [], { collapsedIds = [], currentLocationId = '', inventory = [] } = {}) {
  const list = Array.isArray(locations) ? locations : [];
  if (!list.length) {
    return { width: 520, height: 220, zoneGroups: [], nodes: [], edges: [] };
  }

  const droppedCountByLoc = new Map();
  for (const item of Array.isArray(inventory) ? inventory : []) {
    if (item?.locationId) {
      droppedCountByLoc.set(item.locationId, (droppedCountByLoc.get(item.locationId) || 0) + 1);
    }
  }

  const collapsed = collapsedIds instanceof Set ? collapsedIds : new Set(Array.isArray(collapsedIds) ? collapsedIds : []);
  const byId = new Map(list.map((l) => [l.id, l]));
  const childrenMap = new Map();
  const roots = [];

  for (const loc of list) {
    if (loc.parentId && byId.has(loc.parentId) && loc.parentId !== loc.id) {
      if (!childrenMap.has(loc.parentId)) childrenMap.set(loc.parentId, []);
      childrenMap.get(loc.parentId).push(loc);
    } else {
      roots.push(loc);
    }
  }

  const descCounts = getLocationDescendantCounts(list);
  const activeAncestors = getLocationAncestorIds(list, currentLocationId);

  const NODE_W = 160;
  const NODE_H = 74;
  const COL_GAP = 44;
  const ROW_GAP = 16;
  const PAD_X = 24;
  const PAD_Y = 26;
  const ZONE_GAP = 34;

  const nodes = [];
  const edges = [];
  const zoneGroups = [];
  const visited = new Set();

  let cursorY = PAD_Y;
  let maxRight = 500;

  function layoutSubtree(loc, depth, startRowY) {
    visited.add(loc.id);
    const kids = (childrenMap.get(loc.id) || []).filter((k) => !visited.has(k.id));
    const isCollapsed = kids.length > 0 && collapsed.has(loc.id);
    const visibleKids = isCollapsed ? [] : kids;

    const x = PAD_X + 14 + depth * (NODE_W + COL_GAP);
    let y = startRowY;
    let endY = startRowY + NODE_H;

    const childNodes = [];
    if (visibleKids.length > 0) {
      let childY = startRowY;
      for (const child of visibleKids) {
        const sub = layoutSubtree(child, depth + 1, childY);
        childNodes.push(sub.node);
        childY = sub.endY + ROW_GAP;
      }
      const firstChild = childNodes[0];
      const lastChild = childNodes[childNodes.length - 1];
      y = Math.round((firstChild.y + lastChild.y) / 2);
      endY = Math.max(startRowY + NODE_H, childY - ROW_GAP);
    }

    const glyph = inferLocationGlyphKey(loc.name, loc.description, depth);
    const presentList = Array.isArray(loc.present) ? loc.present.filter(Boolean) : [];
    const npcTokens = presentList.map((pName) => buildNpcTokenMeta(pName));
    const node = {
      id: loc.id,
      name: loc.name,
      description: loc.description || '',
      parentId: loc.parentId || '',
      depth,
      x,
      y,
      w: NODE_W,
      h: NODE_H,
      cx: x + NODE_W / 2,
      cy: y + NODE_H / 2,
      glyph,
      isCurrent: loc.id === currentLocationId,
      isOnActivePath: activeAncestors.has(loc.id),
      childCount: kids.length,
      descendantCount: descCounts.get(loc.id) || 0,
      isCollapsed,
      pinned: Boolean(loc.pinned),
      present: presentList,
      npcTokens,
      droppedItemCount: droppedCountByLoc.get(loc.id) || 0,
    };
    nodes.push(node);
    maxRight = Math.max(maxRight, x + NODE_W + PAD_X + 18);

    for (const cn of childNodes) {
      const sx = node.x + node.w;
      const sy = node.cy;
      const tx = cn.x;
      const ty = cn.cy;
      const midX = Math.round((sx + tx) / 2);
      edges.push({
        fromId: node.id,
        toId: cn.id,
        d: `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`,
        isActivePath: node.isOnActivePath && cn.isOnActivePath,
      });
    }

    return { node, endY };
  }

  for (const root of roots) {
    if (visited.has(root.id)) continue;
    const zoneStartY = cursorY;
    const beforeCount = nodes.length;
    const res = layoutSubtree(root, 0, cursorY + 26);
    const zoneNodes = nodes.slice(beforeCount);
    const maxX = Math.max(...zoneNodes.map((n) => n.x + n.w));
    const minY = Math.min(...zoneNodes.map((n) => n.y));
    const maxY = Math.max(...zoneNodes.map((n) => n.y + n.h));

    zoneGroups.push({
      id: root.id,
      title: root.name,
      totalCount: 1 + (descCounts.get(root.id) || 0),
      isActiveZone: activeAncestors.has(root.id),
      x: PAD_X,
      y: Math.min(zoneStartY, minY - 26),
      w: Math.max(NODE_W + 28, maxX - PAD_X + 16),
      h: maxY - Math.min(zoneStartY, minY - 26) + 16,
    });

    cursorY = Math.max(res.endY, maxY) + ZONE_GAP;
  }

  return {
    width: Math.max(520, maxRight),
    height: Math.max(220, cursorY + 10),
    zoneGroups,
    nodes,
    edges,
  };
}

function escapeSvgText(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncateLabel(str = '', max = 16) {
  const s = String(str || '').trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/**
 * Render Zero-API Interactive Architectural Blueprint SVG HTML string (for Vanilla JS SillyTavern Panel).
 */
export function buildVisualBlueprintSvgHtml(locations = [], { collapsedIds = [], currentLocationId = '', selectedId = '', inventory = [] } = {}) {
  const layout = computeVisualBlueprintLayout(locations, { collapsedIds, currentLocationId, inventory });
  if (!layout.nodes.length) {
    return '<div style="padding:28px;text-align:center;font-size:12px;color:var(--sc-text-muted)">ยังไม่มีสถานที่ในแผนที่ — เพิ่มสถานที่หรือกดสแกนฉากเพื่อวาดผังอัตโนมัติ (0 API)</div>';
  }

  const zonesSvg = layout.zoneGroups
    .map(
      (z) => `
      <g class="sc-bp-zone">
        <rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="16"
          fill="${z.isActiveZone ? 'color-mix(in srgb, var(--sc-accent) 7%, var(--sc-surface))' : 'color-mix(in srgb, var(--sc-surface) 75%, transparent)'}"
          stroke="${z.isActiveZone ? 'color-mix(in srgb, var(--sc-accent) 42%, var(--sc-border))' : 'var(--sc-border)'}"
          stroke-width="${z.isActiveZone ? '1.3' : '1'}"
          stroke-dasharray="${z.isActiveZone ? 'none' : '4 4'}" />
        <text x="${z.x + 12}" y="${z.y + 16}" font-size="10.5" font-weight="700" fill="${z.isActiveZone ? 'var(--sc-accent)' : 'var(--sc-text-muted)'}">
          ${escapeSvgText(truncateLabel(z.title, 28))} · ${z.totalCount} จุด
        </text>
      </g>
    `
    )
    .join('');

  const edgesSvg = layout.edges
    .map(
      (e) => `
      <path d="${e.d}" fill="none"
        stroke="${e.isActivePath ? 'var(--sc-accent)' : 'color-mix(in srgb, var(--sc-text-muted) 42%, transparent)'}"
        stroke-width="${e.isActivePath ? '2.4' : '1.4'}"
        stroke-dasharray="${e.isActivePath ? 'none' : '4 3'}"
        stroke-linecap="round" />
    `
    )
    .join('');

  const nodesSvg = layout.nodes
    .map((n) => {
      const isSelected = n.id === selectedId;
      const stroke = n.isCurrent
        ? 'var(--sc-accent)'
        : isSelected
          ? 'var(--sc-accent2)'
          : 'var(--sc-border)';
      const fill = n.isCurrent
        ? 'color-mix(in srgb, var(--sc-accent) 16%, var(--sc-card))'
        : isSelected
          ? 'color-mix(in srgb, var(--sc-accent2) 12%, var(--sc-card))'
          : 'var(--sc-card)';
      const glyphPaths = getLocationGlyphSvgPaths(n.glyph);
      const subLine = n.isCurrent
        ? '★ อยู่ที่นี่'
        : n.present.length
          ? truncateLabel(n.present.join(', '), 17)
          : truncateLabel(n.description || (n.depth === 0 ? 'โซนหลัก' : n.depth === 1 ? 'ชั้น / ส่วน' : 'ห้องย่อย'), 17);

      const collapsePill = n.childCount > 0
        ? `
          <g class="sc-bp-toggle" data-sc-action="world-loc-collapse" data-id="${escapeSvgText(n.id)}" style="cursor:pointer">
            <rect x="${n.x + n.w - 28}" y="${n.y + n.h - 19}" width="24" height="16" rx="8"
              fill="${n.isCollapsed ? 'var(--sc-accent)' : 'var(--sc-surface-alt)'}"
              stroke="${n.isCollapsed ? 'transparent' : 'var(--sc-border)'}" />
            <text x="${n.x + n.w - 16}" y="${n.y + n.h - 8}" text-anchor="middle" font-size="9.5" font-weight="800"
              fill="${n.isCollapsed ? 'var(--sc-accent-fg)' : 'var(--sc-text)'}">
              ${n.isCollapsed ? `+${n.descendantCount}` : '−'}
            </text>
          </g>
        `
        : '';

      const beacon = n.isCurrent
        ? `<circle cx="${n.x + n.w - 12}" cy="${n.y + 12}" r="4.5" fill="var(--sc-accent)" class="sc-bp-beacon" />`
        : '';

      const itemBadgeX = n.childCount > 0 ? n.x + n.w - 58 : n.x + n.w - 32;
      const droppedBadge = n.droppedItemCount > 0
        ? `<g class="sc-bp-items" title="มีสิ่งของวางอยู่ในห้องนี้ ${n.droppedItemCount} ชิ้น">
            <rect x="${itemBadgeX}" y="${n.y + n.h - 19}" width="26" height="16" rx="7"
              fill="color-mix(in srgb, #fbbf24 18%, var(--sc-surface-alt))"
              stroke="color-mix(in srgb, #fbbf24 55%, transparent)" stroke-width="1" />
            <path d="M ${itemBadgeX + 5} ${n.y + n.h - 13} l 4 -2 l 4 2 v 4 l -4 2 l -4 -2 z" fill="none" stroke="#fbbf24" stroke-width="1.1" />
            <text x="${itemBadgeX + 19}" y="${n.y + n.h - 8}" text-anchor="middle" font-size="8.5" font-weight="800" fill="#fbbf24">${n.droppedItemCount}</text>
          </g>`
        : '';

      const tokens = Array.isArray(n.npcTokens) ? n.npcTokens : [];
      const maxVisible = 4;
      const shownTokens = tokens.slice(0, maxVisible);
      const overflow = tokens.length - shownTokens.length;
      const tokensSvg = shownTokens.length
        ? `<g class="sc-bp-tokens">
            ${shownTokens
              .map((tk, ti) => {
                const tx = n.x + 20 + ti * 20;
                const ty = n.y + n.h - 14;
                return `
                  <g class="sc-bp-token" data-sc-action="world-token-select" data-name="${escapeSvgText(tk.name)}" data-loc="${escapeSvgText(n.id)}" style="cursor:pointer">
                    <title>${escapeSvgText(tk.name)}</title>
                    <circle cx="${tx}" cy="${ty}" r="9.5" fill="${tk.color}" stroke="var(--sc-card)" stroke-width="1.8" />
                    <text x="${tx}" y="${ty + 3.5}" text-anchor="middle" font-size="9" font-weight="800" fill="#0f172a">${escapeSvgText(tk.initial)}</text>
                  </g>
                `;
              })
              .join('')}
            ${overflow > 0
              ? `<g><circle cx="${n.x + 20 + shownTokens.length * 20}" cy="${n.y + n.h - 14}" r="9.5" fill="var(--sc-surface-alt)" stroke="var(--sc-border)" stroke-width="1.2" /><text x="${n.x + 20 + shownTokens.length * 20}" y="${n.y + n.h - 10.5}" text-anchor="middle" font-size="8.5" font-weight="800" fill="var(--sc-text)">+${overflow}</text></g>`
              : ''}
          </g>`
        : '';

      return `
        <g class="sc-bp-node" data-sc-action="world-map-select" data-id="${escapeSvgText(n.id)}" style="cursor:pointer">
          <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="12"
            fill="${fill}" stroke="${stroke}" stroke-width="${n.isCurrent || isSelected ? '2' : '1'}" />
          <g transform="translate(${n.x + 9}, ${n.y + 12})">
            <rect x="0" y="0" width="28" height="28" rx="8"
              fill="${n.isCurrent ? 'color-mix(in srgb, var(--sc-accent) 22%, transparent)' : 'var(--sc-input-bg)'}" />
            <svg x="5" y="5" width="18" height="18" viewBox="0 0 24 24" fill="none"
              stroke="${n.isCurrent ? 'var(--sc-accent)' : 'var(--sc-text)'}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              ${glyphPaths}
            </svg>
          </g>
          <text x="${n.x + 44}" y="${n.y + 23}" font-size="11.5" font-weight="700" fill="var(--sc-text)">
            ${escapeSvgText(truncateLabel(n.name, 14))}
          </text>
          <text x="${n.x + 44}" y="${n.y + 38}" font-size="9.5" fill="${n.isCurrent ? 'var(--sc-accent)' : 'var(--sc-text-muted)'}">
            ${escapeSvgText(subLine)}
          </text>
          ${tokensSvg}
          ${droppedBadge}
          ${beacon}
          ${collapsePill}
        </g>
      `;
    })
    .join('');

  return `
    <svg class="sc-bp-svg" viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}" height="${layout.height}" role="img" aria-label="แผนที่โครงสร้างสถานที่">
      <defs>
        <pattern id="sc_bp_grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--sc-border)" stroke-width="0.6" opacity="0.42" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#sc_bp_grid)" rx="14" />
      <g opacity="0.22" transform="translate(${layout.width - 36}, 14)">
        <circle cx="12" cy="12" r="10" fill="none" stroke="var(--sc-text-muted)" stroke-width="1" />
        <path d="M12 4l2.5 8-2.5 8-2.5-8z" fill="var(--sc-accent)" />
        <text x="12" y="3" text-anchor="middle" font-size="7" font-weight="700" fill="var(--sc-text-muted)">N</text>
      </g>
      ${zonesSvg}
      ${edgesSvg}
      ${nodesSvg}
    </svg>
  `;
}

/**
 * Write narration text directly into SillyTavern's #send_textarea (with React/jQuery input event).
 */
export function insertWorldActionToSTInput(text = '') {
  const clean = String(text || '').trim();
  if (!clean) return false;
  if (typeof document === 'undefined') return false;
  const ta = document.getElementById('send_textarea');
  if (!ta) return false;
  const existing = ta.value ? `${ta.value.trimEnd()}\n` : '';
  ta.value = `${existing}${clean}`;
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  ta.focus();
  return true;
}

/**
 * Fast Travel to a target location node, returning updated world + optional Thai travel narration.
 */
export function travelToWorldLocation(worldData, targetLocId, { withNarration = true } = {}) {
  const w = ensureWorldStateShape(worldData);
  const target = w.locations.find((l) => l.id === targetLocId);
  if (!target) return { world: w, narration: '' };

  const prev = w.locations.find((l) => l.id === w.currentLocationId);
  const breadcrumb = getLocationBreadcrumb(w.locations, target.id);
  const nextWorld = {
    ...w,
    currentLocationId: target.id,
    liveScene: {
      ...w.liveScene,
      location: breadcrumb || target.name,
      weather: target.description || w.liveScene.weather,
    },
  };

  let narration = '';
  if (withNarration) {
    narration =
      prev && prev.id !== target.id
        ? `*ก้าวเท้าออกจาก${prev.name} มุ่งหน้าไปยัง${target.name}${target.description ? ` — ${target.description}` : ''}*`
        : `*เดินเข้ามาภายใน${target.name}${target.description ? ` — ${target.description}` : ''}*`;
  }
  return { world: nextWorld, narration, target, breadcrumb };
}

/**
 * Consume 1 unit of an inventory item and return updated world + action narration for ST input.
 */
export function consumeInventoryItem(worldData, itemId) {
  const w = ensureWorldStateShape(worldData);
  const item = w.inventory.find((i) => i.id === itemId);
  if (!item) return { world: w, narration: '' };

  const nextQty = (Number(item.qty) || 1) - 1;
  const nextInv =
    nextQty <= 0
      ? w.inventory.filter((i) => i.id !== itemId)
      : w.inventory.map((i) => (i.id === itemId ? { ...i, qty: nextQty, updatedAt: Date.now() } : i));

  const narration = `*หยิบ "${item.name}" ออกมาใช้งาน${item.description ? ` (${item.description})` : ''}*`;
  return { world: { ...w, inventory: nextInv }, narration, item, remaining: Math.max(0, nextQty) };
}

/**
 * Filter World KB entries with Thai-aware search + category filter.
 */
export function filterWorldKbEntries(entries = [], { query = '', category = 'all' } = {}) {
  const qTokens = tokenizeThaiAware(query);
  return entries.filter((e) => {
    if (category !== 'all' && e.category !== category) return false;
    if (!qTokens.length) return true;
    const hay = `${e.name || ''} ${e.description || ''} ${e.owner || ''}`.toLowerCase();
    return qTokens.some((t) => hay.includes(t));
  });
}

/**
 * Compile compact hierarchical World Atlas tree lines for Always-On Spatial Memory injection.
 * @param {any} w
 */
export function buildLocationAtlasTreeLines(w) {
  const flat = flattenLocationTree(w.locations);
  if (!flat.length) return [];

  const mode = w.atlasInjectMode || 'tree_compact';
  const activeAncestors = getLocationAncestorIds(w.locations, w.currentLocationId);
  const lines = [];

  for (const { node, depth } of flat.slice(0, 32)) {
    const isCurrent = node.id === w.currentLocationId;
    const isAncestor = activeAncestors.has(node.id);
    if (mode === 'current_and_pinned' && !isCurrent && !isAncestor && !node.pinned) {
      continue;
    }

    const indent = depth === 0 ? '- ' : `${'  '.repeat(depth)}› `;
    const curTag = isCurrent ? ' ★[อยู่ที่นี่]' : '';
    const whoTag = node.present?.length ? ` [ผู้ที่อยู่: ${node.present.join(', ')}]` : '';
    const roomItems = (w.inventory || []).filter((it) => it.locationId === node.id);
    const itemsTag = roomItems.length
      ? ` [ของวางในห้อง: ${roomItems.slice(0, 4).map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(', ')}]`
      : '';

    let descSnippet = '';
    if (node.description) {
      if (mode === 'full_descriptions' || isCurrent || isAncestor || node.pinned) {
        descSnippet = ` — ${node.description.slice(0, 140)}`;
      } else {
        descSnippet = ` — ${node.description.slice(0, 58)}${node.description.length > 58 ? '…' : ''}`;
      }
    }

    lines.push(`${indent}${node.name}${curTag}${whoTag}${itemsTag}${descSnippet}`);
  }
  return lines;
}

/**
 * Build compact World State Prompt combining Current Coordinate + Always-On Hierarchical Spatial Atlas + Active Bag/Status + Persistent KB.
 */
export function buildWorldStateDirective(rawWorld = {}, storyClock = {}) {
  const w = ensureWorldStateShape(rawWorld);
  const live = w.liveScene || {};
  const activeLoc = w.locations.find((l) => l.id === w.currentLocationId);
  const breadcrumb = activeLoc ? getLocationBreadcrumb(w.locations, activeLoc.id) : live.location || storyClock?.location;

  const liveLines = [];
  if (storyClock?.date || storyClock?.time) {
    liveLines.push(`เวลาในเรื่อง: ${[storyClock.date, storyClock.time].filter(Boolean).join(' ')}`);
  }
  if (breadcrumb) {
    liveLines.push(`พิกัดปัจจุบัน: ${breadcrumb}${activeLoc?.present?.length ? ` (ผู้ที่อยู่ในฉาก: ${activeLoc.present.join(', ')})` : ''}`);
  }
  if (activeLoc?.description || live.weather) {
    liveLines.push(`บริบท/บรรยากาศฉากปัจจุบัน: ${activeLoc?.description || live.weather}`);
  }
  const activeRoomDropped = activeLoc ? w.inventory.filter((i) => i.locationId === activeLoc.id) : [];
  if (activeRoomDropped.length) {
    liveLines.push(`ของที่วางทิ้งไว้ในห้องนี้: ${activeRoomDropped.slice(0, 6).map((i) => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(' · ')}`);
  }

  const equippedItems = w.inventory.filter((i) => i.kind === 'item' && !i.locationId && i.equipped);
  const carriedItems = w.inventory.filter((i) => i.kind === 'item' && !i.locationId && !i.equipped);
  if (equippedItems.length) {
    liveLines.push(`กำลังถือ/สวมใส่: ${equippedItems.map((i) => `${i.name}${i.owner ? ` (${i.owner})` : ''}`).join(' · ')}`);
  }
  if (carriedItems.length) {
    liveLines.push(`ของในกระเป๋า/ฉาก: ${carriedItems.slice(0, 6).map((i) => `${i.name} ×${i.qty}`).join(' · ')}`);
  }

  const bodyStatuses = w.inventory.filter((i) => i.kind === 'body');
  if (bodyStatuses.length) {
    liveLines.push(`สถานะร่างกาย/บาดเจ็บ: ${bodyStatuses.map((b) => `${b.owner}: ${b.name}`).join(' · ')}`);
  }

  const wardrobes = w.inventory.filter((i) => i.kind === 'wardrobe');
  if (wardrobes.length) {
    liveLines.push(`การแต่งกาย: ${wardrobes.map((o) => `${o.owner}: ${o.description || o.name}`).join(' · ')}`);
  }

  const envs = w.inventory.filter((i) => i.kind === 'environment');
  if (envs.length) {
    liveLines.push(`จุดเด่นสิ่งแวดล้อม: ${envs.slice(0, 4).map((e) => `${e.name} (${e.description})`).join(' · ')}`);
  }

  const atlasTreeLines = w.alwaysInjectAtlas ? buildLocationAtlasTreeLines(w) : [];

  const kb = (w.knowledgeBase || []).filter((e) => e.active !== false);
  const kbLines = kb.slice(0, 10).map((e) => {
    const cat = WORLD_CATEGORIES.find((c) => c.id === e.category)?.label || e.category;
    return `- [${cat}] ${e.name}${e.owner ? ` (${e.owner})` : ''}: ${e.description}`;
  });

  if (!liveLines.length && !atlasTreeLines.length && !kbLines.length) {
    return { text: '', tokens: 0, activeKbCount: 0, locationCount: w.locations.length, itemCount: w.inventory.length, bodyCount: 0 };
  }

  const sections = [];
  if (liveLines.length) {
    sections.push(`[SillyCore Live Scene & Tactical Bag — ยึดพิกัด สิ่งของ และสภาพร่างกายจริง]\n${liveLines.join('\n')}`);
  }
  if (atlasTreeLines.length) {
    sections.push(
      [
        '[SillyCore World Location Atlas — ผังสถานที่จริงของโลกนี้ (ห้ามสร้างชื่อสถานที่ซ้ำหรือบิดเบือนผังเดิม)]',
        ...atlasTreeLines,
        'กติกาผังสถานที่: อ้างอิงชื่อและลำดับชั้นตามแผนที่ด้านบนเสมอ หากมีการย้ายไปห้องใหม่ให้ต่อยอดเป็นห้องย่อยภายในโซนเดิมแทนการสร้างสถานที่ซ้ำซ้อน',
      ].join('\n')
    );
  }
  if (kbLines.length) {
    sections.push(`[SillyCore Persistent World KB — ข้อมูลโลกที่เปิดใช้งาน]\n${kbLines.join('\n')}`);
  }

  const text = sections.join('\n\n');
  return {
    text,
    tokens: estimateTokensFast(text),
    activeKbCount: kb.length,
    locationCount: w.locations.length,
    itemCount: w.inventory.filter((i) => i.kind === 'item').length,
    bodyCount: bodyStatuses.length,
    atlasInjected: atlasTreeLines.length > 0,
  };
}

export async function syncWorldInjection(chatId, { enabled = false } = {}) {
  if (!enabled) {
    injector.clearModulePrompt('world');
    return { text: '', tokens: 0 };
  }
  const state = await storage.loadChatState(chatId);
  const built = buildWorldStateDirective(state.world, state.storyClock);
  injector.setModulePrompt('world', built.text, {
    enabled: Boolean(built.text),
    depth: 2,
    label: `World Atlas (${built.locationCount} จุด · ${built.itemCount} ของ)`,
  });
  return built;
}

/**
 * Separate-Lane AI Connected Room Suggester ("ให้ AI เสนอจุดเชื่อม") — strictly excludes existing names!
 */
export async function suggestConnectedLocationsSeparateLane({
  apiConfig,
  worldData,
  directionHint = '',
}) {
  const w = ensureWorldStateShape(worldData);
  const activeLoc = w.locations.find((l) => l.id === w.currentLocationId);
  const treePreview = buildLocationAtlasTreeLines(w).join('\n');

  const systemPrompt = [
    'คุณคือสถาปนิกออกแบบแผนที่ฉากโรลเพลย์ (SillyCore World Atlas v3.6)',
    'เสนอ 3 พื้นที่ ชั้น หรือห้องย่อยที่เชื่อมต่อกับพิกัดปัจจุบันอย่างสมเหตุสมผลและสอดคล้องกับผังสถานที่เดิม',
    'กติกาเคร่งครัด: ห้ามตั้งชื่อซ้ำหรือคล้ายกับสถานที่ที่มีอยู่แล้วในผังแผนที่เด็ดขาด',
    'ตอบเป็น JSON Array เท่านั้น ไม่มี markdown fence:',
    '[{"name":"ชื่อสถานที่หรือห้องย่อยใหม่","description":"บรรยากาศและจุดน่าสนใจสั้นๆ 1 ประโยค","isSubRoom":true,"iconType":"room|floor|outdoor|cafe|lab"}]',
  ].join('\n');

  const userPrompt = [
    `[พิกัดปัจจุบัน] ${activeLoc ? getLocationBreadcrumb(w.locations, activeLoc.id) : w.liveScene.location || 'ไม่ระบุ'}`,
    `[บริบทฉาก] ${activeLoc?.description || w.liveScene.weather || '-'}`,
    `[ผังสถานที่ที่มีอยู่แล้วทั้งหมด — ห้ามซ้ำ]\n${treePreview || '(ยังไม่มี)'}`,
    directionHint.trim() ? `[ทิศทางที่ผู้เล่นอยากสำรวจ] ${directionHint.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, lane: 'studio', moduleId: 'world', maxTokens: 700, temperature: 0.7 });
  const parsed = parseTolerantJSON(res.content);
  if (!parsed.ok || !Array.isArray(parsed.data)) {
    throw new Error('ไม่สามารถเสนอจุดเชื่อมใหม่ได้ — ลองอีกครั้ง');
  }

  // Hard filter out any duplicates that slip past AI
  const seen = new Set(w.locations.map((l) => normalizeLocationName(l.name)));
  const unique = [];
  for (const item of parsed.data) {
    if (!item?.name) continue;
    const norm = normalizeLocationName(item.name);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    unique.push(item);
  }
  return unique.slice(0, 4);
}

/**
 * Separate-Lane AI World Scanner (World Atlas v4 — configurable scanDepth 3-30 msgs)
 * Supports deep parent chains, strict 1-NPC-1-room + lockedNpcPositions, multi-room npcPlacements, and room droppedItems!
 */
export async function scanWorldSeparateLane({ apiConfig, chatId, chatMessages = [], scanDepth = 10 }) {
  const depth = Math.max(3, Math.min(30, Number(scanDepth) || 10));
  const recent = chatMessages
    .filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-depth)
    .map((m) => `${m.name || (m.is_user ? 'User' : 'Char')}: ${m.mes.trim().slice(0, 500)}`)
    .join('\n---\n');

  const state = await storage.loadChatState(chatId);
  let w = ensureWorldStateShape(state.world);
  const existingTree = buildLocationAtlasTreeLines(w).join('\n');
  const knownCast = Object.keys(state.relations?.npcs || {});

  const systemPrompt = [
    'คุณคือผู้สแกนแผนที่ฉาก ตำแหน่งตัวละคร และสิ่งของ (SillyCore World Atlas v4)',
    'สรุปพิกัดปัจจุบันแบบลำดับชั้น (เช่น ["บ้านทาวน์เฮ้าส์","ชั้น 1","ห้องครัว"]), ตัวละครที่อยู่แต่ละห้อง (1 คนอยู่ได้ห้องเดียว), ของที่วางทิ้งไว้ในห้อง, สิ่งของติดตัว, อาการร่างกาย และข้อมูลโลก',
    'กติกาเคร่งครัด: หากเป็นสถานที่ที่มีอยู่แล้วใน [ผังสถานที่เดิม] ให้ใช้ชื่อเดิมทุกตัวอักษร ห้ามตั้งชื่อซ้ำหรือเปลี่ยนชื่อใหม่',
    'ตอบเป็น JSON Object เท่านั้น ไม่มี markdown fence:',
    '{"currentLocation":{"path":["โซนหลัก","ชั้น/ส่วน (ถ้ามี)","ห้องปัจจุบัน"],"name":"ชื่อห้องปัจจุบัน","description":"บรรยากาศ/รายละเอียดฉาก 1-2 ประโยค","present":["ชื่อตัวละครในห้องนี้"]},"npcPlacements":[{"npc":"ชื่อตัวละคร","locationName":"ชื่อห้องที่ตัวละครอยู่"}],"droppedItems":[{"name":"ชื่อสิ่งของที่วางทิ้งไว้","locationName":"ชื่อห้องที่วางไว้","description":"รายละเอียดสั้น","qty":1}],"inventory":[{"kind":"item|body|wardrobe|environment","name":"ชื่อ","owner":"ชื่อเจ้าของหรือฉากกลาง","description":"รายละเอียดสั้น","qty":1}],"kbEntries":[{"category":"location|wardrobe|health|item|environment|other","name":"ชื่อ","owner":"","description":"คำอธิบายสั้น"}]}',
  ].join('\n');

  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'world')) {
    const lb = await readActiveLorebookContext({
      chatText: `${existingTree}\n${recent}`,
      maxTokens: Math.min(2000, Number(settings.lorebook?.readTokenBudget) || 1600),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const userPrompt = [
    `[ผังสถานที่เดิมที่มีอยู่แล้ว]\n${existingTree || '(ยังไม่มี)'}`,
    knownCast.length ? `[รายชื่อตัวละครที่รู้จัก (Cast)]\n${knownCast.join(', ')}` : '',
    lorebookText ? `[ACTIVE LOREBOOK — ข้อมูลสถานที่และโลกใน Lorebook]\n${lorebookText}` : '',
    `[บทสนทนาล่าสุด (${depth} ข้อความ)]\n${recent || '(ยังไม่มีบทสนทนา)'}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const res = await runSeparateLaneRequest({
    systemPrompt,
    userPrompt,
    apiConfig,
    lane: 'scanner',
    moduleId: 'world',
    maxTokens: 2048,
    temperature: 0.3,
  });
  const parsed = parseTolerantJSON(res.content);
  if (!parsed.ok || !parsed.data) throw new Error('สแกนฉากไม่สำเร็จ — ลองใหม่อีกครั้ง');

  // 1. Upsert multi-level location chain with strict anti-duplicate & 1-NPC-1-room + lock protection
  const curLoc = parsed.data.currentLocation;
  let finalNode = null;
  if (curLoc) {
    const rawChain =
      Array.isArray(curLoc.path) && curLoc.path.length
        ? curLoc.path.map((s) => String(s || '').trim()).filter(Boolean)
        : [curLoc.parentName, curLoc.name].map((s) => String(s || '').trim()).filter(Boolean);

    let parentId = '';
    for (let i = 0; i < rawChain.length; i++) {
      const segName = rawChain[i];
      const isLeaf = i === rawChain.length - 1;
      const up = upsertWorldLocation(
        w,
        {
          name: segName,
          parentId,
          description: isLeaf ? curLoc.description || '' : '',
          present: isLeaf && Array.isArray(curLoc.present) ? curLoc.present : [],
          pinned: i === 0 || isLeaf,
          iconType: i === 0 ? 'zone' : isLeaf ? 'room' : 'floor',
        },
        { mergeOnDuplicate: true, respectNpcLocks: true }
      );
      w = up.world;
      if (up.node) {
        parentId = up.node.id;
        finalNode = up.node;
      }
    }

    if (finalNode) {
      w.currentLocationId = finalNode.id;
      w.liveScene.location = getLocationBreadcrumb(w.locations, finalNode.id);
      if (curLoc.description) w.liveScene.weather = curLoc.description;
    }
  }

  // 1b. Apply multi-room NPC placements (when autoPlaceMode !== 'manual'), respecting lockedNpcPositions
  let placedCount = 0;
  if (w.autoPlaceMode !== 'manual' && Array.isArray(parsed.data.npcPlacements) && parsed.data.npcPlacements.length) {
    const placedRes = applyNpcPlacements(w, parsed.data.npcPlacements, { respectLocks: true });
    w = placedRes.world;
    placedCount = placedRes.placedCount;
  }

  // 2. Upsert Room Dropped Items (linked to locationId)
  let droppedCount = 0;
  if (Array.isArray(parsed.data.droppedItems)) {
    for (const drop of parsed.data.droppedItems) {
      if (!drop?.name) continue;
      const targetLocName = normalizeLocationName(drop.locationName || '');
      const matchedLoc = targetLocName
        ? w.locations.find((l) => normalizeLocationName(l.name) === targetLocName)
        : null;
      const locId = matchedLoc?.id || finalNode?.id || w.currentLocationId || '';
      if (!locId) continue;
      const normName = normalizeLocationName(drop.name);
      const alreadyInRoom = w.inventory.some(
        (x) => x.locationId === locId && normalizeLocationName(x.name) === normName
      );
      if (!alreadyInRoom) {
        const dropRes = dropItemInRoom(w, {
          name: drop.name,
          description: drop.description || '',
          qty: Number(drop.qty) || 1,
          locationId: locId,
        });
        w = dropRes.world;
        droppedCount += 1;
      }
    }
  }

  // 3. Upsert Inventory / Body / Wardrobe / Env (dedup by normalized name + owner)
  let addedInv = 0;
  for (const item of parsed.data.inventory || []) {
    if (!item?.name) continue;
    const owner = item.owner || 'ฉากกลาง';
    const normItem = normalizeLocationName(item.name);
    const exists = w.inventory.some(
      (x) => !x.locationId && normalizeLocationName(x.name) === normItem && x.owner === owner
    );
    if (!exists) {
      w.inventory.unshift(createWorldInventoryItem({ ...item, owner }));
      addedInv += 1;
    }
  }

  // 4. Upsert KB (dedup by normalized name)
  let addedKb = 0;
  for (const item of parsed.data.kbEntries || []) {
    if (!item?.name) continue;
    const normKb = normalizeLocationName(item.name);
    const exists = w.knowledgeBase.some((e) => normalizeLocationName(e.name) === normKb);
    if (!exists) {
      w.knowledgeBase.unshift(createWorldKbEntry(item));
      addedKb += 1;
    }
  }

  const currentLocationName = finalNode?.name || w.liveScene.location || '';
  state.world = w;
  await storage.saveChatState(chatId, state);
  eventBus.emit('world:updated', { chatId, currentLocationName, placedCount, droppedCount, addedInv, addedKb });
  return { world: w, currentLocationName, placedCount, droppedCount, addedInv, addedKb };
}

/**
 * Export World Atlas Locations (with hierarchy) & Knowledge Base entries into Native ST Lorebook
 * (or portable ST World Info JSON when running in Preview Workbench).
 */
export function buildWorldLorebookEntries(worldData) {
  const w = ensureWorldStateShape(worldData);
  const entries = [];

  for (const loc of w.locations || []) {
    if (!loc?.name) continue;
    const path = getLocationBreadcrumb(w.locations, loc.id);
    const subRooms = (w.locations || [])
      .filter((child) => child.parentId === loc.id)
      .map((child) => child.name);
    const parts = [
      `พิกัด: ${path}`,
      loc.description ? `รายละเอียด: ${loc.description}` : '',
      subRooms.length ? `พื้นที่/ห้องย่อยภายใน: ${subRooms.join(', ')}` : '',
      Array.isArray(loc.present) && loc.present.length ? `ผู้ที่มักอยู่บริเวณนี้: ${loc.present.join(', ')}` : '',
    ].filter(Boolean);

    entries.push({
      comment: `[World Location] ${loc.name}`,
      keys: [loc.name, path].filter(Boolean),
      content: parts.join('\n'),
      constant: Boolean(loc.pinned),
    });
  }

  for (const kb of w.knowledgeBase || []) {
    if (!kb?.name || kb.active === false) continue;
    entries.push({
      comment: `[World KB] ${kb.name}`,
      keys: [kb.name, kb.owner].filter(Boolean),
      content: `[${kb.category || 'world'}] ${kb.name}${kb.owner ? ` (เจ้าของ: ${kb.owner})` : ''}: ${kb.description || ''}`,
      constant: false,
    });
  }

  return entries;
}

export async function exportWorldToLorebook(worldData, worldName = '') {
  return exportEntriesToLorebook(worldName, buildWorldLorebookEntries(worldData));
}

/* ──────────────────────── WORLD ATLAS v4: LIVE NPC TOKENS & AI AUTO-PLACEMENT ──────────────────────── */

const NPC_TOKEN_PALETTE = ['#f9a8d4', '#7dd3fc', '#fde68a', '#86efac', '#c4b5fd', '#fdba74', '#67e8f9', '#fca5a5'];

export function buildNpcTokenMeta(name = '') {
  const clean = String(name || '').trim();
  const isPlayer = /^(ผู้เล่น|คุณ|user|player|me|ฉัน|เรา)$/i.test(clean);
  if (isPlayer) {
    return { name: clean, initial: '★', color: '#38bdf8', isPlayer: true };
  }
  let hash = 0;
  for (let i = 0; i < clean.length; i++) hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  return {
    name: clean,
    initial: Array.from(clean)[0] || '?',
    color: NPC_TOKEN_PALETTE[hash % NPC_TOKEN_PALETTE.length],
    isPlayer: false,
  };
}

/**
 * Move an NPC token atomically to a target location (enforces 1-character-1-room consistency).
 * Pass targetLocId = '__unplaced__' or '' to remove the NPC from the map.
 * @param {any} worldData
 * @param {string} npcName
 * @param {string} targetLocId
 */
export function moveNpcToLocation(worldData, npcName = '', targetLocId = '') {
  const w = ensureWorldStateShape(worldData);
  const who = String(npcName || '').trim();
  if (!who) return w;

  const nextLocations = w.locations.map((loc) => {
    const cleaned = (Array.isArray(loc.present) ? loc.present : []).filter((p) => String(p || '').trim() !== who);
    if (targetLocId && targetLocId !== '__unplaced__' && loc.id === targetLocId) {
      return { ...loc, present: [...cleaned, who], updatedAt: Date.now() };
    }
    return cleaned.length !== (loc.present || []).length ? { ...loc, present: cleaned } : loc;
  });

  return { ...w, locations: nextLocations, npcPlacementsUpdatedAt: Date.now() };
}

/**
 * Toggle Pin/Lock on an NPC's map placement so Auto-Scan / Piggyback / AI Auto-Place won't move them.
 */
export function toggleNpcPlacementLock(worldData, npcName = '') {
  const w = ensureWorldStateShape(worldData);
  const who = String(npcName || '').trim();
  if (!who) return { world: w, locked: false };
  const set = new Set(w.lockedNpcPositions || []);
  let locked = false;
  if (set.has(who)) {
    set.delete(who);
    locked = false;
  } else {
    set.add(who);
    locked = true;
  }
  return { world: { ...w, lockedNpcPositions: [...set] }, locked };
}

/**
 * List items currently dropped/placed inside a specific Blueprint room.
 */
export function getRoomDroppedItems(worldData, locId = '') {
  const w = ensureWorldStateShape(worldData);
  if (!locId) return [];
  return w.inventory.filter((it) => it && it.locationId === locId);
}

/**
 * Drop an existing inventory item (by itemId) or create a new item directly inside a specific room.
 * Deduplicates by normalized item name within the same room.
 */
export function dropItemInRoom(worldData, { itemId = '', name = '', description = '', qty = 1, locationId = '' } = {}) {
  const w = ensureWorldStateShape(worldData);
  const cleanLocId = String(locationId || '').trim();
  if (!cleanLocId || !w.locations.some((l) => l.id === cleanLocId)) {
    return { world: w, item: null, changed: false };
  }

  if (itemId) {
    let targetItem = null;
    const nextInv = w.inventory.map((it) => {
      if (it.id !== itemId) return it;
      targetItem = { ...it, locationId: cleanLocId, owner: 'วางในห้อง', equipped: false, updatedAt: Date.now() };
      return targetItem;
    });
    return { world: { ...w, inventory: nextInv }, item: targetItem, changed: Boolean(targetItem) };
  }

  const cleanName = String(name || '').trim();
  if (!cleanName) return { world: w, item: null, changed: false };
  const norm = normalizeLocationName(cleanName);
  const existing = w.inventory.find((it) => it.locationId === cleanLocId && normalizeLocationName(it.name) === norm);
  if (existing) {
    const merged = {
      ...existing,
      description: description?.trim() ? description.trim() : existing.description,
      qty: Math.max(1, (Number(existing.qty) || 1) + Math.max(0, Number(qty) || 0)),
      updatedAt: Date.now(),
    };
    const nextInv = w.inventory.map((it) => (it.id === existing.id ? merged : it));
    return { world: { ...w, inventory: nextInv }, item: merged, changed: true };
  }

  const created = createWorldInventoryItem({
    name: cleanName,
    description,
    qty,
    kind: 'item',
    owner: 'วางในห้อง',
    locationId: cleanLocId,
  });
  return { world: { ...w, inventory: [created, ...w.inventory] }, item: created, changed: true };
}

/**
 * Pick up a room-dropped item back into a character's inventory bag.
 */
export function pickUpRoomItem(worldData, itemId = '', newOwner = 'ผู้เล่น') {
  const w = ensureWorldStateShape(worldData);
  if (!itemId) return { world: w, item: null, changed: false };
  let picked = null;
  const nextInv = w.inventory.map((it) => {
    if (it.id !== itemId) return it;
    picked = { ...it, locationId: '', owner: String(newOwner || 'ผู้เล่น').trim(), updatedAt: Date.now() };
    return picked;
  });
  return { world: { ...w, inventory: nextInv }, item: picked, changed: Boolean(picked) };
}

/**
 * Apply batch NPC placements [{ name, location }] onto the World Atlas with anti-duplicate room resolution.
 * Respects `lockedNpcPositions` when `respectLocks` is true (default).
 * @param {any} worldData
 * @param {Array<{ name?: string, who?: string, location?: string, at?: string, parentHint?: string }>} placements
 * @param {{ createMissingRooms?: boolean, respectLocks?: boolean }} [opts]
 */
export function applyNpcPlacements(worldData, placements = [], { createMissingRooms = true, respectLocks = true } = {}) {
  let w = ensureWorldStateShape(worldData);
  const lockedSet = new Set(respectLocks ? w.lockedNpcPositions || [] : []);
  let placedCount = 0;
  let skippedLocked = 0;
  let createdRooms = 0;

  for (const item of Array.isArray(placements) ? placements : []) {
    const who = String(item?.name || item?.who || '').trim();
    const locName = String(item?.location || item?.at || '').trim();
    if (!who || !locName) continue;
    if (lockedSet.has(who)) {
      skippedLocked += 1;
      continue;
    }

    let target = findDuplicateLocation(w.locations, locName);
    if (!target) {
      // Soft substring match against existing rooms before creating a new node
      const targetNorm = normalizeLocationName(locName);
      target =
        w.locations.find((l) => {
          const ln = normalizeLocationName(l.name);
          return ln && targetNorm && (ln.includes(targetNorm) || targetNorm.includes(ln));
        }) || null;
    }

    if (!target && createMissingRooms) {
      let parentId = '';
      if (item?.parentHint) {
        const parentNode = findDuplicateLocation(w.locations, item.parentHint);
        if (parentNode) parentId = parentNode.id;
      }
      const up = upsertWorldLocation(w, { name: locName, parentId, iconType: parentId ? 'room' : 'zone' }, { mergeOnDuplicate: true });
      w = up.world;
      target = up.node;
      if (target && !up.wasMerged) createdRooms += 1;
    }

    if (target) {
      w = moveNpcToLocation(w, who, target.id);
      placedCount += 1;
    }
  }

  return { world: w, placedCount, skippedLocked, createdRooms };
}

/**
 * Zero-API local smart NPC auto-placement: scans recent messages (newest first) for NPC + room co-occurrences.
 * Falls back to currentLocationId for NPCs mentioned in the latest reply without another room clue.
 * Respects `lockedNpcPositions` so user-locked NPCs stay put.
 * @param {any} worldData
 * @param {any[]} [chatMessages]
 * @param {string[]} [knownNpcNames]
 */
export function inferLocalNpcPlacements(worldData, chatMessages = [], knownNpcNames = []) {
  let w = ensureWorldStateShape(worldData);
  if (!w.locations.length) return { world: w, placedCount: 0, skippedLocked: 0, assignments: [] };

  const lockedSet = new Set(w.lockedNpcPositions || []);
  const names = Array.from(
    new Set(
      [
        ...(Array.isArray(knownNpcNames) ? knownNpcNames : []),
        ...w.locations.flatMap((l) => (Array.isArray(l.present) ? l.present : [])),
      ]
        .map((s) => String(s || '').trim())
        .filter(Boolean)
    )
  );
  if (!names.length) return { world: w, placedCount: 0, skippedLocked: 0, assignments: [] };

  // Sort locations longest-name-first so "ห้องนั่งเล่น" matches before "ห้อง"
  const sortedLocs = [...w.locations].sort((a, b) => String(b.name || '').length - String(a.name || '').length);
  const recent = (Array.isArray(chatMessages) ? chatMessages : [])
    .filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-16)
    .reverse();

  const assignments = [];
  const placedSet = new Set();
  let skippedLocked = 0;

  for (const who of names) {
    if (lockedSet.has(who)) {
      skippedLocked += 1;
      continue;
    }
    let matchedLoc = null;
    let mentionedAtAll = false;
    for (const msg of recent) {
      const txt = msg.mes;
      if (!txt.includes(who)) continue;
      mentionedAtAll = true;
      for (const loc of sortedLocs) {
        if (loc.name && txt.includes(loc.name)) {
          matchedLoc = loc;
          break;
        }
      }
      if (matchedLoc) break;
    }

    if (!matchedLoc && mentionedAtAll && w.currentLocationId) {
      matchedLoc = w.locations.find((l) => l.id === w.currentLocationId) || null;
    }

    if (matchedLoc) {
      w = moveNpcToLocation(w, who, matchedLoc.id);
      assignments.push({ name: who, location: matchedLoc.name, locationId: matchedLoc.id });
      placedSet.add(who);
    }
  }

  return { world: w, placedCount: placedSet.size, skippedLocked, assignments };
}

/**
 * Separate-Lane AI Auto-Placement: assigns every known NPC to the best room on the Blueprint Map.
 */
export async function autoPlaceNpcsSeparateLane({
  apiConfig,
  worldData = null,
  chatId = '',
  chatMessages = [],
  knownNpcNames = [],
  scanDepth = 12,
}) {
  const state = chatId ? await storage.loadChatState(chatId) : null;
  let w = ensureWorldStateShape(worldData || state?.world || {});
  const lockedSet = new Set(w.lockedNpcPositions || []);
  const castNames = Array.from(
    new Set(
      [
        ...(Array.isArray(knownNpcNames) ? knownNpcNames : []),
        ...Object.keys(state?.relations?.npcs || {}),
        ...w.locations.flatMap((l) => (Array.isArray(l.present) ? l.present : [])),
      ]
        .map((s) => String(s || '').trim())
        .filter((s) => s && !lockedSet.has(s))
    )
  );
  if (!castNames.length) throw new Error('ยังไม่มีรายชื่อตัวละคร (ที่ไม่ได้ล็อกตำแหน่ง) ให้จัดวางบนแผนที่');

  const depth = Math.max(4, Math.min(30, Number(scanDepth) || 12));
  const recent = (chatMessages || [])
    .filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-depth)
    .map((m) => `${m.name || (m.is_user ? 'User' : 'Char')}: ${m.mes.trim().slice(0, 420)}`)
    .join('\n---\n');

  const existingTree = buildLocationAtlasTreeLines(w).join('\n');
  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'world')) {
    const lb = await readActiveLorebookContext({
      chatText: `${castNames.join(', ')}\n${existingTree}\n${recent}`,
      maxTokens: Math.min(1600, Number(settings.lorebook?.readTokenBudget) || 1400),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const systemPrompt = [
    'คุณคือผู้ช่วยจัดวางตำแหน่งตัวละครบนแผนที่ (SillyCore World Atlas v4.1)',
    'ระบุว่าตัวละครแต่ละคนอยู่ที่ห้อง/สถานที่ใดในตอนนี้จาก [ผังสถานที่เดิม] และบทสนทนาล่าสุด',
    'กติกาเคร่งครัด: ใช้ชื่อสถานที่จาก [ผังสถานที่เดิม] ก่อนเสมอ หากยังไม่มีห้องนั้นจึงตั้งชื่อห้องใหม่ได้และระบุ parentHint',
    'ตอบเป็น JSON Array เท่านั้น ไม่มี markdown fence:',
    '[{"who":"ชื่อตัวละคร","at":"ชื่อสถานที่ที่ตัวละครอยู่","parentHint":"ชื่อโซนแม่ถ้าเป็นห้องใหม่"}]',
  ].join('\n');

  const userPrompt = [
    `[รายชื่อตัวละครทั้งหมด]\n${castNames.join(', ')}`,
    `[ผังสถานที่เดิม]\n${existingTree || '(ยังไม่มี)'}`,
    lorebookText ? `[ACTIVE LOREBOOK]\n${lorebookText}` : '',
    `[บทสนทนาล่าสุด (${depth} ข้อความ)]\n${recent || '(ยังไม่มีบทสนทนา)'}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, lane: 'scanner', moduleId: 'world', maxTokens: 1200, temperature: 0.25 });
  const parsed = parseTolerantJSON(res.content);
  if (!parsed.ok || !Array.isArray(parsed.data)) {
    throw new Error('AI จัดวางตำแหน่งไม่สำเร็จ — ลองใหม่อีกครั้ง');
  }

  const applied = applyNpcPlacements(w, parsed.data, { createMissingRooms: true, respectLocks: true });
  w = applied.world;

  if (chatId && state) {
    state.world = w;
    await storage.saveChatState(chatId, state);
    eventBus.emit('world:updated', { chatId, placedCount: applied.placedCount });
  }

  return applied;
}

