/**
 * SillyCore — Enhance v2 (1-Click Scene Mode Presets + CoT <think> Safety Guard)
 *
 * Automatically compiles clean directives that respect whether the user's main model
 * supports <think> reasoning tags (preventing leaked raw tags on non-CoT models!).
 */

import { injector } from '../core/injector.js';
import { estimateTokensFast } from '../core/memorySearch.js';

export const SCENE_PRESETS = [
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

export const THINK_DEPTHS = {
  light: { id: 'light', label: 'เบา (~80 คำ)', words: 80 },
  normal: { id: 'normal', label: 'กลาง (~160 คำ)', words: 160 },
  deep: { id: 'deep', label: 'ลึก (~280 คำ)', words: 280 },
};

export function createDefaultEnhanceConfig() {
  return {
    presetId: 'slow_burn',
    supportsCoT: false, // Safe default: won't leak <think_guide> on non-reasoning models!
    thinkDepth: 'normal',
    customNote: '',
  };
}

/**
 * Compile Enhance directive cleanly according to CoT Safety Guard.
 */
export function buildEnhanceDirective(enhanceConfig = {}) {
  const cfg = { ...createDefaultEnhanceConfig(), ...enhanceConfig };
  const preset = SCENE_PRESETS.find((p) => p.id === cfg.presetId) || SCENE_PRESETS[0];
  const depth = THINK_DEPTHS[cfg.thinkDepth] || THINK_DEPTHS.normal;

  const lines = [...preset.points];
  if (cfg.customNote && cfg.customNote.trim()) {
    lines.push(cfg.customNote.trim());
  }

  let text = '';
  if (cfg.supportsCoT) {
    text = [
      '<think_guide>',
      `โหมดฉาก: ${preset.label} — ก่อนเขียนเทิร์นนี้ให้วิเคราะห์ใน <think> อย่างน้อย ~${depth.words} คำ:`,
      ...lines.map((l) => `- ${l}`),
      '</think_guide>',
    ].join('\n');
  } else {
    // CoT Safety Guard ON: plain directive with zero <think> tags!
    text = [
      `[SillyCore Enhance — โหมดการเขียน: ${preset.label}]`,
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

export function syncEnhanceInjection({ enabled, enhanceConfig }) {
  if (!enabled) {
    injector.clearModulePrompt('enhance');
    return { text: '', tokens: 0 };
  }
  const built = buildEnhanceDirective(enhanceConfig);
  injector.setModulePrompt('enhance', built.text, {
    enabled: true,
    depth: 1,
    label: `Enhance (${built.presetLabel})`,
  });
  return built;
}
