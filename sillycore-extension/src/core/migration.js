/**
 * SillyCore — Legacy Tavern Helper JSON Sanitizer & Importer
 *
 * Safely inspects & migrates data exported from old Tavern Helper SillyCore scripts:
 *  - Detects & strips exposed API keys (e.g. Gemini AIzaSy... or sk-...)
 *  - Detects & removes accidentally nested legacy script code (e.g. old SillyCore 4 blobs)
 *  - Extracts clean settings, timeline entries, relations, world entries, and prose ban lists
 */

const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_-]{20,}/g,
  /sk-[0-9A-Za-z_-]{20,}/g,
];

function detectSecretsInObject(obj) {
  const found = [];
  const walk = (val, path) => {
    if (typeof val === 'string') {
      for (const rx of SECRET_PATTERNS) {
        if (rx.test(val)) {
          found.push({ path, masked: `${val.slice(0, 6)}...${val.slice(-4)}` });
        }
        rx.lastIndex = 0;
      }
    } else if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        if (/apikey|token|secret/i.test(k) && typeof v === 'string' && v.trim().length > 8) {
          if (!found.some(f => f.path === `${path}.${k}`)) {
            found.push({ path: `${path}.${k}`, masked: `${v.slice(0, 6)}...${v.slice(-4)}` });
          }
        }
        walk(v, path ? `${path}.${k}` : k);
      }
    }
  };
  walk(obj, '');
  return found;
}

/**
 * Inspect an uploaded Tavern Helper JSON object without mutating current state.
 */
export function inspectLegacyTavernHelperJson(rawJson) {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('ไฟล์ JSON ไม่ถูกต้อง');
  }

  // Tavern Helper scripts store variables inside rawJson.data.cfg or directly in rawJson.cfg
  const cfg = rawJson?.data?.cfg || rawJson?.cfg || rawJson;
  const secretsFound = detectSecretsInObject(cfg);

  // Detect accidentally merged script code inside data.cfg (seen in legacy Object.assign imports)
  const bloatKeys = [];
  for (const [k, v] of Object.entries(cfg)) {
    if (k === 'content' && typeof v === 'string' && v.length > 5000) {
      bloatKeys.push({ key: k, reason: `พบสคริปต์เก่าซ้อนอยู่ (${Math.round(v.length / 1024)} KB) — จะลบทิ้งอัตโนมัติ` });
    }
    if (k === 'data' && typeof v === 'object' && v !== null) {
      bloatKeys.push({ key: k, reason: 'พบโครงสร้าง data ซ้อนชั้น — จะลบทิ้งอัตโนมัติ' });
    }
  }

  const timelineChars = cfg.timelineV2ByChar ? Object.keys(cfg.timelineV2ByChar).length : 0;
  const relEntries = cfg.relData ? Object.keys(cfg.relData).length : 0;
  const worldEntries = Array.isArray(cfg.worldEntries) ? cfg.worldEntries.length : (cfg.worldEntriesByChar ? Object.keys(cfg.worldEntriesByChar).length : 0);
  const proseBanned = Array.isArray(cfg?.prose?.bannedPermanent) ? cfg.prose.bannedPermanent.length : 0;

  return {
    sourceName: rawJson.name || 'Tavern Helper Export',
    secretsFound,
    bloatKeys,
    summary: {
      theme: cfg.theme || null,
      language: cfg.lang || cfg.language || 'th',
      timelineChars,
      relEntries,
      worldEntries,
      proseBanned,
    },
    sanitizedPatch: {
      theme: mapLegacyTheme(cfg.theme),
      proseBanned: Array.isArray(cfg?.prose?.bannedPermanent)
        ? cfg.prose.bannedPermanent.map(b => (typeof b === 'string' ? b : b?.phrase)).filter(Boolean)
        : [],
    },
  };
}

function mapLegacyTheme(oldTheme = '') {
  const t = String(oldTheme || '').toLowerCase();
  if (t.includes('light') || t.includes('paper') || t.includes('cream')) return 'warm-paper';
  if (t.includes('gold') || t.includes('noir')) return 'obsidian-gold';
  if (t.includes('sakura') || t.includes('rose') || t.includes('pink')) return 'rose-dusk';
  if (t.includes('forest') || t.includes('green') || t.includes('moss')) return 'forest-moss';
  if (t.includes('indigo') || t.includes('violet')) return 'midnight-indigo';
  return 'midnight-slate';
}
