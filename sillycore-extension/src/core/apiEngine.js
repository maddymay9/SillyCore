/**
 * SillyCore — Dual-Lane AI Engine
 *
 * Keeps background work strictly isolated from the user's paid main RP model:
 *  - Lane 'profile': Calls a dedicated cheap/free SillyTavern Connection Profile via ConnectionManagerRequestService
 *  - Lane 'custom':  Calls a dedicated custom OpenAI-compatible or Gemini REST endpoint
 *  - Lane 'native':  Falls back to native SillyTavern context.generateRaw / generateQuietPrompt
 */

import { estimateTokensFast } from './memorySearch.js';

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
  return profiles.map(p => ({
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
 * Execute a background AI request on the configured Separate Lane.
 */
export async function runSeparateLaneRequest({ systemPrompt, userPrompt, apiConfig, maxTokens, temperature }) {
  const cfg = apiConfig || {};
  const globalCeiling = Math.max(512, Math.min(32768, Number(cfg.maxTokens) || 4096));
  const requested = Number(maxTokens) || 0;
  // Honor whichever is higher so raising global Max Tokens lifts tight module caps safely (capped at 32768)
  const effectiveMax = Math.max(512, Math.min(32768, Math.max(requested, globalCeiling)));
  const effectiveTemp = typeof temperature === 'number' ? temperature : (cfg.temperature ?? 0.4);
  const laneMode = cfg.laneMode || 'profile';

  const ctx = getSTContextSafe();

  // 1. Dedicated SillyTavern Connection Profile (separate from main active chat profile)
  if (laneMode === 'profile' && cfg.bgProfileId) {
    const svc = ctx?.ConnectionManagerRequestService || (typeof window !== 'undefined' ? window.ConnectionManagerRequestService : null);
    if (!svc || typeof svc.sendRequest !== 'function') {
      throw new Error('ไม่พบ ConnectionManagerRequestService ใน SillyTavern เวอร์ชันนี้');
    }
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ];
    const response = await svc.sendRequest(cfg.bgProfileId, messages, effectiveMax, {
      extractData: true,
      includePreset: false,
      includeInstruct: false,
    });
    const content = typeof response === 'string' ? response : (response?.content || response?.text || '');
    return { lane: 'profile', content: String(content || '').trim() };
  }

  // 2. Direct Custom OpenAI-compatible Endpoint
  if (laneMode === 'custom' && cfg.bgApiUrl) {
    const endpoint = cfg.bgApiUrl.trim().replace(/\/+$/, '');
    const url = endpoint.endsWith('/chat/completions') ? endpoint : `${endpoint}/chat/completions`;
    const headers = { 'Content-Type': 'application/json' };
    if (cfg.bgApiKey) {
      headers.Authorization = `Bearer ${cfg.bgApiKey.trim()}`;
    }
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: cfg.bgModel || 'gpt-4o-mini',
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
      throw new Error(`Separate Lane API Error (${res.status}): ${errText.slice(0, 180)}`);
    }
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    return { lane: 'custom', content: String(content).trim() };
  }

  // 3. Native SillyTavern Fallback (no TavernHelper required)
  if (ctx) {
    if (typeof ctx.generateRaw === 'function') {
      const content = await ctx.generateRaw({
        systemPrompt,
        prompt: userPrompt,
        responseLength: effectiveMax,
      });
      return { lane: 'native', content: String(content || '').trim() };
    }
    if (typeof ctx.generateQuietPrompt === 'function') {
      const content = await ctx.generateQuietPrompt(`${systemPrompt}\n\n${userPrompt}`, false, false);
      return { lane: 'native', content: String(content || '').trim() };
    }
  }

  throw new Error('ยังไม่ได้ตั้งค่า Separate Lane (กรุณาเลือก Connection Profile หรือ Custom API)');
}
