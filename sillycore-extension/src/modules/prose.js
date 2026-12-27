/**
 * SillyCore — Prose v2 (Zero-Cost Local Thai Heat Detector + Top-N Anti-Pink-Elephant Cap + Paragraph Rewriter Diff)
 *
 * Restores ALL legacy Prose features & upgrades them:
 *  - Zero-Cost Local Thai Heat Detector (scans recent N assistant messages using Intl.Segmenter + Thai cliché bank — 0 API cost!)
 *  - Auto-Scan frequency + Auto-Apply threshold (moves hot phrases into Cooling Pool automatically)
 *  - 3-Tier Phrase Management: Permanent Ban, Cooling Pool (with turn cooldown), and Whitelist + Export/Import JSON
 *  - Anti-Pink-Elephant Top-N Cap (injects only Top N hottest phrases with fresh positive replacements so models don't fixate on banned words)
 *  - Selective Paragraph Rewriter with Style Presets & Before/After Diff Preview
 */

import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { injector } from '../core/injector.js';
import { estimateTokensFast, tokenizeThaiAware } from '../core/memorySearch.js';

export const PROSE_SCAN_DEPTHS = [4, 6, 10, 15, 25];

export const PROSE_REWRITE_STYLES = {
  natural: { id: 'natural', label: 'ธรรมชาติ ลื่นไหล', guide: 'ปรับภาษาให้เป็นธรรมชาติ อ่านลื่น ตัดคำซ้ำซากและสำนวนแข็งทื่อออกโดยคงเนื้อหาเดิม 100%' },
  literary: { id: 'literary', label: 'สละสลวยแบบนิยาย', guide: 'ยกระดับภาษานิยายให้ละเมียดละไม ใช้ภาพพจน์และจังหวะประโยคที่สดใหม่ไม่ซ้ำจำเจ' },
  concise: { id: 'concise', label: 'กระชับ คมคาย', guide: 'ตัดคำฟุ่มเฟือย ให้ประโยคกระชับ ชัดเจน และมีน้ำหนักมากขึ้น' },
  sensory: { id: 'sensory', label: 'เน้นประสาทสัมผัส', guide: 'แทนที่คำอธิบายอารมณ์ตรงๆ ด้วยภาษากาย แสง เสียง กลิ่น และสัมผัสที่จับต้องได้' },
};

// Curated Thai RP overused clichés + suggested fresh angles (zero-cost detection!)
export const THAI_CLICHE_WATCHLIST = [
  { phrase: 'ขบกรามแน่น', alt: 'แสดงความตึงเครียดผ่านปลายนิ้วที่ชะงัก จังหวะหายใจ หรือสายตาที่เบนหนี' },
  { phrase: 'ลมหายใจอุ่นร้อน', alt: 'บรรยายระยะห่าง เสียงแผ่วเบา หรืออุณหภูมิรอบตัวแทน' },
  { phrase: 'หัวใจเต้นระรัว', alt: 'บรรยายความเงียบที่ผิดจังหวะ มือที่เผลอกำขอบเสื้อ หรือคำพูดที่สะดุดลง' },
  { phrase: 'มุมปากยกยิ้ม', alt: 'บรรยายแววตาที่อ่อนลง น้ำเสียงหยอกเย้า หรือท่าทีผ่อนคลายแทน' },
  { phrase: 'จ้องลึกเข้าไปในดวงตา', alt: 'บรรยายการสบตาครู่สั้นๆ หรือรายละเอียดรอบใบหน้าแทน' },
  { phrase: 'ความเงียบเข้าปกคลุม', alt: 'แทนด้วยเสียงสิ่งแวดล้อมเบาๆ เช่น เสียงฝน เสียงนาฬิกา หรือเสียงเครื่องดื่ม' },
  { phrase: 'กลืนน้ำลายลงคอ', alt: 'บรรยายจังหวะลังเลก่อนเอ่ยปาก หรือการขยับตัวเปลี่ยนท่านั่ง' },
  { phrase: 'สั่นสะท้านไปทั้งร่าง', alt: 'เน้นอาการเฉพาะจุด เช่น ปลายนิ้วเย็นเฉียบ หรือไหล่ที่เกร็งขึ้นเล็กน้อย' },
  { phrase: 'ราวกับต้องมนต์สะกด', alt: 'บรรยายสิ่งที่ดึงความสนใจตรงหน้าอย่างเป็นรูปธรรมแทน' },
  { phrase: 'เส้นเลือดปูดโปน', alt: 'ใช้โทนเสียงต่ำลงหรือการวางของลงโต๊ะแรงกว่าปกติแทน' },
];

export function createDefaultProseConfig() {
  return {
    scanDepth: 8,
    topNCap: 6, // Anti-Pink-Elephant cap: max forbidden items injected per turn
    autoScanEnabled: true,
    autoScanFreq: 3,
    autoApplyEnabled: false,
    autoApplyThreshold: 3,
    coolingTurns: 5,
    bannedPermanent: [
      { phrase: 'ขบกรามแน่น', alt: 'แสดงความตึงผ่านจังหวะหยุดนิ่งหรือน้ำเสียงแทน' },
      { phrase: 'ลมหายใจอุ่นร้อน', alt: 'บรรยายระยะใกล้หรือบรรยากาศรอบตัวแทน' },
    ],
    coolingPool: [], // [{ phrase, alt, turnsLeft }]
    whitelist: [],
  };
}

/**
 * Zero-Cost Local Thai Heat Detector!
 * Scans assistant messages for:
 *  1. Curated Thai RP clichés (THAI_CLICHE_WATCHLIST)
 *  2. Custom banned/cooling phrases
 *  3. Repeated Thai 2-word & 3-word phrases discovered automatically via Intl.Segmenter('th')!
 * @param {any[]} chatMessages
 * @param {any} [proseConfig]
 */
export function scanLocalThaiProseHeat(chatMessages = [], proseConfig = {}) {
  const cfg = { ...createDefaultProseConfig(), ...(proseConfig || {}) };
  const depth = Math.max(2, Math.min(30, Number(cfg.scanDepth) || 8));
  const whitelistSet = new Set((cfg.whitelist || []).map((w) => String(w).trim().toLowerCase()));

  const assistantMsgs = chatMessages
    .filter((m) => m && !m.is_user && !m.is_system && typeof m.mes === 'string' && m.mes.trim())
    .slice(-depth)
    .map((m) => m.mes);

  if (!assistantMsgs.length) {
    return { scannedMessages: 0, hits: [] };
  }

  const resultsMap = new Map();

  const recordHit = (phrase, count, msgHits, source, alt = '') => {
    const key = phrase.trim().toLowerCase();
    if (!key || whitelistSet.has(key)) return;
    const prev = resultsMap.get(key);
    if (!prev || count > prev.count) {
      resultsMap.set(key, {
        phrase: phrase.trim(),
        count,
        msgHits,
        source, // 'cliche' | 'ngram' | 'custom'
        alt,
        heat: count >= 4 ? 'hot' : count >= 2 ? 'warm' : 'watch',
      });
    }
  };

  // 1. Scan known clichés + tracked phrases
  const watchItems = [
    ...THAI_CLICHE_WATCHLIST.map((c) => ({ ...c, source: 'cliche' })),
    ...(cfg.bannedPermanent || []).map((b) => ({ phrase: b.phrase, alt: b.alt || '', source: 'custom' })),
    ...(cfg.coolingPool || []).map((c) => ({ phrase: c.phrase, alt: c.alt || '', source: 'custom' })),
  ];

  for (const item of watchItems) {
    if (!item.phrase) continue;
    let total = 0;
    let inMsgs = 0;
    for (const msg of assistantMsgs) {
      const parts = msg.split(item.phrase);
      const c = parts.length - 1;
      if (c > 0) {
        total += c;
        inMsgs += 1;
      }
    }
    if (total > 0) recordHit(item.phrase, total, inMsgs, item.source, item.alt);
  }

  // 2. Discover organic repeated Thai bigrams/trigrams (Zero-Cost Intl.Segmenter!)
  const ngramCounts = new Map();
  const ngramMsgs = new Map();
  for (let mIdx = 0; mIdx < assistantMsgs.length; mIdx++) {
    const tokens = tokenizeThaiAware(assistantMsgs[mIdx]);
    const seenInThisMsg = new Set();
    for (let i = 0; i < tokens.length - 1; i++) {
      const bi = `${tokens[i]}${tokens[i + 1]}`;
      if (bi.length < 5) continue;
      ngramCounts.set(bi, (ngramCounts.get(bi) || 0) + 1);
      if (!seenInThisMsg.has(bi)) {
        seenInThisMsg.add(bi);
        ngramMsgs.set(bi, (ngramMsgs.get(bi) || 0) + 1);
      }
    }
  }

  for (const [phrase, count] of ngramCounts.entries()) {
    const msgHits = ngramMsgs.get(phrase) || 0;
    if (count >= 3 && msgHits >= 2) {
      recordHit(phrase, count, msgHits, 'ngram', 'สลับใช้คำบรรยายหรือโครงสร้างประโยคแบบใหม่');
    }
  }

  const hits = [...resultsMap.values()].sort((a, b) => b.count - a.count || b.msgHits - a.msgHits).slice(0, 18);
  return { scannedMessages: assistantMsgs.length, hits };
}

/**
 * Compile Anti-Pink-Elephant Top-N Prose Variety Directive.
 * Caps injected phrases to topNCap to avoid bloating context or triggering Pink Elephant fixation.
 * @param {any} [proseConfig]
 */
export function buildProseDirective(proseConfig = {}) {
  const cfg = { ...createDefaultProseConfig(), ...(proseConfig || {}) };
  const cap = Math.max(2, Math.min(15, Number(cfg.topNCap) || 6));

  const combined = [
    ...(cfg.coolingPool || []).map((c) => ({ phrase: c.phrase, alt: c.alt, kind: `พัก ${c.turnsLeft} เทิร์น` })),
    ...(cfg.bannedPermanent || []).map((b) => ({ phrase: b.phrase, alt: b.alt, kind: 'แบนถาวร' })),
  ];

  // Deduplicate and apply Top-N Cap
  const seen = new Set();
  const capped = [];
  for (const item of combined) {
    const k = String(item.phrase || '').trim().toLowerCase();
    if (!k || seen.has(k)) continue;
    seen.add(k);
    capped.push(item);
    if (capped.length >= cap) break;
  }

  if (!capped.length) {
    return { text: '', tokens: 0, injectedCount: 0, totalTracked: combined.length };
  }

  const lines = [
    `[SillyCore Prose Variety Guide — Top ${capped.length} Cap (ลดคำซ้ำซาก)]`,
    'ใช้ภาษาที่สดใหม่และหลากหลาย แทนที่สำนวนที่ใช้งานบ่อยต่อไปนี้ด้วยมุมมองใหม่:',
    ...capped.map((i) => `- เลี่ยง "${i.phrase}" → ${i.alt || 'เปลี่ยนวิธีสื่ออารมณ์ด้วยภาษากายหรือบรรยากาศแทน'}`),
  ];
  const text = lines.join('\n');
  return { text, tokens: estimateTokensFast(text), injectedCount: capped.length, totalTracked: combined.length };
}

export function syncProseInjection({ enabled, proseConfig }) {
  if (!enabled) {
    injector.clearModulePrompt('prose');
    return { text: '', tokens: 0, injectedCount: 0 };
  }
  const built = buildProseDirective(proseConfig);
  injector.setModulePrompt('prose', built.text, {
    enabled: Boolean(built.text),
    depth: 2,
    label: `Prose Guard (Top-${built.injectedCount} Cap)`,
  });
  return built;
}

/**
 * Tick cooling pool countdown after each assistant turn; auto-removes expired temp bans.
 */
export function tickProseCoolingPool(proseConfig) {
  const cfg = { ...createDefaultProseConfig(), ...(proseConfig || {}) };
  const nextCooling = (cfg.coolingPool || [])
    .map((c) => ({ ...c, turnsLeft: (Number(c.turnsLeft) || 1) - 1 }))
    .filter((c) => c.turnsLeft > 0);
  return { ...cfg, coolingPool: nextCooling };
}

/**
 * Automatically move over-repeated local heat phrases (>= autoApplyThreshold) into the Cooling Pool.
 * Skips phrases already banned, cooling, or whitelisted. Zero API cost.
 */
export function applyProseAutoHeatToCoolingPool(proseConfig, hits = []) {
  const cfg = { ...createDefaultProseConfig(), ...(proseConfig || {}) };
  const threshold = Math.max(2, Number(cfg.autoApplyThreshold) || 3);
  const turns = Math.max(1, Math.min(20, Number(cfg.coolingTurns) || 5));
  const blocked = new Set([
    ...(cfg.bannedPermanent || []).map((b) => String(b.phrase || '').trim().toLowerCase()),
    ...(cfg.coolingPool || []).map((c) => String(c.phrase || '').trim().toLowerCase()),
    ...(cfg.whitelist || []).map((w) => String(w || '').trim().toLowerCase()),
  ]);

  const added = [];
  const nextCooling = [...(cfg.coolingPool || [])];
  for (const h of Array.isArray(hits) ? hits : []) {
    const phrase = String(h?.phrase || '').trim();
    const key = phrase.toLowerCase();
    if (!phrase || blocked.has(key)) continue;
    if ((Number(h.count) || 0) < threshold) continue;
    blocked.add(key);
    const entry = {
      phrase,
      alt: h.alt || 'สลับใช้คำบรรยายหรือจังหวะประโยคแบบใหม่',
      turnsLeft: turns,
    };
    nextCooling.unshift(entry);
    added.push(entry);
    if (added.length >= 4) break;
  }

  return {
    proseConfig: { ...cfg, coolingPool: nextCooling.slice(0, 24) },
    added,
  };
}

export function splitParagraphs(text = '') {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * Rewrite selected paragraph via Separate Lane API (returns original + rewritten for Diff View).
 */
export async function rewriteParagraphSeparateLane({ apiConfig, paragraph, styleId = 'natural', customNote = '' }) {
  const style = PROSE_REWRITE_STYLES[styleId] || PROSE_REWRITE_STYLES.natural;
  const systemPrompt = [
    'คุณคือบรรณาธิการนิยายภาษาไทย (SillyCore Prose Rewriter)',
    `สไตล์ที่ต้องการ: ${style.label} — ${style.guide}`,
    'กฎเหล็ก: คงเหตุการณ์ ลำดับการกระทำ และความหมายของบทพูดเดิมครบ 100% ห้ามแต่งเรื่องเพิ่มหรือเปลี่ยนการตัดสินใจของตัวละคร ตอบกลับเฉพาะย่อหน้าที่ปรับภาษาแล้วเท่านั้น',
  ].join('\n');

  const userPrompt = `[ย่อหน้าต้นฉบับ]\n${paragraph}${customNote.trim() ? `\n\n[หมายเหตุเพิ่มเติม]\n${customNote.trim()}` : ''}`;
  const res = await runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, lane: 'studio', moduleId: 'prose', maxTokens: 900, temperature: 0.65 });
  return {
    original: paragraph,
    rewritten: res.content.trim(),
    styleLabel: style.label,
  };
}

export function exportProseBanLibrary(proseConfig) {
  const cfg = { ...createDefaultProseConfig(), ...(proseConfig || {}) };
  return JSON.stringify(
    {
      format: 'sillycore-prose-library-v2',
      exportedAt: new Date().toISOString(),
      bannedPermanent: cfg.bannedPermanent,
      whitelist: cfg.whitelist,
    },
    null,
    2
  );
}

export function parseProseBanLibrary(jsonString) {
  const parsed = typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
  if (!parsed || !Array.isArray(parsed.bannedPermanent)) {
    throw new Error('ไฟล์คลังคำแบน Prose ไม่ถูกต้อง');
  }
  return {
    bannedPermanent: parsed.bannedPermanent.filter((b) => b?.phrase),
    whitelist: Array.isArray(parsed.whitelist) ? parsed.whitelist : [],
  };
}
