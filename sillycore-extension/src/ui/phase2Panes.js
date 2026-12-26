/**
 * SillyCore — Phase 2 UI Panes (Reply Studio, Director v2, Enhance v2, NPC Forge v2)
 * Modular renderers & action handlers plugged cleanly into SillyCorePanel.
 */

import { storage } from '../core/storage.js';
import { listWorldbooks } from '../core/lorebook.js';
import { eventBus } from '../core/eventBus.js';
import {
  REPLY_LENGTHS,
  extractReplyContext,
  buildReplyStudioPrompt,
  generateReplyOptions,
  insertReplyIntoSTInput,
} from '../modules/replyStudio.js';
import {
  DIRECTOR_MODES,
  DIRECTOR_POVS,
  generateDirectorSceneOptions,
  applyDirectorDirective,
  addBeatToQueue,
  removeBeatFromQueue,
} from '../modules/director.js';
import {
  SCENE_PRESETS,
  THINK_DEPTHS,
  buildEnhanceDirective,
  syncEnhanceInjection,
} from '../modules/enhance.js';
import {
  collectExistingNpcNames,
  generateNpcCandidates,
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
      subTab: 'compose', // 'compose' | 'context'
      perspective: 'first',
      lengthId: 'medium',
      quickGuide: '',
      personaNote: '',
      loading: false,
      error: '',
      options: [],
    },
    director: {
      subTab: 'direct', // 'direct' | 'queue'
      mode: 'twist',
      pov: 'user',
      customNote: '',
      loading: false,
      error: '',
      result: null,
      statusMsg: '',
    },
    npc: {
      subTab: 'forge', // 'forge' | 'promote'
      keyword: '',
      note: '',
      loading: false,
      error: '',
      candidates: [],
      statusMsg: '',
    },
  };
}

/* ──────────────────────── 1. REPLY STUDIO ──────────────────────── */
export function renderReplyStudioPane(settings, p2) {
  const st = settings.modules.replyStudio || { enabled: true };
  const rs = p2.reply;
  const ctx = extractReplyContext({ personaOverride: rs.personaNote });
  const promptPreview = buildReplyStudioPrompt({
    replyContext: ctx,
    perspective: rs.perspective,
    lengthId: rs.lengthId,
    quickGuide: rs.quickGuide,
    count: 4,
  });

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${rs.subTab === 'compose' ? 'is-active' : ''}" data-sc-action="p2-reply-tab" data-tab="compose">สร้างคำตอบ</button>
      <button type="button" class="sc-seg-btn ${rs.subTab === 'context' ? 'is-active' : ''}" data-sc-action="p2-reply-tab" data-tab="context">ตรวจ Persona &amp; Context</button>
    </div>
  `;

  if (rs.subTab === 'context') {
    return `
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">Persona &amp; User Voice ที่ดึงได้จาก ST</h3>
        <div class="sc-card-desc">
          ผู้เล่น: <strong>${esc(ctx.userName)}</strong> · ตัวอย่างสำนวนที่ดึงได้: <strong class="sc-mono">${ctx.userVoiceSamples.length} ข้อความ</strong> ·
          ข้อความล่าสุดจาก ${esc(ctx.charName)}: <strong class="sc-mono">${ctx.latestAiMessage.length} ตัวอักษร (เต็ม 100%)</strong>
        </div>
        <pre class="sc-pre">${esc(promptPreview.userPrompt)}</pre>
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
    : '<p class="sc-card-desc">กดปุ่มสร้างคำตอบเพื่อร่าง 4 ทางเลือกที่คงนิสัย Persona และสำนวนการพิมพ์ของคุณ 100% โดยตอบรับข้อความล่าสุดแบบเต็มไม่ตัดทอน</p>';

  return `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Reply Studio (Persona-Locked)</div>
          <div class="sc-row-sub">อ้างอิงข้อความล่าสุดเต็ม 100% (${ctx.latestAiMessage.length} ตัวอักษร) + สำนวนของคุณ ${ctx.userVoiceSamples.length} ข้อความ</div>
        </div>
        ${renderSwitchHtml('replyStudio', st.enabled)}
      </div>
    </div>
    ${segBar}
    <div class="sc-card">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <select id="sc-rs-pov" class="sc-select" data-sc-change="p2-reply-pov">
          <option value="first" ${rs.perspective === 'first' ? 'selected' : ''}>มุมมองบุคคลที่ 1 (ฉัน/ผม)</option>
          <option value="third" ${rs.perspective === 'third' ? 'selected' : ''}>มุมมองบุคคลที่ 3</option>
        </select>
        <select id="sc-rs-len" class="sc-select" data-sc-change="p2-reply-len">
          ${Object.values(REPLY_LENGTHS)
            .map((l) => `<option value="${l.id}" ${rs.lengthId === l.id ? 'selected' : ''}>${esc(l.label)}</option>`)
            .join('')}
        </select>
      </div>
      <input id="sc-rs-guide" class="sc-input" value="${esc(rs.quickGuide)}" placeholder="ไกด์สั้นๆ (ไม่บังคับ) เช่น แกล้งไม่สนใจแล้วเดินไปชงกาแฟ..." />
      <button type="button" class="sc-btn sc-btn-primary" data-sc-action="p2-reply-generate" ${rs.loading ? 'disabled' : ''}>
        ${rs.loading ? 'กำลังร่างคำตอบตาม Persona...' : 'สร้าง 4 ตัวเลือกตามนิสัย Persona'}
      </button>
      ${rs.error ? `<div style="font-size:12px;color:var(--sc-danger)">${esc(rs.error)}</div>` : ''}
      ${optionsHtml}
    </div>
  `;
}

/* ──────────────────────── 2. DIRECTOR v2 ──────────────────────── */
export async function renderDirectorPane(settings, chatId, p2) {
  const st = settings.modules.director || { enabled: false };
  const dir = p2.director;
  const chatState = await storage.loadChatState(chatId);
  const beats = (chatState.directorBeats || []).filter((b) => b.status === 'queued');

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${dir.subTab === 'direct' ? 'is-active' : ''}" data-sc-action="p2-dir-tab" data-tab="direct">กำกับฉาก / Time Skip</button>
      <button type="button" class="sc-seg-btn ${dir.subTab === 'queue' ? 'is-active' : ''}" data-sc-action="p2-dir-tab" data-tab="queue">คิวเหตุการณ์ (${beats.length})</button>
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
      : '<p class="sc-card-desc">ยังไม่มีคิวเหตุการณ์ล่วงหน้า — ตั้งคิวไว้เพื่อให้เหตุการณ์แทรกทำงานอัตโนมัติในอีก N เทิร์น</p>';

    return `
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">วางคิวเหตุการณ์ล่วงหน้า (Beat Queue)</h3>
        <input id="sc-beat-title" class="sc-input" placeholder="ชื่อเหตุการณ์ เช่น คุณรินดาโทรมาแจ้งเรื่องสัญญา" />
        <textarea id="sc-beat-dir" class="sc-textarea" style="min-height:68px;font-family:inherit" placeholder="รายละเอียดเหตุการณ์ที่จะให้แทรกเข้ามา..."></textarea>
        <div style="display:flex;gap:8px;align-items:center">
          <input id="sc-beat-turns" class="sc-input" style="max-width:110px" type="number" min="1" max="20" value="2" />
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

  const optionsHtml = dir.result?.options?.length
    ? `
      <div class="sc-card-desc"><strong>สถานการณ์:</strong> ${esc(dir.result.situation || '')}</div>
      ${dir.result.options
        .map(
          (opt, idx) => `
        <div class="sc-option-box">
          <div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px">
            <strong>${esc(opt.label)}</strong>
            <span class="sc-mono" style="font-size:11px;color:var(--sc-accent)">${opt.isTimeSkip ? 'Time Skip Hook' : 'Immediate'}</span>
          </div>
          <div style="font-size:11.5px;color:var(--sc-text-muted)">${esc([opt.when, opt.where].filter(Boolean).join(' · '))}</div>
          <div style="font-size:12.5px;line-height:1.5">${esc(opt.directive)}</div>
          <button type="button" class="sc-btn sc-btn-primary" style="min-height:32px;font-size:11.5px" data-sc-action="p2-dir-apply" data-idx="${idx}">
            ${opt.isTimeSkip ? 'ฉีดคำสั่ง + อัปเดตปฏิทินกลาง' : 'ฉีดคำสั่งกำกับฉากนี้'}
          </button>
        </div>
      `
        )
        .join('')}
    `
    : '<p class="sc-card-desc">Director v2 จะดึงปมเรื่อง/คำสัญญาที่ค้างใน Timeline และสถานะฉากปัจจุบันมาคิดตัวเลือกให้เข้าล็อกกับเรื่องเดิม</p>';

  return `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Director v2 (Context-Aware)</div>
          <div class="sc-row-sub">ปมเรื่องค้าง: ${(chatState.timeline?.anchors || []).filter((a) => a.status !== 'resolved').length} · คิวล่วงหน้า: ${beats.length}</div>
        </div>
        ${renderSwitchHtml('director', st.enabled)}
      </div>
    </div>
    ${segBar}
    <div class="sc-card">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <select id="sc-dir-mode" class="sc-select" data-sc-change="p2-dir-mode">
          ${Object.values(DIRECTOR_MODES)
            .map((m) => `<option value="${m.id}" ${dir.mode === m.id ? 'selected' : ''}>${esc(m.label)}</option>`)
            .join('')}
        </select>
        <select id="sc-dir-pov" class="sc-select" data-sc-change="p2-dir-pov">
          ${Object.values(DIRECTOR_POVS)
            .map((p) => `<option value="${p.id}" ${dir.pov === p.id ? 'selected' : ''}>${esc(p.label)}</option>`)
            .join('')}
        </select>
      </div>
      <input id="sc-dir-note" class="sc-input" value="${esc(dir.customNote)}" placeholder="คำสั่งเสริมถึงผู้กำกับ (ไม่บังคับ)..." />
      <button type="button" class="sc-btn sc-btn-primary" data-sc-action="p2-dir-generate" ${dir.loading ? 'disabled' : ''}>
        ${dir.loading ? 'กำลังวิเคราะห์ปมและสร้างฉาก...' : 'สร้างตัวเลือกกำกับฉาก'}
      </button>
      ${dir.error ? `<div style="font-size:12px;color:var(--sc-danger)">${esc(dir.error)}</div>` : ''}
      ${dir.statusMsg ? `<div style="font-size:12px;color:var(--sc-ok)">${esc(dir.statusMsg)}</div>` : ''}
      ${optionsHtml}
    </div>
  `;
}

/* ──────────────────────── 3. ENHANCE v2 ──────────────────────── */
export function renderEnhancePane(settings) {
  const st = settings.modules.enhance || { enabled: false };
  const enh = settings.enhance || {};
  const built = buildEnhanceDirective(enh);

  const presetsHtml = SCENE_PRESETS.map(
    (p) => `
    <button type="button" class="sc-preset-item ${enh.presetId === p.id ? 'is-active' : ''}" data-sc-action="p2-enh-preset" data-preset="${esc(p.id)}">
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700">
        <span>${esc(p.label)}</span>
        ${enh.presetId === p.id ? '<span style="color:var(--sc-accent);font-size:11px">กำลังเลือก</span>' : ''}
      </div>
      <div style="font-size:11.5px;color:var(--sc-text-muted);margin-top:2px">${esc(p.summary)}</div>
    </button>
  `
  ).join('');

  return `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Enhance v2 (Scene Presets &amp; CoT Guard)</div>
          <div class="sc-row-sub">${st.enabled ? `กำลังฉีด (${built.tokens}t) · ${built.usedCoT ? 'โหมด <think>' : 'CoT Safety Guard ON'}` : 'ปิดการทำงาน (0 tokens)'}</div>
        </div>
        ${renderSwitchHtml('enhance', st.enabled)}
      </div>
    </div>

    <div class="sc-card">
      <h3 class="sc-card-title">เลือกโทนฉาก 1-Click (Scene Presets)</h3>
      <div style="display:flex;flex-direction:column;gap:8px">${presetsHtml}</div>
    </div>

    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">โมเดลหลักรองรับ &lt;think&gt; (CoT Reasoning)</div>
          <div class="sc-row-sub">ปิดไว้หากใช้โมเดลทั่วไป เพื่อป้องกันแท็ก &lt;think_guide&gt; หลุดออกหน้าแชท</div>
        </div>
        <label class="sc-switch">
          <input type="checkbox" data-sc-change="p2-enh-cot" ${enh.supportsCoT ? 'checked' : ''} />
          <span class="sc-switch-track"></span>
        </label>
      </div>
      ${enh.supportsCoT
        ? `<select class="sc-select" data-sc-change="p2-enh-depth">
            ${Object.values(THINK_DEPTHS)
              .map((d) => `<option value="${d.id}" ${enh.thinkDepth === d.id ? 'selected' : ''}>ความลึกการคิด: ${esc(d.label)}</option>`)
              .join('')}
          </select>`
        : ''}
      <input id="sc-enh-note" class="sc-input" value="${esc(enh.customNote || '')}" data-sc-change="p2-enh-note" placeholder="โน้ตกำกับเพิ่มเติมเฉพาะฉากนี้..." />
      <pre class="sc-pre">${esc(built.text)}</pre>
    </div>
  `;
}

/* ──────────────────────── 4. NPC FORGE v2 ──────────────────────── */
export async function renderNpcForgePane(settings, chatId, p2) {
  const st = settings.modules.npcForge || { enabled: false };
  const nf = p2.npc;
  const chatState = await storage.loadChatState(chatId);
  const existingNames = collectExistingNpcNames(chatState);
  const worldbooks = await listWorldbooks();
  const timelineNpcs = (chatState.timeline?.anchors || []).filter((a) => a.type === 'npc');

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${nf.subTab === 'forge' ? 'is-active' : ''}" data-sc-action="p2-npc-tab" data-tab="forge">สร้าง NPC ใหม่</button>
      <button type="button" class="sc-seg-btn ${nf.subTab === 'promote' ? 'is-active' : ''}" data-sc-action="p2-npc-tab" data-tab="promote">Quick-Promote (${timelineNpcs.length})</button>
    </div>
  `;

  if (nf.subTab === 'promote') {
    return `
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
          </div>
          <button type="button" class="sc-btn sc-btn-primary" style="min-height:32px;font-size:11.5px" data-sc-action="p2-npc-publish" data-idx="${idx}">
            ส่งเข้า Relations + World + Timeline${worldbooks.length ? ' + Lorebook' : ''} (1-Click)
          </button>
        </div>
      `
        )
        .join('')
    : '<p class="sc-card-desc">ระบบจะส่งรายชื่อตัวละครเดิมทั้งหมดกันชื่อซ้ำ และให้กดส่งเข้าหลายระบบพร้อมกันในปุ่มเดียว</p>';

  return `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">NPC Forge v2 (1-Click Publish)</div>
          <div class="sc-row-sub">ป้องกันชื่อซ้ำจาก ${existingNames.length} ตัวละครเดิม · Lorebooks: ${worldbooks.length}</div>
        </div>
        ${renderSwitchHtml('npcForge', st.enabled)}
      </div>
    </div>
    ${segBar}
    <div class="sc-card">
      <input id="sc-npc-kw" class="sc-input" value="${esc(nf.keyword)}" placeholder="บทบาท/คีย์เวิร์ด เช่น บาริสต้าฝึกหัด, ทนายของตระกูล..." />
      <input id="sc-npc-note" class="sc-input" value="${esc(nf.note)}" placeholder="เงื่อนไขเพิ่มเติม (ไม่บังคับ)..." />
      <button type="button" class="sc-btn sc-btn-primary" data-sc-action="p2-npc-generate" ${nf.loading ? 'disabled' : ''}>
        ${nf.loading ? 'กำลังออกแบบตัวละคร...' : 'สร้างตัวเลือก NPC ใหม่'}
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

  if (action === 'p2-reply-tab') {
    p2.reply.subTab = dataset.tab;
    render();
    return true;
  }
  if (action === 'p2-reply-generate') {
    const guideEl = dialog.querySelector('#sc-rs-guide');
    if (guideEl) p2.reply.quickGuide = guideEl.value;
    p2.reply.loading = true;
    p2.reply.error = '';
    render();
    try {
      const replyContext = extractReplyContext({ personaOverride: p2.reply.personaNote });
      p2.reply.options = await generateReplyOptions({
        apiConfig: settings.api,
        replyContext,
        perspective: p2.reply.perspective,
        lengthId: p2.reply.lengthId,
        quickGuide: p2.reply.quickGuide,
        count: 4,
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

  if (action === 'p2-dir-tab') {
    p2.director.subTab = dataset.tab;
    render();
    return true;
  }
  if (action === 'p2-dir-generate') {
    const noteEl = dialog.querySelector('#sc-dir-note');
    if (noteEl) p2.director.customNote = noteEl.value;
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
        mode: p2.director.mode,
        pov: p2.director.pov,
        customNote: p2.director.customNote,
      });
    } catch (err) {
      p2.director.error = err.message || 'สร้างตัวเลือกไม่สำเร็จ';
    } finally {
      p2.director.loading = false;
      render();
    }
    return true;
  }
  if (action === 'p2-dir-apply') {
    const opt = p2.director.result?.options?.[Number(dataset.idx)];
    if (opt) {
      await applyDirectorDirective({ chatId, option: opt, enabled: true });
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

  if (action === 'p2-enh-preset') {
    const nextEnh = { ...(settings.enhance || {}), presetId: dataset.preset };
    storage.saveGlobalSettings({ enhance: nextEnh });
    syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: nextEnh });
    render();
    return true;
  }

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
    p2.npc.loading = true;
    p2.npc.error = '';
    p2.npc.statusMsg = '';
    render();
    try {
      const chatState = await storage.loadChatState(chatId);
      p2.npc.candidates = await generateNpcCandidates({
        apiConfig: settings.api,
        keyword: p2.npc.keyword,
        userNote: p2.npc.note,
        chatState,
      });
    } catch (err) {
      p2.npc.error = err.message || 'สร้าง NPC ไม่สำเร็จ';
    } finally {
      p2.npc.loading = false;
      render();
    }
    return true;
  }
  if (action === 'p2-npc-publish') {
    const npc = p2.npc.candidates[Number(dataset.idx)];
    if (npc) {
      const worldbooks = await listWorldbooks();
      const res = await publishNpcToEcosystem({
        chatId,
        npc,
        targets: { relations: true, world: true, timeline: true, lorebook: worldbooks.length > 0 },
        lorebookName: worldbooks[0] || '',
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
  if (changeType === 'p2-reply-pov') {
    p2.reply.perspective = el.value;
    return true;
  }
  if (changeType === 'p2-reply-len') {
    p2.reply.lengthId = el.value;
    return true;
  }
  if (changeType === 'p2-dir-mode') {
    p2.director.mode = el.value;
    return true;
  }
  if (changeType === 'p2-dir-pov') {
    p2.director.pov = el.value;
    return true;
  }
  if (changeType === 'p2-enh-cot') {
    const nextEnh = { ...(settings.enhance || {}), supportsCoT: Boolean(el.checked) };
    storage.saveGlobalSettings({ enhance: nextEnh });
    syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: nextEnh });
    render();
    return true;
  }
  if (changeType === 'p2-enh-depth') {
    const nextEnh = { ...(settings.enhance || {}), thinkDepth: el.value };
    storage.saveGlobalSettings({ enhance: nextEnh });
    syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: nextEnh });
    render();
    return true;
  }
  if (changeType === 'p2-enh-note') {
    const nextEnh = { ...(settings.enhance || {}), customNote: el.value };
    storage.saveGlobalSettings({ enhance: nextEnh });
    syncEnhanceInjection({ enabled: Boolean(settings.modules.enhance?.enabled), enhanceConfig: nextEnh });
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
