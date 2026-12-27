/**
 * SillyCore — Dual SillyCore Lanes & Unified Auto-Scan Scheduler UI Components (Phase 5.4)
 * Reusable, zero-bloat HTML builders + action/change handlers shared by Control Center, Relations, World Atlas & Timeline.
 * Phase 5.4: Real ST Profile Ping Test, Custom API Sync Models dropdown, API Key visibility toggle & latency status badges.
 */

import { storage } from '../core/storage.js';
import {
  LANE_META,
  LANE_OVERRIDE_MODULES,
  resolveLaneConfig,
  getLaneSummaryLabel,
  listConnectionProfiles,
  fetchCustomApiModels,
  testLaneConnection,
} from '../core/apiEngine.js';
import {
  AUTO_SCAN_TASKS,
  AUTO_SCAN_EVERY_OPTIONS,
  ensureAutoScanConfig,
  computeNextScanCountdown,
  countValidChatMessages,
  isAutoScanRunning,
  runAutoScanQueue,
  updateAutoScanTask,
} from '../core/autoScanScheduler.js';

const laneUiState = {
  scanner: { showKey: false, syncing: false, testing: false },
  studio: { showKey: false, syncing: false, testing: false },
};

function esc(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSTChatMessagesSafe() {
  try {
    const ctx = typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() : null;
    return Array.isArray(ctx?.chat) ? ctx.chat : [];
  } catch {
    return [];
  }
}

function saveLanePatch(laneKey, patch = {}) {
  const settings = storage.getGlobalSettings();
  const api = settings.api || {};
  const lanes = api.lanes || {};
  const prev = { ...(lanes[laneKey] || {}) };
  const nextLane = { ...prev, ...patch };
  const nextApi = { ...api, lanes: { ...lanes, [laneKey]: nextLane } };

  // Keep legacy flat mirror synced with Scanner Lane for backward compatibility
  if (laneKey === 'scanner') {
    if ('laneMode' in patch) nextApi.laneMode = patch.laneMode;
    if ('profileId' in patch) nextApi.bgProfileId = patch.profileId;
    if ('apiUrl' in patch) nextApi.bgApiUrl = patch.apiUrl;
    if ('apiKey' in patch) nextApi.bgApiKey = patch.apiKey;
    if ('model' in patch) nextApi.bgModel = patch.model;
  }
  storage.saveGlobalSettings({ api: nextApi });
}

function renderLaneTestStatusHtml(lastTest) {
  if (!lastTest || !lastTest.message) return '';
  const color = lastTest.ok ? '#34d399' : '#f87171';
  const bg = lastTest.ok ? 'rgba(52,211,153,0.12)' : 'rgba(248,113,113,0.12)';
  const bd = lastTest.ok ? 'rgba(52,211,153,0.34)' : 'rgba(248,113,113,0.34)';
  return `
    <div style="padding:6px 9px;border-radius:9px;border:1px solid ${bd};background:${bg};color:${color};font-size:11px;line-height:1.4;word-break:break-word">
      <strong>${lastTest.ok ? '✓ พร้อมใช้งาน' : '✕ เชื่อมต่อไม่ได้'}</strong>
      ${lastTest.latencyMs ? `<span class="sc-mono" style="margin-left:5px;opacity:0.9">${lastTest.latencyMs}ms</span>` : ''}
      <div style="color:var(--sc-text);margin-top:2px">${esc(lastTest.message)}</div>
    </div>
  `;
}

function renderSingleLaneBlockHtml({ laneKey, apiConfig, profiles }) {
  const meta = LANE_META[laneKey];
  const resolved = resolveLaneConfig(apiConfig, laneKey);
  const rawLane = apiConfig?.lanes?.[laneKey] || {};
  const ui = laneUiState[laneKey];
  const isStudio = laneKey === 'studio';
  const sameAsScanner = isStudio && rawLane.sameAsScanner !== false;
  const summary = getLaneSummaryLabel(apiConfig, laneKey, profiles);
  const badgeColor = laneKey === 'scanner' ? '#38bdf8' : '#c084fc';
  const syncedModels = Array.isArray(rawLane.syncedModels) ? rawLane.syncedModels : [];
  const lastTest = rawLane.lastTest || null;

  const profileOpts = [
    `<option value="">— ใช้โปรไฟล์เริ่มต้น / Native Fallback —</option>`,
    ...profiles.map(
      (p) =>
        `<option value="${esc(p.id)}" ${resolved.profileId === p.id ? 'selected' : ''}>${esc(p.name)}${p.model ? ` (${esc(p.model)})` : ''}</option>`
    ),
  ].join('');

  const syncedModelOpts = syncedModels.length
    ? [
        `<option value="">— เลือกจาก ${syncedModels.length} โมเดลที่ซิงก์ —</option>`,
        ...syncedModels.map(
          (m) => `<option value="${esc(m)}" ${rawLane.model === m ? 'selected' : ''}>${esc(m)}</option>`
        ),
      ].join('')
    : '';

  return `
    <div style="border:1px solid var(--sc-border);border-radius:12px;padding:10px 11px;background:var(--sc-surface-alt);display:flex;flex-direction:column;gap:8px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
        <div style="min-width:0;flex:1">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:999px;font-size:10px;font-weight:800;color:${badgeColor};background:color-mix(in srgb, ${badgeColor} 16%, transparent);border:1px solid color-mix(in srgb, ${badgeColor} 38%, transparent)">${esc(meta.label)}</span>
            <strong style="font-size:12px">${esc(meta.thLabel)}</strong>
          </div>
          <div class="sc-card-desc" style="margin-top:3px;font-size:11px">${esc(meta.desc)}</div>
        </div>
        ${isStudio ? `
          <label style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;white-space:nowrap;cursor:pointer;color:var(--sc-text-muted)">
            <input type="checkbox" data-sc-change="lane-studio-same" ${sameAsScanner ? 'checked' : ''} />
            ตาม Scanner
          </label>
        ` : ''}
      </div>

      <div style="font-size:11px;color:var(--sc-text-muted)">
        เส้นทางปัจจุบัน: <strong style="color:var(--sc-text)">${esc(summary)}</strong>
      </div>

      ${sameAsScanner ? '' : `
        <div style="display:grid;grid-template-columns:1fr;gap:7px">
          <select class="sc-select" data-sc-change="lane-field" data-lane="${laneKey}" data-field="laneMode">
            <option value="profile" ${resolved.laneMode === 'profile' ? 'selected' : ''}>ST Connection Profile (แนะนำ)</option>
            <option value="custom" ${resolved.laneMode === 'custom' ? 'selected' : ''}>Custom OpenAI-Compatible API (URL + Key)</option>
            <option value="native" ${resolved.laneMode === 'native' ? 'selected' : ''}>Native ST Fallback (ใช้แชทหลัก)</option>
          </select>

          ${resolved.laneMode === 'profile' ? `
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              <select class="sc-select" style="flex:1;min-width:150px" data-sc-change="lane-field" data-lane="${laneKey}" data-field="profileId">
                ${profileOpts}
              </select>
              <button type="button" class="sc-btn sc-btn-primary" style="min-height:36px;padding:4px 10px;font-size:11px;white-space:nowrap" data-sc-action="lane-test" data-lane="${laneKey}" ${ui.testing ? 'disabled' : ''}>
                <i class="fa-solid fa-plug-circle-check"></i> ${ui.testing ? 'กำลังทดสอบ...' : 'ทดสอบโปรไฟล์'}
              </button>
            </div>
            ${profiles.length === 0 ? `<div class="sc-card-desc" style="font-size:10.5px">ยังไม่พบ Connection Profile ใน ST — หากไม่เลือกจะสลับไปใช้ Native ST อัตโนมัติ</div>` : ''}
          ` : ''}

          ${resolved.laneMode === 'custom' ? `
            <input class="sc-input" type="url" value="${esc(rawLane.apiUrl || '')}" placeholder="Base URL เช่น https://openrouter.ai/api/v1" data-sc-change="lane-field" data-lane="${laneKey}" data-field="apiUrl" />
            <div style="display:flex;gap:6px;align-items:center">
              <input class="sc-input" style="flex:1" type="${ui.showKey ? 'text' : 'password'}" value="${esc(rawLane.apiKey || '')}" placeholder="API Key (เก็บเฉพาะในเครื่อง)" data-sc-change="lane-field" data-lane="${laneKey}" data-field="apiKey" />
              <button type="button" class="sc-icon-btn" style="width:36px;height:36px;flex-shrink:0" data-sc-action="lane-toggle-key" data-lane="${laneKey}" title="${ui.showKey ? 'ซ่อน API Key' : 'แสดง API Key'}">
                <i class="fa-solid ${ui.showKey ? 'fa-eye-slash' : 'fa-eye'}" style="font-size:12px"></i>
              </button>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
              <button type="button" class="sc-btn" style="min-height:34px;padding:4px 10px;font-size:11px;white-space:nowrap" data-sc-action="lane-sync-models" data-lane="${laneKey}" ${ui.syncing ? 'disabled' : ''}>
                <i class="fa-solid fa-arrows-rotate"></i> ${ui.syncing ? 'กำลัง Sync...' : 'Sync Models'}
              </button>
              <button type="button" class="sc-btn sc-btn-primary" style="min-height:34px;padding:4px 10px;font-size:11px;white-space:nowrap" data-sc-action="lane-test" data-lane="${laneKey}" ${ui.testing ? 'disabled' : ''}>
                <i class="fa-solid fa-plug-circle-check"></i> ${ui.testing ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ'}
              </button>
            </div>
            ${syncedModels.length ? `
              <select class="sc-select" data-sc-change="lane-model-pick" data-lane="${laneKey}">
                ${syncedModelOpts}
              </select>
            ` : ''}
            <input class="sc-input" type="text" value="${esc(rawLane.model || '')}" placeholder="Model ID (พิมพ์เองได้ เช่น gemini-2.5-flash)" data-sc-change="lane-field" data-lane="${laneKey}" data-field="model" />
          ` : ''}

          ${resolved.laneMode === 'native' ? `
            <div style="display:flex;justify-content:flex-end">
              <button type="button" class="sc-btn sc-btn-primary" style="min-height:34px;padding:4px 10px;font-size:11px" data-sc-action="lane-test" data-lane="${laneKey}" ${ui.testing ? 'disabled' : ''}>
                <i class="fa-solid fa-plug-circle-check"></i> ${ui.testing ? 'กำลังทดสอบ...' : 'ทดสอบ Native ST'}
              </button>
            </div>
          ` : ''}

          ${renderLaneTestStatusHtml(lastTest)}

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <div>
              <div class="sc-card-desc" style="margin-bottom:2px;font-size:10.5px">Max Tokens (${laneKey})</div>
              <input class="sc-input" type="number" min="512" max="32768" step="256" value="${Number(rawLane.maxTokens) || resolved.maxTokens}" data-sc-change="lane-field" data-lane="${laneKey}" data-field="maxTokens" />
            </div>
            <div>
              <div class="sc-card-desc" style="margin-bottom:2px;font-size:10.5px">Temperature (0.0–1.5)</div>
              <input class="sc-input" type="number" min="0" max="1.5" step="0.05" value="${typeof rawLane.temperature === 'number' ? rawLane.temperature : resolved.temperature}" data-sc-change="lane-field" data-lane="${laneKey}" data-field="temperature" />
            </div>
          </div>
        </div>
      `}
    </div>
  `;
}

export function renderDualLanesCardHtml(settings, profiles = null) {
  const list = Array.isArray(profiles) ? profiles : listConnectionProfiles();
  const apiConfig = settings?.api || {};
  const overrides = apiConfig.laneOverrides && typeof apiConfig.laneOverrides === 'object' ? apiConfig.laneOverrides : {};
  const activeOverrideCount = Object.values(overrides).filter((v) => v === 'scanner' || v === 'studio' || v === 'native').length;

  const overrideRowsHtml = LANE_OVERRIDE_MODULES.map((m) => {
    const curVal = overrides[m.id] || '';
    const defLabel = m.defaultLane === 'scanner' ? 'Scanner' : 'Studio';
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--sc-border)">
        <div style="min-width:0;flex:1">
          <div style="font-size:11.5px;font-weight:700">${esc(m.label)}</div>
          <div style="font-size:10px;color:var(--sc-text-muted)">ค่าเริ่มต้น: ${defLabel}</div>
        </div>
        <select class="sc-select-compact" style="min-height:28px;font-size:10.5px;max-width:155px" data-sc-change="lane-override" data-mod="${esc(m.id)}">
          <option value="" ${!curVal ? 'selected' : ''}>ตามค่าเริ่มต้น (${defLabel})</option>
          <option value="scanner" ${curVal === 'scanner' ? 'selected' : ''}>ใช้ Scanner Lane</option>
          <option value="studio" ${curVal === 'studio' ? 'selected' : ''}>ใช้ Studio Lane</option>
          <option value="native" ${curVal === 'native' ? 'selected' : ''}>ใช้ Native ST</option>
        </select>
      </div>
    `;
  }).join('');

  return `
    <div class="sc-card">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <h3 class="sc-card-title">Dual SillyCore Lanes (แยกเลนสแกน &amp; เลนสร้างสรรค์)</h3>
        <span class="sc-mono" style="font-size:10.5px;color:var(--sc-accent)">v1.5.0</span>
      </div>
      <p class="sc-card-desc">ตั้งค่า Connection Profile (พร้อมปุ่มทดสอบ), Custom API (Sync Models + Ping) หรือ Native ST แยกอิสระระหว่างงานสแกนกับงานสร้างสรรค์</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${renderSingleLaneBlockHtml({ laneKey: 'scanner', apiConfig, profiles: list })}
        ${renderSingleLaneBlockHtml({ laneKey: 'studio', apiConfig, profiles: list })}
      </div>
      <details style="margin-top:6px;border:1px solid var(--sc-border);border-radius:11px;padding:8px 10px;background:var(--sc-surface-alt)">
        <summary style="font-size:11.5px;font-weight:700;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:6px">
          <span>เลือกเลนรายโมดูล (Per-Module Override)</span>
          <span class="sc-mono" style="font-size:10.5px;color:${activeOverrideCount ? 'var(--sc-accent)' : 'var(--sc-text-muted)'}">${activeOverrideCount ? `กำหนดเอง ${activeOverrideCount} โมดูล` : 'ใช้ค่าเริ่มต้นทั้งหมด'}</span>
        </summary>
        <div class="sc-card-desc" style="font-size:10.5px;margin:5px 0">อยากให้โมดูลไหนข้ามไปใช้เลนอื่น (เช่น ให้ World ใช้ Studio หรือให้ Reply ใช้ Scanner) ปรับแยกได้ที่นี่ทันที</div>
        <div style="display:flex;flex-direction:column">${overrideRowsHtml}</div>
      </details>
    </div>
  `;
}

export function renderAutoScanSchedulerCardHtml(settings, chatState, chatId = 'default') {
  const autoScan = ensureAutoScanConfig(settings?.autoScan);
  const msgCount = countValidChatMessages(getSTChatMessagesSafe());
  const cursors = chatState?.autoScanCursor || {};
  const busy = isAutoScanRunning(chatId);
  const scannerSummary = getLaneSummaryLabel(settings?.api || {}, 'scanner');

  const rowsHtml = AUTO_SCAN_TASKS.map((meta) => {
    const modEnabled = Boolean(settings?.modules?.[meta.moduleId]?.enabled);
    const t = autoScan.tasks[meta.id];
    const cd = computeNextScanCountdown(t, msgCount, cursors[meta.id] || 0);
    const statusText = t.lastMessage
      ? `${t.lastStatus === 'error' ? 'ผิดพลาด' : 'ล่าสุด'}: ${t.lastMessage}`
      : cd.due
        ? 'ครบกำหนดแล้ว (พร้อมสแกน)'
        : `เหลืออีก ${cd.remaining} ข้อความ`;

    const isLocal = meta.lane === 'local';
    return `
      <div style="border-top:1px solid var(--sc-border);padding-top:8px;display:flex;flex-direction:column;gap:6px;opacity:${modEnabled ? '1' : '0.55'}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div style="min-width:0;flex:1">
            <div style="font-size:12px;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span>${esc(meta.label)}</span>
              ${isLocal ? '<span class="sc-mono" style="font-size:9.5px;padding:1px 6px;border-radius:999px;background:rgba(52,211,153,0.14);color:#34d399;border:1px solid rgba(52,211,153,0.34)">0 API</span>' : ''}
            </div>
            <div class="sc-card-desc" style="font-size:10.5px">${modEnabled ? esc(statusText) : 'โมดูลนี้ปิดอยู่ — เปิดสวิตช์โมดูลก่อน'}</div>
          </div>
          <label class="sc-switch" aria-label="Auto-Scan ${esc(meta.shortLabel)}">
            <input type="checkbox" data-sc-change="autoscan-task-toggle" data-task="${meta.id}" ${t.enabled ? 'checked' : ''} ${!modEnabled || !autoScan.enabled ? 'disabled' : ''} />
            <span class="sc-switch-track"></span>
          </label>
        </div>
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          <select class="sc-select-compact" data-sc-change="autoscan-task-every" data-task="${meta.id}" ${!modEnabled ? 'disabled' : ''}>
            ${AUTO_SCAN_EVERY_OPTIONS.map((n) => `<option value="${n}" ${t.everyN === n ? 'selected' : ''}>ทุก ${n} ข้อความ</option>`).join('')}
          </select>
          <div style="flex:1;min-width:60px;height:5px;border-radius:999px;background:var(--sc-border);overflow:hidden">
            <div style="height:100%;width:${cd.progressPct}%;background:${cd.due ? '#34d399' : '#38bdf8'}"></div>
          </div>
          <span class="sc-mono" style="font-size:10px;color:var(--sc-text-muted)">${cd.elapsed}/${cd.everyN}</span>
          <button type="button" class="sc-btn" style="min-height:26px;padding:2px 8px;font-size:10.5px" data-sc-action="autoscan-run-one" data-task="${meta.id}" ${busy || !modEnabled ? 'disabled' : ''}>
            ${busy ? '...' : 'สแกนเลย'}
          </button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Unified Auto-Scan Scheduler</div>
          <div class="sc-row-sub">สแกนอัตโนมัติทีละคิวผ่าน Scanner Lane (${esc(scannerSummary)}) · ข้อความปัจจุบัน ${msgCount}</div>
        </div>
        <label class="sc-switch" aria-label="เปิดปิด Auto-Scan Scheduler">
          <input type="checkbox" data-sc-change="autoscan-master-toggle" ${autoScan.enabled ? 'checked' : ''} />
          <span class="sc-switch-track"></span>
        </label>
      </div>
      <div style="display:flex;gap:6px;align-items:center;justify-content:space-between">
        <span class="sc-card-desc" style="font-size:10.5px">ค่าเริ่มต้นปิดไว้ทุกงานเพื่อไม่เปลือง Token โดยไม่ตั้งใจ</span>
        <button type="button" class="sc-btn sc-btn-primary" style="min-height:28px;padding:3px 10px;font-size:11px;white-space:nowrap" data-sc-action="autoscan-run-due" ${busy ? 'disabled' : ''}>
          ${busy ? 'กำลังสแกน...' : 'รันคิวที่เปิดอยู่'}
        </button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${rowsHtml}
      </div>
    </div>
  `;
}

/**
 * Compact 1-row inline strip placed inside Relations, World Atlas & Timeline panes
 * so players can toggle Auto-Scan cadence or trigger manual scan right where they are.
 */
export function renderInlineAutoScanStripHtml({ taskId, settings, chatState, chatId = 'default' }) {
  const meta = AUTO_SCAN_TASKS.find((m) => m.id === taskId);
  if (!meta) return '';
  const autoScan = ensureAutoScanConfig(settings?.autoScan);
  const t = autoScan.tasks[taskId];
  const msgCount = countValidChatMessages(getSTChatMessagesSafe());
  const cursor = chatState?.autoScanCursor?.[taskId] || 0;
  const cd = computeNextScanCountdown(t, msgCount, cursor);
  const busy = isAutoScanRunning(chatId);
  const isLocal = meta.lane === 'local';
  const laneHint = isLocal ? 'ในเครื่อง (0 API)' : getLaneSummaryLabel(settings?.api || {}, 'scanner');
  const laneTag = isLocal ? '0 API' : 'Scanner';

  return `
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 9px;border-radius:10px;border:1px solid var(--sc-border);background:var(--sc-surface-alt);font-size:11px">
      <label style="display:inline-flex;align-items:center;gap:5px;font-weight:700;cursor:pointer;white-space:nowrap">
        <input type="checkbox" data-sc-change="autoscan-task-toggle" data-task="${taskId}" ${t.enabled ? 'checked' : ''} />
        <span>Auto</span>
      </label>
      <select class="sc-select-compact" style="min-height:24px;padding:1px 6px;font-size:10.5px" data-sc-change="autoscan-task-every" data-task="${taskId}">
        ${AUTO_SCAN_EVERY_OPTIONS.map((n) => `<option value="${n}" ${t.everyN === n ? 'selected' : ''}>ทุก ${n} แชท</option>`).join('')}
      </select>
      <span class="sc-mono" style="font-size:10px;color:${cd.due ? '#34d399' : 'var(--sc-text-muted)'};flex:1;min-width:90px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${isLocal ? 'สแกนฟรีในเครื่อง' : `Scanner: ${esc(laneHint)}`}">
        ${t.enabled ? (cd.due ? 'พร้อมสแกน' : `อีก ${cd.remaining} แชท`) : 'ปิด Auto'} · ${laneTag}
      </span>
      <button type="button" class="sc-btn" style="min-height:24px;padding:2px 8px;font-size:10.5px" data-sc-action="autoscan-run-one" data-task="${taskId}" ${busy ? 'disabled' : ''}>
        ${busy ? '...' : 'สแกนเลย'}
      </button>
    </div>
  `;
}

export async function handleLaneAndScanAction({ action, dataset, chatId, render }) {
  if (action === 'lane-toggle-key' && dataset.lane) {
    const lane = dataset.lane === 'studio' ? 'studio' : 'scanner';
    laneUiState[lane].showKey = !laneUiState[lane].showKey;
    render();
    return true;
  }

  if (action === 'lane-sync-models' && dataset.lane) {
    const lane = dataset.lane === 'studio' ? 'studio' : 'scanner';
    const settings = storage.getGlobalSettings();
    const resolved = resolveLaneConfig(settings.api || {}, lane);
    laneUiState[lane].syncing = true;
    render();
    try {
      const res = await fetchCustomApiModels({ apiUrl: resolved.apiUrl, apiKey: resolved.apiKey });
      const patch = {
        lastTest: {
          ok: res.ok,
          latencyMs: res.latencyMs,
          message: res.message,
          at: Date.now(),
        },
      };
      if (res.ok && res.models.length) {
        patch.syncedModels = res.models;
        if (!resolved.model) patch.model = res.models[0];
      }
      saveLanePatch(lane, patch);
    } finally {
      laneUiState[lane].syncing = false;
      render();
    }
    return true;
  }

  if (action === 'lane-test' && dataset.lane) {
    const lane = dataset.lane === 'studio' ? 'studio' : 'scanner';
    const settings = storage.getGlobalSettings();
    laneUiState[lane].testing = true;
    render();
    try {
      const res = await testLaneConnection({ apiConfig: settings.api || {}, lane });
      saveLanePatch(lane, {
        lastTest: {
          ok: res.ok,
          latencyMs: res.latencyMs,
          message: res.message,
          at: Date.now(),
        },
      });
    } finally {
      laneUiState[lane].testing = false;
      render();
    }
    return true;
  }

  if (action === 'autoscan-run-one' && dataset.task) {
    render();
    await runAutoScanQueue({
      chatId,
      chatMessages: getSTChatMessagesSafe(),
      taskIds: [dataset.task],
      force: true,
    });
    render();
    return true;
  }
  if (action === 'autoscan-run-due') {
    const settings = storage.getGlobalSettings();
    const autoScan = ensureAutoScanConfig(settings.autoScan);
    const enabledTasks = AUTO_SCAN_TASKS
      .filter((m) => settings.modules?.[m.moduleId]?.enabled && autoScan.tasks[m.id]?.enabled)
      .map((m) => m.id);
    render();
    await runAutoScanQueue({
      chatId,
      chatMessages: getSTChatMessagesSafe(),
      taskIds: enabledTasks.length ? enabledTasks : null,
      force: enabledTasks.length === 0,
    });
    render();
    return true;
  }
  return false;
}

export function handleLaneAndScanChange({ changeType, el, render }) {
  const settings = storage.getGlobalSettings();

  if (changeType === 'lane-studio-same') {
    saveLanePatch('studio', { sameAsScanner: Boolean(el.checked) });
    render();
    return true;
  }

  if (changeType === 'lane-override' && el.dataset.mod) {
    const api = settings.api || {};
    const laneOverrides = { ...(api.laneOverrides || {}) };
    const val = String(el.value || '').trim();
    if (val === 'scanner' || val === 'studio' || val === 'native') {
      laneOverrides[el.dataset.mod] = val;
    } else {
      delete laneOverrides[el.dataset.mod];
    }
    storage.saveGlobalSettings({ api: { ...api, laneOverrides } });
    render();
    return true;
  }

  if (changeType === 'lane-model-pick' && el.dataset.lane) {
    const lane = el.dataset.lane === 'studio' ? 'studio' : 'scanner';
    const picked = String(el.value || '').trim();
    if (picked) saveLanePatch(lane, { model: picked });
    render();
    return true;
  }

  if (changeType === 'lane-field' && el.dataset.lane && el.dataset.field) {
    const lane = el.dataset.lane === 'studio' ? 'studio' : 'scanner';
    const field = el.dataset.field;

    let val = el.value;
    if (field === 'maxTokens') val = Math.max(512, Math.min(32768, Number(val) || 2048));
    else if (field === 'temperature') val = Math.max(0, Math.min(1.5, Number(val) || 0.4));
    else val = String(val || '').trim();

    saveLanePatch(lane, { [field]: val });
    render();
    return true;
  }

  if (changeType === 'autoscan-master-toggle') {
    const autoScan = ensureAutoScanConfig(settings.autoScan);
    autoScan.enabled = Boolean(el.checked);
    storage.saveGlobalSettings({ autoScan });
    render();
    return true;
  }

  if (changeType === 'autoscan-task-toggle' && el.dataset.task) {
    updateAutoScanTask(el.dataset.task, { enabled: Boolean(el.checked) });
    render();
    return true;
  }

  if (changeType === 'autoscan-task-every' && el.dataset.task) {
    updateAutoScanTask(el.dataset.task, { everyN: Number(el.value) || 3 });
    render();
    return true;
  }

  return false;
}
