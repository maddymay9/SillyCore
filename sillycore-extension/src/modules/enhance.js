/**
 * SillyCore — Enhance v2.1 (Full Legacy Parity + 1-Click Scene Presets + CoT Safety Guard)
 *
 * Combines EVERY legacy Enhance feature with v2 upgrades:
 *  - 5 One-Click Scene Mode Presets (+ 'none' for pure custom Focus Targets)
 *  - 7 Multi-Select Focus Targets (emotion, location, action, dialogue, tension, sensory, custom)
 *  - 4 Think Depth Levels (light 100w, normal 250w, deep 500w, extreme 800w)
 *  - CoT <think> Safety Guard (prevents leaked <think_guide> tags on non-reasoning models)
 *  - Auto-Clear after 1 turn (automatically clears one-shot directive after AI finishes replying)
 *  - SillyTavern Preset JSON Upload & Per-Module Toggle Injection (visible in Unified Inspector)
 */

import { injector } from '../core/injector.js';
import { estimateTokensFast } from '../core/memorySearch.js';

export const SCENE_PRESETS = [
  {
    id: 'none',
    label: 'กำหนดเอง (ใช้เฉพาะ Focus Targets)',
    summary: 'ไม่ล็อคโทนฉาก ใช้เฉพาะหัวข้อ Focus Targets และ Custom Directive ด้านล่าง',
    points: [],
  },
  {
    id: 'slow_burn',
    label: 'Slow Burn Romance',
    summary: 'เคมีค่อยเป็นค่อยไป ภาษากายละเอียด ไม่เร่งสารภาพรัก',
    points: [
      'เน้นความตึงเครียดทางอารมณ์ระยะใกล้ ภาษากาย สายตา และจังหวะเงียบที่มีความหมาย',
      'ค่อยๆ พัฒนาความใกล้ชิดอย่างมีเหตุผล ไม่เร่งให้ตัวละครเปิดใจหรือสารภาพรักเกินจังหวะเรื่อง',
      'ใช้คำพูดที่มีนัยแฝง (subtext) แทนการอธิบายความรู้สึกตรงๆ',
    ],
  },
  {
    id: 'high_drama',
    label: 'High-Tension Drama',
    summary: 'ปะทะอารมณ์เข้มข้น จังหวะเฉียบคม มีผลกระทบจริง',
    points: [
      'เน้นแรงกดดัน ความขัดแย้งภายในใจ และผลลัพธ์ที่มีน้ำหนักต่อความสัมพันธ์',
      'หลีกเลี่ยงการคลี่คลายปัญหาแบบง่ายเกินไป ให้ตัวละครยืนหยัดในเหตุผลและแผลใจของตัวเอง',
      'คุมจังหวะประโยคให้คมชัดสลับระหว่างความนิ่งและจุดปะทุ',
    ],
  },
  {
    id: 'mystery',
    label: 'Mystery & Intrigue',
    summary: 'ทิ้งเบาะแสเนียนๆ คุมความลับ บรรยากาศชวนสงสัย',
    points: [
      'สอดแทรกรายละเอียดเล็กๆ ที่อาจเป็นเบาะแสได้อย่างเป็นธรรมชาติ ไม่เฉลยความลับเร็วเกินไป',
      'ให้ตัวละครแสดงพิรุธหรือปกปิดข้อมูลตามแรงจูงใจที่แท้จริง',
      'สร้างบรรยากาศระแวดระวังและคำถามปลายเปิดท้ายฉาก',
    ],
  },
  {
    id: 'action',
    label: 'Action & Tactical',
    summary: 'จังหวะกระชับ เห็นระยะ/พื้นที่ชัดเจน ผลกระทบสมจริง',
    points: [
      'บรรยายการเคลื่อนไหว ระยะห่าง สภาพแวดล้อม และความเสี่ยงอย่างชัดเจนเป็นลำดับ',
      'ใช้ประโยคกระชับ รวดเร็ว เน้นแรงปะทะและความเหนื่อยล้าจริงของร่างกาย',
      'หลีกเลี่ยงการเก่งเกินจริง ทุกการตัดสินใจมีราคาต้องจ่าย',
    ],
  },
  {
    id: 'slice_of_life',
    label: 'Slice of Life & Cozy',
    summary: 'ประสาทสัมผัสละเอียด อบอุ่น บทสนทนาเป็นธรรมชาติ',
    points: [
      'เน้นรายละเอียดแสง สี เสียง กลิ่น อุณหภูมิ และกิจวัตรเล็กๆ รอบตัว',
      'ให้บทสนทนาลื่นไหลเป็นธรรมชาติ มีอารมณ์ขันเบาๆ หรือความเงียบที่สบายใจ',
      'ไม่จำเป็นต้องสร้างดราม่าเทียม ปล่อยให้ความสัมพันธ์ค่อยๆ ซึมซับผ่านช่วงเวลาธรรมดา',
    ],
  },
];

export const ENHANCE_FOCUS_TARGETS = [
  { id: 'emotion', label: 'อารมณ์และความรู้สึกภายใน', directive: 'เน้นบรรยายความรู้สึก อารมณ์ซับซ้อน และความคิดภายในของตัวละครอย่างละเอียด' },
  { id: 'location', label: 'การบรรยายสถานที่/บรรยากาศ', directive: 'เน้นบรรยายสภาพแวดล้อม สถานที่ และบรรยากาศโดยรอบอย่างชัดเจน' },
  { id: 'action', label: 'แอคชัน/การเคลื่อนไหว', directive: 'เน้นบรรยายการกระทำ การเคลื่อนไหว และลำดับเหตุการณ์อย่างชัดเจน' },
  { id: 'dialogue', label: 'บทสนทนาและน้ำเสียง', directive: 'เน้นบทสนทนา น้ำเสียง และสไตล์การพูดของตัวละครให้สมจริง' },
  { id: 'tension', label: 'ความตึงเครียด/จุดพีค', directive: 'เน้นสร้างความตึงเครียด จุดพีค และดราม่าในฉาก' },
  { id: 'sensory', label: 'ประสาทสัมผัสทั้ง 5', directive: 'เน้นบรรยายรายละเอียดทางประสาทสัมผัส (ภาพ เสียง กลิ่น รส สัมผัส)' },
];

export const THINK_DEPTHS = {
  light: { id: 'light', label: 'Light (เบา · ~100 คำ)', words: 100, instruction: 'คิดวิเคราะห์สั้นๆ ก่อนเขียน' },
  normal: { id: 'normal', label: 'Normal (ปกติ · ~250 คำ)', words: 250, instruction: 'คิดวิเคราะห์อย่างมีเหตุผลก่อนเขียน' },
  deep: { id: 'deep', label: 'Deep (ลึก · ~500 คำ)', words: 500, instruction: 'คิดวิเคราะห์อย่างละเอียดลึกซึ้งก่อนเขียน' },
  extreme: { id: 'extreme', label: 'Extreme (สูงสุด · ~800 คำ)', words: 800, instruction: 'คิดวิเคราะห์อย่างละเอียดที่สุดก่อนเขียน' },
};

export function createDefaultEnhanceConfig() {
  return {
    presetId: 'slow_burn',
    focusTargets: ['emotion', 'sensory'],
    supportsCoT: false,
    thinkDepth: 'normal',
    autoClear: false,
    customNote: '',
    presetName: '',
    presetModules: [],
  };
}

/**
 * Parse an uploaded SillyTavern OpenAI/ChatCompletion Preset JSON file into toggleable prompt modules.
 * @param {any} jsonData
 */
export function parseSillyTavernPresetJson(jsonData) {
  if (!jsonData || typeof jsonData !== 'object') {
    throw new Error('ไฟล์ Preset JSON ไม่ถูกต้อง');
  }
  const rawPrompts = Array.isArray(jsonData.prompts) ? jsonData.prompts : [];
  const modules = rawPrompts
    .filter((p) => p && typeof p.content === 'string' && p.content.trim().length > 0 && !p.marker)
    .map((p, idx) => ({
      identifier: String(p.identifier || `mod_${idx}`),
      name: String(p.name || p.identifier || `Module ${idx + 1}`).trim(),
      role: p.role || 'system',
      enabled: Boolean(p.enabled),
      content: p.content.trim(),
      tokens: estimateTokensFast(p.content.trim()),
      isThinkDirective: /<think|think_guide|reasoning/i.test(p.content),
    }));

  return {
    name: String(jsonData.name || 'Uploaded Preset'),
    modules,
    totalCount: modules.length,
  };
}

/**
 * Compile Enhance directive combining Scene Preset + Focus Targets + Custom Note + CoT Guard.
 * @param {any} [enhanceConfig]
 */
export function buildEnhanceDirective(enhanceConfig = {}) {
  const cfg = { ...createDefaultEnhanceConfig(), ...enhanceConfig };
  const preset = SCENE_PRESETS.find((p) => p.id === cfg.presetId) || SCENE_PRESETS[0];
  const depth = THINK_DEPTHS[cfg.thinkDepth] || THINK_DEPTHS.normal;

  const lines = [...(preset.points || [])];
  for (const tid of cfg.focusTargets || []) {
    const found = ENHANCE_FOCUS_TARGETS.find((t) => t.id === tid);
    if (found?.directive) lines.push(found.directive);
  }
  if (cfg.customNote && cfg.customNote.trim()) {
    lines.push(cfg.customNote.trim());
  }

  if (lines.length === 0) {
    return { text: '', tokens: 0, presetLabel: preset.label, usedCoT: Boolean(cfg.supportsCoT) };
  }

  let text = '';
  if (cfg.supportsCoT) {
    text = [
      '<think_guide>',
      `ก่อนเขียนเทิร์นนี้ ให้วิเคราะห์ (${preset.label} · Depth: ${depth.label} — ใช้ความคิดอย่างน้อย ~${depth.words} คำ):`,
      ...lines.map((l) => `- ${l}`),
      '</think_guide>',
    ].join('\n');
  } else {
    text = [
      `[SillyCore Enhance — ${preset.label}]`,
      ...lines.map((l) => `- ${l}`),
    ].join('\n');
  }

  return {
    text,
    tokens: estimateTokensFast(text),
    presetLabel: preset.label,
    usedCoT: Boolean(cfg.supportsCoT),
  };
}

/**
 * Sync Enhance directive AND any enabled uploaded Preset Modules into SillyCore Unified Injector.
 */
export function syncEnhanceInjection({ enabled, enhanceConfig }) {
  const cfg = { ...createDefaultEnhanceConfig(), ...(enhanceConfig || {}) };
  if (!enabled) {
    injector.clearModulePrompt('enhance');
    injector.clearModulePrompt('enhance_preset_mods');
    return { text: '', tokens: 0, presetTokens: 0 };
  }

  const built = buildEnhanceDirective(cfg);
  injector.setModulePrompt('enhance', built.text, {
    enabled: Boolean(built.text),
    depth: 1,
    label: `Enhance (${built.presetLabel}${cfg.autoClear ? ' · 1-Turn' : ''})`,
  });

  const activePresetMods = (cfg.presetModules || []).filter((m) => m.enabled && m.content);
  const presetText = activePresetMods.map((m) => `[Preset Module: ${m.name}]\n${m.content}`).join('\n\n');
  injector.setModulePrompt('enhance_preset_mods', presetText, {
    enabled: activePresetMods.length > 0,
    depth: 2,
    label: `Enhance Preset Modules (${activePresetMods.length})`,
  });

  return {
    ...built,
    presetTokens: estimateTokensFast(presetText),
    activePresetModCount: activePresetMods.length,
  };
}

/**
 * Called after an assistant turn completes: if autoClear is ON, clears the one-shot Enhance directive.
 */
export function handleEnhanceAutoClear(enhanceConfig) {
  if (!enhanceConfig?.autoClear) return false;
  injector.clearModulePrompt('enhance');
  return true;
}
