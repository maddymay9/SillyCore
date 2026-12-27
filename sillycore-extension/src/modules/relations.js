/**
 * SillyCore — Relations v3.5 (Stage Progression + Active Temporary Moods + Pinnable Milestones + 3 Axes + Delta Guard)
 *
 * Combines 100% legacy SillyCore depth with Living Character Psychology:
 *  - Stage Progression Card: Current Stage → Next Stage Target (% progress + explicit AI Behavioral Directive)
 *  - Active Temporary Moods Stack (multi-mood): each mood has intensity (0-100%), turnsLeft countdown,
 *    inner monologue, and instant -10 / +10 intensity nudging; auto-decays after each assistant turn!
 *  - Pinnable Relationship Milestones (หมุดเหตุการณ์สำคัญ) timestamped with Story Clock
 *  - Full Legacy 3 Axes (-2000..2000): intimacy, romance, trust + Role Lock (love_interest vs supporting)
 *  - 8 Built-in Presets + 4 Multi-Axis Special States + Love Languages (1.5x / 1.2x) + Delta Guard + Memory Journal
 *  - Compact Behavioral Cue Injection (Stage + Active Moods + Pinned Milestones + Special States)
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
 * Compute Visual Novel / Otome Bond Card aura styling & heart gauge fill from axes + role + mood.
 */
export function computeBondVisualMeta(profile = {}) {
  const p = ensureRelationProfileShape(profile);
  const { intimacy, romance, trust } = p.axes;
  const isSupporting = p.role === 'supporting';
  const heartPct = isSupporting
    ? Math.max(4, Math.min(100, Math.round(((intimacy + trust + 4000) / 8000) * 100)))
    : Math.max(4, Math.min(100, Math.round(((romance + 2000) / 4000) * 100)));

  let aura = 'soft-violet';
  let auraLabel = 'สายสัมพันธ์กำลังก่อตัว';
  if (isSupporting) {
    aura = trust >= 400 ? 'blush-gold' : 'slate-mist';
    auraLabel = trust >= 600 ? 'พันธมิตรที่ไว้ใจได้เต็มเปี่ยม' : 'สายสัมพันธ์มิตรภาพ / ตัวละครสมทบ';
  } else if (romance >= 900) {
    aura = 'crimson-rose';
    auraLabel = 'หัวใจผูกพันลึกซึ้ง';
  } else if (romance >= 250) {
    aura = 'rose-spark';
    auraLabel = 'เคมีและแรงดึงดูดเริ่มชัดเจน';
  } else if (trust < -150 || intimacy < -150) {
    aura = 'storm-ice';
    auraLabel = 'กำแพงใจและแรงตึงเครียด';
  }

  return { aura, auraLabel, heartPct, isSupporting };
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
 * Compile compact Behavioral Cue Directive (Stage + Active Moods + Pinned Milestones + Multi-Axis States).
 * @param {Record<string, any>} npcsMap
 * @param {string} [focusName]
 */
export function buildRelationsBehavioralDirective(npcsMap = {}, focusName = '') {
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

  const text = lines.join('\n');
  return { text, tokens: estimateTokensFast(text), activeCount: ordered.length };
}

export async function syncRelationsInjection(chatId, { enabled = false, focusName = '' } = {}) {
  if (!enabled) {
    injector.clearModulePrompt('relations');
    return { text: '', tokens: 0 };
  }
  const state = await storage.loadChatState(chatId);
  const built = buildRelationsBehavioralDirective(state.relations?.npcs || {}, focusName);
  injector.setModulePrompt('relations', built.text, {
    enabled: Boolean(built.text),
    depth: 2,
    label: `Relations Mind & Cues (${built.activeCount})`,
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

  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, maxTokens: 2048, temperature: 0.4 });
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

  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, maxTokens: 2048, temperature: 0.35 });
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

