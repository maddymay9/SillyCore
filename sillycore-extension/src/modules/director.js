/**
 * SillyCore — Director v2 (Context-Aware Scene Director + Time Skip Auto-Hook + Beat Queue)
 *
 * Improvements over legacy Director:
 *  - Pulls Active Plot Threads / Open Anchors from Timeline + Live Scene State from World
 *  - Uses generous recent message context (up to 1,200 chars/message instead of 350!)
 *  - Time Skip Auto-Hook updates storyClock, records a Timeline turn, and emits 'director:timeskip'
 *  - Beat Queue schedules upcoming twists/events with turn countdowns
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { storage } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { eventBus } from '../core/eventBus.js';

export const DIRECTOR_MODES = {
  twist: { id: 'twist', label: 'เหตุการณ์แทรก', desc: 'ส่งเหตุการณ์ใหม่/ตัวละคร/เหตุพลิกผันเข้ามาแทรกในฉากทันที' },
  timeskip: { id: 'timeskip', label: 'ตัดฉาก / ข้ามเวลา', desc: 'ข้ามเวลาหรือย้ายฉากพร้อมอัปเดตปฏิทินกลางอัตโนมัติ' },
  plot_push: { id: 'plot_push', label: 'ต่อยอดปมค้าง', desc: 'หยิบคำสัญญา แผนการ หรือปมเรื่องที่ค้างใน Timeline มาจุดชนวนต่อ' },
};

export const DIRECTOR_POVS = {
  user: { id: 'user', label: 'มุมมอง {{user}}' },
  char: { id: 'char', label: 'มุมมอง {{char}}' },
  third: { id: 'third', label: 'บุคคลที่สาม' },
};

/**
 * @param {{ chatMessages?: any[], chatState?: any, mode?: string, pov?: string, customNote?: string, count?: number }} opts
 */
export function buildDirectorPrompt({
  chatMessages = [],
  chatState = null,
  mode = 'twist',
  pov = 'user',
  customNote = '',
  count = 3,
}) {
  const recent = chatMessages
    .filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-8)
    .map((m) => `${m.name || (m.is_user ? 'User' : 'Char')}: ${m.mes.trim().slice(0, 1200)}`)
    .join('\n---\n');

  const openAnchors = (chatState?.timeline?.anchors || [])
    .filter((a) => a.status !== 'resolved')
    .slice(0, 8)
    .map((a) => `- [${a.type}] ${a.text}`)
    .join('\n');

  const clock = chatState?.storyClock || {};
  const scene = chatState?.world?.liveScene || {};
  const sceneSummary = [
    clock.time || clock.date ? `เวลาในเรื่อง: ${[clock.date, clock.time].filter(Boolean).join(' ')}` : '',
    scene.location || clock.location ? `สถานที่: ${scene.location || clock.location}` : '',
    scene.weather ? `บรรยากาศ: ${scene.weather}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const modeMeta = DIRECTOR_MODES[mode] || DIRECTOR_MODES.twist;

  const systemPrompt = [
    'คุณคือผู้กำกับฉากโรลเพลย์ (SillyCore Director v2) ที่เข้าใจปมเรื่องและจังหวะการเล่าเรื่องอย่างลึกซึ้ง',
    `โหมดที่เลือก: ${modeMeta.label} (${modeMeta.desc}) · มุมมอง: ${DIRECTOR_POVS[pov]?.label || pov}`,
    'กฎ: สร้างตัวเลือกที่เชื่อมโยงกับปมเรื่อง/คำสัญญาที่มีอยู่จริง ห้ามเสนอเหตุการณ์ที่ขัดกับช่วงท้ายของบทสนทนาล่าสุด',
    'ตอบกลับเป็น JSON Object เท่านั้น ไม่มี markdown fence:',
    '{"situation":"สรุปจังหวะฉากปัจจุบัน 1 ประโยค","options":[{"label":"ชื่อเหตุการณ์สั้น","when":"ช่วงเวลาใหม่ถ้าข้ามเวลา","where":"สถานที่","isTimeSkip":false,"timeDelta":"เช่น ข้ามไปวันจันทร์ 10:00 น.","directive":"คำสั่งกำกับฉากที่ชัดเจนพร้อมฉีดให้ AI เขียนต่อ"}]}',
  ].join('\n');

  const userPrompt = [
    `[สถานะฉากปัจจุบัน]\n${sceneSummary || 'ยังไม่ระบุเวลา/สถานที่'}`,
    `[ปมเรื่อง/คำสัญญา/แผนการที่ยังค้างอยู่ (Timeline)]\n${openAnchors || 'ยังไม่มีปมค้าง'}`,
    `[บทสนทนาล่าสุด]\n${recent || '(ยังไม่มีบทสนทนา)'}`,
    customNote.trim() ? `[คำสั่งเฉพาะจากผู้เล่น]\n${customNote.trim()}` : '',
    `สร้างตัวเลือก ${count} แบบที่แตกต่างกันและน่าติดตาม`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { systemPrompt, userPrompt };
}

export async function generateDirectorSceneOptions({ apiConfig, chatMessages, chatState, mode, pov, customNote, count = 3 }) {
  const { systemPrompt, userPrompt } = buildDirectorPrompt({
    chatMessages,
    chatState,
    mode,
    pov,
    customNote,
    count,
  });

  const res = await runSeparateLaneRequest({
    systemPrompt,
    userPrompt,
    apiConfig,
    maxTokens: 1400,
    temperature: 0.78,
  });

  const parsed = parseTolerantJSON(res.content);
  if (parsed.ok && parsed.data && Array.isArray(parsed.data.options)) {
    return parsed.data;
  }
  throw new Error('Director ไม่สามารถสร้างตัวเลือกฉากได้ — ลองใหม่อีกครั้ง');
}

/**
 * Apply a chosen Director scene option:
 * - Injects one-shot directive into SillyTavern prompt
 * - If isTimeSkip, updates Unified Story Clock + appends Timeline milestone + emits 'director:timeskip'
 */
export async function applyDirectorDirective({ chatId, option, enabled = true }) {
  if (!option?.directive) return null;

  const block = [
    '[SillyCore Director — คำสั่งกำกับฉากสำหรับเทิร์นถัดไป]',
    option.when ? `ช่วงเวลา: ${option.when}` : '',
    option.where ? `สถานที่: ${option.where}` : '',
    option.directive,
  ]
    .filter(Boolean)
    .join('\n');

  injector.setModulePrompt('director', block, {
    enabled,
    depth: 1,
    label: `Director: ${option.label || 'Scene Cut'}`,
  });

  if (option.isTimeSkip && chatId) {
    const state = await storage.loadChatState(chatId);
    state.storyClock = {
      ...state.storyClock,
      time: option.when || option.timeDelta || state.storyClock.time,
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
    });
  }

  return block;
}

/**
 * Beat Queue — Schedule future events to fire automatically after N turns!
 */
export async function addBeatToQueue(chatId, { title, directive, delayTurns = 2 }) {
  const state = await storage.loadChatState(chatId);
  if (!Array.isArray(state.directorBeats)) state.directorBeats = [];
  const beat = {
    id: `beat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title: String(title || 'เหตุการณ์ตามคิว').trim(),
    directive: String(directive || '').trim(),
    turnsRemaining: Math.max(1, Number(delayTurns) || 1),
    status: 'queued', // 'queued' | 'fired'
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

/**
 * Advance all queued beats by 1 turn; returns any beats that just fired (turnsRemaining === 0).
 */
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
