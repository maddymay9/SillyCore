/**
 * SillyCore — Phase 4.1 UI Panes (Timeline v3 Full UI)
 * Vertical Chronological Timeline + Local/AI Arc Rollup + Safe Rolling /hide & Undo +
 * Structured Memory Anchor Manager (Pin / Resolve / Importance / Zero-Cost Thai BM25 Search)
 */

import { storage } from '../core/storage.js';
import { EXECUTION_MODES } from '../core/modulesRegistry.js';
import { eventBus } from '../core/eventBus.js';
import { renderInlineAutoScanStripHtml } from './laneAndScanUi.js';
import { MEMORY_ANCHOR_TYPES, searchMemoryVault, tokenizeThaiAware } from '../core/memorySearch.js';
import {
  TIMELINE_SCAN_DEPTHS,
  ensureTimelineShape,
  createTurnDigest,
  createMemoryAnchor,
  createLocalArcRollup,
  deleteStoryArc,
  computeSafeHidePlan,
  executeSafeRollingHideST,
  undoHiddenRangeST,
  buildTimelineDirective,
  syncTimelineInjection,
  scanTimelineSeparateLane,
  rollupArcSeparateLane,
} from '../modules/timeline.js';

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

function getSTChatMessages() {
  const ctx = typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() : null;
  return Array.isArray(ctx?.chat) ? ctx.chat : [];
}

function getRecentChatText() {
  return getSTChatMessages()
    .filter((m) => m && !m.is_system && m.mes)
    .slice(-3)
    .map((m) => m.mes)
    .join('\n');
}

export function createPhase4State() {
  return {
    timeline: {
      subTab: 'chronicle', // 'chronicle' | 'anchors' | 'hide' | 'recall'
      query: '',
      filterType: 'all', // 'all' | anchorType | 'hidden' | 'open' | 'resolved'
      expandedArcIds: [],
      showAddAnchor: false,
      showAddTurn: false,
      loading: false,
      rollupLoading: false,
      statusMsg: '',
      error: '',
    },
  };
}

export async function renderTimelineFullPane(settings, chatId, p4) {
  const modSt = settings.modules.timeline || { enabled: true, mode: 'piggyback' };
  const chatState = await storage.loadChatState(chatId);
  const tl = ensureTimelineShape(chatState.timeline);
  const hiddenArchive = await storage.getHiddenArchive(chatId);
  const st = p4.timeline;
  const recentText = getRecentChatText();
  const tokenBudget = settings.memory?.recallTokenBudget || tl.config.tokenBudget || 520;
  const directive = buildTimelineDirective(tl, recentText, hiddenArchive, {
    tokenBudget,
    includeHidden: settings.memory?.includeHiddenArchive !== false,
  });

  const modeOpts = ['piggyback', 'lane', 'manual']
    .map((id) => `<option value="${id}" ${modSt.mode === id ? 'selected' : ''}>${esc(EXECUTION_MODES[id].label)}</option>`)
    .join('');

  const topHeader = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div style="display:flex;align-items:center;gap:11px;min-width:0;flex:1">
          <span class="sc-squircle"><i class="fa-solid fa-clock-rotate-left"></i></span>
          <div class="sc-row-info">
            <div class="sc-row-name">Timeline v3 · ไทม์ไลน์และความทรงจำ</div>
            <div class="sc-row-sub">${tl.arcs.length} บท · ${tl.turns.length} เหตุการณ์ · ${tl.anchors.length} หมุดจำ · ซ่อนแล้ว ${hiddenArchive.length}</div>
          </div>
        </div>
        ${renderSwitchHtml('timeline', modSt.enabled)}
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <select class="sc-select" style="flex:1" data-sc-change="module-mode" data-module="timeline" ${!modSt.enabled ? 'disabled' : ''}>${modeOpts}</select>
        <select class="sc-select-compact" data-sc-change="tl-scan-depth">
          ${TIMELINE_SCAN_DEPTHS.map((d) => `<option value="${d}" ${tl.config.scanDepth === d ? 'selected' : ''}>สแกน ${d} แชท</option>`).join('')}
        </select>
      </div>
      ${renderInlineAutoScanStripHtml({ taskId: 'timeline', settings, chatState, chatId })}
    </div>
  `;

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${st.subTab === 'chronicle' ? 'is-active' : ''}" data-sc-action="tl-subtab" data-subtab="chronicle">ไทม์ไลน์</button>
      <button type="button" class="sc-seg-btn ${st.subTab === 'anchors' ? 'is-active' : ''}" data-sc-action="tl-subtab" data-subtab="anchors">ความจำ (${tl.anchors.length})</button>
      <button type="button" class="sc-seg-btn ${st.subTab === 'hide' ? 'is-active' : ''}" data-sc-action="tl-subtab" data-subtab="hide">ซ่อน /hide</button>
      <button type="button" class="sc-seg-btn ${st.subTab === 'recall' ? 'is-active' : ''}" data-sc-action="tl-subtab" data-subtab="recall">Recall (${directive.tokens}t)</button>
    </div>
  `;

  const statusHtml = st.error
    ? `<div class="sc-card" style="border-color:var(--sc-danger);color:var(--sc-danger);font-size:12px">${esc(st.error)}</div>`
    : st.statusMsg
      ? `<div class="sc-card" style="border-color:var(--sc-ok);color:var(--sc-ok);font-size:12px">${esc(st.statusMsg)}</div>`
      : '';

  // ── TAB 1: VERTICAL CHRONOLOGICAL TIMELINE & ARC ROLLUP ──
  if (st.subTab === 'chronicle') {
    const unrolledTurns = tl.turns.filter((t) => !t.arcId);
    const clockLine = [chatState.storyClock?.date, chatState.storyClock?.time, chatState.storyClock?.location]
      .filter(Boolean)
      .join(' · ') || 'ยังไม่ระบุเวลาในเรื่อง';

    return `
      ${topHeader}${segBar}${statusHtml}
      <div class="sc-hero-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
          <div style="min-width:0;flex:1">
            <div style="font-size:11.5px;color:var(--sc-accent);font-weight:700">นาฬิกาเนื้อเรื่องกลาง (Story Clock)</div>
            <div style="font-size:15.5px;font-weight:800;margin-top:2px">${esc(clockLine)}</div>
            <div class="sc-card-desc" style="margin-top:2px">บทที่เปิดใช้งาน ${tl.arcs.filter((a) => a.active !== false).length}/${tl.arcs.length} · รอย่อบท ${unrolledTurns.length} เหตุการณ์</div>
          </div>
          <button type="button" class="sc-btn" style="min-height:34px;padding:4px 10px;font-size:12px" data-sc-action="tl-toggle-add-turn">+ จดเหตุการณ์</button>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="sc-btn sc-btn-primary" style="flex:1" data-sc-action="tl-scan-ai" ${st.loading ? 'disabled' : ''}>
            <i class="fa-solid fa-wand-magic-sparkles"></i> ${st.loading ? 'กำลังสรุป...' : `สแกนสรุปเทิร์นล่าสุด (${tl.config.scanDepth} แชท)`}
          </button>
        </div>

        ${st.showAddTurn ? `
          <div style="display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px solid var(--sc-border)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <input id="sc-tl-turn-date" class="sc-input" placeholder="วัน/เวลา เช่น วันที่ 2 · 20:30" value="${esc(chatState.storyClock?.time || '')}" />
              <input id="sc-tl-turn-loc" class="sc-input" placeholder="สถานที่" value="${esc(chatState.storyClock?.location || '')}" />
            </div>
            <textarea id="sc-tl-turn-summary" class="sc-textarea" style="min-height:64px;font-family:inherit" placeholder="สรุปเหตุการณ์ที่เกิดขึ้นในช่วงนี้..."></textarea>
            <button type="button" class="sc-btn sc-btn-primary" data-sc-action="tl-add-turn">บันทึกเหตุการณ์ลงไทม์ไลน์</button>
          </div>
        ` : ''}
      </div>

      ${unrolledTurns.length > 0 ? `
        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <div>
              <h3 class="sc-card-title">ย่อเหตุการณ์เป็น 1 บท (Arc Rollup)</h3>
              <div class="sc-card-desc">รวม ${unrolledTurns.length} เหตุการณ์ที่ยังไม่จัดบทให้กระชับ ประหยัด Token ไม่เสียปมเรื่อง</div>
            </div>
          </div>
          <input id="sc-tl-arc-title" class="sc-input" placeholder="ชื่อบท (เว้นว่างเพื่อให้ตั้งอัตโนมัติ) เช่น บทที่ ${tl.arcs.length + 1}: คืนฝนตกและคำสัญญา" />
          <div style="display:flex;gap:8px">
            <button type="button" class="sc-btn" style="flex:1" data-sc-action="tl-rollup-local">ย่อทันที (ฟรี 0 API)</button>
            <button type="button" class="sc-btn sc-btn-primary" style="flex:1" data-sc-action="tl-rollup-ai" ${st.rollupLoading ? 'disabled' : ''}>
              ${st.rollupLoading ? 'กำลังสังเคราะห์บท...' : 'ย่อด้วย AI'}
            </button>
          </div>
        </div>
      ` : ''}

      ${tl.arcs.length > 0 ? `
        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <h3 class="sc-card-title">บทสรุปเรื่องราว (Story Arcs · ${tl.arcs.length})</h3>
            <span class="sc-card-desc">เปิดเพื่อส่งเข้า Prompt</span>
          </div>
          ${tl.arcs
            .map((arc) => {
              const isExpanded = (st.expandedArcIds || []).includes(arc.id);
              const linkedTurns = tl.turns.filter((t) => t.arcId === arc.id);
              return `
                <div class="sc-tl-arc-card ${arc.active === false ? 'is-inactive' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                    <div style="min-width:0;flex:1">
                      <div style="font-size:13.5px;font-weight:800">${esc(arc.title)}</div>
                      <div style="font-size:11px;color:var(--sc-text-muted);margin-top:2px">${esc(arc.storySpan || 'บทสรุป')} · ${linkedTurns.length} เหตุการณ์</div>
                    </div>
                    <div style="display:flex;gap:5px;flex-shrink:0">
                      <button type="button" class="sc-btn ${arc.active !== false ? 'sc-btn-primary' : ''}" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="tl-arc-toggle" data-id="${esc(arc.id)}">${arc.active !== false ? 'ส่ง AI' : 'พักไว้'}</button>
                      <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="tl-arc-expand" data-id="${esc(arc.id)}" title="ดูเหตุการณ์ในบท"><i class="fa-solid ${isExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}" style="font-size:11px"></i></button>
                      <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="tl-arc-del" data-id="${esc(arc.id)}" title="คลายบทกลับเป็นเหตุการณ์ย่อย"><i class="fa-solid fa-rotate-left" style="font-size:11px"></i></button>
                    </div>
                  </div>
                  <div style="font-size:12.5px;line-height:1.55">${esc(arc.summary)}</div>
                  ${isExpanded && linkedTurns.length ? `
                    <div class="sc-tl-spine" style="margin-top:4px">
                      ${linkedTurns
                        .map(
                          (t) => `
                        <div class="sc-tl-node" style="padding:9px 11px">
                          <div style="font-size:11px;color:var(--sc-accent);font-weight:700">${esc(t.storyDate)}${t.location ? ` · ${esc(t.location)}` : ''}</div>
                          <div style="font-size:12px;line-height:1.5">${esc(t.summary)}</div>
                        </div>
                      `
                        )
                        .join('')}
                    </div>
                  ` : ''}
                </div>
              `;
            })
            .join('')}
        </div>
      ` : ''}

      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3 class="sc-card-title">เส้นเวลาเหตุการณ์ล่าสุด (${unrolledTurns.length})</h3>
          <span class="sc-card-desc">เรียงล่าสุดขึ้นก่อน</span>
        </div>
        ${unrolledTurns.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีเหตุการณ์ย่อย — กด "สแกนสรุปเทิร์นล่าสุด", จดเอง, หรือเปิด Piggyback เพื่อบันทึกอัตโนมัติทุกเทิร์น</p>'
          : `
            <div class="sc-tl-spine">
              ${unrolledTurns
                .map(
                  (t) => `
                <div class="sc-tl-node">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                    <div style="font-size:11.5px;font-weight:700;color:var(--sc-accent)">${esc(t.storyDate)}${t.location ? ` · ${esc(t.location)}` : ''}</div>
                    <button type="button" class="sc-icon-btn" style="width:28px;height:28px" data-sc-action="tl-del-turn" data-id="${esc(t.id)}" title="ลบ"><i class="fa-solid fa-trash" style="font-size:10px"></i></button>
                  </div>
                  <div style="font-size:12.5px;line-height:1.55">${esc(t.summary)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          `}
      </div>
    `;
  }

  // ── TAB 2: STRUCTURED ANCHORS & ZERO-COST THAI BM25 SEARCH ──
  if (st.subTab === 'anchors') {
    const allDocs = [
      ...tl.anchors,
      ...hiddenArchive.map((h) => ({ ...h, source: 'hidden_archive', type: 'milestone' })),
    ];
    let corpus = allDocs;
    if (st.filterType === 'hidden') corpus = allDocs.filter((d) => d.source === 'hidden_archive');
    else if (st.filterType === 'open') corpus = tl.anchors.filter((d) => d.status !== 'resolved');
    else if (st.filterType === 'resolved') corpus = tl.anchors.filter((d) => d.status === 'resolved');
    else if (st.filterType !== 'all') corpus = allDocs.filter((d) => d.type === st.filterType);

    const tokens = tokenizeThaiAware(st.query);
    const hits = searchMemoryVault(st.query, corpus, { topK: 15, includeResolved: true, includeHidden: true });

    const filters = [
      { id: 'all', label: 'ทั้งหมด' },
      { id: 'open', label: 'ยังไม่จบ' },
      { id: 'promise', label: 'คำสัญญา' },
      { id: 'plan', label: 'แผน/ธุรกิจ' },
      { id: 'directive', label: 'คำสั่งกำกับ' },
      { id: 'quote', label: 'คำพูดสำคัญ' },
      { id: 'hidden', label: `ที่ /hide (${hiddenArchive.length})` },
      { id: 'resolved', label: 'ปิดจ๊อบแล้ว' },
    ];

    return `
      ${topHeader}${segBar}${statusHtml}
      <div class="sc-card">
        <div style="display:flex;gap:8px;align-items:center">
          <input id="sc-tl-mem-search" class="sc-input" style="flex:1" type="search" value="${esc(st.query)}" placeholder="ค้นความจำภาษาไทยฟรี เช่น สัญญา, แผนการ, ชื่อคน..." />
          <button type="button" class="sc-btn sc-btn-primary" data-sc-action="tl-toggle-add-anc">+ จด</button>
        </div>

        ${st.showAddAnchor ? `
          <div style="display:flex;flex-direction:column;gap:8px;padding-top:8px;border-top:1px solid var(--sc-border)">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <select id="sc-tl-anc-type" class="sc-select">
                ${Object.values(MEMORY_ANCHOR_TYPES).map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`).join('')}
              </select>
              <select id="sc-tl-anc-imp" class="sc-select">
                <option value="3">★★★ สำคัญมาก (ปักหมุด)</option>
                <option value="2" selected>★★ สำคัญปานกลาง</option>
                <option value="1">★ บันทึกทั่วไป</option>
              </select>
            </div>
            <textarea id="sc-tl-anc-text" class="sc-textarea" style="min-height:68px;font-family:inherit" placeholder="จดคำสัญญา คำพูด แผนธุรกิจ หรือคำสั่งกำกับที่ห้ามลืม..."></textarea>
            <button type="button" class="sc-btn sc-btn-primary" data-sc-action="tl-add-anc">บันทึกเข้าคลังความจำ</button>
          </div>
        ` : ''}

        <div class="sc-filter-strip">
          ${filters
            .map(
              (f) =>
                `<button type="button" class="sc-filter-btn ${st.filterType === f.id ? 'is-active' : ''}" data-sc-action="tl-filter" data-filter="${esc(f.id)}">${esc(f.label)}</button>`
            )
            .join('')}
        </div>

        ${tokens.length ? `<div class="sc-card-desc">ตัดคำไทย (0 API): <span class="sc-mono">${esc(tokens.join(' · '))}</span></div>` : ''}

        <div id="sc-tl-anc-list">
          ${hits.length === 0
            ? '<p class="sc-card-desc">ไม่พบความทรงจำที่ตรงกับเงื่อนไข — ลองเปลี่ยนคำค้นหรือกด "+ จด"</p>'
            : hits
                .map(({ doc, score }) => {
                  const isHidden = doc.source === 'hidden_archive';
                  const typeLabel = isHidden ? 'Archive (/hide)' : MEMORY_ANCHOR_TYPES[doc.type]?.label || 'ความทรงจำ';
                  const stars = '★'.repeat(Math.max(1, Math.min(3, doc.importance || 1)));
                  return `
                    <div class="sc-item-card ${doc.pinned ? 'is-current' : ''}" style="${doc.status === 'resolved' ? 'opacity:.62' : ''}">
                      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11.5px">
                        <span style="font-weight:700">${esc(typeLabel)} · <span class="sc-mono" style="color:var(--sc-text-muted);font-weight:400">${esc(doc.storyDate || '')}</span></span>
                        <span class="sc-mono" style="color:var(--sc-accent)">${st.query.trim() ? `BM25 ${score.toFixed(2)}` : stars}</span>
                      </div>
                      <div style="font-size:12.5px;line-height:1.55;${doc.status === 'resolved' ? 'text-decoration:line-through' : ''}">${esc(doc.text)}</div>
                      ${!isHidden ? `
                        <div class="sc-actions-row">
                          <button type="button" class="sc-btn ${doc.pinned ? 'sc-btn-primary' : ''}" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="tl-anc-pin" data-id="${esc(doc.id)}">${doc.pinned ? 'ปักหมุดอยู่' : 'ปักหมุด'}</button>
                          <button type="button" class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="tl-anc-resolve" data-id="${esc(doc.id)}">${doc.status === 'resolved' ? 'เปิดใหม่' : 'ปิดจ๊อบแล้ว'}</button>
                          <button type="button" class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="tl-anc-imp" data-id="${esc(doc.id)}">${stars}</button>
                          <button type="button" class="sc-icon-btn" style="width:30px;height:30px;margin-left:auto" data-sc-action="tl-anc-del" data-id="${esc(doc.id)}"><i class="fa-solid fa-trash" style="font-size:10px"></i></button>
                        </div>
                      ` : ''}
                    </div>
                  `;
                })
                .join('')}
        </div>
      </div>
    `;
  }

  // ── TAB 3: SAFE ROLLING /HIDE + 1-CLICK UNDO ──
  if (st.subTab === 'hide') {
    const plan = computeSafeHidePlan(getSTChatMessages(), tl.config.keepRecentVisible);
    return `
      ${topHeader}${segBar}${statusHtml}
      <div class="sc-hero-card">
        <div>
          <div style="font-size:11.5px;color:var(--sc-accent);font-weight:700">Safe Rolling /hide · ประหยัด Token ไม่เสียความทรงจำ</div>
          <div style="font-size:15.5px;font-weight:800;margin-top:2px">
            แชทแสดงอยู่ <span class="sc-mono">${plan.visibleCount}</span> · ซ่อนแล้ว <span class="sc-mono">${plan.alreadyHiddenCount}</span> ข้อความ
          </div>
          <div class="sc-card-desc" style="margin-top:3px">
            ระบบจะสำรองข้อความต้นฉบับเข้า IndexedDB Hidden Archive ก่อนซ่อนเสมอ เพื่อให้ Thai BM25 Auto-Recall ค้นกลับมาอ้างอิงได้ตลอดเวลา
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;font-size:12.5px">
          <span>คงแชทล่าสุดไว้ให้ AI เห็น</span>
          <strong class="sc-mono" style="color:var(--sc-accent)">${tl.config.keepRecentVisible} ข้อความ</strong>
        </div>
        <input type="range" min="6" max="30" step="2" value="${tl.config.keepRecentVisible}" data-sc-change="tl-keep-visible" />

        <div style="padding:10px 12px;border-radius:12px;background:var(--sc-input-bg);border:1px solid var(--sc-border);font-size:12px">
          ${plan.hideCount > 0
            ? `พร้อมซ่อนอย่างปลอดภัย <strong>${plan.hideCount} ข้อความ</strong> (#${plan.fromIndex + 1}–#${plan.toIndex + 1}) · ประหยัด Context ประมาณ <strong class="sc-mono" style="color:var(--sc-ok)">~${plan.estimatedSavedTokens} tokens</strong>`
            : `ยังไม่ต้องซ่อน (แชทที่แสดงอยู่ ${plan.visibleCount} ข้อความ ยังไม่เกินเกณฑ์ ${tl.config.keepRecentVisible} ข้อความ)`}
        </div>

        <button type="button" class="sc-btn sc-btn-primary" data-sc-action="tl-safe-hide" ${plan.hideCount === 0 ? 'disabled' : ''}>
          <i class="fa-solid fa-eye-slash"></i> สำรองความจำ &amp; ซ่อนแชทเก่า (${plan.hideCount} ข้อความ)
        </button>
      </div>

      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3 class="sc-card-title">ประวัติชุดที่ซ่อนไว้ (กู้คืน Undo ได้ทันที)</h3>
          <span class="sc-mono" style="font-size:11.5px;color:var(--sc-text-muted)">${tl.hiddenRanges.length} ชุด</span>
        </div>
        ${tl.hiddenRanges.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีรายการซ่อนแชทในห้องนี้</p>'
          : tl.hiddenRanges
              .map(
                (r) => `
              <div class="sc-row">
                <div class="sc-row-info">
                  <div class="sc-row-name">ซ่อนแชท #${r.fromIndex + 1} – #${r.toIndex + 1} (${r.count} ข้อความ)</div>
                  <div class="sc-row-sub">ประหยัด ~${r.savedTokens || 0} tokens · สำรองในคลังค้นได้ 100%</div>
                </div>
                <button type="button" class="sc-btn" style="min-height:32px;padding:4px 10px;font-size:11.5px" data-sc-action="tl-undo-hide" data-id="${esc(r.id)}"><i class="fa-solid fa-rotate-left"></i> กู้คืน</button>
              </div>
            `
              )
              .join('')}
      </div>
    `;
  }

  // ── TAB 4: RECALL PROMPT & BUDGET ──
  return `
    ${topHeader}${segBar}${statusHtml}
    <div class="sc-card">
      <div style="display:flex;justify-content:space-between;font-size:12.5px">
        <span>งบ Token สูงสุด (Story Arcs + Auto-Recall)</span>
        <strong class="sc-mono" style="color:var(--sc-accent)">${directive.tokens} / ${tokenBudget}t</strong>
      </div>
      <input type="range" min="200" max="4000" step="80" value="${tokenBudget}" data-sc-change="tl-token-budget" />
      <label style="display:flex;align-items:center;gap:9px;font-size:12.5px;cursor:pointer">
        <input type="checkbox" data-sc-change="tl-include-arcs" ${tl.config.includeActiveArcs ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--sc-accent)" />
        <span>ส่งบทสรุป Story Arcs ที่เปิดใช้งานเข้า Prompt เสมอ</span>
      </label>
      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-top:4px">
        <span>Prompt ที่ฉีดเข้า ST จริงตอนนี้</span>
        <span class="sc-mono" style="color:var(--sc-accent)">${directive.activeArcCount} Arcs · ${directive.recalledCount} Recall</span>
      </div>
      <pre class="sc-pre">${esc(directive.text || 'ยังไม่มีความทรงจำที่จะฉีดในขณะนี้ (0 tokens)')}</pre>
    </div>
  `;
}

export async function handlePhase4Action({ action, dataset, dialog, p4, chatId, render }) {
  if (!action?.startsWith('tl-')) return false;
  const settings = storage.getGlobalSettings();
  const st = p4.timeline;

  if (action === 'tl-subtab' && dataset.subtab) {
    st.subTab = dataset.subtab;
    st.error = '';
    render();
    return true;
  }
  if (action === 'tl-filter' && dataset.filter) {
    st.filterType = dataset.filter;
    render();
    return true;
  }
  if (action === 'tl-toggle-add-anc') {
    st.showAddAnchor = !st.showAddAnchor;
    render();
    return true;
  }
  if (action === 'tl-toggle-add-turn') {
    st.showAddTurn = !st.showAddTurn;
    render();
    return true;
  }
  if (action === 'tl-add-turn') {
    const summary = dialog?.querySelector('#sc-tl-turn-summary')?.value?.trim();
    const storyDate = dialog?.querySelector('#sc-tl-turn-date')?.value?.trim() || 'บันทึกเอง';
    const location = dialog?.querySelector('#sc-tl-turn-loc')?.value?.trim() || '';
    if (!summary) return true;
    const chatState = await storage.loadChatState(chatId);
    const tl = ensureTimelineShape(chatState.timeline);
    tl.turns.unshift(createTurnDigest({ storyDate, location, summary }));
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    st.showAddTurn = false;
    st.statusMsg = 'เพิ่มเหตุการณ์ลงเส้นเวลาแล้ว';
    render();
    return true;
  }
  if (action === 'tl-del-turn' && dataset.id) {
    const chatState = await storage.loadChatState(chatId);
    const tl = ensureTimelineShape(chatState.timeline);
    tl.turns = tl.turns.filter((t) => t.id !== dataset.id);
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    render();
    return true;
  }
  if (action === 'tl-rollup-local') {
    const title = dialog?.querySelector('#sc-tl-arc-title')?.value?.trim() || '';
    const chatState = await storage.loadChatState(chatId);
    const res = createLocalArcRollup(chatState.timeline, { title });
    if (!res.arc) {
      st.error = 'ยังไม่มีเหตุการณ์ที่รอการย่อบท';
      render();
      return true;
    }
    chatState.timeline = res.timeline;
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    st.statusMsg = `ย่อ ${res.rolledCount} เหตุการณ์เป็น "${res.arc.title}" แล้ว (ฟรี 0 API)`;
    render();
    return true;
  }
  if (action === 'tl-rollup-ai') {
    const title = dialog?.querySelector('#sc-tl-arc-title')?.value?.trim() || '';
    st.rollupLoading = true;
    st.error = '';
    render();
    try {
      const res = await rollupArcSeparateLane({ apiConfig: settings.api, chatId, customTitle: title });
      await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
      st.statusMsg = `AI ย่อ ${res.rolledCount} เหตุการณ์เป็น "${res.arc?.title}" เรียบร้อยแล้ว`;
    } catch (err) {
      st.error = err?.message || 'ย่อบทด้วย AI ไม่สำเร็จ';
    } finally {
      st.rollupLoading = false;
      render();
    }
    return true;
  }
  if (action === 'tl-arc-toggle' && dataset.id) {
    const chatState = await storage.loadChatState(chatId);
    const tl = ensureTimelineShape(chatState.timeline);
    tl.arcs = tl.arcs.map((a) => (a.id === dataset.id ? { ...a, active: a.active === false } : a));
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    render();
    return true;
  }
  if (action === 'tl-arc-expand' && dataset.id) {
    const cur = st.expandedArcIds || [];
    st.expandedArcIds = cur.includes(dataset.id) ? cur.filter((x) => x !== dataset.id) : [...cur, dataset.id];
    render();
    return true;
  }
  if (action === 'tl-arc-del' && dataset.id) {
    const chatState = await storage.loadChatState(chatId);
    chatState.timeline = deleteStoryArc(chatState.timeline, dataset.id);
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    st.statusMsg = 'คลายบทกลับเป็นเหตุการณ์ย่อยเรียบร้อยแล้ว';
    render();
    return true;
  }
  if (action === 'tl-scan-ai') {
    st.loading = true;
    st.error = '';
    render();
    try {
      const chatState = await storage.loadChatState(chatId);
      const tl = ensureTimelineShape(chatState.timeline);
      const res = await scanTimelineSeparateLane({
        apiConfig: settings.api,
        chatId,
        chatMessages: getSTChatMessages(),
        scanDepth: tl.config.scanDepth,
      });
      await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
      st.statusMsg = `สรุปไทม์ไลน์สำเร็จ (+${res.addedTurn ? 1 : 0} เหตุการณ์ · +${res.addedAnchors} หมุดจำ)`;
    } catch (err) {
      st.error = err?.message || 'สแกนไทม์ไลน์ไม่สำเร็จ';
    } finally {
      st.loading = false;
      render();
    }
    return true;
  }
  if (action === 'tl-add-anc') {
    const text = dialog?.querySelector('#sc-tl-anc-text')?.value?.trim();
    const type = dialog?.querySelector('#sc-tl-anc-type')?.value || 'promise';
    const importance = Number(dialog?.querySelector('#sc-tl-anc-imp')?.value || 2);
    if (!text) return true;
    const chatState = await storage.loadChatState(chatId);
    const tl = ensureTimelineShape(chatState.timeline);
    tl.anchors.unshift(
      createMemoryAnchor({
        type,
        text,
        importance,
        storyDate: chatState.storyClock?.time || 'บันทึกเอง',
        pinned: importance >= 3,
      })
    );
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    st.showAddAnchor = false;
    st.statusMsg = 'บันทึกความทรงจำใหม่แล้ว';
    render();
    return true;
  }
  if ((action === 'tl-anc-pin' || action === 'tl-anc-resolve' || action === 'tl-anc-imp' || action === 'tl-anc-del') && dataset.id) {
    const chatState = await storage.loadChatState(chatId);
    const tl = ensureTimelineShape(chatState.timeline);
    if (action === 'tl-anc-del') {
      tl.anchors = tl.anchors.filter((a) => a.id !== dataset.id);
    } else {
      tl.anchors = tl.anchors.map((a) => {
        if (a.id !== dataset.id) return a;
        if (action === 'tl-anc-pin') return { ...a, pinned: !a.pinned };
        if (action === 'tl-anc-resolve') return { ...a, status: a.status === 'resolved' ? 'open' : 'resolved' };
        if (action === 'tl-anc-imp') return { ...a, importance: (Number(a.importance || 1) % 3) + 1 };
        return a;
      });
    }
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    render();
    return true;
  }
  if (action === 'tl-safe-hide') {
    const chatState = await storage.loadChatState(chatId);
    const tl = ensureTimelineShape(chatState.timeline);
    const res = await executeSafeRollingHideST({ chatId, keepRecentVisible: tl.config.keepRecentVisible });
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    st.statusMsg = res.hiddenCount
      ? `สำรองและซ่อนอย่างปลอดภัย ${res.hiddenCount} ข้อความ (ประหยัด ~${res.savedTokens} tokens · ค้นคืนได้ 100%)`
      : 'ยังไม่มีข้อความเก่าที่เกินเกณฑ์';
    render();
    return true;
  }
  if (action === 'tl-undo-hide' && dataset.id) {
    const res = await undoHiddenRangeST({ chatId, rangeId: dataset.id });
    st.statusMsg = `กู้คืนข้อความที่ซ่อนไว้ ${res.restoredCount} ข้อความกลับมาแสดงในแชทแล้ว`;
    render();
    return true;
  }

  return false;
}

export async function handlePhase4Change({ changeType, el, chatId, render }) {
  if (!changeType?.startsWith('tl-')) return false;
  const settings = storage.getGlobalSettings();
  const chatState = await storage.loadChatState(chatId);
  const tl = ensureTimelineShape(chatState.timeline);

  if (changeType === 'tl-scan-depth') {
    tl.config.scanDepth = Number(el.value) || 10;
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }
  if (changeType === 'tl-keep-visible') {
    tl.config.keepRecentVisible = Number(el.value) || 12;
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }
  if (changeType === 'tl-include-arcs') {
    tl.config.includeActiveArcs = Boolean(el.checked);
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    eventBus.emit('injection:updated', {});
    render();
    return true;
  }
  if (changeType === 'tl-token-budget') {
    const budget = Number(el.value) || 520;
    tl.config.tokenBudget = budget;
    chatState.timeline = tl;
    await storage.saveChatState(chatId, chatState);
    storage.saveGlobalSettings({ memory: { ...(settings.memory || {}), recallTokenBudget: budget } });
    await syncTimelineInjection(chatId, { enabled: Boolean(settings.modules.timeline?.enabled), recentText: getRecentChatText() });
    eventBus.emit('injection:updated', {});
    render();
    return true;
  }

  return false;
}
