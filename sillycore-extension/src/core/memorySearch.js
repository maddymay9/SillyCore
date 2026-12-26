/**
 * SillyCore — Zero-Cost Local Thai Memory Recall Engine
 *
 * Uses native Intl.Segmenter('th', { granularity: 'word' }) + BM25 scoring +
 * Structured Memory Anchors + Hidden Message Archive search.
 * 100% client-side, zero extra API calls, works even on messages hidden via /hide.
 */

export const MEMORY_ANCHOR_TYPES = {
  promise:   { id: 'promise',   label: 'คำสัญญา / ข้อตกลง', boost: 1.45 },
  quote:     { id: 'quote',     label: 'คำพูดสำคัญ',         boost: 1.35 },
  plan:      { id: 'plan',      label: 'แผนการ / ธุรกิจ',    boost: 1.35 },
  directive: { id: 'directive', label: 'คำสั่งกำกับผู้เล่น',   boost: 1.5 },
  change:    { id: 'change',    label: 'การเปลี่ยนแปลง',     boost: 1.25 },
  npc:       { id: 'npc',       label: 'ตัวละครใหม่',        boost: 1.2 },
  milestone: { id: 'milestone', label: 'เหตุการณ์สำคัญ',     boost: 1.3 },
};

const THAI_STOPWORDS = new Set([
  'และ', 'หรือ', 'แต่', 'ที่', 'ซึ่ง', 'อัน', 'ของ', 'ใน', 'บน', 'กับ', 'จาก',
  'ไป', 'มา', 'ได้', 'ให้', 'เป็น', 'อยู่', 'คือ', 'จะ', 'ก็', 'ว่า', 'นี้',
  'นั้น', 'โน้น', 'แล้ว', 'ยัง', 'ไม่', 'มี', 'ทำ', 'กัน', 'ด้วย', 'เลย',
  'นะ', 'ครับ', 'ค่ะ', 'จ้า', 'หรอ', 'เหรอ', 'มัน', 'เขา', 'เธอ', 'ฉัน', 'ผม',
  'เรา', 'คุณ', 'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'are', 'was',
]);

let _thaiSegmenter = null;
function getThaiSegmenter() {
  if (_thaiSegmenter) return _thaiSegmenter;
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    try {
      _thaiSegmenter = new Intl.Segmenter('th', { granularity: 'word' });
      return _thaiSegmenter;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * Segment Thai + English text cleanly into searchable tokens with zero external dependencies.
 */
export function tokenizeThaiAware(text = '') {
  const cleaned = String(text || '').toLowerCase().trim();
  if (!cleaned) return [];

  const tokens = [];
  const segmenter = getThaiSegmenter();

  if (segmenter) {
    for (const seg of segmenter.segment(cleaned)) {
      if (!seg.isWordLike) continue;
      const w = seg.segment.trim();
      if (w.length < 2 || THAI_STOPWORDS.has(w)) continue;
      tokens.push(w);
    }
  } else {
    // Fallback for environments without Intl.Segmenter: split Latin words + Thai bigrams/trigrams
    const rawWords = cleaned.match(/[a-z0-9]+|[\u0E00-\u0E7F]+/g) || [];
    for (const w of rawWords) {
      if (/^[a-z0-9]+$/.test(w)) {
        if (w.length >= 2 && !THAI_STOPWORDS.has(w)) tokens.push(w);
      } else {
        if (w.length >= 2) tokens.push(w);
        for (let i = 0; i <= w.length - 3; i++) {
          tokens.push(w.slice(i, i + 3));
        }
      }
    }
  }

  return tokens;
}

/**
 * Fast token count estimator (handles Thai ~1.6 chars/token vs Latin ~4 chars/token)
 */
export function estimateTokensFast(text = '') {
  if (!text) return 0;
  const thaiChars = (text.match(/[\u0E00-\u0E7F]/g) || []).length;
  const otherChars = text.length - thaiChars;
  return Math.ceil(thaiChars / 1.65 + otherChars / 4);
}

/**
 * Search across Structured Memory Anchors, Turn Digests, Arc Summaries, and Hidden Raw Archive
 * using BM25 + Importance/Pin/Open-Status boosting.
 */
export function searchMemoryVault(query, documents = [], options = {}) {
  const {
    topK = 8,
    filterType = 'all',
    includeResolved = true,
    includeHidden = true,
    minScore = 0.05,
  } = options;

  const filteredDocs = documents.filter(doc => {
    if (!doc) return false;
    if (!includeHidden && doc.source === 'hidden_archive') return false;
    if (!includeResolved && doc.status === 'resolved') return false;
    if (filterType !== 'all' && doc.type !== filterType) return false;
    return true;
  });

  if (!filteredDocs.length) return [];

  const queryTokens = tokenizeThaiAware(query);

  // If query is empty, return pinned + highest importance open anchors first
  if (queryTokens.length === 0) {
    return filteredDocs
      .map(doc => ({
        doc,
        score: (doc.pinned ? 10 : 0) + (doc.status === 'open' ? 2 : 0) + (doc.importance || 1),
        matchedTerms: [],
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  // Pre-tokenize corpus
  const corpus = filteredDocs.map(doc => {
    const searchable = [
      doc.text || '',
      doc.title || '',
      doc.speaker || '',
      doc.storyDate || '',
      Array.isArray(doc.tags) ? doc.tags.join(' ') : '',
    ].join(' ');
    const tokens = tokenizeThaiAware(searchable);
    const freq = new Map();
    for (const t of tokens) {
      freq.set(t, (freq.get(t) || 0) + 1);
    }
    return { doc, tokens, freq, len: tokens.length || 1, rawLower: searchable.toLowerCase() };
  });

  const N = corpus.length;
  const avgDocLen = corpus.reduce((sum, c) => sum + c.len, 0) / Math.max(1, N);
  const k1 = 1.4;
  const b = 0.7;

  // Document frequency for each query term
  const uniqueQueryTerms = [...new Set(queryTokens)];
  const dfMap = new Map();
  for (const term of uniqueQueryTerms) {
    let df = 0;
    for (const item of corpus) {
      if (item.freq.has(term) || item.rawLower.includes(term)) df += 1;
    }
    dfMap.set(term, df);
  }

  const scored = [];
  for (const item of corpus) {
    let bm25 = 0;
    const matchedTerms = [];

    for (const term of uniqueQueryTerms) {
      let tf = item.freq.get(term) || 0;
      // Substring rescue for compound Thai nouns (e.g. "สัญญาใจ" matching "สัญญา")
      if (tf === 0 && term.length >= 2 && item.rawLower.includes(term)) {
        tf = 0.75;
      }
      if (tf > 0) {
        matchedTerms.push(term);
        const df = dfMap.get(term) || 0;
        const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
        const norm = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (item.len / avgDocLen)));
        bm25 += idf * norm;
      }
    }

    if (bm25 <= 0) continue;

    // Semantic priority multipliers
    const typeBoost = MEMORY_ANCHOR_TYPES[item.doc.type]?.boost || 1.0;
    const openBoost = item.doc.status === 'open' ? 1.2 : 0.9;
    const pinBoost = item.doc.pinned ? 1.35 : 1.0;
    const importanceBoost = 1 + ((item.doc.importance || 1) - 1) * 0.18;
    const coverageBoost = 1 + (matchedTerms.length / uniqueQueryTerms.length) * 0.35;

    const finalScore = bm25 * typeBoost * openBoost * pinBoost * importanceBoost * coverageBoost;
    if (finalScore >= minScore) {
      scored.push({
        doc: item.doc,
        score: Number(finalScore.toFixed(3)),
        matchedTerms,
      });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, topK);
}

/**
 * Build a Token-Budgeted Auto-Recall prompt snippet from recent conversation context.
 */
export function buildAutoRecallContext(recentText, documents = [], options = {}) {
  const { tokenBudget = 480, topK = 6, includeHidden = true } = options;

  // Always include explicitly pinned active items first, then top BM25 matches
  const pinnedOpen = documents.filter(d => d.pinned && d.status !== 'resolved');
  const recalled = searchMemoryVault(recentText, documents, {
    topK: topK + 4,
    includeHidden,
    includeResolved: true,
  });

  const selected = [];
  const seenIds = new Set();

  const pushIfFits = (doc, reason, score = null) => {
    const id = doc.id || doc.key;
    if (seenIds.has(id)) return false;
    const typeLabel = MEMORY_ANCHOR_TYPES[doc.type]?.label || (doc.source === 'hidden_archive' ? 'ข้อความเก่าที่ซ่อนไว้' : 'ความทรงจำ');
    const datePrefix = doc.storyDate ? `[${doc.storyDate}] ` : '';
    const line = `- (${typeLabel}) ${datePrefix}${doc.text}`;
    const lineTokens = estimateTokensFast(line);

    const currentTokens = selected.reduce((sum, s) => sum + s.tokens, 0);
    if (currentTokens + lineTokens > tokenBudget) return false;

    seenIds.add(id);
    selected.push({ doc, line, tokens: lineTokens, reason, score });
    return true;
  };

  for (const pin of pinnedOpen) {
    pushIfFits(pin, 'pinned');
  }
  for (const hit of recalled) {
    if (selected.length >= topK + pinnedOpen.length) break;
    pushIfFits(hit.doc, 'recalled', hit.score);
  }

  if (!selected.length) {
    return { text: '', tokens: 0, items: [] };
  }

  const header = '[SillyCore Memory Recall — ความทรงจำสำคัญที่เชื่อมโยงกับฉากปัจจุบัน]\n';
  const body = selected.map(s => s.line).join('\n');
  const fullText = header + body;

  return {
    text: fullText,
    tokens: estimateTokensFast(fullText),
    items: selected,
  };
}
