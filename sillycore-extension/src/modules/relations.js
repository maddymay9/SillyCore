/**
 * SillyCore — Relations v4.0 (Relationship Web SVG + NPC↔NPC Links + Otome/VN Bond Folio + Active Moods + Milestones)
 *
 * Combines 100% legacy SillyCore depth with Living Character Psychology & Spatial Social Graph:
 *  - Relations v4 Relationship Web: Zero-API radial SVG graph (Player Hub + Cast Ring + NPC↔NPC curved arcs)
 *  - Canonical deduplicated NPC↔NPC links (ally / friend / family / rival / romance / tension / secret)
 *  - Stage Progression Card: Current Stage → Next Stage Target (% progress + explicit AI Behavioral Directive)
 *  - Active Temporary Moods Stack (multi-mood): auto-decays after each assistant turn
 *  - Pinnable Relationship Milestones timestamped with Story Clock
 *  - Full Legacy 3 Axes (-2000..2000): intimacy, romance, trust + Role Lock + 8 Presets + 4 Special States
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { storage } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { estimateTokensFast } from '../core/memorySearch.js';
import { eventBus } from '../core/eventBus.js';
import { readActiveLorebookContext, isLorebookReadEnabled, exportEntriesToLorebook } from '../core/lorebook.js';

export const REL_AXES = [
  { id: 'intimacy', label: 'ความสนิทสนม', min: -2000, max: 2000, romantic: false },
  { id: 'romance', label: 'ความโรแมนติก', min: -2000, max: 2000, romantic: true },
  { id: 'trust', label: 'ความไว้วางใจ', min: -2000, max: 2000, romantic: false },
];

export const REL_TIERS = [
  {
    id: 'enemy',
    min: -2000,
    max: -600,
    label: 'ศัตรู / บาดหมาง',
    en: 'Hostile',
    desc: 'มีความขุ่นเคืองชัดเจน ระแวงทุกการกระทำและพร้อมตั้งแง่ทันที',
    behavior: 'พูดจาเย็นชา ประชด หรือรักษาระยะห่างเชิงป้องกันตัว ไม่ยอมอ่อนข้อง่ายๆ',
  },
  {
    id: 'wary',
    min: -599,
    max: -150,
    label: 'ไม่ลงรอย / ระแวง',
    en: 'Wary',
    desc: 'ยังติดใจหรือไม่อยากไว้ใจ คอยจับตาดูเจตนาของอีกฝ่ายอยู่เสมอ',
    behavior: 'ตอบสั้น ระมัดระวังคำพูด และตั้งคำถามกับแรงจูงใจของอีกฝ่าย',
  },
  {
    id: 'strangers',
    min: -149,
    max: 99,
    label: 'คนแปลกหน้า',
    en: 'Strangers',
    desc: 'ยังไม่รู้จักกันดี รักษาระยะห่าง ความสุภาพ และความระมัดระวัง',
    behavior: 'รักษาระยะห่างสุภาพ ไม่เปิดเผยเรื่องส่วนตัวหรือจุดอ่อนง่ายๆ',
  },
  {
    id: 'acquaintance',
    min: 100,
    max: 349,
    label: 'คนรู้จัก',
    en: 'Acquaintance',
    desc: 'เริ่มคุ้นหน้าคุ้นตา พูดคุยได้ลื่นขึ้นแต่ยังคงกำแพงเรื่องส่วนตัวไว้',
    behavior: 'พูดคุยเป็นกันเองขึ้นเล็กน้อย สังเกตรายละเอียดอีกฝ่ายมากขึ้นแต่ยังไม่ก้าวก่าย',
  },
  {
    id: 'friends',
    min: 350,
    max: 649,
    label: 'เพื่อน / คุ้นเคย',
    en: 'Close Familiar',
    desc: 'สบายใจที่จะอยู่ด้วยกัน หยอกล้อหรือช่วยเหลือกันได้อย่างเป็นธรรมชาติ',
    behavior: 'ลดฟอร์มลง แสดงความห่วงใยผ่านการกระทำ และเริ่มยอมให้เข้ามาในพื้นที่ส่วนตัวบ้าง',
  },
  {
    id: 'confidant',
    min: 650,
    max: 999,
    label: 'สนิทใจมาก',
    en: 'Confidant',
    desc: 'เชื่อใจในระดับลึก ยอมเผยความอ่อนแอและเรื่องลับที่ไม่บอกคนอื่น',
    behavior: 'เปิดใจคุยเรื่องสำคัญ ยืนข้างอีกฝ่ายอย่างชัดเจน และใส่ใจอารมณ์เล็กๆ น้อยๆ',
  },
  {
    id: 'cherished',
    min: 1000,
    max: 1499,
    label: 'คนสำคัญ / คนรัก',
    en: 'Cherished',
    desc: 'ผูกพันลึกซึ้ง เป็นคนแรกที่นึกถึงทั้งยามสุขและยามกังวล',
    behavior: 'แสดงความอ่อนโยนเฉพาะตัว หวงแหน และให้ความสำคัญกับความรู้สึกของอีกฝ่ายเหนือคนอื่น',
  },
  {
    id: 'soulbound',
    min: 1500,
    max: 2000,
    label: 'คู่ชีวิต / ผูกพันลึกซึ้ง',
    en: 'Devoted',
    desc: 'เข้าใจกันแทบไม่ต้องเอ่ยคำ ยอมรับทั้งด้านสว่างและด้านมืดของกันและกัน',
    behavior: 'สื่อสารด้วยความไว้วางใจเต็มเปี่ยม สงบมั่นคงเมื่ออยู่ใกล้ และพร้อมปกป้องกันในทุกสถานการณ์',
  },
];

export const REL_PRESETS = [
  { id: 'strangers', label: 'คนแปลกหน้า (เริ่มต้น 0)', values: { intimacy: 0, romance: 0, trust: 0 } },
  { id: 'strangers_to_lovers', label: 'Strangers → Lovers', values: { intimacy: 80, romance: 30, trust: 50 } },
  { id: 'childhood_friends', label: 'เพื่อนสมัยเด็ก', values: { intimacy: 900, romance: 100, trust: 850 } },
  { id: 'enemies_to_lovers', label: 'Enemies to Lovers', values: { intimacy: 200, romance: 150, trust: -300 } },
  { id: 'rivals', label: 'คู่แข่ง (Rivals)', values: { intimacy: 150, romance: 0, trust: -120 } },
  { id: 'close_friends', label: 'เพื่อนสนิท', values: { intimacy: 650, romance: 0, trust: 550 } },
  { id: 'established_lovers', label: 'คนรักกันอยู่แล้ว', values: { intimacy: 1200, romance: 1200, trust: 1000 } },
  { id: 'family_mentor', label: 'ครอบครัว / อาจารย์ (ไม่จีบ)', values: { intimacy: 1000, romance: 0, trust: 1200 }, role: 'supporting' },
];

export const REL_STATES = [
  {
    id: 'state_toxic',
    label: 'คนรักที่ไม่ไว้ใจกัน (Toxic Tension)',
    check: (v) => v.romance >= 600 && v.trust < 200,
    directive: 'มีความรู้สึกหลงใหลลึกซึ้งแต่ยังไม่ไว้ใจเต็มที่ — แสดงความห่วงใยปนความระแวง หวง หรือซ่อนความรู้สึกจริงบางส่วน',
  },
  {
    id: 'state_guarded',
    label: 'สนิทแต่ไม่เปิดใจ (Guarded Closeness)',
    check: (v) => v.intimacy >= 600 && v.trust < 0,
    directive: 'คุยเล่นและใช้ชีวิตร่วมกันได้อย่างคุ้นเคย แต่จะเลี่ยงหรือตัดบททันทีเมื่อแตะเรื่องส่วนตัวหรือจุดอ่อน',
  },
  {
    id: 'state_loyal_cold',
    label: 'ไว้ใจได้แต่เย็นชา (Loyal but Cold)',
    check: (v) => v.trust >= 700 && v.romance < 0,
    directive: 'เชื่อใจในฝีมือและคำพูดของอีกฝ่ายอย่างเต็มที่ แต่รักษาระยะห่างทางอารมณ์ชัดเจน ไม่หวั่นไหวเชิงชู้สาว',
  },
  {
    id: 'state_slow_spark',
    label: 'เคมีเริ่มก่อตัว (Slow Spark)',
    check: (v) => v.romance >= 150 && v.romance < 600 && v.trust >= 200,
    directive: 'เริ่มรู้สึกพิเศษและสังเกตรายละเอียดเล็กๆ ของอีกฝ่ายมากขึ้น แต่ยังคงเก็บอาการไว้ตามนิสัยเดิม',
  },
];

export const REL_MOODS = ['สงบ', 'อบอุ่น', 'ขี้เล่น', 'ประหม่า', 'ระแวดระวัง', 'หงุดหงิด', 'กังวล', 'น้อยใจ', 'จริงจัง', 'หวั่นไหว'];

export const REL_LOVE_LANGUAGES = [
  { id: 'acts', label: 'การกระทำและการดูแล (Acts of Service)' },
  { id: 'time', label: 'เวลาที่มีคุณภาพ (Quality Time)' },
  { id: 'words', label: 'คำพูดให้กำลังใจ (Words of Affirmation)' },
  { id: 'touch', label: 'การสัมผัสใกล้ชิด (Physical Touch)' },
  { id: 'gifts', label: 'ของขวัญ/ความใส่ใจเล็กๆ (Receiving Gifts)' },
];

export const REL_SCAN_DEPTHS = [3, 5, 8, 12, 20];

export const STORY_CAST_MODES = [
  {
    id: 'single',
    label: 'ตัวละครหลักเดี่ยว (1v1)',
    shortLabel: '1v1 เดี่ยว',
    desc: 'โฟกัสที่ตัวละครหลักของการ์ด 1 คนเต็มที่ เหมาะกับแนวโรแมนซ์จีบหนุ่ม/สาว ไม่แตก NPC เกินจำเป็น',
    allowAutoNewNpcs: false,
  },
  {
    id: 'rpg',
    label: 'โลก RPG / หลายตัวละคร',
    shortLabel: 'RPG หลายตัว',
    desc: 'ติดตามตัวละครหลักและ NPC สำคัญหลายคนพร้อมกัน แยกสายความรักกับตัวละครสมทบอัตโนมัติ (ซิงก์ร่วมกับ Phone Suite)',
    allowAutoNewNpcs: true,
  },
  {
    id: 'custom',
    label: 'กำหนดเอง (Custom Cast)',
    shortLabel: 'กำหนดเอง',
    desc: 'กำหนดรายชื่อตัวละคร บทบาท และกติกาโลกเองทั้งหมดตามสไตล์เรื่องที่คุณต้องการ',
    allowAutoNewNpcs: false,
  },
];

export function ensureCastSetupShape(raw = {}) {
  const s = raw && typeof raw === 'object' ? raw : {};
  const mode = ['single', 'rpg', 'custom'].includes(s.mode) ? s.mode : 'single';
  return {
    mode,
    configured: Boolean(s.configured),
    customRule: String(s.customRule || '').trim(),
    allowAutoNewNpcs: typeof s.allowAutoNewNpcs === 'boolean' ? s.allowAutoNewNpcs : mode === 'rpg',
    scannedAt: s.scannedAt || null,
  };
}

/**
 * Instant Zero-API helper to inspect the active SillyTavern character card (for 1v1 Single Mode).
 * @param {any} stContext
 */
export function detectPrimaryCardCharacter(stContext = null) {
  const ctx = stContext || (typeof globalThis !== 'undefined' && globalThis.SillyTavern?.getContext?.()) || null;
  if (!ctx) return null;
  const charObj = Array.isArray(ctx.characters) && typeof ctx.characterId !== 'undefined' ? ctx.characters[ctx.characterId] : null;
  const name = String(ctx.name2 || charObj?.name || '').trim();
  if (!name) return null;
  const desc = String(charObj?.description || charObj?.personality || '').trim();
  return {
    name,
    role: 'love_interest',
    presetId: 'strangers_to_lovers',
    mood: 'สงบ',
    intro: desc ? `${desc.slice(0, 120)}${desc.length > 120 ? '…' : ''}` : 'ตัวละครหลักจากการ์ดปัจจุบัน',
    source: 'character_card',
  };
}

/**
 * Compute Bond Card visual aura, true semantic color & meaningful 0-100% gauge from actual axes.
 * Never paints low-romance or hostile/stranger love_interest cards bright pink!
 */
export function computeBondVisualMeta(profile = {}) {
  const p = ensureRelationProfileShape(profile);
  const { intimacy, romance, trust } = p.axes;
  const isSupporting = p.role === 'supporting';
  const isTension = trust < -80 || intimacy < -150;
  const isRomanticActive = !isSupporting && !isTension && romance >= 200;

  // Meaningful 0-100% score (0 romance = 0%, NOT 50%!)
  const positiveBond = Math.max(0, Math.min(100, Math.round(((Math.max(0, intimacy) + Math.max(0, trust)) / 2400) * 100)));
  const penalty = trust < 0 ? Math.min(55, Math.round((Math.abs(trust) / 1000) * 55)) : 0;
  const heartPct = isRomanticActive
    ? Math.max(10, Math.min(100, Math.round((romance / 2000) * 100)))
    : Math.max(0, Math.min(100, positiveBond - penalty));

  let aura = 'neutral';
  let color = '#94a3b8';
  let crest = 'compass';
  let stateTag = 'ดูท่าที';
  let auraLabel = 'ยังไม่สนิท · กำลังทำความรู้จัก';

  if (isTension) {
    aura = 'tension';
    color = '#f87171';
    crest = 'alert';
    stateTag = 'ระแวง / ตึงเครียด';
    auraLabel = trust < -300 ? 'กำแพงใจหนา · ไม่ไว้ใจสูง' : 'รักษาระยะห่างและยังระแวงกัน';
  } else if (isSupporting) {
    if (trust >= 400 || intimacy >= 450) {
      aura = 'blush-gold';
      color = '#fbbf24';
      crest = 'shield';
      stateTag = 'พันธมิตรใกล้ชิด';
      auraLabel = trust >= 700 ? 'พันธมิตรที่ไว้ใจได้เต็มเปี่ยม' : 'สายสัมพันธ์มิตรภาพที่มั่นคง';
    } else {
      aura = 'neutral';
      color = '#94a3b8';
      crest = 'star';
      stateTag = 'คนรู้จัก / สมทบ';
      auraLabel = 'สายสัมพันธ์มิตรภาพ / ตัวละครสมทบ';
    }
  } else if (romance >= 750) {
    aura = 'lover';
    color = '#f472b6';
    crest = 'heart';
    stateTag = 'คนรัก / ผูกพันลึก';
    auraLabel = 'หัวใจผูกพันลึกซึ้งชัดเจน';
  } else if (romance >= 200) {
    aura = 'crush';
    color = '#fb7185';
    crest = 'heart';
    stateTag = 'เริ่มหวั่นไหว';
    auraLabel = 'มีเคมีและแรงดึงดูดทางความรู้สึก';
  } else if (intimacy >= 250 || trust >= 300) {
    aura = 'friend';
    color = '#38bdf8';
    crest = 'star';
    stateTag = 'สนิท / เป็นมิตร';
    auraLabel = 'สนิทสนมและเริ่มเปิดใจมากขึ้น';
  }

  return { aura, color, crest, stateTag, auraLabel, heartPct, isSupporting, isTension, isRomanticActive };
}

export function getTierInfo(value = 0) {
  const n = Number(value) || 0;
  return REL_TIERS.find((t) => n >= t.min && n <= t.max) || REL_TIERS[2];
}

export function getTierLabel(value = 0) {
  return getTierInfo(value).label;
}

/**
 * Compute Stage Progression (Current Stage → Next Stage Target + % progress + AI Behavioral Directive).
 * @param {any} profile
 */
export function computeStageProgression(profile = {}) {
  const a = profile.axes || { intimacy: 0, romance: 0, trust: 0 };
  const composite =
    profile.role === 'supporting'
      ? Math.round((Number(a.intimacy || 0) + Number(a.trust || 0)) / 2)
      : Math.round((Number(a.intimacy || 0) * 0.4 + Number(a.romance || 0) * 0.35 + Number(a.trust || 0) * 0.25));

  const idx = Math.max(
    0,
    REL_TIERS.findIndex((t) => composite >= t.min && composite <= t.max)
  );
  const current = REL_TIERS[idx] || REL_TIERS[2];
  const next = REL_TIERS[idx + 1] || null;
  const span = Math.max(1, current.max - current.min + 1);
  const progressPct = next ? Math.max(2, Math.min(99, Math.round(((composite - current.min) / span) * 100))) : 100;

  return {
    composite,
    current,
    next,
    progressPct,
  };
}

export function createActiveMood({ label = '', intensity = 60, turnsLeft = 3, thought = '', tone = 'warm' } = {}) {
  return {
    id: `mood_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    label: String(label || 'หวั่นไหว').trim(),
    intensity: Math.max(10, Math.min(100, Number(intensity) || 60)),
    turnsLeft: Math.max(1, Math.min(12, Number(turnsLeft) || 3)),
    thought: String(thought || '').trim(),
    tone, // 'warm' | 'spark' | 'tense' | 'guarded'
  };
}

export function createMilestone({ text = '', tag = 'turning_point', storyTime = '', pinned = true } = {}) {
  return {
    id: `ms_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    text: String(text || '').trim(),
    tag: tag || 'turning_point',
    storyTime: storyTime || 'ล่าสุด',
    pinned: Boolean(pinned),
    createdAt: Date.now(),
  };
}

export function evaluateActiveStates(axes = {}) {
  const v = {
    intimacy: Number(axes.intimacy) || 0,
    romance: Number(axes.romance) || 0,
    trust: Number(axes.trust) || 0,
  };
  return REL_STATES.filter((st) => st.check(v));
}

export function ensureRelationProfileShape(raw = {}, fallbackName = 'Character') {
  const p = raw && typeof raw === 'object' ? raw : {};
  return {
    name: String(p.name || fallbackName).trim(),
    role: p.role === 'supporting' ? 'supporting' : 'love_interest',
    mood: p.mood || 'สงบ',
    axes: {
      intimacy: Number(p.axes?.intimacy) || 0,
      romance: p.role === 'supporting' ? 0 : Number(p.axes?.romance) || 0,
      trust: Number(p.axes?.trust) || 0,
    },
    loveLanguagePrimary: p.loveLanguagePrimary || 'acts',
    loveLanguageSecondary: p.loveLanguageSecondary || 'time',
    activeMoods: Array.isArray(p.activeMoods) ? p.activeMoods : [],
    milestones: Array.isArray(p.milestones) ? p.milestones : [],
    secrets: Array.isArray(p.secrets) ? p.secrets : [],
    diary: Array.isArray(p.diary) ? p.diary : [],
    lastThought: p.lastThought || '',
    updatedAt: p.updatedAt || Date.now(),
  };
}

export function createRelationProfile(name, { role = 'love_interest', presetId = 'strangers_to_lovers', mood = 'สงบ' } = {}) {
  const preset = REL_PRESETS.find((p) => p.id === presetId) || REL_PRESETS[0];
  const resolvedRole = preset.role || role;
  return ensureRelationProfileShape(
    {
      name,
      role: resolvedRole,
      mood,
      axes: {
        intimacy: preset.values.intimacy,
        romance: resolvedRole === 'supporting' ? 0 : preset.values.romance,
        trust: preset.values.trust,
      },
      activeMoods: [],
      milestones: [],
    },
    name
  );
}

/**
 * Nudge intensity (-10 / +10) of an active temporary mood.
 */
export function nudgeActiveMoodIntensity(profile, moodId, delta = 10) {
  const p = ensureRelationProfileShape(profile);
  const nextMoods = p.activeMoods
    .map((m) => (m.id === moodId ? { ...m, intensity: Math.max(0, Math.min(100, (Number(m.intensity) || 50) + delta)) } : m))
    .filter((m) => m.intensity > 0);
  return { ...p, activeMoods: nextMoods, updatedAt: Date.now() };
}

/**
 * Tick down temporary active moods across all NPCs after each assistant turn.
 * @param {Record<string, any>} npcsMap
 */
export function tickAllActiveMoods(npcsMap = {}) {
  const next = {};
  let changed = false;
  for (const [key, raw] of Object.entries(npcsMap || {})) {
    const p = ensureRelationProfileShape(raw, key);
    if (!p.activeMoods.length) {
      next[key] = p;
      continue;
    }
    changed = true;
    const ticked = p.activeMoods
      .map((m) => ({
        ...m,
        turnsLeft: (Number(m.turnsLeft) || 1) - 1,
        intensity: Math.max(15, (Number(m.intensity) || 50) - 10),
      }))
      .filter((m) => m.turnsLeft > 0);
    next[key] = { ...p, activeMoods: ticked };
  }
  return { npcs: next, changed };
}

/**
 * Apply delta changes with Delta Guard clamping + Reason Log + optional Active Mood / Milestone.
 * @param {any} profile
 * @param {{ deltas?: Record<string, number>, mood?: string, activeMood?: any, milestone?: any, reason?: string, thought?: string, maxDelta?: number, loveLanguageHit?: 'primary'|'secondary'|null }} update
 */
export function applyRelationDeltaWithGuard(
  profile,
  { deltas = {}, mood = '', activeMood = null, milestone = null, reason = '', thought = '', maxDelta = 120, loveLanguageHit = null } = {}
) {
  const p = ensureRelationProfileShape(profile);
  const clampLimit = Math.max(20, Math.min(400, Number(maxDelta) || 120));
  const mult = loveLanguageHit === 'primary' ? 1.5 : loveLanguageHit === 'secondary' ? 1.2 : 1.0;
  const nextAxes = { ...p.axes };
  const changes = [];

  for (const axis of REL_AXES) {
    if (axis.romantic && p.role === 'supporting') {
      nextAxes[axis.id] = 0;
      continue;
    }
    const rawDelta = Number(deltas[axis.id] || 0);
    if (!rawDelta) continue;
    const scaled = Math.round(rawDelta * mult);
    const guarded = Math.max(-clampLimit, Math.min(clampLimit, scaled));
    const before = Number(nextAxes[axis.id]) || 0;
    const after = Math.max(axis.min, Math.min(axis.max, before + guarded));
    nextAxes[axis.id] = after;
    changes.push({
      axisId: axis.id,
      label: axis.label,
      before,
      after,
      delta: after - before,
      clamped: Math.abs(scaled) > clampLimit,
    });
  }

  let nextActiveMoods = [...p.activeMoods];
  if (activeMood?.label) {
    nextActiveMoods = [
      createActiveMood(activeMood),
      ...nextActiveMoods.filter((m) => m.label !== activeMood.label),
    ].slice(0, 4);
  }

  let nextMilestones = [...p.milestones];
  if (milestone?.text) {
    nextMilestones = [createMilestone(milestone), ...nextMilestones].slice(0, 20);
  }

  const nextProfile = {
    ...p,
    axes: nextAxes,
    mood: mood || p.mood,
    activeMoods: nextActiveMoods,
    milestones: nextMilestones,
    lastThought: thought || p.lastThought,
    updatedAt: Date.now(),
    diary: [
      ...(changes.length || reason
        ? [
            {
              id: `rd_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
              reason: reason || 'อัปเดตความสัมพันธ์',
              changes,
              mood: mood || p.mood,
              createdAt: Date.now(),
            },
          ]
        : []),
      ...p.diary,
    ].slice(0, 30),
  };

  return { profile: nextProfile, changes };
}

/**
 * Compile compact Behavioral Cue Directive (Stage + Active Moods + Pinned Milestones + Multi-Axis States + NPC↔NPC Links).
 * @param {Record<string, any>} npcsMap
 * @param {string} [focusName]
 * @param {any[]} [npcLinks]
 */
export function buildRelationsBehavioralDirective(npcsMap = {}, focusName = '', npcLinks = []) {
  const profiles = Object.values(npcsMap || {}).map((p) => ensureRelationProfileShape(p));
  if (!profiles.length) return { text: '', tokens: 0, activeCount: 0 };

  const ordered = focusName
    ? [...profiles.filter((p) => p.name === focusName), ...profiles.filter((p) => p.name !== focusName)].slice(0, 4)
    : profiles.slice(0, 4);

  const lines = ['[SillyCore Relations — Stage, Active Moods & Behavioral Cues]'];
  for (const p of ordered) {
    const stage = computeStageProgression(p);
    const states = evaluateActiveStates(p.axes);
    lines.push(
      `• ${p.name} [${stage.current.label} (${stage.progressPct}%) · อารมณ์หลัก: ${p.mood}${p.role === 'supporting' ? ' · สายไม่จีบ' : ''}]`
    );
    lines.push(`  ↳ พฤติกรรมตามขั้น: ${stage.current.behavior}`);

    if (p.activeMoods.length) {
      const moodStr = p.activeMoods
        .slice(0, 3)
        .map((m) => `${m.label} ${m.intensity}% (เหลือ ${m.turnsLeft} เทิร์น${m.thought ? `: "${m.thought}"` : ''})`)
        .join(' | ');
      lines.push(`  ↳ อารมณ์ชั่วคราวที่ค้างอยู่: ${moodStr}`);
    }

    for (const st of states.slice(0, 1)) {
      lines.push(`  ↳ เคมีพิเศษ (${st.label}): ${st.directive}`);
    }

    const pinnedMs = p.milestones.filter((m) => m.pinned).slice(0, 2);
    if (pinnedMs.length) {
      lines.push(`  ↳ หมุดเหตุการณ์ที่จำขึ้นใจ: ${pinnedMs.map((m) => m.text).join(' / ')}`);
    }

    if (p.lastThought && !p.activeMoods.length) {
      lines.push(`  ↳ ความคิดในใจล่าสุด: ${p.lastThought}`);
    }
  }

  const validLinks = Array.isArray(npcLinks) ? npcLinks.filter((l) => l?.from && l?.to) : [];
  if (validLinks.length) {
    lines.push('สายสัมพันธ์ระหว่างตัวละคร (NPC ↔ NPC):');
    for (const lnk of validLinks.slice(0, 5)) {
      const meta = getLinkTypeMeta(lnk.type);
      lines.push(
        `  ↳ ${lnk.from} ↔ ${lnk.to} [${meta.label}${lnk.label ? ` · ${lnk.label}` : ''}]${lnk.note ? `: ${lnk.note}` : ''}`
      );
    }
  }

  const text = lines.join('\n');
  return { text, tokens: estimateTokensFast(text), activeCount: ordered.length };
}

export async function syncRelationsInjection(chatId, { enabled = false, focusName = '' } = {}) {
  if (!enabled) {
    injector.clearModulePrompt('relations');
    return { text: '', tokens: 0 };
  }
  const state = await storage.loadChatState(chatId);
  const built = buildRelationsBehavioralDirective(state.relations?.npcs || {}, focusName, state.relations?.links || []);
  injector.setModulePrompt('relations', built.text, {
    enabled: Boolean(built.text),
    depth: 2,
    label: `Relations Mind & Web (${built.activeCount})`,
  });
  return built;
}

/**
 * Separate-Lane AI Relationship & Mind Analyzer (outputs axes delta + activeMood + optional milestone).
 */
export async function analyzeRelationsSeparateLane({
  apiConfig,
  chatId,
  chatMessages = [],
  targetName = '',
  scanDepth = 6,
  maxDelta = 120,
}) {
  const state = await storage.loadChatState(chatId);
  const depth = Math.max(2, Math.min(25, Number(scanDepth) || 6));
  const recent = chatMessages
    .filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-depth)
    .map((m) => `${m.name || (m.is_user ? 'User' : 'Char')}: ${m.mes.trim().slice(0, 600)}`)
    .join('\n---\n');

  const npcs = state.relations?.npcs || {};
  const names = targetName ? [targetName] : Object.keys(npcs);
  if (!names.length) throw new Error('ยังไม่มีตัวละครในรายชื่อ Relations');

  const systemPrompt = [
    'คุณคือผู้วิเคราะห์จิตใจและความสัมพันธ์ตัวละครโรลเพลย์ (SillyCore Relations v3.5)',
    `ประเมินการเปลี่ยนแปลงค่าความสัมพันธ์ (ต่อแกนไม่เกิน ±${maxDelta}), อารมณ์ชั่วคราวที่ติดค้าง (intensity 10-100, turnsLeft 1-5) และหมุดเหตุการณ์สำคัญถ้ามีจุดเปลี่ยนจริง`,
    'ตอบเป็น JSON Array เท่านั้น ไม่มี markdown fence:',
    '[{"name":"ชื่อตัวละคร","deltas":{"intimacy":0,"romance":0,"trust":0},"mood":"อารมณ์หลัก","activeMood":{"label":"ชื่ออารมณ์ชั่วคราว","intensity":70,"turnsLeft":3,"thought":"เสียงในใจสั้นๆ 1 ประโยค"},"milestone":{"text":"เหตุการณ์จุดเปลี่ยนสำคัญ (เว้นว่างถ้าไม่มี)"},"thought":"ความคิดลึกๆ ในใจ","reason":"เหตุผลสั้นๆ ที่ค่าเปลี่ยน"}]',
  ].join('\n');

  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'relations')) {
    const lb = await readActiveLorebookContext({
      chatText: `${names.join(', ')}\n${recent}`,
      maxTokens: Math.min(1800, Number(settings.lorebook?.readTokenBudget) || 1400),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const userPrompt = [
    `[ตัวละครที่ติดตาม]\n${names
      .map((n) => {
        const p = ensureRelationProfileShape(npcs[n], n);
        return `- ${n} (${p.role}): intimacy=${p.axes.intimacy}, romance=${p.axes.romance}, trust=${p.axes.trust}, mood=${p.mood}`;
      })
      .join('\n')}`,
    lorebookText ? `[ACTIVE LOREBOOK — ข้อมูลพื้นหลังตัวละคร]\n${lorebookText}` : '',
    `[บทสนทนาล่าสุด (${depth} ข้อความ)]\n${recent}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, lane: 'scanner', moduleId: 'relations', maxTokens: 2048, temperature: 0.4 });
  const parsed = parseTolerantJSON(res.content);
  if (!parsed.ok || !Array.isArray(parsed.data)) {
    throw new Error('วิเคราะห์ความสัมพันธ์ไม่สำเร็จ — ลองใหม่อีกครั้ง');
  }

  const results = [];
  for (const item of parsed.data) {
    if (!item?.name) continue;
    const cur = ensureRelationProfileShape(npcs[item.name], item.name);
    const applied = applyRelationDeltaWithGuard(cur, {
      deltas: item.deltas || {},
      mood: item.mood || '',
      activeMood: item.activeMood?.label ? item.activeMood : null,
      milestone: item.milestone?.text ? { text: item.milestone.text, storyTime: state.storyClock?.time || 'ล่าสุด' } : null,
      reason: item.reason || '',
      thought: item.thought || '',
      maxDelta,
    });
    npcs[item.name] = applied.profile;
    results.push({ name: item.name, ...applied });
  }

  state.relations.npcs = npcs;
  await storage.saveChatState(chatId, state);
  eventBus.emit('relations:updated', { chatId, results });
  return results;
}

/**
 * Pre-Scan Cast Discovery from Character Card + Scenario + Recent Chat according to Story Cast Mode ('single' | 'rpg' | 'custom').
 * Returns preview candidate cards so the player can review, toggle, and adjust roles before importing into Relations (and future Phone).
 */
export async function scanCastFromContextSeparateLane({
  apiConfig,
  stContext = null,
  chatMessages = [],
  mode = 'rpg',
  customRule = '',
  scanDepth = 12,
}) {
  const ctx = stContext || (typeof globalThis !== 'undefined' && globalThis.SillyTavern?.getContext?.()) || null;
  const charObj =
    ctx && Array.isArray(ctx.characters) && typeof ctx.characterId !== 'undefined' ? ctx.characters[ctx.characterId] : null;

  const cardName = String(ctx?.name2 || charObj?.name || '').trim();
  const cardDesc = String(charObj?.description || '').trim().slice(0, 3200);
  const cardScenario = String(charObj?.scenario || '').trim().slice(0, 1400);
  const cardFirst = String(charObj?.first_mes || '').trim().slice(0, 1000);

  const depth = Math.max(4, Math.min(25, Number(scanDepth) || 12));
  const recent = (chatMessages || [])
    .filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-depth)
    .map((m) => `${m.name || (m.is_user ? 'User' : 'Char')}: ${m.mes.trim().slice(0, 420)}`)
    .join('\n---\n');

  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'relations')) {
    const lb = await readActiveLorebookContext({
      chatText: `${cardDesc}\n${cardScenario}\n${recent}`,
      charName: cardName,
      maxTokens: Math.min(2200, Number(settings.lorebook?.readTokenBudget) || 1600),
      includeConstant: true,
      includeAllFallback: true,
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const modeInstruction =
    mode === 'single'
      ? 'โหมดตัวละครหลักเดี่ยว (1v1): คืนรายชื่อเฉพาะตัวละครหลักเพียง 1 คนเท่านั้น พร้อมประเมิน Preset และภาษารักที่เข้ากับนิสัยของการ์ด'
      : mode === 'custom'
      ? `โหมดกำหนดเอง (Custom Cast): คัดตัวละครตามกติกาที่ผู้เล่นระบุอย่างเคร่งครัด (${customRule || 'คัดเฉพาะตัวละครหลักและตัวละครที่มีบทบาทสำคัญ'})`
      : 'โหมดโลก RPG / หลายตัวละคร: ค้นหาตัวละครหลักและ NPC สำคัญทั้งหมดที่ปรากฏในการ์ด/Scenario/Lorebook/บทสนทนา (สูงสุด 8 คน) และแยกว่าใครเป็น love_interest หรือ supporting (เช่น พ่อแม่ เพื่อนสนิท หัวหน้า)';

  const systemPrompt = [
    'คุณคือผู้ช่วยสแกนรายชื่อตัวละครประจำโลกโรลเพลย์ (SillyCore Cast Scanner v3.6)',
    modeInstruction,
    'ห้ามใส่ชื่อผู้เล่น ({{user}}) เข้ามาในรายการ',
    'presetId ที่ใช้ได้: strangers | strangers_to_lovers | childhood_friends | enemies_to_lovers | rivals | close_friends | established_lovers | family_mentor',
    'loveLanguagePrimary ที่ใช้ได้: acts | time | words | touch | gifts',
    'ตอบเป็น JSON Array เท่านั้น ไม่มี markdown fence:',
    '[{"name":"ชื่อตัวละคร","role":"love_interest|supporting","presetId":"strangers_to_lovers","mood":"อารมณ์ตั้งต้น","loveLanguagePrimary":"acts","intro":"บทบาทและนิสัยย่อ 1 ประโยค"}]',
  ].join('\n');

  const userPrompt = [
    cardName ? `[ชื่อการ์ดหลัก] ${cardName}` : '',
    cardDesc ? `[Character Description]\n${cardDesc}` : '',
    cardScenario ? `[Scenario]\n${cardScenario}` : '',
    lorebookText ? `[ACTIVE LOREBOOK]\n${lorebookText}` : '',
    cardFirst ? `[First Message]\n${cardFirst}` : '',
    recent ? `[บทสนทนาล่าสุด (${depth} ข้อความ)]\n${recent}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  if (!userPrompt.trim()) {
    throw new Error('ยังไม่พบข้อมูลการ์ดตัวละครหรือบทสนทนาให้สแกน');
  }

  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, lane: 'scanner', moduleId: 'relations', maxTokens: 2048, temperature: 0.35 });
  const parsed = parseTolerantJSON(res.content);
  if (!parsed.ok || !Array.isArray(parsed.data)) {
    throw new Error('สแกนรายชื่อตัวละครไม่สำเร็จ — ลองใหม่อีกครั้ง');
  }

  const validPresets = new Set(REL_PRESETS.map((p) => p.id));
  const validLL = new Set(REL_LOVE_LANGUAGES.map((l) => l.id));
  const seen = new Set();
  const candidates = [];

  for (const raw of parsed.data) {
    const cleanName = String(raw?.name || '').trim();
    if (!cleanName || seen.has(cleanName.toLowerCase())) continue;
    seen.add(cleanName.toLowerCase());
    candidates.push({
      name: cleanName,
      role: raw.role === 'supporting' ? 'supporting' : 'love_interest',
      presetId: validPresets.has(raw.presetId) ? raw.presetId : 'strangers_to_lovers',
      mood: String(raw.mood || 'สงบ').trim(),
      loveLanguagePrimary: validLL.has(raw.loveLanguagePrimary) ? raw.loveLanguagePrimary : 'acts',
      intro: String(raw.intro || '').trim(),
      selected: true,
    });
  }

  return mode === 'single' ? candidates.slice(0, 1) : candidates.slice(0, 8);
}

/**
 * Export tracked Relations NPC profiles & pinned milestones into Native ST Lorebook
 * (or portable ST World Info JSON in Preview Workbench).
 */
export function buildRelationsLorebookEntries(relationsData) {
  const npcs =
    relationsData && typeof relationsData.npcs === 'object' && relationsData.npcs !== null
      ? relationsData.npcs
      : relationsData && typeof relationsData === 'object'
        ? relationsData
        : {};
  const entries = [];

  for (const [key, raw] of Object.entries(npcs)) {
    const p = ensureRelationProfileShape(raw, key);
    if (!p.name) continue;
    const stage = computeStageProgression(p);
    const milestones = (p.milestones || []).slice(0, 4).map((m) => `• [${m.storyTime}] ${m.text}`);
    const content = [
      `ชื่อตัวละคร: ${p.name} (${p.role === 'supporting' ? 'ตัวละครสมทบ/คนรอบตัว' : 'ตัวละครหลัก/ความสัมพันธ์'})`,
      `ระดับความสัมพันธ์ปัจจุบัน: ${stage.current.label} (สนิทสนม ${p.axes.intimacy}, โรแมนติก ${p.axes.romance}, ไว้ใจ ${p.axes.trust})`,
      `อารมณ์หลัก: ${p.mood}${p.lastThought ? ` · ความในใจล่าสุด: ${p.lastThought}` : ''}`,
      milestones.length ? `เหตุการณ์สำคัญร่วมกัน:\n${milestones.join('\n')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    entries.push({
      comment: `[Relation] ${p.name}`,
      keys: [p.name],
      content,
      constant: p.role !== 'supporting',
    });
  }
  return entries;
}

export async function exportRelationsToLorebook(relationsData, worldName = '') {
  return exportEntriesToLorebook(worldName, buildRelationsLorebookEntries(relationsData));
}

/* ──────────────────────── RELATIONS v4: NPC↔NPC LINKS & SVG RELATIONSHIP WEB (0 API) ──────────────────────── */

export const REL_LINK_TYPES = [
  { id: 'romance', label: 'โรแมนติก / แอบชอบ', short: 'รัก', color: '#f472b6', dashed: false },
  { id: 'ally', label: 'พันธมิตร / หุ้นส่วน', short: 'พันธมิตร', color: '#38bdf8', dashed: false },
  { id: 'friend', label: 'เพื่อนสนิท', short: 'เพื่อน', color: '#34d399', dashed: false },
  { id: 'family', label: 'ครอบครัว / ศิษย์อาจารย์', short: 'ครอบครัว', color: '#fbbf24', dashed: false },
  { id: 'rival', label: 'คู่แข่ง', short: 'คู่แข่ง', color: '#fb923c', dashed: true },
  { id: 'tension', label: 'ระแวง / ขัดแย้ง', short: 'ตึงเครียด', color: '#f87171', dashed: true },
  { id: 'secret', label: 'ความลับร่วมกัน', short: 'ลับ', color: '#a78bfa', dashed: true },
];

export const REL_WEB_FILTERS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'romance', label: 'สายความรัก' },
  { id: 'trust', label: 'ไว้ใจ / พันธมิตร' },
  { id: 'tension', label: 'ตึงเครียด' },
  { id: 'npc_only', label: 'NPC ↔ NPC' },
];

export function getLinkTypeMeta(type = 'friend') {
  return REL_LINK_TYPES.find((t) => t.id === type) || REL_LINK_TYPES[2];
}

function canonicalPair(a = '', b = '') {
  const s1 = String(a || '').trim();
  const s2 = String(b || '').trim();
  return [s1, s2].sort((x, y) => x.localeCompare(y, 'th'));
}

function normalizeDirectionalFeeling(raw, fallbackType = 'friend') {
  if (!raw || typeof raw !== 'object') return null;
  const type = REL_LINK_TYPES.some((t) => t.id === raw.type) ? raw.type : fallbackType;
  const label = String(raw.label || '').trim().slice(0, 32);
  const note = String(raw.note || '').trim().slice(0, 220);
  const strength = Math.max(-100, Math.min(100, Math.round(Number(raw.strength) || 0)));
  if (!label && !note && !raw.type) return null;
  return { type, label, note, strength };
}

/**
 * Create a canonicalized NPC↔NPC relationship link object with optional asymmetric feelings (A→B & B→A).
 * @param {Record<string, any>} input
 */
export function createNpcLink(input = {}) {
  const { from = '', to = '', type = 'friend', label = '', strength = 45, note = '', feelingAB = null, feelingBA = null, pinned = false } = input;
  const [a, b] = canonicalPair(from, to);
  const flipped = String(from || '').trim() !== a;
  const validType = REL_LINK_TYPES.some((t) => t.id === type) ? type : 'friend';
  return {
    id: `nlnk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    from: a,
    to: b,
    type: validType,
    label: String(label || '').trim().slice(0, 36),
    strength: Math.max(-100, Math.min(100, Math.round(Number(strength) || 0))),
    note: String(note || '').trim().slice(0, 420),
    feelingAB: normalizeDirectionalFeeling(flipped ? feelingBA : feelingAB, validType),
    feelingBA: normalizeDirectionalFeeling(flipped ? feelingAB : feelingBA, validType),
    pinned: Boolean(pinned),
    updatedAt: Date.now(),
  };
}

/**
 * Insert or update an NPC↔NPC link without creating duplicate A↔B / B↔A edges.
 * Preserves/merges two-sided asymmetric feelings (feelingAB & feelingBA) in canonical order.
 * When `respectPin: true`, skips overwriting links locked by the user (`pinned === true`).
 */
export function upsertNpcLink(links = [], input = {}, { respectPin = false } = {}) {
  const list = Array.isArray(links) ? [...links] : [];
  const from = String(input.from || '').trim();
  const to = String(input.to || '').trim();
  if (!from || !to || from === to) return { links: list, link: null, updated: false, skippedPinned: false };

  const [a, b] = canonicalPair(from, to);
  const flipped = from !== a;
  const idx = list.findIndex((l) => {
    const [ea, eb] = canonicalPair(l?.from, l?.to);
    return ea === a && eb === b;
  });

  if (idx >= 0) {
    const cur = list[idx];
    if (respectPin && cur.pinned) {
      return { links: list, link: cur, updated: false, skippedPinned: true };
    }
    const validType = REL_LINK_TYPES.some((t) => t.id === input.type) ? input.type : cur.type;
    const inAB = flipped ? input.feelingBA : input.feelingAB;
    const inBA = flipped ? input.feelingAB : input.feelingBA;
    const next = {
      ...cur,
      from: a,
      to: b,
      type: validType,
      label: typeof input.label === 'string' && input.label.trim() ? input.label.trim().slice(0, 36) : cur.label,
      strength: typeof input.strength === 'number' ? Math.max(-100, Math.min(100, Math.round(input.strength))) : cur.strength,
      note: typeof input.note === 'string' && input.note.trim() ? input.note.trim().slice(0, 420) : cur.note,
      feelingAB: inAB ? normalizeDirectionalFeeling(inAB, validType) : (cur.feelingAB || null),
      feelingBA: inBA ? normalizeDirectionalFeeling(inBA, validType) : (cur.feelingBA || null),
      pinned: typeof input.pinned === 'boolean' ? input.pinned : Boolean(cur.pinned),
      updatedAt: Date.now(),
    };
    list[idx] = next;
    return { links: list, link: next, updated: true, skippedPinned: false };
  }

  const created = createNpcLink({ ...input });
  return { links: [created, ...list], link: created, updated: false, skippedPinned: false };
}

/**
 * Toggle Pin/Lock on an NPC↔NPC link to prevent Auto-Scan / Piggyback from overwriting manual edits.
 */
export function toggleNpcLinkPin(links = [], linkId = '') {
  return (Array.isArray(links) ? links : []).map((l) =>
    l && l.id === linkId ? { ...l, pinned: !l.pinned, updatedAt: Date.now() } : l
  );
}

/**
 * Remove an NPC↔NPC link by id.
 * @param {any[]} links
 * @param {string} linkId
 */
export function removeNpcLink(links = [], linkId = '') {
  return (Array.isArray(links) ? links : []).filter((l) => l && l.id !== linkId);
}

/**
 * Compute point and unit perpendicular at t on quadratic bezier M(p0) Q(p1) (p2).
 */
function evalQuadBezier(x0, y0, qx, qy, x2, y2, t = 0.5) {
  const mt = 1 - t;
  const x = mt * mt * x0 + 2 * mt * t * qx + t * t * x2;
  const y = mt * mt * y0 + 2 * mt * t * qy + t * t * y2;
  const tx = 2 * mt * (qx - x0) + 2 * t * (x2 - qx);
  const ty = 2 * mt * (qy - y0) + 2 * t * (y2 - qy);
  const len = Math.max(1, Math.hypot(tx, ty));
  return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, nx: -ty / len, ny: tx / len };
}

/**
 * Lighten a #RRGGBB hex color toward white so silk thread gradients keep pure semantic hue.
 */
function lightenHex(hex = '#38bdf8', amt = 0.48) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return hex;
  const nr = Math.round(r + (255 - r) * amt);
  const ng = Math.round(g + (255 - g) * amt);
  const nb = Math.round(b + (255 - b) * amt);
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

/**
 * Clamp dragged node coordinates safely inside SVG bounds so captions never clip.
 */
export function clampRelWebPos(x, y, width = 480, height = 412) {
  return {
    x: Math.round(Math.max(46, Math.min(width - 46, Number(x) || width / 2))),
    y: Math.round(Math.max(44, Math.min(height - 50, Number(y) || height / 2))),
  };
}

/**
 * Estimate compact floating label width in SVG units (Thai/Latin aware, avoids mid-word clipping).
 */
function estimateRelLabelWidth(text = '') {
  const s = String(text || '').trim();
  const len = Array.from(s).length;
  return Math.max(50, Math.min(132, Math.round(len * 6.5 + 22)));
}

/**
 * Build deterministic companion harmonic curve for braided silk / tension dual-wire strands.
 */
function buildCompanionSilkPath(x0, y0, qx, qy, x2, y2, amp = 9, flip = 1) {
  const p1 = evalQuadBezier(x0, y0, qx, qy, x2, y2, 0.28);
  const p2 = evalQuadBezier(x0, y0, qx, qy, x2, y2, 0.72);
  const c1x = Math.round((p1.x + p1.nx * amp * flip) * 10) / 10;
  const c1y = Math.round((p1.y + p1.ny * amp * flip) * 10) / 10;
  const c2x = Math.round((p2.x - p2.nx * amp * flip) * 10) / 10;
  const c2y = Math.round((p2.y - p2.ny * amp * flip) * 10) / 10;
  return `M ${x0} ${y0} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`;
}

/**
 * Resolve the active SillyTavern user persona name ({{user}}).
 * Uses `SillyTavern.getContext().name1` first, then `substituteParams('{{user}}')`, falling back to `fallback`.
 */
export function resolveActivePlayerLabel(stContext = null, fallback = 'ผู้เล่น') {
  try {
    const ctx = stContext || (typeof globalThis !== 'undefined' && globalThis.SillyTavern?.getContext?.()) || null;
    const n1 = typeof ctx?.name1 === 'string' ? ctx.name1.trim() : '';
    if (n1 && n1 !== '{{user}}') return n1;
    if (typeof ctx?.substituteParams === 'function') {
      const sub = String(ctx.substituteParams('{{user}}') || '').trim();
      if (sub && sub !== '{{user}}') return sub;
    }
  } catch {
    // Standalone / preview fallback
  }
  return fallback;
}

/**
 * Trim the destination end of a quadratic Bézier back by `stopDist` px along its incoming tangent
 * so directional arrowheads terminate cleanly on the target circle rim without flipping or overlapping.
 */
function trimQuadEndToRim(x0, y0, qx, qy, x2, y2, stopDist = 32) {
  let tx = x2 - qx;
  let ty = y2 - qy;
  let tanLen = Math.hypot(tx, ty);
  if (tanLen < 1) {
    tx = x2 - x0;
    ty = y2 - y0;
    tanLen = Math.max(1, Math.hypot(tx, ty));
  }
  const chordLen = Math.hypot(x2 - x0, y2 - y0);
  const dist = Math.min(stopDist, Math.max(0, tanLen - 8), Math.max(0, chordLen - 24));
  return {
    x: Math.round((x2 - (tx / tanLen) * dist) * 10) / 10,
    y: Math.round((y2 - (ty / tanLen) * dist) * 10) / 10,
  };
}

/**
 * Deterministic Zero-API Radial Luminous Constellation & Silk Thread Layout Engine.
 * Uses pure semantic 1-type-1-color strands, anti-collision routing, and optional user-dragged customPositions.
 * Shared 1:1 between Vanilla JS (`buildRelationshipWebSvgHtml`) and React (`Phase3PreviewPanes.tsx`).
 * @param {Record<string, any>} npcsMap
 * @param {any[]} [npcLinks]
 * @param {{ filter?: string, typeFilter?: string, viewMode?: string, customPositions?: Record<string, {x:number,y:number}>, width?: number, height?: number, playerLabel?: string }} [opts]
 */
export function computeRelationshipWebLayout(
  npcsMap = {},
  npcLinks = [],
  { filter = 'all', typeFilter = '', viewMode = 'status', customPositions = {}, width = 480, height = 412, playerLabel = '' } = {}
) {
  const resolvedPlayerLabel = String(playerLabel || '').trim() || resolveActivePlayerLabel();
  const entries = Object.entries(npcsMap || {});
  const cx = Math.round(width / 2);
  const cy = Math.round(height / 2) + 2;

  const centerNode = {
    id: '__player__',
    name: resolvedPlayerLabel,
    initial: Array.from(resolvedPlayerLabel)[0] || 'U',
    x: cx,
    y: cy,
    r: 28,
    color: '#c084fc',
    isPlayer: true,
  };

  // Deterministic subtle astrolabe compass ticks & constellation starlight motes
  const tickR1 = 158;
  const tickR2 = 164;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const isMajor = i % 3 === 0;
    const r2 = isMajor ? tickR2 + 4 : tickR2;
    return {
      x1: Math.round((cx + Math.cos(a) * tickR1) * 10) / 10,
      y1: Math.round((cy + Math.sin(a) * tickR1) * 10) / 10,
      x2: Math.round((cx + Math.cos(a) * r2) * 10) / 10,
      y2: Math.round((cy + Math.sin(a) * r2) * 10) / 10,
      major: isMajor,
    };
  });

  const stars = Array.from({ length: 22 }, (_, i) => {
    const seed = (i * 137.508) % 360;
    const rad = (seed * Math.PI) / 180;
    const distX = 80 + ((i * 53) % 152);
    const distY = 66 + ((i * 41) % 126);
    return {
      x: Math.round(cx + Math.cos(rad) * distX),
      y: Math.round(cy + Math.sin(rad) * distY),
      r: i % 5 === 0 ? 1.7 : i % 3 === 0 ? 1.2 : 0.85,
      opacity: i % 4 === 0 ? 0.56 : 0.28,
      twinkle: i % 5 === 0,
    };
  });

  if (!entries.length) {
    return { width, height, cx, cy, centerNode, nodes: [], edges: [], ticks, stars, visibleEdgeCount: 0, hasCustomPositions: false };
  }

  const count = entries.length;
  const rx = count === 1 ? 0 : count === 2 ? 152 : count <= 4 ? 160 : 172;
  const ry = count === 1 ? 124 : count === 2 ? 96 : count <= 4 ? 128 : 134;
  const posMap = customPositions && typeof customPositions === 'object' ? customPositions : {};
  let hasCustomPositions = false;

  const nodes = entries.map(([key, raw], idx) => {
    const p = ensureRelationProfileShape(raw, key);
    const stage = computeStageProgression(p);
    const visual = computeBondVisualMeta(p);
    const angle = count === 1 ? -Math.PI / 2 : -Math.PI / 2 + (idx / count) * Math.PI * 2;
    const savedPos = posMap[p.name];
    const hasSaved = savedPos && typeof savedPos.x === 'number' && typeof savedPos.y === 'number';
    if (hasSaved) hasCustomPositions = true;
    const pt = hasSaved
      ? clampRelWebPos(savedPos.x, savedPos.y, width, height)
      : {
          x: Math.round(cx + Math.cos(angle) * rx),
          y: Math.round(cy + Math.sin(angle) * ry),
        };
    const isTensionNode = visual.isTension;
    const nodeColor = visual.color;
    const secondaryColor = lightenHex(nodeColor, 0.45);
    const crestType = visual.crest;
    const r = p.role === 'supporting' ? 23 : 26;
    const ringR = r + 3.5;
    const ringCircumference = Math.round(2 * Math.PI * ringR * 10) / 10;
    const progressPct = Math.max(0, Math.min(100, Number(stage.progressPct) || 0));
    const progressDash = Math.round(((ringCircumference * progressPct) / 100) * 10) / 10;

    return {
      id: `npc:${p.name}`,
      name: p.name,
      initial: Array.from(p.name)[0] || '?',
      role: p.role,
      mood: p.mood,
      stageLabel: stage.current.label,
      progressPct,
      axes: p.axes,
      aura: visual.aura,
      color: nodeColor,
      secondaryColor,
      crestType,
      x: pt.x,
      y: pt.y,
      r,
      ringR,
      ringCircumference,
      progressDash,
      angle,
      isCustomPos: hasSaved,
    };
  });

  const nodeByName = new Map(nodes.map((n) => [n.name, n]));
  const edges = [];

  // Player ↔ NPC pure semantic single-color silk strands (hidden when filter === 'npc_only')
  if (filter !== 'npc_only') {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const { intimacy, romance, trust } = n.axes;
      const isTension = trust < -100 || intimacy < -100;
      const isRomance = n.role !== 'supporting' && romance >= 180;
      const isTrust = trust >= 300 || (n.role === 'supporting' && intimacy >= 300);

      let category = 'neutral';
      let linkType = 'friend';
      let color = '#34d399';
      let dashed = false;
      let ornament = 'pearl';
      let label = n.stageLabel;
      let strength = Math.round(Math.max(Math.abs(intimacy), Math.abs(romance), Math.abs(trust)) / 20);

      if (isTension) {
        category = 'tension';
        linkType = 'tension';
        color = '#f87171';
        dashed = true;
        ornament = 'spark';
        label = `ระแวง (${trust})`;
        strength = Math.max(20, Math.min(100, Math.round((Math.abs(Math.min(trust, intimacy)) / 2000) * 100)));
      } else if (isRomance) {
        category = 'romance';
        linkType = 'romance';
        color = '#f472b6';
        ornament = 'heart';
        label = `♥ ${romance}`;
        strength = Math.max(20, Math.min(100, Math.round((romance / 2000) * 100)));
      } else if (isTrust) {
        category = 'trust';
        linkType = n.role === 'supporting' ? 'family' : 'ally';
        color = n.role === 'supporting' ? '#fbbf24' : '#38bdf8';
        ornament = 'diamond';
        label = `ไว้ใจ ${trust}`;
        strength = Math.max(20, Math.min(100, Math.round((trust / 2000) * 100)));
      } else {
        label = `สนิท ${intimacy}`;
        strength = Math.max(15, Math.min(100, Math.round((Math.abs(intimacy) / 2000) * 100)));
      }

      if (filter === 'romance' && category !== 'romance') continue;
      if (filter === 'trust' && category !== 'trust') continue;
      if (filter === 'tension' && category !== 'tension') continue;
      if (typeFilter && linkType !== typeFilter) continue;

      // Directed NPC → Player curve (represents how the NPC feels toward {{user}})
      const midX = (n.x + centerNode.x) / 2;
      const midY = (n.y + centerNode.y) / 2;
      const dx = centerNode.x - n.x;
      const dy = centerNode.y - n.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const curveMag = i % 2 === 0 ? 18 : -18;
      const perpX = (-dy / len) * curveMag;
      const perpY = (dx / len) * curveMag;
      const qx = Math.round(midX + perpX);
      const qy = Math.round(midY + perpY);
      const endPt = trimQuadEndToRim(n.x, n.y, qx, qy, centerNode.x, centerNode.y, centerNode.r + 6);
      // Place label closer to the center hub (t=0.56 from NPC -> Player) so it never collides with NPC captions
      const midPt = evalQuadBezier(n.x, n.y, qx, qy, endPt.x, endPt.y, 0.48);
      const labelPt = evalQuadBezier(n.x, n.y, qx, qy, endPt.x, endPt.y, 0.54);
      const lx = Math.round(Math.max(46, Math.min(width - 46, labelPt.x + labelPt.nx * (curveMag > 0 ? 12 : -12))));
      const ly = Math.round(Math.max(22, Math.min(height - 22, labelPt.y + labelPt.ny * (curveMag > 0 ? 12 : -12))));
      const d = `M ${n.x} ${n.y} Q ${qx} ${qy} ${endPt.x} ${endPt.y}`;
      const dAlt =
        category === 'romance'
          ? buildCompanionSilkPath(n.x, n.y, qx, qy, endPt.x, endPt.y, 11, 1)
          : category === 'tension'
            ? buildCompanionSilkPath(n.x, n.y, qx, qy, endPt.x, endPt.y, 7, -1)
            : '';

      // Pure semantic hue gradient (base → luminous tint → base) so color ALWAYS matches link type
      const sheenColor = lightenHex(color, 0.52);

      edges.push({
        id: `player__${n.name}`,
        kind: 'player',
        directed: true,
        fromId: n.id,
        toId: centerNode.id,
        fromName: n.name,
        toName: resolvedPlayerLabel,
        category,
        type: linkType,
        typeLabel: isRomance ? 'สายความรัก' : isTension ? 'ตึงเครียด' : isTrust ? (n.role === 'supporting' ? 'ครอบครัว/พี่เลี้ยง' : 'พันธมิตร/ไว้ใจ') : 'เพื่อนสนิท',
        label,
        labelW: estimateRelLabelWidth(label),
        note: n.stageLabel,
        strength,
        color,
        fromColor: color,
        midColor: sheenColor,
        toColor: color,
        dashed,
        ornament,
        strokeWidth: Math.max(1.8, Math.min(3.4, 1.5 + strength / 42)),
        x1: n.x,
        y1: n.y,
        x2: endPt.x,
        y2: endPt.y,
        d,
        dAlt,
        midX: midPt.x,
        midY: midPt.y,
        lx,
        ly,
      });
    }
  }

  // NPC ↔ NPC sweeping outer silk arcs (routed strictly outside center player hub & avoiding node captions)
  const rawLinkList = Array.isArray(npcLinks) ? npcLinks : [];
  for (let li = 0; li < rawLinkList.length; li++) {
    const rawLink = rawLinkList[li];
    if (!rawLink?.from || !rawLink?.to) continue;
    const a = nodeByName.get(rawLink.from);
    const b = nodeByName.get(rawLink.to);
    if (!a || !b || a.id === b.id) continue;

    const meta = getLinkTypeMeta(rawLink.type);
    const linkType = meta.id;
    const category =
      linkType === 'romance'
        ? 'romance'
        : linkType === 'ally' || linkType === 'friend' || linkType === 'family'
          ? 'trust'
          : linkType === 'rival' || linkType === 'tension'
            ? 'tension'
            : 'secret';

    if (filter === 'romance' && category !== 'romance') continue;
    if (filter === 'trust' && category !== 'trust') continue;
    if (filter === 'tension' && category !== 'tension') continue;
    if (typeFilter && linkType !== typeFilter) continue;

    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    const outX = midX - cx;
    const outY = midY - cy;
    const outLen = Math.hypot(outX, outY);

    let qx = midX;
    let qy = midY;
    let dirX = 0;
    let dirY = -1;

    if (outLen < 42) {
      // Opposite-side chord passing right across Player Hub: sweep boldly around the outer perimeter!
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const cLen = Math.max(1, Math.hypot(dx, dy));
      // Pick perpendicular side pointing away from any node occupying that side (alternates by index if balanced)
      const px1 = -dy / cLen;
      const py1 = dx / cLen;
      const px2 = -px1;
      const py2 = -py1;
      const test1x = cx + px1 * 140;
      const test1y = cy + py1 * 140;
      const test2x = cx + px2 * 140;
      const test2y = cy + py2 * 140;
      const scoreCrowd = (tx, ty) =>
        nodes.reduce((min, nd) => {
          if (nd.id === a.id || nd.id === b.id) return min;
          return Math.min(min, Math.hypot(nd.x - tx, nd.y - ty));
        }, 999);
      const s1 = scoreCrowd(test1x, test1y);
      const s2 = scoreCrowd(test2x, test2y);
      const choose1 = Math.abs(s1 - s2) < 10 ? li % 2 === 0 : s1 > s2;
      dirX = choose1 ? px1 : px2;
      dirY = choose1 ? py1 : py2;
      // If horizontal chord, keep arc sweeping gracefully at outer top/bottom clearance inside canvas
      const sweepDist = Math.abs(dy) < 50 ? 228 : 196;
      qx = Math.round(Math.max(24, Math.min(width - 24, midX + dirX * sweepDist)));
      qy = Math.round(Math.max(16, Math.min(height - 18, midY + dirY * sweepDist)));
    } else {
      dirX = outX / outLen;
      dirY = outY / outLen;
      const push = 74;
      qx = Math.round(Math.max(18, Math.min(width - 18, midX + dirX * push)));
      qy = Math.round(Math.max(16, Math.min(height - 18, midY + dirY * push)));
    }

    const makeEdgeFromCurve = ({ id, fromNode, toNode, edgeType, edgeLabel, edgeNote, edgeStrength, offsetPx = 0, dirTag = '' }) => {
      const m = getLinkTypeMeta(edgeType);
      const qxOff = Math.round(Math.max(18, Math.min(width - 18, qx + dirX * offsetPx)));
      const qyOff = Math.round(Math.max(16, Math.min(height - 18, qy + dirY * offsetPx)));
      const ptMid = evalQuadBezier(fromNode.x, fromNode.y, qxOff, qyOff, toNode.x, toNode.y, 0.5);
      // Push edge label gently away from nearest NPC node caption
      let lxp = Math.round(ptMid.x + dirX * (offsetPx >= 0 ? 14 : -14));
      let lyp = Math.round(ptMid.y + dirY * (offsetPx >= 0 ? 14 : -14));
      for (const nd of nodes) {
        const capY = nd.y + nd.r + 14;
        if (Math.abs(lxp - nd.x) < 58 && Math.abs(lyp - capY) < 20) {
          lyp = lyp <= capY ? capY - 24 : capY + 24;
        }
      }
      lxp = Math.round(Math.max(54, Math.min(width - 54, lxp)));
      lyp = Math.round(Math.max(16, Math.min(height - 16, lyp)));

      const endNpc = dirTag
        ? trimQuadEndToRim(fromNode.x, fromNode.y, qxOff, qyOff, toNode.x, toNode.y, (toNode.r || 25) + 6)
        : { x: toNode.x, y: toNode.y };
      const dCur = `M ${fromNode.x} ${fromNode.y} Q ${qxOff} ${qyOff} ${endNpc.x} ${endNpc.y}`;
      const txt = edgeLabel || m.short;
      const cat = m.id === 'romance' ? 'romance' : m.id === 'ally' || m.id === 'friend' || m.id === 'family' ? 'trust' : m.id === 'rival' || m.id === 'tension' ? 'tension' : 'secret';
      const orn = cat === 'romance' ? 'heart' : cat === 'secret' ? 'diamond' : cat === 'tension' ? 'spark' : 'pearl';
      const alt = dirTag ? '' : (cat === 'romance' ? buildCompanionSilkPath(fromNode.x, fromNode.y, qxOff, qyOff, endNpc.x, endNpc.y, 11, 1) : '');
      return {
        id,
        kind: 'npc',
        linkId: rawLink.id || '',
        dirTag,
        fromId: fromNode.id,
        toId: toNode.id,
        fromName: fromNode.name,
        toName: toNode.name,
        category: cat,
        type: m.id,
        typeLabel: m.label,
        label: txt,
        labelW: estimateRelLabelWidth(txt),
        note: edgeNote || '',
        strength: Number(edgeStrength) || 0,
        feelingAB: rawLink.feelingAB || null,
        feelingBA: rawLink.feelingBA || null,
        color: m.color,
        fromColor: m.color,
        midColor: lightenHex(m.color, 0.45),
        toColor: m.color,
        dashed: m.dashed,
        ornament: orn,
        strokeWidth: Math.max(1.8, Math.min(3.4, 1.6 + Math.abs(Number(edgeStrength) || 0) / 48)),
        x1: fromNode.x,
        y1: fromNode.y,
        x2: toNode.x,
        y2: toNode.y,
        d: dCur,
        dAlt: alt,
        midX: ptMid.x,
        midY: ptMid.y,
        lx: lxp,
        ly: lyp,
        directed: Boolean(dirTag),
      };
    };

    if (viewMode === 'feelings' && (rawLink.feelingAB || rawLink.feelingBA)) {
      const fAB = rawLink.feelingAB || { type: linkType, label: rawLink.label || meta.short, note: rawLink.note || '', strength: Number(rawLink.strength) || 0 };
      const fBA = rawLink.feelingBA || { type: linkType, label: rawLink.label || meta.short, note: rawLink.note || '', strength: Number(rawLink.strength) || 0 };
      edges.push(
        makeEdgeFromCurve({
          id: `${rawLink.id || `npc__${a.name}__${b.name}`}__ab`,
          fromNode: a,
          toNode: b,
          edgeType: fAB.type,
          edgeLabel: `${a.initial}→${b.initial}: ${fAB.label || getLinkTypeMeta(fAB.type).short}`,
          edgeNote: fAB.note || rawLink.note || '',
          edgeStrength: fAB.strength,
          offsetPx: 30,
          dirTag: 'ab',
        })
      );
      edges.push(
        makeEdgeFromCurve({
          id: `${rawLink.id || `npc__${a.name}__${b.name}`}__ba`,
          fromNode: b,
          toNode: a,
          edgeType: fBA.type,
          edgeLabel: `${b.initial}→${a.initial}: ${fBA.label || getLinkTypeMeta(fBA.type).short}`,
          edgeNote: fBA.note || rawLink.note || '',
          edgeStrength: fBA.strength,
          offsetPx: -26,
          dirTag: 'ba',
        })
      );
    } else {
      edges.push(
        makeEdgeFromCurve({
          id: rawLink.id || `npc__${a.name}__${b.name}`,
          fromNode: a,
          toNode: b,
          edgeType: linkType,
          edgeLabel: rawLink.label || meta.short,
          edgeNote: rawLink.note || '',
          edgeStrength: Number(rawLink.strength) || 0,
          offsetPx: 0,
          dirTag: '',
        })
      );
    }
  }

  return { width, height, cx, cy, centerNode, nodes, edges, ticks, stars, visibleEdgeCount: edges.length, hasCustomPositions, viewMode };
}

function escapeRelSvg(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function truncateRelLabel(str = '', max = 18) {
  const s = String(str || '').trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

function sanitizeSvgId(raw = '') {
  return String(raw || '').replace(/[^a-zA-Z0-9_-]/g, '_');
}

function buildEdgeOrnamentSvg(ornament, x, y, color) {
  if (ornament === 'heart') {
    return `<path d="M ${x} ${y + 3.2} C ${x - 4.2} ${y + 0.2}, ${x - 4.2} ${y - 3.6}, ${x} ${y - 1.2} C ${x + 4.2} ${y - 3.6}, ${x + 4.2} ${y + 0.2}, ${x} ${y + 3.2} Z" fill="${color}" stroke="rgba(255,255,255,0.78)" stroke-width="0.6" />`;
  }
  if (ornament === 'diamond') {
    return `<polygon points="${x},${y - 4} ${x + 3.4},${y} ${x},${y + 4} ${x - 3.4},${y}" fill="${color}" stroke="rgba(255,255,255,0.74)" stroke-width="0.6" />`;
  }
  if (ornament === 'spark') {
    return `<polygon points="${x},${y - 4.5} ${x + 1.4},${y - 1.4} ${x + 4.5},${y} ${x + 1.4},${y + 1.4} ${x},${y + 4.5} ${x - 1.4},${y + 1.4} ${x - 4.5},${y} ${x - 1.4},${y - 1.4}" fill="${color}" stroke="rgba(255,255,255,0.74)" stroke-width="0.5" />`;
  }
  return `<circle cx="${x}" cy="${y}" r="2.6" fill="#fff" stroke="${color}" stroke-width="1.35" />`;
}

/**
 * Render Zero-API Interactive Luminous Constellation & Braided Silk Relationship Web (Vanilla JS).
 * Supports pure semantic 1-type-1-color strands, legend type highlight, and pointer drag-to-arrange nodes.
 */
export function buildRelationshipWebSvgHtml(
  npcsMap = {},
  npcLinks = [],
  { filter = 'all', typeFilter = '', viewMode = 'status', customPositions = {}, selectedNodeId = '', selectedEdgeId = '', playerLabel = '' } = {}
) {
  const layout = computeRelationshipWebLayout(npcsMap, npcLinks, { filter, typeFilter, viewMode, customPositions, playerLabel });
  if (!layout.nodes.length) {
    return '<div style="padding:28px;text-align:center;font-size:12px;color:var(--sc-text-muted)">ยังไม่มีตัวละครในรายชื่อ — เพิ่มตัวละครหรือสแกน Cast เพื่อวาดผังใยสัมพันธ์อัตโนมัติ (0 API)</div>';
  }

  // Spotlight Focus computation: dim unrelated edges & nodes when user taps a node or edge
  const hasFocus = Boolean(selectedNodeId || selectedEdgeId);
  const focusedEdge = selectedEdgeId ? layout.edges.find((e) => e.id === selectedEdgeId) : null;
  const connectedNodeIds = new Set();
  if (selectedNodeId) {
    connectedNodeIds.add(selectedNodeId);
    for (const e of layout.edges) {
      if (e.fromId === selectedNodeId) connectedNodeIds.add(e.toId);
      if (e.toId === selectedNodeId) connectedNodeIds.add(e.fromId);
    }
  } else if (focusedEdge) {
    connectedNodeIds.add(focusedEdge.fromId);
    connectedNodeIds.add(focusedEdge.toId);
  }

  const edgeGradients = layout.edges
    .map((e, i) => {
      const gid = `sc_rw_g_${i}_${sanitizeSvgId(e.id)}`;
      return `
        <linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${e.x1}" y1="${e.y1}" x2="${e.x2}" y2="${e.y2}">
          <stop offset="0%" stop-color="${e.fromColor}" />
          <stop offset="50%" stop-color="${e.midColor || e.color}" />
          <stop offset="100%" stop-color="${e.toColor}" />
        </linearGradient>
      `;
    })
    .join('');

  const nodeGradients = layout.nodes
    .map(
      (n, i) => `
        <radialGradient id="sc_rw_ng_${i}" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stop-color="color-mix(in srgb, ${n.secondaryColor} 38%, var(--sc-card))" />
          <stop offset="100%" stop-color="var(--sc-card)" />
        </radialGradient>
      `
    )
    .join('');

  const starsSvg = layout.stars
    .map(
      (s) =>
        `<circle cx="${s.x}" cy="${s.y}" r="${s.r}" fill="var(--sc-text)" opacity="${s.opacity}" ${s.twinkle ? 'class="sc-rw-twinkle"' : ''} />`
    )
    .join('');

  const ticksSvg = layout.ticks
    .map(
      (t) =>
        `<line x1="${t.x1}" y1="${t.y1}" x2="${t.x2}" y2="${t.y2}" stroke="var(--sc-border)" stroke-width="${t.major ? '1.3' : '0.8'}" opacity="${t.major ? '0.65' : '0.4'}" />`
    )
    .join('');

  const edgesSvg = layout.edges
    .map((e, i) => {
      const gid = `sc_rw_g_${i}_${sanitizeSvgId(e.id)}`;
      const isSel = e.id === selectedEdgeId;
      const isLit = !hasFocus || isSel || (selectedNodeId && (e.fromId === selectedNodeId || e.toId === selectedNodeId));
      const groupOpacity = isLit ? '1' : '0.16';
      const isShimmer = isSel || e.category === 'romance' || e.category === 'secret';
      const shortLbl = truncateRelLabel(e.label, 18);
      const halfW = Math.round(e.labelW / 2);

      const markerEndAttr = e.directed || e.kind === 'player' ? `marker-end="url(#sc_rw_arr_${sanitizeSvgId(e.type)})"` : '';
      return `
        <g class="sc-rw-edge ${isSel ? 'is-selected' : ''}" data-sc-action="rel-web-edge" data-id="${escapeRelSvg(e.id)}" style="cursor:pointer;opacity:${groupOpacity}">
          <path d="${e.d}" fill="none" stroke="transparent" stroke-width="16" />
          <path d="${e.d}" fill="none" stroke="${e.color}"
            stroke-width="${isSel ? e.strokeWidth + 6.5 : e.strokeWidth + 3.5}"
            stroke-opacity="${isSel ? '0.28' : '0.12'}"
            stroke-linecap="round" />
          ${
            e.dAlt
              ? `<path d="${e.dAlt}" fill="none" stroke="${e.color}"
                  stroke-width="${isSel ? 1.8 : 1.15}"
                  stroke-opacity="${isSel ? '0.85' : '0.5'}"
                  stroke-dasharray="${e.category === 'secret' ? '3 5' : e.category === 'tension' ? '7 4' : 'none'}"
                  stroke-linecap="round" />`
              : ''
          }
          <path class="sc-rw-strand-main" d="${e.d}" fill="none" stroke="url(#${gid})"
            stroke-width="${isSel ? e.strokeWidth + 1.3 : e.strokeWidth}"
            stroke-opacity="${isSel ? '1' : e.kind === 'npc' ? '0.96' : '0.86'}"
            stroke-dasharray="${e.dashed ? '6 4' : 'none'}"
            stroke-linecap="round" ${markerEndAttr} />
          ${
            isShimmer
              ? `<path class="sc-rw-silk-flow" d="${e.d}" fill="none"
                  stroke="rgba(255,255,255,0.82)"
                  stroke-width="${isSel ? '1.35' : '0.95'}"
                  stroke-dasharray="10 28"
                  stroke-linecap="round" />`
              : ''
          }
          <g class="sc-rw-ornament">
            ${buildEdgeOrnamentSvg(e.ornament, e.midX, e.midY, e.color)}
          </g>
          <g transform="translate(${e.lx}, ${e.ly})">
            <rect x="${-halfW}" y="-9.5" width="${e.labelW}" height="19" rx="9.5"
              fill="color-mix(in srgb, var(--sc-card) 92%, transparent)"
              stroke="${isSel ? e.color : 'color-mix(in srgb, ' + e.color + ' 58%, transparent)'}"
              stroke-width="${isSel ? '1.4' : '0.95'}" />
            <text y="3.5" text-anchor="middle" font-size="9.2" font-weight="700" fill="${e.color}">
              ${escapeRelSvg(shortLbl)}
            </text>
          </g>
        </g>
      `;
    })
    .join('');

  const nodesSvg = layout.nodes
    .map((n, i) => {
      const isSel = n.id === selectedNodeId;
      const isLit = !hasFocus || connectedNodeIds.has(n.id);
      const opacity = isLit ? '1' : '0.24';
      const badgeDotColor = n.crestType === 'heart' ? '#f472b6' : n.crestType === 'tension' ? '#f87171' : n.crestType === 'shield' ? '#fbbf24' : '#38bdf8';
      return `
        <g class="sc-rw-node ${isSel ? 'is-selected' : ''}" data-sc-drag-node="1" data-id="${escapeRelSvg(n.id)}" data-name="${escapeRelSvg(n.name)}" style="cursor:grab;touch-action:none;opacity:${opacity}">
          <circle cx="${n.x}" cy="${n.y}" r="${n.r + 9}" fill="color-mix(in srgb, ${n.color} ${isSel ? '24%' : '10%'}, transparent)" />
          ${isSel ? `<circle cx="${n.x}" cy="${n.y}" r="${n.r + 8.5}" fill="none" stroke="${n.color}" stroke-width="1.6" stroke-dasharray="4 3" />` : ''}
          <circle cx="${n.x}" cy="${n.y}" r="${n.ringR}" fill="none" stroke="color-mix(in srgb, var(--sc-border) 60%, transparent)" stroke-width="2" />
          <circle cx="${n.x}" cy="${n.y}" r="${n.ringR}" fill="none"
            stroke="${n.color}" stroke-width="2.4" stroke-linecap="round"
            stroke-dasharray="${n.progressDash} ${n.ringCircumference}"
            transform="rotate(-90 ${n.x} ${n.y})" />
          <circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="url(#sc_rw_ng_${i})" stroke="color-mix(in srgb, ${n.color} 60%, var(--sc-card))" stroke-width="1.3" />
          <circle cx="${n.x}" cy="${n.y}" r="${n.r - 3.5}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="0.7" />
          <text x="${n.x}" y="${n.y + 5}" text-anchor="middle" font-size="14.5" font-weight="800" fill="var(--sc-text)" pointer-events="none">
            ${escapeRelSvg(n.initial)}
          </text>
          <circle cx="${n.x + n.r * 0.72}" cy="${n.y - n.r * 0.72}" r="4" fill="${badgeDotColor}" stroke="var(--sc-card)" stroke-width="1.4" pointer-events="none" />
          <text x="${n.x}" y="${n.y + n.r + 17}" text-anchor="middle" font-size="10.5" font-weight="700"
            fill="var(--sc-text)" stroke="var(--sc-card)" stroke-width="3.6" paint-order="stroke fill" stroke-linejoin="round" pointer-events="none">
            ${escapeRelSvg(truncateRelLabel(n.name, 14))}
          </text>
        </g>
      `;
    })
    .join('');

  const arrowMarkersSvg = REL_LINK_TYPES.map(
    (lt) => `
      <marker id="sc_rw_arr_${lt.id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto">
        <path d="M 1 1.5 L 9.5 5 L 1 8.5 L 2.8 5 Z" fill="${lt.color}" />
      </marker>`
  ).join('');

  const cn = layout.centerNode;
  const centerLit = !hasFocus || connectedNodeIds.has('__player__') || !selectedEdgeId;
  const cnFontSize = Array.from(cn.name || '').length > 6 ? '9.5' : '11.5';
  return `
    <svg class="sc-rw-svg" data-sc-rw-svg="1" viewBox="0 0 ${layout.width} ${layout.height}" width="100%" style="max-height:412px;display:block;touch-action:none" role="img" aria-label="ผังใยความสัมพันธ์">
      <defs>
        <radialGradient id="sc_rw_aura" cx="50%" cy="50%" r="58%">
          <stop offset="0%" stop-color="rgba(56,189,248,0.12)" />
          <stop offset="55%" stop-color="rgba(148,163,184,0.05)" />
          <stop offset="100%" stop-color="transparent" />
        </radialGradient>
        <radialGradient id="sc_rw_hub_grad" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stop-color="#93c5fd" />
          <stop offset="55%" stop-color="var(--sc-accent)" />
          <stop offset="100%" stop-color="color-mix(in srgb, var(--sc-accent) 68%, #0f172a)" />
        </radialGradient>
        ${arrowMarkersSvg}
        ${edgeGradients}
        ${nodeGradients}
      </defs>
      <rect width="100%" height="100%" rx="16" fill="url(#sc_rw_aura)" />
      ${starsSvg}
      <circle cx="${layout.cx}" cy="${layout.cy}" r="96" fill="none" stroke="color-mix(in srgb, var(--sc-accent) 22%, var(--sc-border))" stroke-width="0.9" stroke-dasharray="2 6" opacity="0.65" />
      <circle cx="${layout.cx}" cy="${layout.cy}" r="158" fill="none" stroke="var(--sc-border)" stroke-width="0.85" stroke-dasharray="4 6" opacity="0.45" />
      ${ticksSvg}
      ${edgesSvg}
      <g class="sc-rw-center" data-sc-action="rel-web-node" data-id="__player__" style="cursor:pointer;opacity:${centerLit ? '1' : '0.35'}">
        <title>${escapeRelSvg(cn.name)}</title>
        <circle cx="${cn.x}" cy="${cn.y}" r="${cn.r + 11}" fill="color-mix(in srgb, var(--sc-accent) 18%, transparent)" />
        <circle cx="${cn.x}" cy="${cn.y}" r="${cn.r + 6}" fill="none" stroke="color-mix(in srgb, var(--sc-accent) 55%, transparent)" stroke-width="1" stroke-dasharray="3 4" />
        <circle cx="${cn.x}" cy="${cn.y}" r="${cn.r}" fill="url(#sc_rw_hub_grad)" stroke="rgba(255,255,255,0.82)" stroke-width="2" />
        <circle cx="${cn.x}" cy="${cn.y}" r="${cn.r - 4}" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="0.8" />
        <text x="${cn.x}" y="${cn.y + 4}" text-anchor="middle" font-size="${cnFontSize}" font-weight="800" fill="#fff">
          ${escapeRelSvg(truncateRelLabel(cn.name, 9))}
        </text>
      </g>
      ${nodesSvg}
    </svg>
  `;
}

/**
 * Build scoped chat excerpt for Relationship Web AI scanning:
 *  - 'recent': last N valid messages
 *  - 'first':  first N valid messages
 *  - 'range':  1-based inclusive [rangeStart..rangeEnd]
 *  - 'all':    smart full-chat sampling (head + even middle + tail) capped cleanly within token budget
 */
export function buildScopedChatExcerpt(
  chatMessages = [],
  { scopeMode = 'recent', count = 20, rangeStart = 1, rangeEnd = 30, maxSamples = 40, perMsgChars = 420 } = {}
) {
  const valid = (chatMessages || []).filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim());
  const total = valid.length;
  if (!total) return { excerpt: '', label: 'ยังไม่มีข้อความ', sampledCount: 0, totalCount: 0 };

  let picked = [];
  let label = '';
  const n = Math.max(1, Math.min(200, Number(count) || 20));

  if (scopeMode === 'first') {
    picked = valid.slice(0, n).map((m, i) => ({ idx: i + 1, m }));
    label = `${picked.length} ข้อความแรก (จาก ${total})`;
  } else if (scopeMode === 'range') {
    const s = Math.max(1, Math.min(total, Number(rangeStart) || 1));
    const e = Math.max(s, Math.min(total, Number(rangeEnd) || total));
    picked = valid.slice(s - 1, e).map((m, i) => ({ idx: s + i, m }));
    label = `ข้อความที่ ${s}–${e} (จาก ${total})`;
  } else if (scopeMode === 'all') {
    if (total <= maxSamples) {
      picked = valid.map((m, i) => ({ idx: i + 1, m }));
    } else {
      const step = (total - 1) / (maxSamples - 1);
      const idxs = new Set();
      for (let k = 0; k < maxSamples; k++) idxs.add(Math.round(k * step));
      picked = [...idxs].sort((a, b) => a - b).map((idx) => ({ idx: idx + 1, m: valid[idx] }));
    }
    label = `ทั้งแชท (สุ่มครอบคลุม ${picked.length}/${total} ข้อความ)`;
  } else {
    const sliceStart = Math.max(0, total - n);
    picked = valid.slice(sliceStart).map((m, i) => ({ idx: sliceStart + i + 1, m }));
    label = `${picked.length} ข้อความล่าสุด (จาก ${total})`;
  }

  const excerpt = picked
    .map(({ idx, m }) => `#${idx} ${m.name || (m.is_user ? 'User' : 'Char')}: ${m.mes.trim().slice(0, perMsgChars)}`)
    .join('\n---\n');
  return { excerpt, label, sampledCount: picked.length, totalCount: total };
}

/**
 * One-Click Separate-Lane AI Analyzer to build BOTH shared NPC↔NPC links AND two-sided feelings (A→B vs B→A)
 * plus one-way NPC→Player impressions across any selected chat scope (recent / first / range / all).
 */
export async function analyzeNpcLinksSeparateLane({
  apiConfig,
  chatId,
  chatMessages = [],
  scanDepth = 20,
  scopeMode = 'recent',
  rangeStart = 1,
  rangeEnd = 30,
}) {
  const state = await storage.loadChatState(chatId);
  const npcs = state.relations?.npcs || {};
  const names = Object.keys(npcs);
  if (names.length < 2) {
    throw new Error('ต้องมีตัวละครอย่างน้อย 2 ตัวจึงจะวิเคราะห์ใยสัมพันธ์ NPC ↔ NPC ได้');
  }

  const scoped = buildScopedChatExcerpt(chatMessages, {
    scopeMode,
    count: scanDepth,
    rangeStart,
    rangeEnd,
  });

  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'relations')) {
    const lb = await readActiveLorebookContext({
      chatText: `${names.join(', ')}\n${scoped.excerpt}`,
      maxTokens: Math.min(1800, Number(settings.lorebook?.readTokenBudget) || 1400),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const systemPrompt = [
    'คุณคือผู้วิเคราะห์สายใยความสัมพันธ์และจิตวิทยาตัวละคร (SillyCore Relations v4.2)',
    `วิเคราะห์ตัวละครในรายชื่อนี้เท่านั้น: ${names.join(', ')}`,
    'ห้ามสร้างชื่อใหม่ และสำหรับผู้เล่น ({{user}}) ให้ประเมินเฉพาะความรู้สึกฝั่งตัวละครต่อผู้เล่นเท่านั้น (ไม่ต้องเดาความรู้สึกผู้เล่น)',
    'type ที่ใช้ได้: ally | friend | family | rival | romance | tension | secret',
    'สำคัญ: สำหรับคู่ NPC ให้ระบุทั้งสถานะความสัมพันธ์รวม และความรู้สึกสองฝั่งแยกกัน (A→B และ B→A อาจต่างกันได้ เช่น A เป็นมิตร แต่ B อึดอัด/ระแวง)',
    'ตอบเป็น JSON Object เท่านั้น ไม่มี markdown fence:',
    '{"links":[{"from":"ชื่อA","to":"ชื่อB","type":"ally","label":"ความสัมพันธ์รวม 2-4 คำ","strength":60,"note":"คำอธิบายละเอียด 1-2 ประโยค","feelingAB":{"type":"friend","label":"เป็นมิตร/ไว้ใจ","note":"ความรู้สึกที่ A มีต่อ B","strength":70},"feelingBA":{"type":"tension","label":"ระแวง/อึดอัด","note":"ความรู้สึกที่ B มีต่อ A","strength":-25}}],"npcToPlayer":[{"name":"ชื่อNPC","mood":"อารมณ์ต่อผู้เล่น","thought":"เสียงในใจที่ตัวละครมีต่อผู้เล่น 1 ประโยค"}]}',
  ].join('\n');

  const userPrompt = [
    lorebookText ? `[ACTIVE LOREBOOK]\n${lorebookText}` : '',
    `[ขอบเขตที่วิเคราะห์: ${scoped.label}]\n${scoped.excerpt || '(ยังไม่มีบทสนทนา — วิเคราะห์จาก Lorebook และชื่อตัวละคร)'}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, lane: 'scanner', moduleId: 'relations_web', maxTokens: 2048, temperature: 0.3 });
  const parsed = parseTolerantJSON(res.content);
  const rawLinks = Array.isArray(parsed.data)
    ? parsed.data
    : parsed.ok && Array.isArray(parsed.data?.links)
      ? parsed.data.links
      : null;

  if (!parsed.ok || !rawLinks) {
    throw new Error('วิเคราะห์ใยความสัมพันธ์ไม่สำเร็จ — ลองอีกครั้งหรือเพิ่ม Max Tokens');
  }

  const nameSet = new Set(names);
  let links = Array.isArray(state.relations?.links) ? [...state.relations.links] : [];
  let count = 0;
  let skippedPinned = 0;
  for (const item of rawLinks) {
    if (!item?.from || !item?.to || !nameSet.has(item.from) || !nameSet.has(item.to) || item.from === item.to) continue;
    const up = upsertNpcLink(links, item, { respectPin: true });
    links = up.links;
    if (up.skippedPinned) skippedPinned += 1;
    else count += 1;
  }

  // Optional one-way NPC → Player impressions
  const npcImpressions = Array.isArray(parsed.data?.npcToPlayer) ? parsed.data.npcToPlayer : [];
  for (const imp of npcImpressions) {
    if (!imp?.name || !nameSet.has(imp.name)) continue;
    const prof = ensureRelationProfileShape(npcs[imp.name], imp.name);
    if (imp.mood) prof.mood = String(imp.mood).trim().slice(0, 28);
    if (imp.thought) prof.lastThought = String(imp.thought).trim().slice(0, 240);
    npcs[imp.name] = prof;
  }

  state.relations.npcs = npcs;
  state.relations.links = links;
  await storage.saveChatState(chatId, state);
  eventBus.emit('relations:updated', { chatId, linkCount: count, skippedPinned, scopeLabel: scoped.label });
  return { links, count, skippedPinned, scopeLabel: scoped.label };
}


