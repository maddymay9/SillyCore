/**
 * SillyCore — Dual SillyCore AI Lanes Engine (Phase 5.3)
 *
 * Separates background structured scanning from creative user-triggered generation:
 *  - Lane 'scanner': Background / Auto-Scan / JSON extraction (Relations, Relations Web, Atlas, Auto-Place, Timeline, Lorebook)
 *  - Lane 'studio':  Creative / User-triggered generation (Reply Studio, Director, NPC Forge, Prose Rewriter, Phone, Atlas Suggest)
 *
 * Each lane independently supports:
 *  - 'profile': Dedicated SillyTavern Connection Profile via ConnectionManagerRequestService
 *  - 'custom':  Dedicated custom OpenAI-compatible REST endpoint (URL + Key + Model)
 *  - 'native':  Native SillyTavern context.generateRaw / generateQuietPrompt
 *
 * Studio Lane can also set `sameAsScanner: true` to share the Scanner Lane config effortlessly.
 */

import { estimateTokensFast } from './memorySearch.js';

export const LANE_META = {
  scanner: {
    id: 'scanner',
    label: 'Scanner Lane',
    thLabel: 'เลนสแกนพื้นหลัง (Scanner)',
    desc: 'งานสแกน JSON อัตโนมัติ & วิเคราะห์ข้อมูล (Relations, ผังใย, World Atlas, Timeline, Lorebook)',
    modules: ['Relations', 'ผังใย NPC', 'World Atlas', 'จัดวาง NPC', 'Timeline', 'Lorebook Extract'],
  },
  studio: {
    id: 'studio',
    label: 'Studio Lane',
    thLabel: 'เลนสร้างสรรค์ในแผง (Studio)',
    desc: 'งานแต่งข้อความและไอเดียที่ผู้เล่นกดเอง (Reply Studio, Director, NPC Forge, Prose, Phone)',
    modules: ['Reply Studio', 'Director', 'NPC Forge', 'Prose Rewrite', 'Phone', 'เสนอจุดเชื่อม Atlas'],
  },
};

export const LANE_OVERRIDE_MODULES = [
  { id: 'relations', label: 'Relations · วิเคราะห์สายใย', defaultLane: 'scanner' },
  { id: 'relations_web', label: 'Relations Web · สแกนใย NPC', defaultLane: 'scanner' },
  { id: 'world', label: 'World Atlas · สแกนฉาก & จัดวาง NPC', defaultLane: 'scanner' },
  { id: 'timeline', label: 'Timeline · สรุปเหตุการณ์ & Arc', defaultLane: 'scanner' },
  { id: 'lorebook', label: 'Lorebook · สกัด Cast & Atlas', defaultLane: 'scanner' },
  { id: 'replyStudio', label: 'Reply Studio · ตัวเลือกคำตอบ', defaultLane: 'studio' },
  { id: 'director', label: 'Director · กำกับฉาก & Time Skip', defaultLane: 'studio' },
  { id: 'npcForge', label: 'NPC Forge · สร้างตัวละครใหม่', defaultLane: 'studio' },
  { id: 'prose', label: 'Prose · เกลาสำนวนย่อหน้า', defaultLane: 'studio' },
  { id: 'phone', label: 'Phone OS · แชท/โพสต์/บันทึกมือถือ', defaultLane: 'studio' },
];

function getSTContextSafe() {
  try {
    if (typeof window !== 'undefined' && window.SillyTavern?.getContext) {
      return window.SillyTavern.getContext();
    }
  } catch {
    // Standalone sandbox
  }
  return null;
}

export function listConnectionProfiles() {
  const ctx = getSTContextSafe();
  const profiles = ctx?.extensionSettings?.connectionManager?.profiles;
  if (!Array.isArray(profiles)) return [];
  return profiles.map((p) => ({
    id: p.id,
    name: p.name || p.id,
    api: p.api || '',
    model: p.model || '',
  }));
}

export async function countTokensAccurate(text = '') {
  if (!text) return 0;
  const ctx = getSTContextSafe();
  if (typeof ctx?.getTokenCountAsync === 'function') {
    try {
      return await ctx.getTokenCountAsync(text);
    } catch {
      // Fallback below
    }
  }
  return estimateTokensFast(text);
}

/**
 * Resolve effective connection config for a given SillyCore lane ('scanner' | 'studio').
 * Seamlessly falls back to legacy flat settings.api fields when lane-specific fields are unset.
 */
export function resolveLaneConfig(apiConfig = {}, lane = 'scanner', moduleId = '') {
  const cfg = apiConfig || {};
  const overrideRaw = moduleId && cfg.laneOverrides && typeof cfg.laneOverrides === 'object'
    ? String(cfg.laneOverrides[moduleId] || '').trim()
    : '';
  const forcedNative = overrideRaw === 'native';
  const effectiveLane = overrideRaw === 'scanner' || overrideRaw === 'studio'
    ? overrideRaw
    : (lane === 'studio' ? 'studio' : 'scanner');

  const targetLane = effectiveLane;
  const lanes = cfg.lanes || {};
  const scannerRaw = lanes.scanner || {};
  const studioRaw = lanes.studio || {};

  const inherited = !forcedNative && targetLane === 'studio' && studioRaw.sameAsScanner !== false;
  const activeRaw = inherited ? scannerRaw : (targetLane === 'studio' ? studioRaw : scannerRaw);

  const legacyMode = cfg.laneMode || 'profile';
  const laneMode = forcedNative ? 'native' : (activeRaw.laneMode || legacyMode || 'profile');

  const profileId = activeRaw.profileId || (inherited || targetLane === 'scanner' ? cfg.bgProfileId || '' : '');
  const apiUrl = activeRaw.apiUrl || (inherited || targetLane === 'scanner' ? cfg.bgApiUrl || '' : '');
  const apiKey = activeRaw.apiKey || (inherited || targetLane === 'scanner' ? cfg.bgApiKey || '' : '');
  const model = activeRaw.model || (inherited || targetLane === 'scanner' ? cfg.bgModel || '' : '');

  const globalCeiling = Math.max(512, Math.min(32768, Number(cfg.maxTokens) || 4096));
  const ownMax = Number((targetLane === 'studio' ? studioRaw.maxTokens : scannerRaw.maxTokens) || 0);
  const effectiveCeiling = Math.max(512, Math.min(32768, ownMax || globalCeiling));

  const ownTemp = targetLane === 'studio' ? studioRaw.temperature : scannerRaw.temperature;
  const temperature = typeof ownTemp === 'number' && !Number.isNaN(ownTemp)
    ? ownTemp
    : typeof cfg.temperature === 'number'
      ? cfg.temperature
      : targetLane === 'studio'
        ? 0.65
        : 0.25;

  return {
    lane: targetLane,
    overriddenBy: overrideRaw || '',
    inherited,
    laneMode,
    profileId: String(profileId || '').trim(),
    apiUrl: String(apiUrl || '').trim(),
    apiKey: String(apiKey || '').trim(),
    model: String(model || '').trim(),
    maxTokens: effectiveCeiling,
    globalCeiling,
    temperature,
  };
}

/**
 * Compact Thai/EN label describing where a lane routes requests.
 */
export function getLaneSummaryLabel(apiConfig = {}, lane = 'scanner', profiles = null) {
  const resolved = resolveLaneConfig(apiConfig, lane);
  if (resolved.inherited) {
    const base = getLaneSummaryLabel(apiConfig, 'scanner', profiles);
    return `ตาม Scanner (${base})`;
  }
  if (resolved.laneMode === 'native') {
    return 'Native ST';
  }
  if (resolved.laneMode === 'custom') {
    const m = resolved.model ? ` · ${resolved.model}` : '';
    return resolved.apiUrl ? `Custom API${m}` : 'Custom API (ยังไม่กรอก URL)';
  }
  // profile
  const list = Array.isArray(profiles) ? profiles : listConnectionProfiles();
  if (resolved.profileId) {
    const found = list.find((p) => p.id === resolved.profileId);
    const label = found ? (found.name || found.model || found.id) : resolved.profileId;
    return `Profile: ${label}`;
  }
  return 'ST Profile (ใช้โปรไฟล์หลัก/Fallback)';
}

/**
 * Execute an AI request on the configured SillyCore Lane ('scanner' | 'studio').
 */
export async function runSeparateLaneRequest({
  systemPrompt,
  userPrompt,
  apiConfig,
  lane = 'scanner',
  moduleId = '',
  maxTokens,
  temperature,
}) {
  const resolved = resolveLaneConfig(apiConfig, lane, moduleId);
  const requested = Number(maxTokens) || 0;
  // Honor whichever is higher so raising global/lane Max Tokens lifts tight module caps safely (capped at 32768)
  const effectiveMax = Math.max(512, Math.min(32768, Math.max(requested, resolved.maxTokens, resolved.globalCeiling)));
  const effectiveTemp = typeof temperature === 'number' ? temperature : resolved.temperature;
  const laneMode = resolved.laneMode;
  const laneTag = resolved.lane;

  const ctx = getSTContextSafe();

  // 1. Dedicated SillyTavern Connection Profile (separate from main active chat profile)
  if (laneMode === 'profile' && resolved.profileId) {
    const svc = ctx?.ConnectionManagerRequestService || (typeof window !== 'undefined' ? window.ConnectionManagerRequestService : null);
    if (!svc || typeof svc.sendRequest !== 'function') {
      throw new Error(`[${laneTag}] ไม่พบ ConnectionManagerRequestService ใน SillyTavern เวอร์ชันนี้`);
    }
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];
    const response = await svc.sendRequest(resolved.profileId, messages, effectiveMax, {
      extractData: true,
      includePreset: false,
      includeInstruct: false,
    });
    const content = typeof response === 'string' ? response : (response?.content || response?.text || '');
    return { lane: 'profile', sillycoreLane: laneTag, content: String(content || '').trim() };
  }

  // 2. Direct Custom OpenAI-compatible Endpoint
  if (laneMode === 'custom' && resolved.apiUrl) {
    const endpoint = resolved.apiUrl.replace(/\/+$/, '');
    const url = endpoint.endsWith('/chat/completions') ? endpoint : `${endpoint}/chat/completions`;
    const headers = { 'Content-Type': 'application/json' };
    if (resolved.apiKey) {
      headers.Authorization = `Bearer ${resolved.apiKey}`;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: resolved.model || 'gpt-4o-mini',
        temperature: effectiveTemp,
        max_tokens: effectiveMax,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      throw new Error(`[${laneTag}] API Error (${res.status}): ${errText.slice(0, 180)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    return { lane: 'custom', sillycoreLane: laneTag, content: String(content).trim() };
  }

  // 3. Native SillyTavern Fallback (no TavernHelper required)
  if (ctx) {
    if (typeof ctx.generateRaw === 'function') {
      const content = await ctx.generateRaw({
        systemPrompt,
        prompt: userPrompt,
        responseLength: effectiveMax,
      });
      return { lane: 'native', sillycoreLane: laneTag, content: String(content || '').trim() };
    }
    if (typeof ctx.generateQuietPrompt === 'function') {
      const content = await ctx.generateQuietPrompt(`${systemPrompt}\n\n${userPrompt}`, false, false);
      return { lane: 'native', sillycoreLane: laneTag, content: String(content || '').trim() };
    }
  }

  throw new Error(`ยังไม่ได้ตั้งค่า ${LANE_META[laneTag].label} (กรุณาเลือก Connection Profile, Custom API หรือ Native ST)`);
}

function normalizeBaseApiUrl(rawUrl = '') {
  const cleaned = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned)) {
    throw new Error('URL ต้องขึ้นต้นด้วย http:// หรือ https://');
  }
  return cleaned.replace(/\/chat\/completions$/i, '').replace(/\/models$/i, '');
}

/**
 * Fetch available model IDs from a custom OpenAI-compatible `/models` endpoint.
 */
export async function fetchCustomApiModels({ apiUrl = '', apiKey = '' } = {}) {
  const started = Date.now();
  let base;
  try {
    base = normalizeBaseApiUrl(apiUrl);
  } catch (err) {
    return { ok: false, models: [], latencyMs: 0, url: '', message: err?.message || 'URL ไม่ถูกต้อง' };
  }
  if (!base) {
    return { ok: false, models: [], latencyMs: 0, url: '', message: 'กรุณากรอก Base URL ก่อนกด Sync Models' };
  }

  const url = `${base}/models`;
  const headers = { Accept: 'application/json' };
  const cleanKey = String(apiKey || '').trim();
  if (cleanKey) headers.Authorization = `Bearer ${cleanKey}`;

  try {
    const res = await fetch(url, { method: 'GET', headers });
    const latencyMs = Math.max(1, Date.now() - started);
    if (!res.ok) {
      const txt = await res.text().catch(() => res.statusText);
      return {
        ok: false,
        models: [],
        latencyMs,
        url,
        message: `ดึงรายชื่อโมเดลไม่สำเร็จ (${res.status}): ${String(txt || res.statusText).slice(0, 140)}`,
      };
    }
    const payload = await res.json();
    const rawList = Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.models)
        ? payload.models
        : Array.isArray(payload)
          ? payload
          : [];
    const models = [...new Set(
      rawList
        .map((item) => (typeof item === 'string' ? item : item?.id || item?.name || ''))
        .map((s) => String(s || '').trim())
        .filter(Boolean)
    )].sort((a, b) => a.localeCompare(b));

    if (!models.length) {
      return { ok: false, models: [], latencyMs, url, message: 'เชื่อมต่อได้ แต่ไม่พบรายการโมเดลในคำตอบ /models' };
    }
    return { ok: true, models, latencyMs, url, message: `ซิงก์สำเร็จ ${models.length} โมเดล (${latencyMs}ms)` };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - started);
    return {
      ok: false,
      models: [],
      latencyMs,
      url,
      message: `เชื่อมต่อไม่สำเร็จ: ${err?.message || 'อาจติด CORS หรือ URL ไม่ถูกต้อง'}`,
    };
  }
}

/**
 * Send a tiny real ping request through the configured lane ('scanner' | 'studio')
 * to verify ST Connection Profile, Custom OpenAI API, or Native ST connectivity + latency.
 */
export async function testLaneConnection({ apiConfig = {}, lane = 'scanner' } = {}) {
  const resolved = resolveLaneConfig(apiConfig, lane);
  const started = Date.now();
  try {
    const res = await runSeparateLaneRequest({
      systemPrompt: 'Reply with the single word OK.',
      userPrompt: 'ping',
      apiConfig,
      lane: resolved.lane,
      maxTokens: 16,
      temperature: 0,
    });
    const latencyMs = Math.max(1, Date.now() - started);
    const preview = String(res?.content || '').trim().slice(0, 40) || 'OK';
    return {
      ok: true,
      latencyMs,
      laneMode: res?.lane || resolved.laneMode,
      model: resolved.model || resolved.profileId || res?.lane || '',
      message: `เชื่อมต่อสำเร็จ (${latencyMs}ms) · ตอบกลับ: "${preview}"`,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - started);
    return {
      ok: false,
      latencyMs,
      laneMode: resolved.laneMode,
      model: resolved.model || resolved.profileId || '',
      message: String(err?.message || 'ทดสอบการเชื่อมต่อไม่สำเร็จ').slice(0, 180),
    };
  }
}

