/**
 * SillyCore — Phase 2.1 UI Panes (Full Legacy Parity + v2 Upgrades)
 * Segmented Sub-Tabs for compact mobile ergonomics — zero endless scrolling.
 */

import { storage } from '../core/storage.js';
import { listWorldbooks } from '../core/lorebook.js';
import { eventBus } from '../core/eventBus.js';
import {
  REPLY_TOKEN_PRESETS,
  REPLY_COUNT_OPTIONS,
  REPLY_SCAN_DEPTHS,
  extractReplyContext,
  buildReplyStudioPrompt,
  generateReplyOptions,
  insertReplyIntoSTInput,
} from '../modules/replyStudio.js';
import {
  DIRECTOR_MODES,
  DIRECTOR_LENGTHS,
  DIRECTOR_POVS,
  DIRECTOR_SCAN_DEPTHS,
  DIRECTOR_COUNT_OPTIONS,
  DIRECTOR_PACING_STAGES,
  getPacingStage,
  recommendNextPacing,
  computeDirectorMaxTokens,
  generateDirectorSceneOptions,
  insertDirectorCutToInput,
  applyDirectorDirective,
  addBeatToQueue,
  removeBeatFromQueue,
} from '../modules/director.js';
import { playSfx } from '../core/sfx.js';
import {
  SCENE_PRESETS,
  ENHANCE_FOCUS_TARGETS,
  THINK_DEPTHS,
  createDefaultEnhanceConfig,
  parseSillyTavernPresetJson,
  buildEnhanceDirective,
  syncEnhanceInjection,
} from '../modules/enhance.js';
import {
  NPC_COUNT_OPTIONS,
  NPC_SCAN_DEPTHS,
  collectExistingNpcNames,
  generateNpcCandidates,
  insertNpcSpawnToInput,
  publishNpcToEcosystem,
} from '../modules/npcForge.js';

function esc(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSwitchHtml(moduleId, checked) {
  return `
    <label class="sc-switch" aria-label="เปิดปิด ${esc(moduleId)}">
      <input type="checkbox" data-sc-change="module-toggle" data-module="${esc(moduleId)}" ${checked ? 'checked' : ''} />
      <span class="sc-switch-track"></span>
    </label>
  `;
}

export function createPhase2State() {
  return {
    reply: {
      subTab: 'compose', // 'compose' | 'config' | 'context'
      quickGuide: '',
      loading: false,
      error: '',
      options: [],
    },
    director: {
      subTab: 'direct', // 'direct' | 'config' | 'queue'
      loading: false,
      error: '',
      result: null,
      selectedCutIdx: 0,
      statusMsg: '',
    },
    enhance: {
      subTab: 'compose', // 'compose' | 'presets' | 'preview'
      statusMsg: '',
    },
    npc: {
      subTab: 'forge', // 'forge' | 'config' | 'promote'
      keyword: '',
      note: '',
      loading: false,
      error: '',
      candidates: [],
      statusMsg: '',
    },
  };
}

/* ──────────────────────── 1. REPLY STUDIO v2.1 ──────────────────────── */
export function renderReplyStudioPane(settings, p2) {
  const st = settings.modules.replyStudio || { enabled: true };
  const cfg = {
    count: 4,
    tokens: 150,
    perspective: 'first',
    customStyles: '',
    scanDepth: 6,
    voiceSamples: 5,
    ...(settings.replyStudio || {}),
  };
  const rs = p2.reply;
  const ctx = extractReplyContext({ scanDepth: cfg.scanDepth, voiceSampleCount: cfg.voiceSamples });
  const promptPreview = buildReplyStudioPrompt({
    replyContext: ctx,
    perspective: cfg.perspective,
    tokens: cfg.tokens,
    count: cfg.count,
    customStyles: cfg.customStyles,
    quickGuide: rs.quickGuide,
  });

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${rs.subTab === 'compose' ? 'is-active' : ''}" data-sc-action="p2-reply-tab" data-tab="compose">สร้างคำตอบ</button>
      <button type="button" class="sc-seg-btn ${rs.subTab === 'config' ? 'is-active' : ''}" data-sc-action="p2-reply-tab" data-tab="config">ตั้งค่า (${cfg.count} · ${cfg.scanDepth}แชท)</button>
      <button type="button" class="sc-seg-btn ${rs.subTab === 'context' ? 'is-active' : ''}" data-sc-action="p2-reply-tab" data-tab="context">ตรวจ 4-Zone</button>
    </div>
  `;

  const header = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Reply Studio (Wheel v2.1)</div>
          <div class="sc-row-sub">ข้อความล่าสุดเต็ม 100% (${ctx.latestAiMessage.length} ตัวอักษร) · อ่านย้อน ${cfg.scanDepth} แชท (Separate Lane)</div>
        </div>
        ${renderSwitchHtml('replyStudio', st.enabled)}
      </div>
    </div>
  `;

  if (rs.subTab === 'context') {
    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">4-Zone Persona-Locked Context</h3>
        <div class="sc-card-desc">
          ผู้เล่น: <strong>${esc(ctx.userName)}</strong> · ตัวอย่างสำนวน: <strong class="sc-mono">${ctx.userVoiceSamples.length}</strong> ·
          บริบทที่สแกน: <strong class="sc-mono">${ctx.scannedBgCount} แชท</strong> · ล่าสุดจาก ${esc(ctx.charName)}: <strong class="sc-mono">${ctx.latestAiMessage.length} ตัวอักษร (100%)</strong>
        </div>
        <pre class="sc-pre">${esc(promptPreview.userPrompt)}</pre>
      </div>
    `;
  }

  if (rs.subTab === 'config') {
    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">ตั้งค่าการสร้างและระยะสแกนแชท (Separate Lane)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">จำนวนตัวเลือก</div>
            <select class="sc-select" data-sc-change="p2-rs-count">
              ${REPLY_COUNT_OPTIONS.map((n) => `<option value="${n}" ${Number(cfg.count) === n ? 'selected' : ''}>${n} ตัวเลือก</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">ความยาวต่อตัวเลือก</div>
            <select class="sc-select" data-sc-change="p2-rs-tokens">
              ${REPLY_TOKEN_PRESETS.map((p) => `<option value="${p.tokens}" ${Number(cfg.tokens) === p.tokens ? 'selected' : ''}>${esc(p.label)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">มุมมอง</div>
            <select class="sc-select" data-sc-change="p2-rs-pov">
              <option value="first" ${cfg.perspective === 'first' ? 'selected' : ''}>บุคคลที่หนึ่ง (ฉัน/ผม)</option>
              <option value="third" ${cfg.perspective === 'third' ? 'selected' : ''}>บุคคลที่สาม</option>
            </select>
          </div>
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">อ่านแชทย้อนหลัง (แยกเลน)</div>
            <select class="sc-select" data-sc-change="p2-rs-depth">
              ${REPLY_SCAN_DEPTHS.map((n) => `<option value="${n}" ${Number(cfg.scanDepth) === n ? 'selected' : ''}>${n} ข้อความล่าสุด</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <div class="sc-card-desc" style="margin-bottom:4px">สไตล์ตัวเลือก (คั่นด้วยจุลภาค, เว้นว่างเพื่อใช้ทิศทางเจตนาอัตโนมัติ)</div>
          <input class="sc-input" data-sc-change="p2-rs-styles" value="${esc(cfg.customStyles)}" placeholder="เช่น สดใส, ใจเย็น, หยอกกลับ, จริงจัง" />
        </div>
      </div>
    `;
  }

  const optionsHtml = rs.options.length
    ? rs.options
        .map(
          (opt, idx) => `
        <div class="sc-option-box">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
            <strong style="font-size:12.5px;color:var(--sc-accent)">${esc(opt.intent)}</strong>
            <span style="font-size:11px;color:var(--sc-text-muted)">${esc(opt.label)}</span>
          </div>
          <div style="font-size:13px;line-height:1.55;white-space:pre-wrap">${esc(opt.text)}</div>
          <div style="display:flex;gap:8px;justify-content:flex-end">
            <button type="button" class="sc-btn" style="min-height:32px;padding:4px 10px;font-size:11.5px" data-sc-action="p2-reply-insert" data-idx="${idx}">ใส่ช่องพิมพ์</button>
            <button type="button" class="sc-btn sc-btn-primary" style="min-height:32px;padding:4px 10px;font-size:11.5px" data-sc-action="p2-reply-send" data-idx="${idx}">ส่งทันที</button>
          </div>
        </div>
      `
        )
        .join('')
    : '<p class="sc-card-desc">สร้างตัวเลือกตามนิสัย Persona และสำนวนการพิมพ์ของคุณ 100% พร้อมตอบรับข้อความล่าสุดแบบเต็มไม่ตัดทอน</p>';

  return `
    ${header}
    ${segBar}
    <div class="sc-card">
      <input id="sc-rs-guide" class="sc-input" value="${esc(rs.quickGuide)}" placeholder="ไกด์สั้นๆ (ไม่บังคับ) เช่น แกล้งไม่สนใจแล้วหยิบซองเอกสารมาเปิดอ่าน..." />
      <button type="button" class="sc-btn sc-btn-primary" data-sc-action="p2-reply-generate" ${rs.loading ? 'disabled' : ''}>
        ${rs.loading ? 'กำลังร่างคำตอบตาม Persona...' : `สร้าง ${cfg.count} ตัวเลือก (~${cfg.tokens}t · สแกน ${cfg.scanDepth} แชท)`}
      </button>
      ${rs.error ? `<div style="font-size:12px;color:var(--sc-danger)">${esc(rs.error)}</div>` : ''}
      ${optionsHtml}
    </div>
  `;
}

/* ──────────────────────── 2. DIRECTOR v2.1 ──────────────────────── */
export async function renderDirectorPane(settings, chatId, p2) {
  const st = settings.modules.director || { enabled: false };
  const cfg = {
    mode: 'inject',
    pov: 'user',
    timeskip: true,
    scanDepth: 15,
    count: 4,
    maxTokens: 4096,
    length: 'medium',
    lengthCustom: '',
    customText: '',
    includeTimelineHooks: true,
    pacing: 'rising',
    selectedHookIds: [],
    ...(settings.director || {}),
  };
  const dir = p2.director;
  const chatState = await storage.loadChatState(chatId);
  const beats = (chatState.directorBeats || []).filter((b) => b.status === 'queued');
  const historyList = chatState.directorHistory || [];
  const historyCount = historyList.length;
  const openAnchors = (chatState.timeline?.anchors || []).filter((a) => a && a.status !== 'resolved');
  const selectedHookSet = new Set(Array.isArray(cfg.selectedHookIds) ? cfg.selectedHookIds : []);
  const activePacing = getPacingStage(cfg.pacing);
  const pacingHint = recommendNextPacing(cfg.pacing, historyList);
  const effectiveTokens = computeDirectorMaxTokens({
    count: cfg.count,
    length: cfg.length,
    timeskip: cfg.timeskip,
    userMaxTokens: cfg.maxTokens,
  });

  const header = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Director v3 (ผู้กำกับฉาก · Pacing &amp; Hooks)</div>
          <div class="sc-row-sub">จังหวะ: <strong style="color:${activePacing.color}">${esc(activePacing.short)}</strong> · สแกน ${cfg.scanDepth} แชท · ปมเลือก ${selectedHookSet.size}/${openAnchors.length}</div>
        </div>
        ${renderSwitchHtml('director', st.enabled)}
      </div>
    </div>
  `;

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${dir.subTab === 'direct' ? 'is-active' : ''}" data-sc-action="p2-dir-tab" data-tab="direct">กำกับฉาก</button>
      <button type="button" class="sc-seg-btn ${dir.subTab === 'config' ? 'is-active' : ''}" data-sc-action="p2-dir-tab" data-tab="config">สแกน &amp; POV</button>
      <button type="button" class="sc-seg-btn ${dir.subTab === 'queue' ? 'is-active' : ''}" data-sc-action="p2-dir-tab" data-tab="queue">คิว (${beats.length})</button>
    </div>
  `;

  if (dir.subTab === 'queue') {
    const beatsHtml = beats.length
      ? beats
          .map(
            (b) => `
          <div class="sc-row">
            <div class="sc-row-info">
              <div class="sc-row-name">${esc(b.title)} <span class="sc-mono" style="font-size:11px;color:var(--sc-accent)">อีก ${b.turnsRemaining} เทิร์น</span></div>
              <div class="sc-row-sub">${esc(b.directive)}</div>
            </div>
            <button type="button" class="sc-btn" style="min-height:30px;padding:4px 8px;font-size:11px" data-sc-action="p2-dir-delbeat" data-id="${esc(b.id)}">ลบ</button>
          </div>
        `
          )
          .join('')
      : '<p class="sc-card-desc">ยังไม่มีคิวเหตุการณ์ล่วงหน้า — ตั้งคิวเพื่อให้เหตุการณ์แทรกทำงานอัตโนมัติในอีก N เทิร์น</p>';

    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">วางคิวเหตุการณ์ล่วงหน้า (Beat Queue)</h3>
        <input id="sc-beat-title" class="sc-input" placeholder="ชื่อเหตุการณ์ เช่น สายเรียกเข้าสำคัญเรื่องสัญญา" />
        <textarea id="sc-beat-dir" class="sc-textarea" style="min-height:68px;font-family:inherit" placeholder="รายละเอียดเหตุการณ์ที่จะให้แทรกเข้ามา..."></textarea>
        <div style="display:flex;gap:8px;align-items:center">
          <input id="sc-beat-turns" class="sc-input" style="max-width:96px" type="number" min="1" max="20" value="2" />
          <span class="sc-card-desc">เทิร์นข้างหน้า</span>
          <button type="button" class="sc-btn sc-btn-primary" style="margin-left:auto" data-sc-action="p2-dir-addbeat">+ เพิ่มเข้าคิว</button>
        </div>
      </div>
      <div class="sc-card">
        <h3 class="sc-card-title">คิวที่กำลังรอทำงาน (${beats.length})</h3>
        <div>${beatsHtml}</div>
      </div>
    `;
  }

  if (dir.subTab === 'config') {
    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">บริบทและตัวเลือกการสร้าง (Separate Lane)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">จำนวนข้อความที่อ่านย้อนหลัง</div>
            <select class="sc-select" data-sc-change="p2-dir-depth">
              ${DIRECTOR_SCAN_DEPTHS.map((n) => `<option value="${n}" ${Number(cfg.scanDepth) === n ? 'selected' : ''}>${n} ข้อความล่าสุด</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">จำนวนตัวเลือกที่สร้าง</div>
            <select class="sc-select" data-sc-change="p2-dir-count">
              ${DIRECTOR_COUNT_OPTIONS.map((n) => `<option value="${n}" ${Number(cfg.count) === n ? 'selected' : ''}>${n} ตัวเลือก</option>`).join('')}
            </select>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">ความยาวคำบรรยาย</div>
            <select class="sc-select" data-sc-change="p2-dir-length">
              ${Object.values(DIRECTOR_LENGTHS)
                .map((l) => `<option value="${l.id}" ${cfg.length === l.id ? 'selected' : ''}>${esc(l.label)}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">Max Tokens (Auto: ${effectiveTokens})</div>
            <input class="sc-input" type="number" min="512" max="32768" step="512" value="${Number(cfg.maxTokens) || 4096}" data-sc-change="p2-dir-maxtok" />
          </div>
        </div>
        ${cfg.length === 'custom'
          ? `<input class="sc-input" data-sc-change="p2-dir-lencustom" value="${esc(cfg.lengthCustom)}" placeholder="ระบุความยาวเอง เช่น ประมาณ 200 คำ, 4 ย่อหน้า..." />`
          : ''}
        <div class="sc-row" style="border:none;padding:4px 0 0">
          <div class="sc-row-info">
            <div class="sc-row-name">ดึงปมค้างจาก Timeline + สถานะฉาก World</div>
            <div class="sc-row-sub">เชื่อมโยงคำสัญญา/แผนการที่ยังไม่คลี่คลายเข้าสู่ตัวเลือก Director</div>
          </div>
          <label class="sc-switch">
            <input type="checkbox" data-sc-change="p2-dir-tlhooks" ${cfg.includeTimelineHooks !== false ? 'checked' : ''} />
            <span class="sc-switch-track"></span>
          </label>
        </div>
      </div>

      <div class="sc-card">
        <h3 class="sc-card-title">มุมมองการบรรยาย (POV)</h3>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
          ${Object.values(DIRECTOR_POVS)
            .map(
              (p) => `
            <button type="button" class="sc-preset-item ${cfg.pov === p.id ? 'is-active' : ''}" style="text-align:center;padding:8px 6px" data-sc-action="p2-dir-pov" data-pov="${p.id}">
              <div style="font-size:11.5px;font-weight:700">${esc(p.label)}</div>
            </button>
          `
            )
            .join('')}
        </div>
        <div class="sc-card-desc">${esc(DIRECTOR_POVS[cfg.pov]?.hint || '')}</div>
      </div>
    `;
  }

  const cuts = dir.result?.flatCuts || [];
  const cutsHtml = cuts.length
    ? `
      <div class="sc-card-desc"><strong>สถานการณ์ปัจจุบัน:</strong> ${esc(dir.result.situation || '')}</div>
      ${cuts
        .map(
          (opt, idx) => `
        <div class="sc-option-box">
          <div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px">
            <strong>${esc(opt.label)}</strong>
            <span class="sc-mono" style="font-size:10.5px;color:var(--sc-accent)">${esc(opt.category)} · ${esc(opt.skipType)}</span>
          </div>
          <div style="font-size:11.5px;color:var(--sc-text-muted)">${esc([opt.when, opt.where].filter(Boolean).join(' · '))}</div>
          <div style="font-size:12.5px;line-height:1.5">${esc(opt.directive)}</div>
          ${opt.timeskipNarration
            ? `<div style="padding:8px 10px;border-radius:9px;background:var(--sc-card);border:1px solid var(--sc-border);font-size:12px;color:var(--sc-text-muted)"><strong style="color:var(--sc-text)">Time Skip Narration:</strong> ${esc(opt.timeskipNarration)}</div>`
            : ''}
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="sc-btn" style="flex:1;min-height:32px;font-size:11.5px" data-sc-action="p2-dir-toinput" data-idx="${idx}">ใส่ในช่องส่ง</button>
            <button type="button" class="sc-btn sc-btn-primary" style="flex:1;min-height:32px;font-size:11.5px" data-sc-action="p2-dir-apply" data-idx="${idx}">
              ${opt.isTimeSkip ? 'ฉีดคำสั่ง + อัปเดตปฏิทิน' : 'ฉีดคำสั่งกำกับฉาก'}
            </button>
          </div>
        </div>
      `
        )
        .join('')}
    `
    : '<p class="sc-card-desc">เลือกโหมดด้านบนแล้วกดวิเคราะห์ ระบบจะสร้างตัวเลือกแยกตามเหตุการณ์พร้อมบรรยาย Time Skip และตัวเลือกส่งเข้าช่องแชทหรือฉีดคำสั่งตรง</p>';

  const pacingHeights = { calm: 10, rising: 18, tense: 26, climax: 34, cooldown: 16 };
  const pacingCard = `
    <div class="sc-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h3 class="sc-card-title" style="margin:0">จังหวะเรื่อง (Story Pacing / Tension Meter)</h3>
        <span class="sc-mono" style="font-size:11px;font-weight:700;color:${activePacing.color}">${esc(activePacing.label)}</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;align-items:end;margin-top:4px">
        ${DIRECTOR_PACING_STAGES.map((p) => {
          const isAct = cfg.pacing === p.id;
          return `
            <button type="button" class="sc-preset-item ${isAct ? 'is-active' : ''}" style="padding:7px 4px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:5px;border-color:${isAct ? p.color : 'var(--sc-border)'}" data-sc-action="p2-dir-pacing" data-pacing="${p.id}">
              <span style="display:block;width:100%;height:${pacingHeights[p.id]}px;border-radius:6px;background:${p.color};opacity:${isAct ? '0.95' : '0.32'}"></span>
              <span style="font-size:10.5px;font-weight:700;color:${isAct ? p.color : 'var(--sc-text-muted)'}">${esc(p.short)}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div class="sc-card-desc">${esc(activePacing.guide)}</div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:10px;background:var(--sc-input-bg);border:1px solid var(--sc-border);font-size:11px">
        <span style="color:var(--sc-text-muted)">แนะนำรอบนี้: <strong style="color:var(--sc-text)">${esc(getPacingStage(pacingHint.nextId).short)}</strong> — ${esc(pacingHint.reason)}</span>
        ${pacingHint.nextId !== cfg.pacing
          ? `<button type="button" class="sc-btn" style="min-height:26px;padding:2px 8px;font-size:10.5px;flex-shrink:0" data-sc-action="p2-dir-pacing" data-pacing="${pacingHint.nextId}">ใช้ระดับนี้</button>`
          : ''}
      </div>
    </div>
  `;

  const hookPickerCard = openAnchors.length
    ? `
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h3 class="sc-card-title" style="margin:0">เลือกปมเฉพาะที่อยากขยี้ (Targeted Hook Picker)</h3>
          ${selectedHookSet.size > 0
            ? `<button type="button" class="sc-btn" style="min-height:26px;padding:2px 8px;font-size:10.5px" data-sc-action="p2-dir-hooks-clear">ล้างที่เลือก (${selectedHookSet.size})</button>`
            : `<span class="sc-card-desc" style="margin:0">เลือกได้หลายปม</span>`}
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;max-height:150px;overflow-y:auto">
          ${openAnchors
            .slice(0, 10)
            .map((anc) => {
              const picked = selectedHookSet.has(anc.id);
              return `
                <button type="button" class="sc-preset-item ${picked ? 'is-active' : ''}" style="padding:7px 10px;text-align:left;display:flex;align-items:flex-start;gap:8px" data-sc-action="p2-dir-hook-toggle" data-id="${esc(anc.id)}">
                  <span style="font-size:12px;color:${picked ? 'var(--sc-accent)' : 'var(--sc-text-muted)'}">${picked ? '★' : '○'}</span>
                  <span style="font-size:11.5px;line-height:1.4;flex:1"><strong style="color:var(--sc-accent)">[${esc(anc.type || 'anchor')}]</strong> ${esc(anc.text)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `
    : '';

  return `
    ${header}
    ${segBar}
    ${pacingCard}
    ${hookPickerCard}
    <div class="sc-card">
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px">
        ${Object.values(DIRECTOR_MODES)
          .map(
            (m) => `
          <button type="button" class="sc-preset-item ${cfg.mode === m.id ? 'is-active' : ''}" style="padding:8px 10px" data-sc-action="p2-dir-mode" data-mode="${m.id}">
            <div style="font-size:12px;font-weight:700">${esc(m.label)}</div>
          </button>
        `
          )
          .join('')}
      </div>
      <div class="sc-card-desc">${esc(DIRECTOR_MODES[cfg.mode]?.desc || '')}</div>

      <textarea id="sc-dir-note" class="sc-textarea" style="min-height:60px;font-family:inherit" placeholder="${
        cfg.mode === 'custom'
          ? 'ระบุคำสั่งกำกับฉากเอง เช่น ตัดฉากไปตอนเช้าวันถัดไป หรือ ให้เพื่อนเก่าโผล่มาเคาะประตู...'
          : 'คำสั่งเสริมถึงผู้กำกับ (ไม่บังคับ)...'
      }">${esc(cfg.customText || '')}</textarea>

      <div class="sc-row" style="border:none;padding:2px 0">
        <div class="sc-row-info">
          <div class="sc-row-name">บรรยายสรุป Time Skip (แบบนิยาย)</div>
          <div class="sc-row-sub">เมื่อเปิด AI จะสร้าง timeskip_narration บรรยายช่วงเวลาที่ข้ามไป</div>
        </div>
        <label class="sc-switch">
          <input type="checkbox" data-sc-change="p2-dir-timeskip" ${cfg.timeskip ? 'checked' : ''} />
          <span class="sc-switch-track"></span>
        </label>
      </div>

      <div style="display:flex;gap:8px">
        <button type="button" class="sc-btn sc-btn-primary" style="flex:1" data-sc-action="p2-dir-generate" ${dir.loading ? 'disabled' : ''}>
          ${dir.loading ? 'กำลังวิเคราะห์ฉาก...' : `วิเคราะห์และสร้าง ${cfg.count} ตัวเลือก (${activePacing.short})`}
        </button>
        ${historyCount > 0
          ? `<button type="button" class="sc-btn" data-sc-action="p2-dir-history">ผลครั้งก่อน (${historyCount})</button>`
          : ''}
      </div>

      ${dir.error ? `<div style="font-size:12px;color:var(--sc-danger)">${esc(dir.error)}</div>` : ''}
      ${dir.statusMsg ? `<div style="font-size:12px;color:var(--sc-ok)">${esc(dir.statusMsg)}</div>` : ''}
      ${cutsHtml}
    </div>
  `;
}

/* ──────────────────────── 3. ENHANCE v2.1 ──────────────────────── */
export function renderEnhancePane(settings, p2) {
  const st = settings.modules.enhance || { enabled: false };
  const enh = { ...createDefaultEnhanceConfig(), ...(settings.enhance || {}) };
  const built = buildEnhanceDirective(enh);
  const subTab = p2.enhance.subTab || 'compose';
  const presetMods = Array.isArray(enh.presetModules) ? enh.presetModules : [];
  const activePresetMods = presetMods.filter((m) => m.enabled).length;

  const header = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Enhance v2.1 (Scene Presets · Focus · Preset JSON)</div>
          <div class="sc-row-sub">${
            st.enabled
              ? `กำลังฉีด (${built.tokens}t) · ${built.usedCoT ? '<think>' : 'CoT Guard ON'}${enh.autoClear ? ' · ล้างอัตโนมัติ 1 เทิร์น' : ''}`
              : 'ปิดการทำงาน (0 tokens)'
          }</div>
        </div>
        ${renderSwitchHtml('enhance', st.enabled)}
      </div>
    </div>
  `;

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${subTab === 'compose' ? 'is-active' : ''}" data-sc-action="p2-enh-tab" data-tab="compose">โทนฉาก &amp; Focus</button>
      <button type="button" class="sc-seg-btn ${subTab === 'presets' ? 'is-active' : ''}" data-sc-action="p2-enh-tab" data-tab="presets">Preset JSON (${activePresetMods})</button>
      <button type="button" class="sc-seg-btn ${subTab === 'preview' ? 'is-active' : ''}" data-sc-action="p2-enh-tab" data-tab="preview">พรีวิว (${built.tokens}t)</button>
    </div>
  `;

  if (subTab === 'presets') {
    const modsHtml = presetMods.length
      ? presetMods
          .map(
            (m, idx) => `
          <div class="sc-row">
            <div class="sc-row-info">
              <div class="sc-row-name">${esc(m.name)} <span class="sc-mono" style="font-size:10.5px;color:var(--sc-text-muted)">${m.tokens}t</span></div>
              <div class="sc-row-sub">${esc(m.content.slice(0, 90))}</div>
            </div>
            <label class="sc-switch">
              <input type="checkbox" data-sc-change="p2-enh-modtoggle" data-idx="${idx}" ${m.enabled ? 'checked' : ''} />
              <span class="sc-switch-track"></span>
            </label>
          </div>
        `
          )
          .join('')
      : '<p class="sc-card-desc">ยังไม่ได้อัปโหลด Preset JSON — อัปโหลดไฟล์ Preset ของ SillyTavern เพื่อเลือกเปิด-ปิดรายโมดูลแล้วฉีดเฉพาะตัวที่ต้องการ</p>';

    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">อัปโหลดไฟล์ SillyTavern Preset (.json)</h3>
        <input type="file" id="sc-enh-preset-file" accept=".json" data-sc-change="p2-enh-upload" class="sc-input" />
        ${enh.presetName ? `<div class="sc-card-desc">ไฟล์ปัจจุบัน: <strong>${esc(enh.presetName)}</strong> (${activePresetMods}/${presetMods.length} โมดูลเปิดอยู่)</div>` : ''}
        ${p2.enhance.statusMsg ? `<div style="font-size:12px;color:var(--sc-ok)">${esc(p2.enhance.statusMsg)}</div>` : ''}
        <div>${modsHtml}</div>
      </div>
    `;
  }

  if (subTab === 'preview') {
    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <h3 class="sc-card-title">ข้อความ Enhance ที่ฉีดเข้า ST จริง</h3>
          <span class="sc-mono" style="font-size:11.5px;color:var(--sc-accent)">${built.tokens} tokens</span>
        </div>
        <pre class="sc-pre">${esc(built.text || '(ยังไม่ได้เลือกโทนฉากหรือ Focus Targets)')}</pre>
      </div>
    `;
  }

  return `
    ${header}
    ${segBar}
    <div class="sc-card">
      <h3 class="sc-card-title">1. โทนฉาก 1-Click (Scene Mode Preset)</h3>
      <select class="sc-select" data-sc-change="p2-enh-preset-sel">
        ${SCENE_PRESETS.map((p) => `<option value="${p.id}" ${enh.presetId === p.id ? 'selected' : ''}>${esc(p.label)} — ${esc(p.summary)}</option>`).join('')}
      </select>

      <h3 class="sc-card-title" style="margin-top:4px">2. Focus Targets (เลือกได้หลายข้อเหมือนต้นฉบับ)</h3>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
        ${ENHANCE_FOCUS_TARGETS.map((t) => {
          const checked = (enh.focusTargets || []).includes(t.id);
          return `
            <label class="sc-preset-item ${checked ? 'is-active' : ''}" style="display:flex;align-items:center;gap:7px;padding:7px 9px;font-size:11.5px">
              <input type="checkbox" data-sc-change="p2-enh-focus" data-focus="${t.id}" ${checked ? 'checked' : ''} />
              <span>${esc(t.label)}</span>
            </label>
          `;
        }).join('')}
      </div>

      <div class="sc-row" style="border:none;padding:4px 0 0">
        <div class="sc-row-info">
          <div class="sc-row-name">โมเดลรองรับ &lt;think&gt; (CoT Reasoning)</div>
          <div class="sc-row-sub">ปิดเพื่อเปิด Safety Guard กันแท็ก &lt;think_guide&gt; หลุดหน้าแชท</div>
        </div>
        <label class="sc-switch">
          <input type="checkbox" data-sc-change="p2-enh-cot" ${enh.supportsCoT ? 'checked' : ''} />
          <span class="sc-switch-track"></span>
        </label>
      </div>

      ${enh.supportsCoT
        ? `<select class="sc-select" data-sc-change="p2-enh-depth">
            ${Object.values(THINK_DEPTHS)
              .map((d) => `<option value="${d.id}" ${enh.thinkDepth === d.id ? 'selected' : ''}>${esc(d.label)}</option>`)
              .join('')}
          </select>`
        : ''}

      <div class="sc-row" style="border:none;padding:2px 0">
        <div class="sc-row-info">
          <div class="sc-row-name">Auto-Clear หลัง 1 เทิร์น</div>
          <div class="sc-row-sub">ฉีดเฉพาะเทิร์นถัดไปแล้วล้างออกอัตโนมัติเมื่อ AI ตอบเสร็จ</div>
        </div>
        <label class="sc-switch">
          <input type="checkbox" data-sc-change="p2-enh-autoclear" ${enh.autoClear ? 'checked' : ''} />
          <span class="sc-switch-track"></span>
        </label>
      </div>

      <textarea class="sc-textarea" style="min-height:60px;font-family:inherit" data-sc-change="p2-enh-note" placeholder="Custom Directive เพิ่มเติมสำหรับฉากนี้...">${esc(enh.customNote || '')}</textarea>
    </div>
  `;
}

/* ──────────────────────── 4. NPC FORGE v2.1 ──────────────────────── */
export async function renderNpcForgePane(settings, chatId, p2) {
  const st = settings.modules.npcForge || { enabled: false };
  const cfg = {
    count: 2,
    scanDepth: 12,
    spawnStyle: 'ai',
    spawnText: '',
    loreTarget: '',
    ...(settings.npcForge || {}),
  };
  const nf = p2.npc;
  const chatState = await storage.loadChatState(chatId);
  const existingNames = collectExistingNpcNames(chatState);
  const worldbooks = await listWorldbooks();
  const timelineNpcs = (chatState.timeline?.anchors || []).filter((a) => a.type === 'npc');

  const header = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">NPC Forge v2.1 (1-Click Publish + Spawn)</div>
          <div class="sc-row-sub">สแกน ${cfg.scanDepth} แชท (แยกเลน) · กันซ้ำ ${existingNames.length} ชื่อ · Lorebooks: ${worldbooks.length}</div>
        </div>
        ${renderSwitchHtml('npcForge', st.enabled)}
      </div>
    </div>
  `;

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${nf.subTab === 'forge' ? 'is-active' : ''}" data-sc-action="p2-npc-tab" data-tab="forge">สร้าง NPC</button>
      <button type="button" class="sc-seg-btn ${nf.subTab === 'config' ? 'is-active' : ''}" data-sc-action="p2-npc-tab" data-tab="config">สแกน &amp; เปิดตัว</button>
      <button type="button" class="sc-seg-btn ${nf.subTab === 'promote' ? 'is-active' : ''}" data-sc-action="p2-npc-tab" data-tab="promote">Promote (${timelineNpcs.length})</button>
    </div>
  `;

  if (nf.subTab === 'config') {
    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">ตั้งค่าสแกนแชท การโผล่ตัว และ Lorebook</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">จำนวน NPC ที่สร้าง</div>
            <select class="sc-select" data-sc-change="p2-npc-count">
              ${NPC_COUNT_OPTIONS.map((n) => `<option value="${n}" ${Number(cfg.count) === n ? 'selected' : ''}>${n} ตัว</option>`).join('')}
            </select>
          </div>
          <div>
            <div class="sc-card-desc" style="margin-bottom:4px">อ่านแชทย้อนหลัง (แยกเลน)</div>
            <select class="sc-select" data-sc-change="p2-npc-depth">
              ${NPC_SCAN_DEPTHS.map((n) => `<option value="${n}" ${Number(cfg.scanDepth) === n ? 'selected' : ''}>${n} ข้อความล่าสุด</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <div class="sc-card-desc" style="margin-bottom:4px">วิธีโผล่มาในฉาก</div>
          <select class="sc-select" data-sc-change="p2-npc-spawn">
            <option value="ai" ${cfg.spawnStyle === 'ai' ? 'selected' : ''}>ให้ AI คิดฉากเปิดตัวให้เอง</option>
            <option value="custom" ${cfg.spawnStyle === 'custom' ? 'selected' : ''}>ระบุวิธีโผล่มาเอง</option>
          </select>
        </div>
        ${cfg.spawnStyle === 'custom'
          ? `<input class="sc-input" data-sc-change="p2-npc-spawntext" value="${esc(cfg.spawnText)}" placeholder="เช่น เดินเข้ามาจากด้านหลังพร้อมถือร่มเปียกฝน..." />`
          : ''}
        <div>
          <div class="sc-card-desc" style="margin-bottom:4px">บันทึกลง Native Lorebook</div>
          <select class="sc-select" data-sc-change="p2-npc-lore">
            <option value="" ${!cfg.loreTarget ? 'selected' : ''}>ไม่บันทึกลง Lorebook</option>
            ${worldbooks.map((b) => `<option value="${esc(b)}" ${cfg.loreTarget === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}
          </select>
        </div>
      </div>
    `;
  }

  if (nf.subTab === 'promote') {
    return `
      ${header}
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">ตัวประกอบที่พบใน Timeline (${timelineNpcs.length})</h3>
        ${timelineNpcs.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีตัวละครเสริมประเภท npc ใน Timeline</p>'
          : timelineNpcs
              .map(
                (anc) => `
            <div class="sc-row">
              <div class="sc-row-info">
                <div class="sc-row-name">${esc(anc.tags?.[0] || 'NPC')}</div>
                <div class="sc-row-sub">${esc(anc.text)}</div>
              </div>
              <button type="button" class="sc-btn sc-btn-primary" style="min-height:30px;padding:4px 10px;font-size:11.5px" data-sc-action="p2-npc-promote" data-text="${esc(anc.text)}">ขยายประวัติ</button>
            </div>
          `
              )
              .join('')}
      </div>
    `;
  }

  const candHtml = nf.candidates.length
    ? nf.candidates
        .map(
          (c, idx) => `
        <div class="sc-option-box">
          <div style="font-size:13.5px;font-weight:700;color:var(--sc-accent)">${esc(c.name)} <span style="font-weight:400;color:var(--sc-text-muted);font-size:12px">· ${esc(c.role)}</span></div>
          <div style="font-size:12px;line-height:1.5">
            <div><strong>บุคลิก:</strong> ${esc(c.personality)}</div>
            <div><strong>สไตล์คำพูด:</strong> ${esc(c.speechStyle)}</div>
            ${c.secret ? `<div><strong>ความลับ:</strong> ${esc(c.secret)}</div>` : ''}
            ${c.spawnIntro ? `<div><strong>ฉากเปิดตัว:</strong> ${esc(c.spawnIntro)}</div>` : ''}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="sc-btn" style="flex:1;min-height:32px;font-size:11.5px" data-sc-action="p2-npc-spawn-chat" data-idx="${idx}">ส่งฉากเปิดตัวเข้าแชท</button>
            <button type="button" class="sc-btn sc-btn-primary" style="flex:1;min-height:32px;font-size:11.5px" data-sc-action="p2-npc-publish" data-idx="${idx}">
              Publish เข้าทุกระบบ (1-Click)
            </button>
          </div>
        </div>
      `
        )
        .join('')
    : '<p class="sc-card-desc">อ่านบริบทจากแชท + Character Desc + Scenario + World KB พร้อมกันชื่อซ้ำ และเลือกส่งฉากเปิดตัวเข้าแชทหรือ Publish เข้า Relations/World/Timeline/Lorebook ได้ทันที</p>';

  return `
    ${header}
    ${segBar}
    <div class="sc-card">
      <input id="sc-npc-kw" class="sc-input" value="${esc(nf.keyword)}" placeholder="คีย์เวิร์ด (ไม่บังคับ) เช่น บาร์เทนเดอร์ร้านลับ, ทนายของตระกูล..." />
      <textarea id="sc-npc-note" class="sc-textarea" style="min-height:66px;font-family:inherit" placeholder="รายละเอียดสถานการณ์ (แนะนำให้ระบุแนวโลก/ความสัมพันธ์ที่ต้องการ)...">${esc(nf.note)}</textarea>
      <button type="button" class="sc-btn sc-btn-primary" data-sc-action="p2-npc-generate" ${nf.loading ? 'disabled' : ''}>
        ${nf.loading ? 'กำลังออกแบบตัวละคร...' : `สร้าง NPC ${cfg.count} ตัว (สแกน ${cfg.scanDepth} แชท)`}
      </button>
      ${nf.error ? `<div style="font-size:12px;color:var(--sc-danger)">${esc(nf.error)}</div>` : ''}
      ${nf.statusMsg ? `<div style="font-size:12px;color:var(--sc-ok)">${esc(nf.statusMsg)}</div>` : ''}
      ${candHtml}
    </div>
  `;
}

/* ──────────────────────── ACTION & CHANGE HANDLERS ──────────────────────── */
export async function handlePhase2Action({ action, dataset, dialog, p2, chatId, render }) {
  const settings = storage.getGlobalSettings();

  // Reply Studio actions
  if (action === 'p2-reply-tab') {
    p2.reply.subTab = dataset.tab;
    render();
    return true;
  }
  if (action === 'p2-reply-generate') {
    const guideEl = dialog.querySelector('#sc-rs-guide');
    if (guideEl) p2.reply.quickGuide = guideEl.value;
    const cfg = settings.replyStudio || {};
    p2.reply.loading = true;
    p2.reply.error = '';
    render();
    try {
      const replyContext = extractReplyContext({
        scanDepth: cfg.scanDepth || 6,
        voiceSampleCount: cfg.voiceSamples || 5,
      });
      p2.reply.options = await generateReplyOptions({
        apiConfig: settings.api,
        replyContext,
        perspective: cfg.perspective || 'first',
        tokens: cfg.tokens || 150,
        count: cfg.count || 4,
        customStyles: cfg.customStyles || '',
        quickGuide: p2.reply.quickGuide,
      });
    } catch (err) {
      p2.reply.error = err.message || 'สร้างคำตอบไม่สำเร็จ';
    } finally {
      p2.reply.loading = false;
      render();
    }
    return true;
  }
  if (action === 'p2-reply-insert' || action === 'p2-reply-send') {
    const opt = p2.reply.options[Number(dataset.idx)];
    if (opt?.text) {
      insertReplyIntoSTInput(opt.text, { autoSend: action === 'p2-reply-send' });
      dialog.close();
    }
    return true;
  }

  // Director actions
  if (action === 'p2-dir-tab') {
    p2.director.subTab = dataset.tab;
    render();
    return true;
  }
  if (action === 'p2-dir-mode') {
    storage.saveGlobalSettings({ director: { ...(settings.director || {}), mode: dataset.mode } });
    render();
    return true;
  }
  if (action === 'p2-dir-pov') {
    storage.saveGlobalSettings({ director: { ...(settings.director || {}), pov: dataset.pov } });
    render();
    return true;
  }
  if (action === 'p2-dir-pacing' && dataset.pacing) {
    storage.saveGlobalSettings({ director: { ...(settings.director || {}), pacing: dataset.pacing } });
    playSfx('toggle');
    render();
    return true;
  }
  if (action === 'p2-dir-hook-toggle' && dataset.id) {
    const prev = Array.isArray(settings.director?.selectedHookIds) ? settings.director.selectedHookIds : [];
    const next = prev.includes(dataset.id) ? prev.filter((x) => x !== dataset.id) : [...prev, dataset.id];
    storage.saveGlobalSettings({ director: { ...(settings.director || {}), selectedHookIds: next } });
    playSfx('toggle');
    render();
    return true;
  }
  if (action === 'p2-dir-hooks-clear') {
    storage.saveGlobalSettings({ director: { ...(settings.director || {}), selectedHookIds: [] } });
    render();
    return true;
  }
  if (action === 'p2-dir-history') {
    const chatState = await storage.loadChatState(chatId);
    if (chatState.directorHistory?.length) {
      p2.director.result = chatState.directorHistory[0];
      p2.director.statusMsg = 'โหลดผลลัพธ์ครั้งก่อนแล้ว';
      render();
    }
    return true;
  }
  if (action === 'p2-dir-generate') {
    const noteEl = dialog.querySelector('#sc-dir-note');
    const customText = noteEl ? noteEl.value : settings.director?.customText || '';
    const dCfg = { ...(settings.director || {}), customText };
    storage.saveGlobalSettings({ director: dCfg });
    p2.director.loading = true;
    p2.director.error = '';
    p2.director.statusMsg = '';
    render();
    try {
      const ctx = window.SillyTavern?.getContext?.();
      const chatState = await storage.loadChatState(chatId);
      p2.director.result = await generateDirectorSceneOptions({
        apiConfig: settings.api,
        chatMessages: ctx?.chat || [],
        chatState,
        chatId,
        mode: dCfg.mode || 'inject',
        pov: dCfg.pov || 'user',
        timeskip: dCfg.timeskip !== false,
        scanDepth: dCfg.scanDepth || 15,
        count: dCfg.count || 4,
        maxTokens: dCfg.maxTokens || 4096,
        length: dCfg.length || 'medium',
        lengthCustom: dCfg.lengthCustom || '',
        customNote: customText,
        includeTimelineHooks: dCfg.includeTimelineHooks !== false,
        pacing: dCfg.pacing || 'rising',
        selectedHookIds: Array.isArray(dCfg.selectedHookIds) ? dCfg.selectedHookIds : [],
        userName: ctx?.name1 || 'User',
        charName: ctx?.name2 || 'Character',
      });
      playSfx('success');
    } catch (err) {
      p2.director.error = err.message || 'วิเคราะห์ฉากไม่สำเร็จ';
    } finally {
      p2.director.loading = false;
      render();
    }
    return true;
  }
  if (action === 'p2-dir-toinput') {
    const opt = p2.director.result?.flatCuts?.[Number(dataset.idx)];
    if (opt) {
      insertDirectorCutToInput(opt, { includeTimeskip: settings.director?.timeskip !== false });
      playSfx('success');
      dialog.close();
    }
    return true;
  }
  if (action === 'p2-dir-apply') {
    const opt = p2.director.result?.flatCuts?.[Number(dataset.idx)];
    if (opt) {
      await applyDirectorDirective({
        chatId,
        option: opt,
        enabled: true,
        includeTimeskip: settings.director?.timeskip !== false,
      });
      playSfx('success');
      p2.director.statusMsg = opt.isTimeSkip
        ? `ฉีดคำสั่ง "${opt.label}" + อัปเดตปฏิทินกลางแล้ว`
        : `ฉีดคำสั่งกำกับฉาก "${opt.label}" เข้าเทิร์นถัดไปแล้ว`;
      render();
    }
    return true;
  }
  if (action === 'p2-dir-addbeat') {
    const title = dialog.querySelector('#sc-beat-title')?.value?.trim();
    const directive = dialog.querySelector('#sc-beat-dir')?.value?.trim();
    const delayTurns = Number(dialog.querySelector('#sc-beat-turns')?.value || 2);
    if (title && directive) {
      await addBeatToQueue(chatId, { title, directive, delayTurns });
      render();
    }
    return true;
  }
  if (action === 'p2-dir-delbeat') {
    await removeBeatFromQueue(chatId, dataset.id);
    render();
    return true;
  }

  // Enhance actions
  if (action === 'p2-enh-tab') {
    p2.enhance.subTab = dataset.tab;
    render();
    return true;
  }

  // NPC Forge actions
  if (action === 'p2-npc-tab') {
    p2.npc.subTab = dataset.tab;
    render();
    return true;
  }
  if (action === 'p2-npc-promote') {
    p2.npc.keyword = dataset.text || '';
    p2.npc.subTab = 'forge';
    render();
    return true;
  }
  if (action === 'p2-npc-generate') {
    p2.npc.keyword = dialog.querySelector('#sc-npc-kw')?.value || '';
    p2.npc.note = dialog.querySelector('#sc-npc-note')?.value || '';
    const nCfg = settings.npcForge || {};
    p2.npc.loading = true;
    p2.npc.error = '';
    p2.npc.statusMsg = '';
    render();
    try {
      const ctx = window.SillyTavern?.getContext?.();
      const chatState = await storage.loadChatState(chatId);
      p2.npc.candidates = await generateNpcCandidates({
        apiConfig: settings.api,
        keyword: p2.npc.keyword,
        userNote: p2.npc.note,
        chatMessages: ctx?.chat || [],
        chatState,
        count: nCfg.count || 2,
        scanDepth: nCfg.scanDepth || 12,
        spawnStyle: nCfg.spawnStyle || 'ai',
        spawnText: nCfg.spawnText || '',
      });
    } catch (err) {
      p2.npc.error = err.message || 'สร้าง NPC ไม่สำเร็จ';
    } finally {
      p2.npc.loading = false;
      render();
    }
    return true;
  }
  if (action === 'p2-npc-spawn-chat') {
    const npc = p2.npc.candidates[Number(dataset.idx)];
    if (npc) {
      insertNpcSpawnToInput(npc, { customSpawnText: settings.npcForge?.spawnText || '' });
      dialog.close();
    }
    return true;
  }
  if (action === 'p2-npc-publish') {
    const npc = p2.npc.candidates[Number(dataset.idx)];
    if (npc) {
      const loreTarget = settings.npcForge?.loreTarget || '';
      const res = await publishNpcToEcosystem({
        chatId,
        npc,
        targets: { relations: true, world: true, timeline: true, lorebook: Boolean(loreTarget) },
        lorebookName: loreTarget,
      });
      p2.npc.statusMsg = `ส่ง "${npc.name}" เข้า ${res.publishedTo.join(', ')} เรียบร้อย`;
      render();
    }
    return true;
  }

  return false;
}

export function handlePhase2Change({ changeType, el, p2, render }) {
  const settings = storage.getGlobalSettings();

  // Reply Studio settings
  const rsMap = {
    'p2-rs-count': () => ({ count: Number(el.value) || 4 }),
    'p2-rs-tokens': () => ({ tokens: Number(el.value) || 150 }),
    'p2-rs-pov': () => ({ perspective: el.value }),
    'p2-rs-depth': () => ({ scanDepth: Number(el.value) || 6 }),
    'p2-rs-styles': () => ({ customStyles: el.value }),
  };
  if (rsMap[changeType]) {
    storage.saveGlobalSettings({ replyStudio: { ...(settings.replyStudio || {}), ...rsMap[changeType]() } });
    render();
    return true;
  }

  // Director settings
  const dirMap = {
    'p2-dir-depth': () => ({ scanDepth: Number(el.value) || 15 }),
    'p2-dir-count': () => ({ count: Number(el.value) || 4 }),
    'p2-dir-length': () => ({ length: el.value }),
    'p2-dir-maxtok': () => ({ maxTokens: Math.max(512, Math.min(32768, Number(el.value) || 4096)) }),
    'p2-dir-lencustom': () => ({ lengthCustom: el.value }),
    'p2-dir-timeskip': () => ({ timeskip: Boolean(el.checked) }),
    'p2-dir-tlhooks': () => ({ includeTimelineHooks: Boolean(el.checked) }),
  };
  if (dirMap[changeType]) {
    storage.saveGlobalSettings({ director: { ...(settings.director || {}), ...dirMap[changeType]() } });
    render();
    return true;
  }

  // Enhance settings
  if (changeType === 'p2-enh-preset-sel') {
    const nextEnh = { ...createDefaultEnhanceConfig(), ...(settings.enhance || {}), presetId: el.value };
    storage.saveGlobalSettings({ enhance: nextEnh });
    syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: nextEnh });
    render();
    return true;
  }
  if (changeType === 'p2-enh-focus') {
    const cur = { ...createDefaultEnhanceConfig(), ...(settings.enhance || {}) };
    const set = new Set(cur.focusTargets || []);
    if (el.checked) set.add(el.dataset.focus);
    else set.delete(el.dataset.focus);
    const nextEnh = { ...cur, focusTargets: [...set] };
    storage.saveGlobalSettings({ enhance: nextEnh });
    syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: nextEnh });
    render();
    return true;
  }
  if (changeType === 'p2-enh-cot' || changeType === 'p2-enh-depth' || changeType === 'p2-enh-note' || changeType === 'p2-enh-autoclear') {
    const cur = { ...createDefaultEnhanceConfig(), ...(settings.enhance || {}) };
    if (changeType === 'p2-enh-cot') cur.supportsCoT = Boolean(el.checked);
    if (changeType === 'p2-enh-depth') cur.thinkDepth = el.value;
    if (changeType === 'p2-enh-note') cur.customNote = el.value;
    if (changeType === 'p2-enh-autoclear') cur.autoClear = Boolean(el.checked);
    storage.saveGlobalSettings({ enhance: cur });
    syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: cur });
    render();
    return true;
  }
  if (changeType === 'p2-enh-upload' && el.files?.[0]) {
    const file = el.files[0];
    file.text().then((raw) => {
      try {
        const parsed = parseSillyTavernPresetJson(JSON.parse(raw));
        const cur = {
          ...createDefaultEnhanceConfig(),
          ...(settings.enhance || {}),
          presetName: parsed.name,
          presetModules: parsed.modules,
        };
        storage.saveGlobalSettings({ enhance: cur });
        syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: cur });
        p2.enhance.statusMsg = `โหลด "${parsed.name}" สำเร็จ (${parsed.totalCount} โมดูล)`;
      } catch (err) {
        p2.enhance.statusMsg = err.message || 'อ่านไฟล์ Preset ไม่สำเร็จ';
      }
      render();
    });
    return true;
  }
  if (changeType === 'p2-enh-modtoggle') {
    const idx = Number(el.dataset.idx);
    const cur = { ...createDefaultEnhanceConfig(), ...(settings.enhance || {}) };
    const mods = [...(cur.presetModules || [])];
    if (mods[idx]) {
      mods[idx] = { ...mods[idx], enabled: Boolean(el.checked) };
      cur.presetModules = mods;
      storage.saveGlobalSettings({ enhance: cur });
      syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: cur });
      render();
    }
    return true;
  }

  // NPC Forge settings
  const npcMap = {
    'p2-npc-count': () => ({ count: Number(el.value) || 2 }),
    'p2-npc-depth': () => ({ scanDepth: Number(el.value) || 12 }),
    'p2-npc-spawn': () => ({ spawnStyle: el.value }),
    'p2-npc-spawntext': () => ({ spawnText: el.value }),
    'p2-npc-lore': () => ({ loreTarget: el.value }),
  };
  if (npcMap[changeType]) {
    storage.saveGlobalSettings({ npcForge: { ...(settings.npcForge || {}), ...npcMap[changeType]() } });
    render();
    return true;
  }

  if (changeType === 'quickbar-toggle') {
    storage.saveGlobalSettings({ showQuickBar: Boolean(el.checked) });
    eventBus.emit('module:toggled', { moduleId: 'quickBar', enabled: Boolean(el.checked) });
    render();
    return true;
  }
  return false;
}
