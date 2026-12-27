/**
 * SillyCore — Director v2.1 (Full Legacy Power + Context-Aware Timeline/World + Time Skip Auto-Hook + Beat Queue)
 *
 * Full parity with legacy Director + v2 upgrades:
 *  - All 5 Modes: event (แบ่งตามเหตุการณ์), general (ทั่วไป วัน/เวลา/สถานที่), inject (สั่งเหตุการณ์ Director),
 *    custom (ระบุเอง), and plot_push (ต่อยอดปมค้างจาก Timeline)
 *  - Time Skip Narration toggle (generates novel-grade timeskip_narration + skip_type: immediate|short|long)
 *  - Context & Generation Controls: scanDepth (5-100 msgs, Separate Lane only), count (2-8),
 *    maxTokens (512-8192 with auto-budget guard preventing JSON truncation),
 *    5 Length Presets (short / medium / long / epic / custom + custom text)
 *  - 3 POVs: user ({{user}}), char ({{char}}), god (บุคคลที่ 3 / พระเจ้า Omniscient)
 *  - Categorized Cut Cards + Result History ("ผลครั้งก่อน")
 *  - Dual delivery: Put directly into #send_textarea (legacy) OR Inject as Directive + Time Skip Auto-Hook (v2)
 *  - Beat Queue: schedule future events with automatic turn countdowns
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { storage } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { eventBus } from '../core/eventBus.js';
import { readActiveLorebookContext, isLorebookReadEnabled } from '../core/lorebook.js';

export const DIRECTOR_MODES = {
  event: {
    id: 'event',
    label: 'แบ่งตามเหตุการณ์',
    desc: 'จัดกลุ่มตัวเลือกตัดฉากแยกตามหมวดเหตุการณ์ที่ต่อยอดจากเรื่องได้หลายทิศทาง',
  },
  general: {
    id: 'general',
    label: 'ทั่วไป (วัน/เวลา/ที่)',
    desc: 'เสนอจุดตัดฉากแบบเปลี่ยนเวลา วัน หรือสถานที่อย่างเป็นธรรมชาติ',
  },
  inject: {
    id: 'inject',
    label: 'สั่งเหตุการณ์ (Director)',
    desc: 'สวมบทผู้กำกับส่งเหตุการณ์แทรกเข้าฉากทันที (คนมาขัดจังหวะ, สายด่วน, เหตุไม่คาดฝัน)',
  },
  plot_push: {
    id: 'plot_push',
    label: 'ต่อยอดปมค้าง (Timeline)',
    desc: 'หยิบคำสัญญา แผนการ หรือปมเรื่องที่ยังค้างอยู่ใน Timeline มาจุดชนวนต่อโดยตรง',
  },
  custom: {
    id: 'custom',
    label: 'ระบุเอง',
    desc: 'กำหนดคำสั่งตัดฉาก ข้ามเวลา หรือเหตุการณ์แทรกด้วยตัวเองให้ AI ขยายเป็นตัวเลือก',
  },
};

export const DIRECTOR_LENGTHS = {
  short: { id: 'short', label: 'สั้น — กระชับ ตรงประเด็น (1-2 ประโยค)', guide: 'สั้น กระชับ ตรงประเด็น ประมาณ 1-2 ประโยค', tokensPerCut: 160 },
  medium: { id: 'medium', label: 'กลาง — บรรยายพอเห็นภาพ (3-5 ประโยค)', guide: 'ความยาวปานกลาง พอให้เห็นภาพฉาก ประมาณ 3-5 ประโยค', tokensPerCut: 360 },
  long: { id: 'long', label: 'ยาว — ละเอียด รอบด้าน (6-9 ประโยค)', guide: 'ยาวและละเอียด บรรยายบรรยากาศ ความรู้สึก และรายละเอียดรอบด้าน ประมาณ 6-9 ประโยค', tokensPerCut: 700 },
  epic: { id: 'epic', label: 'มหากาพย์ — ย่อหน้านิยายใหญ่ (10+ ประโยค)', guide: 'ยาวมากแบบย่อหน้าใหญ่ในนิยาย บรรยายอย่างประณีตหลายมิติ (ฉาก เวลา อารมณ์ ความคิด) ประมาณ 10 ประโยคขึ้นไป', tokensPerCut: 1100 },
  custom: { id: 'custom', label: 'กำหนดเอง...', guide: '', tokensPerCut: 700 },
};

export const DIRECTOR_POVS = {
  user: {
    id: 'user',
    label: 'เน้นฝั่ง {{user}}',
    hint: 'บรรยายผ่านสายตาและความรู้สึกของ {{user}} — เห็นเฉพาะสิ่งที่ตัวละครผู้เล่นรับรู้ได้',
  },
  char: {
    id: 'char',
    label: 'เน้นฝั่ง {{char}}',
    hint: 'บรรยายผ่านสายตา ความคิด และอารมณ์ภายในของตัวละครหลัก ({{char}})',
  },
  god: {
    id: 'god',
    label: 'บุคคลที่ 3 / พระเจ้า',
    hint: 'มุมมองนักเขียน/พระเจ้า (Omniscient) — เห็นความคิดทั้งสองฝ่ายและบรรยากาศรอบด้าน',
  },
};

export const DIRECTOR_SCAN_DEPTHS = [5, 10, 15, 20, 30, 50, 100];
export const DIRECTOR_COUNT_OPTIONS = [2, 3, 4, 5, 6, 8];

export const DIRECTOR_PACING_STAGES = [
  {
    id: 'calm',
    level: 1,
    short: 'สงบ',
    label: 'สงบ / ปูบรรยากาศ',
    color: '#38bdf8',
    guide: 'คุมจังหวะให้นุ่มนวล เน้นบทสนทนาใกล้ชิด ความสัมพันธ์ และรายละเอียดรอบตัว ห้ามโยนวิกฤตหรือดราม่าหนักกะทันหัน',
  },
  {
    id: 'rising',
    level: 2,
    short: 'ก่อตัว',
    label: 'ก่อตัว / หยอดปม',
    color: '#10b981',
    guide: 'ค่อยๆ หยอดเบาะแส เงื่อนไขใหม่ หรือความขัดแย้งระดับกลางที่ชวนให้เรื่องเดินหน้าและน่าติดตาม',
  },
  {
    id: 'tense',
    level: 3,
    short: 'ตึงเครียด',
    label: 'ตึงเครียด / กดดัน',
    color: '#f59e0b',
    guide: 'ยกระดับเดิมพัน เส้นตาย ความลับจวนแตก หรือการเผชิญหน้าที่บีบให้ตัวละครต้องตัดสินใจทันที',
  },
  {
    id: 'climax',
    level: 4,
    short: 'ไคลแมกซ์',
    label: 'ไคลแมกซ์ / จุดแตกหัก',
    color: '#f43f5e',
    guide: 'จัดเต็มจุดเปลี่ยนสำคัญของบท การเปิดโปงความจริง หรือการเผชิญหน้าชี้ชะตาที่ส่งผลต่อเรื่องระยะยาว',
  },
  {
    id: 'cooldown',
    level: 5,
    short: 'ผ่อนคลาย',
    label: 'ผ่อนคลาย / หลังพายุ',
    color: '#a78bfa',
    guide: 'พักหายใจหลังเหตุการณ์หนัก เยียวยาความรู้สึก เก็บตกผลกระทบ และวางเมล็ดพันธุ์เบาๆ สำหรับบทถัดไป',
  },
];

export function getPacingStage(pacingId = 'rising') {
  return DIRECTOR_PACING_STAGES.find((p) => p.id === pacingId) || DIRECTOR_PACING_STAGES[1];
}

/**
 * Suggests the next dramatic pacing stage to avoid monotone or back-to-back climax fatigue.
 */
export function recommendNextPacing(currentPacing = 'rising', recentHistory = []) {
  const recentPacings = (recentHistory || []).slice(0, 2).map((h) => h?.pacing).filter(Boolean);
  if (currentPacing === 'climax' || recentPacings[0] === 'climax') {
    return { nextId: 'cooldown', reason: 'เพิ่งผ่านจุดไคลแมกซ์ แนะนำให้ผ่อนคลายเก็บตกอารมณ์ก่อนขึ้นบทใหม่' };
  }
  if (currentPacing === 'tense' && recentPacings[0] === 'tense') {
    return { nextId: 'climax', reason: 'ความตึงเครียดสะสมต่อเนื่อง 2 รอบแล้ว เหมาะสำหรับจุดแตกหักหรือเริ่มคลี่คลาย' };
  }
  if (currentPacing === 'cooldown') {
    return { nextId: 'calm', reason: 'หลังช่วงพักหายใจ สามารถกลับสู่บรรยากาศสงบหรือเริ่มปูเรื่องใหม่ได้เนียน' };
  }
  if (currentPacing === 'calm') {
    return { nextId: 'rising', reason: 'บรรยากาศนิ่งพอสมควรแล้ว แนะนำหยอดปมเล็กๆ ให้เรื่องมีแรงส่งต่อ' };
  }
  return { nextId: 'tense', reason: 'ปมเรื่องกำลังก่อตัวดี สามารถเร่งความกดดันขึ้นอีกระดับได้' };
}

export function computeDirectorMaxTokens({ count = 4, length = 'medium', timeskip = true, userMaxTokens = 4096 }) {
  const perCut = DIRECTOR_LENGTHS[length]?.tokensPerCut || 360;
  const tsMult = timeskip ? 1.8 : 1;
  const autoBudget = Math.min(32768, Math.max(1024, Math.ceil((Number(count) || 4) * perCut * tsMult) + 512));
  return Math.min(32768, Math.max(Number(userMaxTokens) || 4096, autoBudget));
}

/**
 * Flatten categorized Director JSON (`categories[].cuts[]`) OR flat `options[]` into uniform cut cards.
 * @param {any} result
 */
export function normalizeDirectorResult(result) {
  if (!result || typeof result !== 'object') return { situation: '', categories: [], flatCuts: [] };
  const flatCuts = [];
  let categories = [];

  if (Array.isArray(result.categories) && result.categories.length > 0) {
    categories = result.categories.map((cat) => {
      const cuts = (cat.cuts || []).map((cut) => {
        const norm = {
          category: cat.event || 'ตัวเลือกฉาก',
          label: cut.label || 'ตัดฉาก',
          when: cut.when || '',
          where: cut.where || '',
          skipType: cut.skip_type || (cut.isTimeSkip ? 'short' : 'immediate'),
          isTimeSkip: cut.skip_type ? cut.skip_type !== 'immediate' : Boolean(cut.isTimeSkip),
          directive: cut.directive || '',
          timeskipNarration: cut.timeskip_narration || '',
        };
        flatCuts.push(norm);
        return norm;
      });
      return { event: cat.event || 'ตัวเลือกฉาก', cuts };
    });
  } else if (Array.isArray(result.options)) {
    const cuts = result.options.map((cut) => {
      const norm = {
        category: cut.category || 'ตัวเลือกฉาก',
        label: cut.label || 'ตัดฉาก',
        when: cut.when || '',
        where: cut.where || '',
        skipType: cut.skip_type || (cut.isTimeSkip ? 'short' : 'immediate'),
        isTimeSkip: cut.skip_type ? cut.skip_type !== 'immediate' : Boolean(cut.isTimeSkip),
        directive: cut.directive || '',
        timeskipNarration: cut.timeskip_narration || '',
      };
      flatCuts.push(norm);
      return norm;
    });
    categories = [{ event: 'ตัวเลือกฉาก', cuts }];
  }

  return {
    situation: String(result.situation || '').trim(),
    categories,
    flatCuts,
  };
}

/**
 * @param {{ chatMessages?: any[], chatState?: any, mode?: string, pov?: string, timeskip?: boolean, scanDepth?: number, count?: number, length?: string, lengthCustom?: string, customNote?: string, includeTimelineHooks?: boolean, pacing?: string, selectedHookIds?: string[], userName?: string, charName?: string, lorebookText?: string }} opts
 */
export function buildDirectorPrompt({
  chatMessages = [],
  chatState = null,
  mode = 'inject',
  pov = 'user',
  timeskip = true,
  scanDepth = 15,
  count = 4,
  length = 'medium',
  lengthCustom = '',
  customNote = '',
  includeTimelineHooks = true,
  pacing = 'rising',
  selectedHookIds = [],
  userName = 'User',
  charName = 'Character',
  lorebookText = '',
}) {
  const depth = Math.max(3, Math.min(100, Number(scanDepth) || 15));
  const validMsgs = chatMessages.filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim());
  const selected = validMsgs.slice(-depth);
  const recent = selected
    .map((m, idx) => {
      // Keep full detail on the latest 2 messages, generous 1,200 chars on earlier ones
      const isLatest = idx >= selected.length - 2;
      const body = isLatest ? m.mes.trim() : m.mes.trim().slice(0, 1200);
      return `${m.name || (m.is_user ? userName : charName)}: ${body}`;
    })
    .join('\n---\n');

  const allOpenAnchors = (chatState?.timeline?.anchors || []).filter((a) => a && a.status !== 'resolved');
  const selectedSet = new Set(Array.isArray(selectedHookIds) ? selectedHookIds : []);
  const targetedAnchors = selectedSet.size > 0
    ? allOpenAnchors.filter((a) => selectedSet.has(a.id))
    : [];
  const otherAnchors = includeTimelineHooks
    ? allOpenAnchors.filter((a) => !selectedSet.has(a.id)).slice(0, 8)
    : [];

  const targetedHooksText = targetedAnchors
    .map((a) => `- ★ [${a.type}] ${a.text}`)
    .join('\n');
  const openAnchors = otherAnchors
    .map((a) => `- [${a.type}] ${a.text}`)
    .join('\n');

  const pacingMeta = getPacingStage(pacing);

  const clock = chatState?.storyClock || {};
  const scene = chatState?.world?.liveScene || {};
  const sceneSummary = [
    clock.time || clock.date ? `เวลาในเรื่อง: ${[clock.date, clock.time].filter(Boolean).join(' ')}` : '',
    scene.location || clock.location ? `สถานที่: ${scene.location || clock.location}` : '',
    scene.weather ? `บรรยากาศ: ${scene.weather}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const modeMeta = DIRECTOR_MODES[mode] || DIRECTOR_MODES.inject;
  const lengthGuide =
    length === 'custom' && lengthCustom.trim()
      ? lengthCustom.trim()
      : DIRECTOR_LENGTHS[length]?.guide || DIRECTOR_LENGTHS.medium.guide;
  const povMeta = DIRECTOR_POVS[pov] || DIRECTOR_POVS.user;

  const timeskipInstruction = timeskip
    ? 'สำหรับตัวเลือกที่มีการข้ามเวลา (short หรือ long) ให้เพิ่ม "timeskip_narration" ที่บรรยายช่วงเวลาที่ข้ามไปอย่างมีชีวิตชีวาแบบนิยาย เห็นอารมณ์และการเปลี่ยนแปลง ไม่ใช่แค่สรุปแห้งๆ'
    : 'ไม่ต้องใส่ฟิลด์ timeskip_narration';

  const schemaBlock = `ส่งกลับเป็น JSON Object เท่านั้น ไม่มี markdown fence โครงสร้าง:
{
  "situation": "สรุปสถานการณ์ปัจจุบันใน 1-2 ประโยค",
  "categories": [
    {
      "event": "ชื่อหมวดเหตุการณ์",
      "cuts": [
        {
          "label": "หัวข้อสั้น",
          "when": "ช่วงเวลา",
          "where": "สถานที่",
          "skip_type": "immediate|short|long",
          "directive": "คำสั่งกำกับฉากเต็มรูปแบบสำหรับส่งให้ AI เขียนนิยายต่อ"${timeskip ? ',\n          "timeskip_narration": "บรรยายช่วง time skip แบบนิยาย (เว้นว่างถ้าเป็น immediate)"' : ''}
        }
      ]
    }
  ]
}
skip_type: immediate=เหตุการณ์แทรก/ตัดฉากทันที, short=ข้ามเวลาสั้น (ชั่วโมง/วัน), long=ข้ามเวลายาว (สัปดาห์/เดือน/ปี)`;

  const systemPrompt = [
    'คุณคือผู้กำกับฉากโรลเพลย์ระดับมืออาชีพ (SillyCore Director v3) ที่เข้าใจปมเรื่อง จังหวะดราม่า (Story Pacing) และการเล่าเรื่องอย่างลึกซึ้ง',
    `โหมดที่เลือก: ${modeMeta.label} — ${modeMeta.desc}`,
    `ระดับจังหวะเรื่อง (Story Pacing / Tension Meter): ${pacingMeta.label} — ${pacingMeta.guide}`,
    `มุมมองการบรรยาย (POV): ${povMeta.label} (${povMeta.hint.replace(/\{\{user\}\}/g, userName).replace(/\{\{char\}\}/g, charName)})`,
    `ความยาวคำบรรยายต่อตัวเลือก: ${lengthGuide}`,
    `Time Skip: ${timeskipInstruction}`,
    `จำนวนตัวเลือกทั้งหมดรวมทุกหมวด: ${count} ตัวเลือก`,
    targetedHooksText
      ? 'กฎเหล็ก (Targeted Hooks): ผู้เล่นเจาะจงเลือกปมเรื่องด้านล่างไว้แล้ว ต้องหยิบปมเป้าหมายเหล่านั้นมาขยี้หรือต่อยอดโดยตรงอย่างน้อย 2 ตัวเลือก!'
      : 'กฎเหล็ก: เชื่อมโยงกับช่วงท้ายของบทสนทนาล่าสุดและปมค้างใน Timeline ห้ามขัดแย้งกับเหตุการณ์ที่เพิ่งเกิดขึ้น',
    schemaBlock,
  ].join('\n');

  const userPrompt = [
    `[สถานะฉากและปฏิทินปัจจุบัน]\n${sceneSummary || 'ยังไม่ระบุเวลา/สถานที่'}`,
    targetedHooksText ? `[★ ปมเรื่องเป้าหมายที่ผู้เล่นเลือกขยี้ในเทิร์นนี้ (TARGETED HOOKS)]\n${targetedHooksText}` : '',
    openAnchors ? `[ปมเรื่อง/คำสัญญา/แผนการอื่นที่ยังค้างอยู่ (Timeline)]\n${openAnchors}` : '',
    lorebookText ? `[ACTIVE LOREBOOK — ข้อมูลโลกและตัวละครสำคัญ]\n${lorebookText}` : '',
    `[บทสนทนาล่าสุด (${selected.length} ข้อความที่สแกน)]\n${recent || '(ยังไม่มีบทสนทนา)'}`,
    customNote.trim() ? `[คำสั่งเฉพาะจากผู้เล่น]\n${customNote.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    systemPrompt,
    userPrompt,
    scannedCount: selected.length,
    pacing: pacingMeta,
    targetedCount: targetedAnchors.length,
  };
}

export async function generateDirectorSceneOptions({
  apiConfig,
  chatMessages,
  chatState,
  chatId = '',
  mode = 'inject',
  pov = 'user',
  timeskip = true,
  scanDepth = 15,
  count = 4,
  maxTokens = 4096,
  length = 'medium',
  lengthCustom = '',
  customNote = '',
  includeTimelineHooks = true,
  pacing = 'rising',
  selectedHookIds = [],
  userName = 'User',
  charName = 'Character',
}) {
  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'director')) {
    const recentRaw = (chatMessages || []).slice(-10).map((m) => m?.mes || '').join('\n');
    const lb = await readActiveLorebookContext({
      chatText: recentRaw,
      charName,
      maxTokens: Math.min(2400, Number(settings.lorebook?.readTokenBudget) || 1800),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const { systemPrompt, userPrompt } = buildDirectorPrompt({
    chatMessages,
    chatState,
    mode,
    pov,
    timeskip,
    scanDepth,
    count,
    length,
    lengthCustom,
    customNote,
    includeTimelineHooks,
    pacing,
    selectedHookIds,
    userName,
    charName,
    lorebookText,
  });

  const effectiveMaxTokens = computeDirectorMaxTokens({ count, length, timeskip, userMaxTokens: maxTokens });
  const res = await runSeparateLaneRequest({
    systemPrompt,
    userPrompt,
    apiConfig,
    lane: 'studio',
    moduleId: 'director',
    maxTokens: effectiveMaxTokens,
    temperature: 0.85,
  });

  const parsed = parseTolerantJSON(res.content);
  if (parsed.ok && parsed.data && (Array.isArray(parsed.data.categories) || Array.isArray(parsed.data.options))) {
    const normalized = { ...normalizeDirectorResult(parsed.data), pacing };
    if (chatId) {
      await saveDirectorHistory(chatId, normalized);
    }
    return normalized;
  }
  throw new Error('Director วิเคราะห์ฉากไม่สำเร็จ — ลองใหม่อีกครั้งหรือเพิ่ม Max Tokens');
}

export async function saveDirectorHistory(chatId, result) {
  const state = await storage.loadChatState(chatId);
  if (!Array.isArray(state.directorHistory)) state.directorHistory = [];
  state.directorHistory.unshift({
    id: `dh_${Date.now()}`,
    createdAt: Date.now(),
    ...result,
  });
  state.directorHistory = state.directorHistory.slice(0, 6);
  await storage.saveChatState(chatId, state);
  return state.directorHistory;
}

/**
 * Format a selected cut into the classic Director text block for ST #send_textarea or system injection.
 */
export function formatDirectorCutText(cut, { includeTimeskip = true } = {}) {
  const lines = [`[Director's Scene Cut — ${cut.label || 'ตัดฉาก'}]`];
  if (cut.when) lines.push(`ช่วงเวลา: ${cut.when}`);
  if (cut.where) lines.push(`สถานที่: ${cut.where}`);
  if (includeTimeskip && cut.timeskipNarration) {
    lines.push('', '[Time Skip Narration]', cut.timeskipNarration);
  }
  lines.push('', '[คำสั่งกำกับฉาก]', cut.directive || cut.label || '');
  return lines.join('\n');
}

/**
 * Put the selected Director cut straight into SillyTavern's #send_textarea (legacy UX).
 */
export function insertDirectorCutToInput(cut, { includeTimeskip = true, autoSend = false } = {}) {
  if (typeof document === 'undefined') return '';
  const text = formatDirectorCutText(cut, { includeTimeskip });
  const textarea = document.getElementById('send_textarea');
  if (textarea) {
    textarea.value = text;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.focus();
    if (autoSend) document.getElementById('send_but')?.click();
  }
  return text;
}

/**
 * Apply a chosen Director scene cut via System Directive Injection + Time Skip Auto-Hook.
 */
export async function applyDirectorDirective({ chatId, option, enabled = true, includeTimeskip = true }) {
  if (!option?.directive) return null;
  const block = formatDirectorCutText(option, { includeTimeskip });

  injector.setModulePrompt('director', block, {
    enabled,
    depth: 1,
    label: `Director: ${option.label || 'Scene Cut'}`,
  });

  if (option.isTimeSkip && chatId) {
    const state = await storage.loadChatState(chatId);
    state.storyClock = {
      ...state.storyClock,
      time: option.when || state.storyClock.time,
      location: option.where || state.storyClock.location,
    };
    state.world.liveScene.location = option.where || state.world.liveScene.location;
    state.timeline.turns.push({
      id: `skip_${Date.now()}`,
      messageId: -1,
      swipeId: 0,
      summary: `[Time Skip] ${option.label}: ${option.directive.slice(0, 140)}`,
      storyTime: state.storyClock.time,
      location: state.storyClock.location,
      createdAt: Date.now(),
    });
    await storage.saveChatState(chatId, state);
    eventBus.emit('timeline:dateChanged', state.storyClock);
    eventBus.emit('director:timeskip', {
      label: option.label,
      when: option.when,
      where: option.where,
      directive: option.directive,
      timeskipNarration: option.timeskipNarration || '',
    });
  }

  return block;
}

/**
 * Beat Queue — Schedule future events to fire automatically after N turns.
 */
export async function addBeatToQueue(chatId, { title, directive, delayTurns = 2 }) {
  const state = await storage.loadChatState(chatId);
  if (!Array.isArray(state.directorBeats)) state.directorBeats = [];
  const beat = {
    id: `beat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title: String(title || 'เหตุการณ์ตามคิว').trim(),
    directive: String(directive || '').trim(),
    turnsRemaining: Math.max(1, Number(delayTurns) || 1),
    status: 'queued',
    createdAt: Date.now(),
  };
  state.directorBeats.push(beat);
  await storage.saveChatState(chatId, state);
  return beat;
}

export async function removeBeatFromQueue(chatId, beatId) {
  const state = await storage.loadChatState(chatId);
  state.directorBeats = (state.directorBeats || []).filter((b) => b.id !== beatId);
  await storage.saveChatState(chatId, state);
  return state.directorBeats;
}

export async function tickBeatQueue(chatId, directorEnabled = true) {
  const state = await storage.loadChatState(chatId);
  const beats = Array.isArray(state.directorBeats) ? state.directorBeats : [];
  const fired = [];

  for (const beat of beats) {
    if (beat.status !== 'queued') continue;
    beat.turnsRemaining -= 1;
    if (beat.turnsRemaining <= 0) {
      beat.status = 'fired';
      fired.push(beat);
    }
  }

  if (beats.length > 0) {
    await storage.saveChatState(chatId, state);
  }

  if (fired.length > 0 && directorEnabled) {
    const combined = fired.map((b) => `- ${b.title}: ${b.directive}`).join('\n');
    injector.setModulePrompt(
      'director',
      `[SillyCore Director — คิวเหตุการณ์ที่ถึงเวลาเกิดในเทิร์นนี้]\n${combined}`,
      { enabled: true, depth: 1, label: `Director Beat (${fired.length})` }
    );
  }

  return { fired, remaining: beats.filter((b) => b.status === 'queued') };
}
