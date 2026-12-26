/**
 * SillyCore — NPC Forge v2 (Anti-Duplicate Generator + 1-Click Ecosystem Publish + Quick-Promote)
 *
 * Bridges newly created NPCs directly into:
 *  - Relations (chatState.relations.npcs)
 *  - World KB (chatState.world.knowledgeBase)
 *  - Timeline Anchors (chatState.timeline.anchors — instantly searchable by Thai BM25!)
 *  - Native SillyTavern Lorebook (world-info.js)
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { storage } from '../core/storage.js';
import { upsertNativeLorebookEntry } from '../core/lorebook.js';
import { tokenizeThaiAware } from '../core/memorySearch.js';
import { eventBus } from '../core/eventBus.js';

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
 * @param {{ keyword?: string, userNote?: string, chatState?: any, count?: number }} opts
 */
export function buildNpcForgePrompt({ keyword = '', userNote = '', chatState = null, count = 2 }) {
  const existingNames = collectExistingNpcNames(chatState);
  const location = chatState?.world?.liveScene?.location || chatState?.storyClock?.location || '';
  const worldNotes = (chatState?.world?.knowledgeBase || [])
    .slice(0, 6)
    .map((e) => `- ${e.name}: ${e.description || e.value || ''}`)
    .join('\n');

  const systemPrompt = [
    'คุณคือนักออกแบบตัวละครเสริม (NPC Forge v2) สำหรับนิยายโรลเพลย์ภาษาไทย',
    'กฎเหล็ก:',
    `1. ห้ามตั้งชื่อซ้ำกับตัวละครที่มีอยู่แล้วในเรื่อง: ${existingNames.length ? existingNames.join(', ') : '(ยังไม่มี)'}`,
    '2. สร้างตัวละครที่มีมิติ มีจุดเด่นด้านคำพูด มีแรงจูงใจหรือความลับเล็กๆ ที่ต่อยอดเข้าเนื้อเรื่องได้จริง',
    '3. ตอบกลับเป็น JSON Array เท่านั้น ไม่มี markdown fence:',
    '[{"name":"ชื่อ","role":"บทบาท/อาชีพ/อายุ","appearance":"รูปลักษณ์เด่น 1-2 ประโยค","personality":"นิสัยและจุดยืน","speechStyle":"สไตล์การพูด/คำติดปาก","secret":"ความลับหรือแรงจูงใจซ่อนเร้น","initialMood":"อารมณ์แรกพบ","tags":["คีย์เวิร์ด1","คีย์เวิร์ด2"]}]',
  ].join('\n');

  const userPrompt = [
    `[คีย์เวิร์ด / บทบาทที่ต้องการ]\n${keyword.trim() || 'ตัวละครเสริมที่น่าสนใจและเข้ากับฉากปัจจุบัน'}`,
    location ? `[สถานที่ปัจจุบัน]\n${location}` : '',
    worldNotes ? `[บริบทโลก]\n${worldNotes}` : '',
    userNote.trim() ? `[เงื่อนไขเพิ่มเติมจากผู้เล่น]\n${userNote.trim()}` : '',
    `สร้างตัวละคร ${Math.max(1, Math.min(3, count))} ตัวที่แตกต่างกันชัดเจน`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return { systemPrompt, userPrompt, existingNames };
}

export async function generateNpcCandidates({ apiConfig, keyword, userNote, chatState, count = 2 }) {
  const { systemPrompt, userPrompt } = buildNpcForgePrompt({ keyword, userNote, chatState, count });
  const res = await runSeparateLaneRequest({
    systemPrompt,
    userPrompt,
    apiConfig,
    maxTokens: 1500,
    temperature: 0.8,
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
      initialMood: String(npc.initialMood || 'เป็นกลาง').trim(),
      tags: Array.isArray(npc.tags) ? npc.tags : [],
    }));
  }
  throw new Error('ไม่สามารถสร้าง NPC ได้ — ลองกดสร้างใหม่อีกครั้ง');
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
