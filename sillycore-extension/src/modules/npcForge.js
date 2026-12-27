/**
 * SillyCore — NPC Forge v2.1 (Full Legacy Power + Anti-Duplicate + 1-Click Ecosystem Publish + Quick-Promote)
 *
 * Full parity with legacy NPC Forge + v2 upgrades:
 *  - Configurable NPC count (1-5), Context Scan Depth (5-40 msgs, Separate Lane only)
 *  - Reads real ST Character Description, Scenario, Active Lorebook context, and World KB
 *  - Spawn Style ('ai' auto entrance OR 'custom' user-written entrance) + 1-click drop entrance into #send_textarea
 *  - Anti-Duplicate name guard (injects existing Relations + Timeline NPC names)
 *  - Selectable 1-Click Ecosystem Publish (Relations / World KB / Timeline / Native ST Lorebook)
 *  - Quick-Promote tab to expand minor NPCs spotted in Timeline
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { storage } from '../core/storage.js';
import { upsertNativeLorebookEntry, readActiveLorebookContext, isLorebookReadEnabled } from '../core/lorebook.js';
import { tokenizeThaiAware } from '../core/memorySearch.js';
import { eventBus } from '../core/eventBus.js';

export const NPC_COUNT_OPTIONS = [1, 2, 3, 4, 5];
export const NPC_SCAN_DEPTHS = [5, 10, 15, 25, 40];

function getSTContextSafe() {
  try {
    return typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() || null : null;
  } catch {
    return null;
  }
}

export function collectExistingNpcNames(chatState) {
  const names = new Set();
  if (chatState?.relations?.npcs) {
    for (const name of Object.keys(chatState.relations.npcs)) names.add(name);
  }
  for (const anc of chatState?.timeline?.anchors || []) {
    if (anc.type === 'npc' && anc.tags?.length) {
      names.add(anc.tags[0]);
    }
  }
  return [...names];
}

/**
 * @param {{ keyword?: string, userNote?: string, chatMessages?: any[], chatState?: any, count?: number, scanDepth?: number, spawnStyle?: string, spawnText?: string, charDesc?: string, scenario?: string }} opts
 */
export function buildNpcForgePrompt({
  keyword = '',
  userNote = '',
  chatMessages = [],
  chatState = null,
  count = 2,
  scanDepth = 12,
  spawnStyle = 'ai',
  spawnText = '',
  charDesc = '',
  scenario = '',
  lorebookText = '',
  extraExistingNames = [],
}) {
  const ctx = getSTContextSafe();
  const msgs = Array.isArray(chatMessages) && chatMessages.length ? chatMessages : Array.isArray(ctx?.chat) ? ctx.chat : [];
  const depth = Math.max(3, Math.min(40, Number(scanDepth) || 12));
  const recent = msgs
    .filter((m) => m && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-depth)
    .map((m) => `${m.name || (m.is_user ? ctx?.name1 || 'User' : ctx?.name2 || 'Char')}: ${m.mes.trim().slice(0, 400)}`)
    .join('\n');

  const activeChar = ctx?.characters?.[ctx?.characterId];
  const resolvedCharDesc = charDesc || activeChar?.description || '';
  const resolvedScenario = scenario || activeChar?.scenario || '';
  const existingNames = [...new Set([...collectExistingNpcNames(chatState), ...(extraExistingNames || [])])];
  const location = chatState?.world?.liveScene?.location || chatState?.storyClock?.location || '';
  const worldNotes = (chatState?.world?.knowledgeBase || [])
    .slice(0, 8)
    .map((e) => `- ${e.name}: ${e.description || e.value || ''}`)
    .join('\n');

  const spawnInstruction =
    spawnStyle === 'custom' && spawnText.trim()
      ? `วิธีปรากฏตัวในฉากที่ผู้เล่นกำหนด: "${spawnText.trim()}" (นำมาเขียนในฟิลด์ spawnIntro ให้เข้ากับฉากล่าสุด)`
      : 'คิดฉากเปิดตัว (spawnIntro) ให้ตัวละครโผล่เข้ามาในฉากปัจจุบันอย่างเป็นธรรมชาติ 1-2 ประโยค';

  const safeCount = Math.max(1, Math.min(5, Number(count) || 2));

  const systemPrompt = [
    'คุณคือนักออกแบบตัวละครเสริม (NPC Forge v2.1) สำหรับนิยายโรลเพลย์ภาษาไทย',
    'กฎเหล็ก:',
    `1. ห้ามตั้งชื่อซ้ำกับตัวละครที่มีอยู่แล้วในเรื่อง (รวมใน Lorebook): ${existingNames.length ? existingNames.join(', ') : '(ยังไม่มี)'}`,
    '2. สร้างตัวละครที่มีมิติ มีจุดเด่นด้านคำพูด สอดคล้องกับแนวโลก/สถานการณ์จริง และมีแรงจูงใจหรือความลับที่ต่อยอดเข้าเนื้อเรื่องได้',
    `3. ${spawnInstruction}`,
    '4. ตอบกลับเป็น JSON Array เท่านั้น ไม่มี markdown fence:',
    '[{"name":"ชื่อ","role":"บทบาท/อาชีพ/อายุ","appearance":"รูปลักษณ์เด่น 1-2 ประโยค","personality":"นิสัยและจุดยืน","speechStyle":"สไตล์การพูด/คำติดปาก","secret":"ความลับหรือแรงจูงใจซ่อนเร้น","spawnIntro":"คำบรรยายจังหวะโผล่เข้าฉากพร้อมส่ง","initialMood":"อารมณ์แรกพบ","tags":["คีย์เวิร์ด1","คีย์เวิร์ด2"]}]',
  ].join('\n');

  const userPrompt = [
    `[คีย์เวิร์ด / บทบาทที่ต้องการ]\n${keyword.trim() || 'ตัวละครเสริมที่น่าสนใจและเข้ากับฉากปัจจุบัน'}`,
    userNote.trim() ? `[รายละเอียดสถานการณ์จากผู้เล่น]\n${userNote.trim()}` : '',
    location ? `[สถานที่ปัจจุบัน]\n${location}` : '',
    resolvedScenario ? `[Scenario ของเรื่อง]\n${resolvedScenario.slice(0, 1800)}` : '',
    resolvedCharDesc ? `[บริบทตัวละครหลัก]\n${resolvedCharDesc.slice(0, 1800)}` : '',
    lorebookText ? `[ACTIVE LOREBOOK — ข้อมูลโลกและตัวละครที่มีอยู่แล้ว]\n${lorebookText}` : '',
    worldNotes ? `[บริบทโลกจาก World KB]\n${worldNotes}` : '',
    recent ? `[บทสนทนาล่าสุด (${depth} ข้อความ)]\n${recent}` : '',
    `สร้างตัวละคร ${safeCount} ตัวที่แตกต่างกันชัดเจน`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { systemPrompt, userPrompt, existingNames, scannedCount: Math.min(msgs.length, depth) };
}

export async function generateNpcCandidates({
  apiConfig,
  keyword,
  userNote,
  chatMessages = [],
  chatState,
  count = 2,
  scanDepth = 12,
  spawnStyle = 'ai',
  spawnText = '',
}) {
  const settings = storage.getGlobalSettings();
  let lorebookText = '';
  let extraExistingNames = [];
  if (isLorebookReadEnabled(settings, 'npcForge')) {
    const recentRaw = (chatMessages || []).slice(-10).map((m) => m?.mes || '').join('\n');
    const lb = await readActiveLorebookContext({
      chatText: `${keyword || ''}\n${userNote || ''}\n${recentRaw}`,
      maxTokens: Math.min(2000, Number(settings.lorebook?.readTokenBudget) || 1600),
      enabled: true,
    });
    lorebookText = lb.text || '';
    extraExistingNames = (lb.entries || []).map((e) => e.comment).filter(Boolean).slice(0, 20);
  }

  const { systemPrompt, userPrompt } = buildNpcForgePrompt({
    keyword,
    userNote,
    chatMessages,
    chatState,
    count,
    scanDepth,
    spawnStyle,
    spawnText,
    lorebookText,
    extraExistingNames,
  });

  const maxTokens = Math.min(16384, Math.max(2048, (Number(count) || 2) * 700 + 512));
  const res = await runSeparateLaneRequest({
    systemPrompt,
    userPrompt,
    apiConfig,
    lane: 'studio',
    moduleId: 'npcForge',
    maxTokens,
    temperature: 0.85,
  });

  const parsed = parseTolerantJSON(res.content);
  if (parsed.ok && Array.isArray(parsed.data)) {
    return parsed.data.map((npc, idx) => ({
      id: `npc_${Date.now()}_${idx}`,
      name: String(npc.name || `NPC ${idx + 1}`).trim(),
      role: String(npc.role || '').trim(),
      appearance: String(npc.appearance || '').trim(),
      personality: String(npc.personality || '').trim(),
      speechStyle: String(npc.speechStyle || '').trim(),
      secret: String(npc.secret || '').trim(),
      spawnIntro: String(npc.spawnIntro || spawnText || '').trim(),
      initialMood: String(npc.initialMood || 'เป็นกลาง').trim(),
      tags: Array.isArray(npc.tags) ? npc.tags : [],
    }));
  }
  throw new Error('ไม่สามารถสร้าง NPC ได้ — ลองกดสร้างใหม่อีกครั้ง');
}

/**
 * Put an NPC's entrance scene directly into SillyTavern #send_textarea so the NPC joins the scene immediately.
 */
export function insertNpcSpawnToInput(npc, { customSpawnText = '' } = {}) {
  const intro = customSpawnText.trim() || npc.spawnIntro || `${npc.name} (${npc.role}) ปรากฏตัวขึ้นในฉาก`;
  const text = `[NPC Entrance — ${npc.name}]\n${intro}\n(บุคลิก: ${npc.personality} · คำพูด: ${npc.speechStyle})`;
  if (typeof document !== 'undefined') {
    const textarea = document.getElementById('send_textarea');
    if (textarea) {
      textarea.value = text;
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
      textarea.focus();
    }
  }
  return text;
}

/**
 * One-Click Ecosystem Publish: push NPC simultaneously to selected modules!
 */
export async function publishNpcToEcosystem({
  chatId,
  npc,
  targets = { relations: true, world: true, timeline: true, lorebook: false },
  lorebookName = '',
}) {
  const state = await storage.loadChatState(chatId);
  const publishedTo = [];
  const errors = [];

  if (targets.relations) {
    state.relations.npcs[npc.name] = {
      name: npc.name,
      role: npc.role,
      mood: npc.initialMood || 'เป็นกลาง',
      axes: { affection: 35, trust: 35 },
      lastThought: npc.secret || '',
    };
    publishedTo.push('Relations');
  }

  if (targets.world) {
    const entryId = `kb_npc_${Date.now()}`;
    state.world.knowledgeBase.push({
      id: entryId,
      category: 'NPC',
      name: npc.name,
      description: [npc.role, npc.appearance, npc.personality].filter(Boolean).join(' · '),
      speechStyle: npc.speechStyle,
      secret: npc.secret,
      active: true,
    });
    publishedTo.push('World KB');
  }

  if (targets.timeline) {
    const summaryText = `${npc.name} (${npc.role || 'NPC'}) — ${npc.personality}${npc.speechStyle ? ` · สไตล์การพูด: ${npc.speechStyle}` : ''}`;
    state.timeline.anchors.unshift({
      id: `anc_npc_${Date.now()}`,
      type: 'npc',
      text: summaryText,
      importance: 2,
      status: 'open',
      storyDate: state.storyClock?.time || 'NPC Forge',
      tags: [npc.name, ...(npc.tags || []), ...tokenizeThaiAware(npc.role || '')].slice(0, 6),
      pinned: false,
      createdAt: Date.now(),
    });
    publishedTo.push('Timeline');
  }

  await storage.saveChatState(chatId, state);

  if (targets.lorebook && lorebookName) {
    try {
      const content = [
        `Name: ${npc.name}`,
        npc.role ? `Role: ${npc.role}` : '',
        npc.appearance ? `Appearance: ${npc.appearance}` : '',
        npc.personality ? `Personality: ${npc.personality}` : '',
        npc.speechStyle ? `Speech Style: ${npc.speechStyle}` : '',
        npc.secret ? `Secret/Motivation: ${npc.secret}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      await upsertNativeLorebookEntry(lorebookName, {
        comment: `[SillyCore NPC] ${npc.name}`,
        keys: [npc.name, ...(npc.tags || [])],
        content,
        constant: false,
      });
      publishedTo.push(`Lorebook (${lorebookName})`);
    } catch (err) {
      errors.push(err.message || 'ส่งเข้า Lorebook ไม่สำเร็จ');
    }
  }

  eventBus.emit('npc:published', { npc, targets: publishedTo });
  return { publishedTo, errors, state };
}
