/**
 * SillyCore — Reply Studio (Wheel v2)
 *
 * Fixes every flaw of legacy Wheel:
 *  1. Reads the player's active SillyTavern Persona Description (+ optional scene note)
 *  2. Extracts 3-5 recent {{user}} messages separately as a [USER WRITING VOICE] reference
 *  3. Sends 100% FULL TEXT of the latest assistant message (never truncated at 800 chars!)
 *  4. Preserves Persona personality 100% across options — varying only tactical intent/direction
 *  5. Supports Quick Guide expansion (short user idea -> full in-character prose)
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';

export const REPLY_INTENTS = [
  { id: 'engage', label: 'ตอบรับ / ไหลตาม', hint: 'ตอบรับสถานการณ์หรือคำพูดล่าสุดอย่างเป็นธรรมชาติในสไตล์เดิมของตัวละคร' },
  { id: 'deflect', label: 'บ่ายเบี่ยง / เปลี่ยนเรื่อง', hint: 'เลี่ยงประเด็น หยอกกลับ หรือเบี่ยงความสนใจโดยยังคงนิสัยเดิมของตัวละคร' },
  { id: 'probe', label: 'ถามเจาะลึก / จับสังเกต', hint: 'สังเกตรายละเอียด พิรุธ หรือถามเจาะลึกลงไปจากสิ่งที่เพิ่งเกิดขึ้น' },
  { id: 'take_lead', label: 'คุมเกม / ลงมือทำ', hint: 'เป็นฝ่ายรุก เปลี่ยนจังหวะฉาก หรือตัดสินใจลงมือทำทันทีตามบุคลิกของตัวละคร' },
];

export const REPLY_LENGTHS = {
  short: { id: 'short', label: 'สั้น (1-2 ประโยค)', guide: 'สั้น กระชับ 1-2 ประโยค' },
  medium: { id: 'medium', label: 'กลาง (1 ย่อหน้า)', guide: 'ความยาวปานกลาง 1 ย่อหน้า (3-5 ประโยค) ผสมคำพูดและภาษากาย' },
  long: { id: 'long', label: 'ยาว (2 ย่อหน้านิยาย)', guide: 'ละเอียดแบบนิยาย 2 ย่อหน้า มีทั้งความคิดภายใน ภาษากาย และบทสนทนา' },
};

function getSTContextSafe() {
  try {
    return typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() || null : null;
  } catch {
    return null;
  }
}

/**
 * Extract active Persona description, recent user voice samples, background context,
 * and 100% FULL latest assistant message from SillyTavern (or passed chat array).
 * @param {{ chatOverride?: any, personaOverride?: string, userNameOverride?: string, charNameOverride?: string }} [opts]
 */
export function extractReplyContext({ chatOverride = null, personaOverride = '', userNameOverride = '', charNameOverride = '' } = {}) {
  const ctx = getSTContextSafe();
  const chat = Array.isArray(chatOverride)
    ? chatOverride
    : Array.isArray(ctx?.chat)
      ? ctx.chat
      : [];

  const validMsgs = chat.filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim());
  const userName = userNameOverride || ctx?.name1 || 'User';
  const charName = charNameOverride || ctx?.name2 || 'Character';

  // Read Persona Description directly from ST powerUserSettings / persona_description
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

  // Isolate 3-5 recent user messages strictly as writing-voice samples
  const userVoiceSamples = validMsgs
    .filter((m) => m.is_user)
    .slice(-5)
    .map((m) => m.mes.trim());

  // Background context: strictly messages BEFORE lastAiIdx (so AI never replies to old turns!)
  const bgEnd = lastAiIdx > 0 ? lastAiIdx : Math.max(0, validMsgs.length - 1);
  const bgMsgs = validMsgs.slice(Math.max(0, bgEnd - 6), bgEnd);
  const backgroundContext = bgMsgs
    .map((m) => `${m.name || (m.is_user ? userName : charName)}: ${m.mes.trim().slice(0, 480)}`)
    .join('\n---\n');

  return {
    userName,
    charName,
    personaDescription,
    userVoiceSamples,
    backgroundContext,
    latestAiMessage,
    totalMessages: validMsgs.length,
  };
}

/**
 * Build the 4-Zone Persona-Locked Prompt for Reply Studio.
 */
export function buildReplyStudioPrompt({
  replyContext,
  perspective = 'first',
  lengthId = 'medium',
  quickGuide = '',
  count = 4,
  language = 'th',
}) {
  const { userName, charName, personaDescription, userVoiceSamples, backgroundContext, latestAiMessage } = replyContext;
  const lengthGuide = REPLY_LENGTHS[lengthId]?.guide || REPLY_LENGTHS.medium.guide;
  const povRule =
    perspective === 'first'
      ? `เขียนด้วยมุมมองบุคคลที่หนึ่ง (ฉัน/ผม) ในฐานะ ${userName}`
      : `เขียนด้วยมุมมองบุคคลที่สาม บรรยายการกระทำและความคิดของ ${userName}`;

  const intentsSlice = REPLY_INTENTS.slice(0, Math.max(1, Math.min(4, count)));
  const intentList = intentsSlice.map((it, idx) => `${idx + 1}. "${it.label}" — ${it.hint}`).join('\n');

  const systemPrompt = [
    `คุณคือผู้ช่วยร่างคำตอบโรลเพลย์ (Reply Studio) ที่สวมวิญญาณเป็นตัวละครผู้เล่นชื่อ "${userName}" อย่างแม่นยำ 100%`,
    'กฎเหล็กที่ห้ามละเมิดเด็ดขาด:',
    '1. ต้องตอบสนองต่อเหตุการณ์ คำพูด หรือคำถามในช่วงท้ายของ [LATEST MESSAGE TO RESPOND TO] โดยตรง ห้ามตอบย้อนไปข้อความเก่าใน [BACKGROUND CONTEXT]',
    '2. ต้องคงนิสัย บุคลิก ทัศนคติ และข้อจำกัดของตัวละครตาม [USER PERSONA] เหมือนกันทุกตัวเลือก ห้ามเปลี่ยนนิสัยตัวละครให้ก้าวร้าวหรืออ่อนหวานผิดคาร์',
    '3. ต้องเลียนแบบสำนวนภาษา สรรพนาม จังหวะประโยค และสัดส่วนการบรรยาย/คำพูด จาก [USER WRITING VOICE] ให้เนียนที่สุด',
    `4. ${povRule} · ความยาว: ${lengthGuide} · ภาษา: ${language === 'en' ? 'English' : 'ภาษาไทยธรรมชาติ'}`,
    '5. ตอบกลับเป็น JSON Array เท่านั้น ไม่มี markdown fence: [{"intent":"ชื่อทิศทาง","label":"สรุปสั้น 4-6 คำ","text":"ข้อความคำตอบเต็มพร้อมส่ง"}]',
  ].join('\n');

  const userSections = [
    `[1. USER PERSONA — แกนนิสัยของ ${userName} ที่ต้องรักษา 100%]\n${personaDescription || '(ยังไม่ได้กรอก Persona — ให้อนุมานนิสัยจากตัวอย่างข้อความของผู้เล่นด้านล่างอย่างเคร่งครัด)'}`,
    `[2. USER WRITING VOICE — ตัวอย่างสำนวนการเขียนของ ${userName}]\n${userVoiceSamples.length ? userVoiceSamples.map((s, i) => `ตัวอย่าง ${i + 1}: ${s}`).join('\n') : '(ยังไม่มีข้อความเก่าของผู้เล่น)'}`,
    `[3. BACKGROUND CONTEXT — บริบทที่ผ่านมาแล้ว ใช้แค่อ้างอิง ห้ามตอบย้อน]\n${backgroundContext || '(เพิ่งเริ่มฉาก)'}`,
    `[4. LATEST MESSAGE TO RESPOND TO — ข้อความล่าสุดจาก ${charName} แบบเต็ม 100% ที่ต้องตอบกลับโดยตรง]\n${latestAiMessage || '(ยังไม่มีข้อความล่าสุด)'}`,
  ];

  if (quickGuide.trim()) {
    userSections.push(
      `[USER QUICK GUIDE — ไกด์ที่ผู้เล่นอยากตอบ]\nผู้เล่นระบุแนวทางไว้ว่า: "${quickGuide.trim()}"\nให้สร้าง ${intentsSlice.length} ตัวเลือกที่ยึดตามไกด์นี้ทั้งหมด แต่ต่างกันที่น้ำหนักอารมณ์/รายละเอียด โดยยังคงนิสัย Persona และสำนวนเดิม 100%`
    );
  } else {
    userSections.push(
      `[DIRECTIONS — แยกทางเลือกตามเจตนาในฉาก (นิสัยเดิม 100%)]\n${intentList}`
    );
  }

  return {
    systemPrompt,
    userPrompt: userSections.join('\n\n'),
  };
}

/**
 * Generate Reply Studio options via Separate Lane API.
 */
export async function generateReplyOptions({
  apiConfig,
  replyContext,
  perspective = 'first',
  lengthId = 'medium',
  quickGuide = '',
  count = 4,
  language = 'th',
}) {
  const { systemPrompt, userPrompt } = buildReplyStudioPrompt({
    replyContext,
    perspective,
    lengthId,
    quickGuide,
    count,
    language,
  });

  const maxTokens = lengthId === 'long' ? 1800 : lengthId === 'short' ? 700 : 1200;
  const res = await runSeparateLaneRequest({
    systemPrompt,
    userPrompt,
    apiConfig,
    maxTokens,
    temperature: 0.65,
  });

  const parsed = parseTolerantJSON(res.content);
  if (parsed.ok && Array.isArray(parsed.data)) {
    return parsed.data.map((item, idx) => ({
      id: `rep_${Date.now()}_${idx}`,
      intent: item.intent || REPLY_INTENTS[idx]?.label || `ทางเลือก ${idx + 1}`,
      label: item.label || item.intent || `ตัวเลือก ${idx + 1}`,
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
