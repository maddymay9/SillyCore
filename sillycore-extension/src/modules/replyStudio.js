/**
 * SillyCore — Reply Studio (Wheel v2.1)
 *
 * Full parity with legacy Wheel + major upgrades:
 *  - Configurable option count (1-6), token length presets (~50 / ~150 / ~300 / ~400+ tokens),
 *    custom comma-separated styles, POV (first/third), and configurable Context Scan Depth (3-20 msgs)
 *  - Reads active SillyTavern Persona Description (+ optional scene note)
 *  - Isolates 3-5 recent {{user}} messages strictly as [USER WRITING VOICE]
 *  - Sends 100% FULL TEXT of the latest assistant message (never truncated at 800 chars!)
 *  - Preserves Persona personality 100% across options + supports Quick Guide expansion
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { storage } from '../core/storage.js';
import { readActiveLorebookContext, isLorebookReadEnabled } from '../core/lorebook.js';

export const REPLY_INTENTS = [
  { id: 'engage', label: 'ตอบรับ / ไหลตาม', hint: 'ตอบรับสถานการณ์หรือคำพูดล่าสุดอย่างเป็นธรรมชาติในสไตล์เดิมของตัวละคร' },
  { id: 'deflect', label: 'บ่ายเบี่ยง / เปลี่ยนเรื่อง', hint: 'เลี่ยงประเด็น หยอกกลับ หรือเบี่ยงความสนใจโดยยังคงนิสัยเดิมของตัวละคร' },
  { id: 'probe', label: 'ถามเจาะลึก / จับสังเกต', hint: 'สังเกตรายละเอียด พิรุธ หรือถามเจาะลึกลงไปจากสิ่งที่เพิ่งเกิดขึ้น' },
  { id: 'take_lead', label: 'คุมเกม / ลงมือทำ', hint: 'เป็นฝ่ายรุก เปลี่ยนจังหวะฉาก หรือตัดสินใจลงมือทำทันทีตามบุคลิกของตัวละคร' },
  { id: 'emotional', label: 'เปิดเผยอารมณ์เล็กน้อย', hint: 'เผยความรู้สึกที่แท้จริงออกมาเพียงเสี้ยวเดียวในขอบเขตนิสัยเดิมของตัวละคร' },
  { id: 'quiet', label: 'เงียบ / ใช้ภาษากายตอบ', hint: 'พูดน้อยลง ใช้สายตา จังหวะเงียบ และภาษากายสื่อสารแทนคำพูดตรงๆ' },
];

export const REPLY_TOKEN_PRESETS = [
  { tokens: 50, id: 'short', label: '~50 tokens (สั้น 1-2 ประโยค)', guide: 'สั้น กระชับ ประมาณ 1-2 ประโยค (~50 tokens)' },
  { tokens: 150, id: 'medium', label: '~150 tokens (กลาง 1 ย่อหน้า)', guide: 'ความยาวปานกลาง 1 ย่อหน้า (~150 tokens) ผสมคำพูดและภาษากาย' },
  { tokens: 300, id: 'long', label: '~300 tokens (ยาว 2 ย่อหน้า)', guide: 'ละเอียดแบบนิยาย 2 ย่อหน้า (~300 tokens) มีความคิดภายใน ภาษากาย และบทสนทนา' },
  { tokens: 400, id: 'epic', label: '~400+ tokens (ยาวมาก)', guide: 'บรรยายยาวละเอียดหลายมิติ (~400+ tokens) แบบย่อหน้านิยายเต็มรูปแบบ' },
];

export const REPLY_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6];
export const REPLY_SCAN_DEPTHS = [3, 5, 8, 12, 20];

// Backward-compatible map alias
export const REPLY_LENGTHS = Object.fromEntries(REPLY_TOKEN_PRESETS.map((p) => [p.id, p]));

function getSTContextSafe() {
  try {
    return typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() || null : null;
  } catch {
    return null;
  }
}

/**
 * Extract active Persona description, recent user voice samples, configurable background context,
 * and 100% FULL latest assistant message from SillyTavern (or passed chat array).
 * @param {{ chatOverride?: any, personaOverride?: string, userNameOverride?: string, charNameOverride?: string, scanDepth?: number, voiceSampleCount?: number }} [opts]
 */
export function extractReplyContext({
  chatOverride = null,
  personaOverride = '',
  userNameOverride = '',
  charNameOverride = '',
  scanDepth = 6,
  voiceSampleCount = 5,
} = {}) {
  const ctx = getSTContextSafe();
  const chat = Array.isArray(chatOverride)
    ? chatOverride
    : Array.isArray(ctx?.chat)
      ? ctx.chat
      : [];

  const validMsgs = chat.filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim());
  const userName = userNameOverride || ctx?.name1 || 'User';
  const charName = charNameOverride || ctx?.name2 || 'Character';

  let stPersona = '';
  if (ctx?.powerUserSettings?.persona_description) {
    stPersona = String(ctx.powerUserSettings.persona_description).trim();
  }
  const personaDescription = [stPersona, personaOverride].filter(Boolean).join('\n').trim();

  // Locate the latest assistant message (100% FULL TEXT — NEVER truncated!)
  let lastAiIdx = -1;
  for (let i = validMsgs.length - 1; i >= 0; i--) {
    if (!validMsgs[i].is_user) {
      lastAiIdx = i;
      break;
    }
  }
  const latestAiMessage = lastAiIdx >= 0 ? validMsgs[lastAiIdx].mes.trim() : '';

  // Isolate recent user messages strictly as writing-voice samples
  const vCount = Math.max(1, Math.min(8, Number(voiceSampleCount) || 5));
  const userVoiceSamples = validMsgs
    .filter((m) => m.is_user)
    .slice(-vCount)
    .map((m) => m.mes.trim());

  // Configurable scan depth for background messages BEFORE lastAiIdx (so AI never replies to old turns!)
  const depth = Math.max(1, Math.min(30, Number(scanDepth) || 6));
  const bgEnd = lastAiIdx > 0 ? lastAiIdx : Math.max(0, validMsgs.length - 1);
  const bgMsgs = validMsgs.slice(Math.max(0, bgEnd - depth), bgEnd);
  const backgroundContext = bgMsgs
    .map((m) => `${m.name || (m.is_user ? userName : charName)}: ${m.mes.trim().slice(0, 600)}`)
    .join('\n---\n');

  return {
    userName,
    charName,
    personaDescription,
    userVoiceSamples,
    backgroundContext,
    scannedBgCount: bgMsgs.length,
    latestAiMessage,
    totalMessages: validMsgs.length,
  };
}

/**
 * Build the 4-Zone Persona-Locked Prompt for Reply Studio (Wheel v2.1).
 * @param {{ replyContext: any, perspective?: string, tokens?: number, lengthId?: string, count?: number, customStyles?: string, quickGuide?: string, language?: string }} opts
 */
export function buildReplyStudioPrompt({
  replyContext,
  perspective = 'first',
  tokens = 150,
  lengthId = '',
  count = 4,
  customStyles = '',
  quickGuide = '',
  language = 'th',
  lorebookText = '',
}) {
  const { userName, charName, personaDescription, userVoiceSamples, backgroundContext, latestAiMessage } = replyContext;
  const preset =
    REPLY_TOKEN_PRESETS.find((p) => p.tokens === Number(tokens)) ||
    REPLY_TOKEN_PRESETS.find((p) => p.id === lengthId) ||
    REPLY_TOKEN_PRESETS[1];

  const safeCount = Math.max(1, Math.min(6, Number(count) || 4));
  const povRule =
    perspective === 'first'
      ? `เขียนด้วยมุมมองบุคคลที่หนึ่ง (ฉัน/ผม) ในฐานะ ${userName}`
      : `เขียนด้วยมุมมองบุคคลที่สาม บรรยายการกระทำและความคิดของ ${userName}`;

  const parsedStyles = String(customStyles || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const intentsSlice = REPLY_INTENTS.slice(0, safeCount);
  const directionBlock = parsedStyles.length
    ? `สร้าง ${safeCount} ตัวเลือกตามสไตล์ที่ผู้เล่นระบุ: ${parsedStyles.join(', ')} (โดยยังคงแกนนิสัยและสำนวนเดิมตาม Persona 100%)`
    : intentsSlice.map((it, idx) => `${idx + 1}. "${it.label}" — ${it.hint}`).join('\n');

  const systemPrompt = [
    `คุณคือผู้ช่วยร่างคำตอบโรลเพลย์ (Reply Studio) ที่สวมวิญญาณเป็นตัวละครผู้เล่นชื่อ "${userName}" อย่างแม่นยำ 100%`,
    'กฎเหล็กที่ห้ามละเมิดเด็ดขาด:',
    '1. ต้องตอบสนองต่อเหตุการณ์ คำพูด หรือคำถามในช่วงท้ายของ [LATEST MESSAGE TO RESPOND TO] โดยตรง ห้ามตอบย้อนไปข้อความเก่าใน [BACKGROUND CONTEXT]',
    '2. ต้องคงนิสัย บุคลิก ทัศนคติ และข้อจำกัดของตัวละครตาม [USER PERSONA] เหมือนกันทุกตัวเลือก ห้ามเปลี่ยนนิสัยตัวละครผิดคาร์',
    '3. ต้องเลียนแบบสำนวนภาษา สรรพนาม จังหวะประโยค และสัดส่วนการบรรยาย/คำพูด จาก [USER WRITING VOICE] ให้เนียนที่สุด',
    `4. ${povRule} · ความยาว: ${preset.guide} · จำนวน: ${safeCount} ตัวเลือก · ภาษา: ${language === 'en' ? 'English' : 'ภาษาไทยธรรมชาติ'}`,
    '5. ตอบกลับเป็น JSON Array เท่านั้น ไม่มี markdown fence: [{"intent":"ทิศทาง/สไตล์","label":"สรุปสั้น 4-6 คำ","tone":"น้ำเสียง","text":"ข้อความคำตอบเต็มพร้อมส่ง"}]',
  ].join('\n');

  const userSections = [
    `[1. USER PERSONA — แกนนิสัยของ ${userName} ที่ต้องรักษา 100%]\n${personaDescription || '(ยังไม่ได้กรอก Persona — ให้อนุมานนิสัยจากตัวอย่างข้อความของผู้เล่นด้านล่างอย่างเคร่งครัด)'}`,
    `[2. USER WRITING VOICE — ตัวอย่างสำนวนการเขียนของ ${userName} (${userVoiceSamples.length} ข้อความ)]\n${userVoiceSamples.length ? userVoiceSamples.map((s, i) => `ตัวอย่าง ${i + 1}: ${s}`).join('\n') : '(ยังไม่มีข้อความเก่าของผู้เล่น)'}`,
    `[3. BACKGROUND CONTEXT — บริบทที่ผ่านมาแล้ว (${replyContext.scannedBgCount || 0} ข้อความ) ใช้แค่อ้างอิง ห้ามตอบย้อน]\n${backgroundContext || '(เพิ่งเริ่มฉาก)'}`,
    `[4. LATEST MESSAGE TO RESPOND TO — ข้อความล่าสุดจาก ${charName} แบบเต็ม 100% (${latestAiMessage.length} ตัวอักษร)]\n${latestAiMessage || '(ยังไม่มีข้อความล่าสุด)'}`,
  ];

  if (lorebookText && String(lorebookText).trim()) {
    userSections.splice(2, 0, `[ACTIVE LOREBOOK — ข้อมูลโลกและตัวละครอ้างอิง]\n${String(lorebookText).trim()}`);
  }

  if (quickGuide.trim()) {
    userSections.push(
      `[USER QUICK GUIDE — ไกด์ที่ผู้เล่นอยากตอบ]\nผู้เล่นระบุแนวทางไว้ว่า: "${quickGuide.trim()}"\nให้สร้าง ${safeCount} ตัวเลือกที่ยึดตามไกด์นี้ทั้งหมด ต่างกันที่น้ำหนักอารมณ์/จังหวะ${parsedStyles.length ? ` (เน้นสไตล์: ${parsedStyles.join(', ')})` : ''} โดยคงนิสัย Persona และสำนวนเดิม 100%`
    );
  } else {
    userSections.push(`[DIRECTIONS — ทางเลือก ${safeCount} แบบ (คงนิสัย Persona เดิม 100%)]\n${directionBlock}`);
  }

  return {
    systemPrompt,
    userPrompt: userSections.join('\n\n'),
    estimatedMaxTokens: Math.min(16384, Math.max(1024, preset.tokens * safeCount * 2 + 512)),
  };
}

/**
 * Generate Reply Studio options via Separate Lane API.
 */
export async function generateReplyOptions({
  apiConfig,
  replyContext,
  perspective = 'first',
  tokens = 150,
  lengthId = '',
  count = 4,
  customStyles = '',
  quickGuide = '',
  language = 'th',
}) {
  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  if (isLorebookReadEnabled(settings, 'replyStudio')) {
    const lb = await readActiveLorebookContext({
      chatText: `${replyContext?.backgroundContext || ''}\n${replyContext?.latestAiMessage || ''}`,
      charName: replyContext?.charName || '',
      maxTokens: Math.min(1800, Number(settings.lorebook?.readTokenBudget) || 1400),
      enabled: true,
    });
    lorebookText = lb.text || '';
  }

  const { systemPrompt, userPrompt, estimatedMaxTokens } = buildReplyStudioPrompt({
    replyContext,
    perspective,
    tokens,
    lengthId,
    count,
    customStyles,
    quickGuide,
    language,
    lorebookText,
  });

  const res = await runSeparateLaneRequest({
    systemPrompt,
    userPrompt,
    apiConfig,
    lane: 'studio',
    moduleId: 'replyStudio',
    maxTokens: estimatedMaxTokens,
    temperature: 0.72,
  });

  const parsed = parseTolerantJSON(res.content);
  if (parsed.ok && Array.isArray(parsed.data)) {
    return parsed.data.map((item, idx) => ({
      id: `rep_${Date.now()}_${idx}`,
      intent: item.intent || item.style || REPLY_INTENTS[idx]?.label || `ทางเลือก ${idx + 1}`,
      label: item.label || item.intent || `ตัวเลือก ${idx + 1}`,
      tone: item.tone || '',
      text: String(item.text || item.full_text || '').trim(),
    }));
  }

  throw new Error('ไม่สามารถแกะตัวเลือกคำตอบจาก AI ได้ — ลองกดสร้างใหม่อีกครั้ง');
}

/**
 * Insert chosen reply directly into SillyTavern's chat textarea (#send_textarea).
 */
export function insertReplyIntoSTInput(text = '', { autoSend = false } = {}) {
  if (typeof document === 'undefined') return false;
  const textarea = document.getElementById('send_textarea');
  if (!textarea) return false;
  textarea.value = text;
  textarea.dispatchEvent(new Event('input', { bubbles: true }));
  textarea.focus();
  if (autoSend) {
    const sendBtn = document.getElementById('send_but');
    if (sendBtn) sendBtn.click();
  }
  return true;
}
