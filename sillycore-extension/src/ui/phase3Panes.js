/**
 * SillyCore — Phase 3.5 UI Panes (Living World Atlas + Tactical Bag, Relations Mind & Milestones, Prose v2)
 * Mobile-first thumb-friendly ergonomics with Hero Anchor Cards, Squircles, and Segmented Sub-Tabs.
 */

import { storage } from '../core/storage.js';
import { EXECUTION_MODES } from '../core/modulesRegistry.js';
import { eventBus } from '../core/eventBus.js';
import { renderInlineAutoScanStripHtml } from './laneAndScanUi.js';
import {
  REL_AXES,
  REL_PRESETS,
  REL_MOODS,
  REL_LOVE_LANGUAGES,
  REL_SCAN_DEPTHS,
  STORY_CAST_MODES,
  ensureCastSetupShape,
  detectPrimaryCardCharacter,
  computeBondVisualMeta,
  getTierLabel,
  computeStageProgression,
  createActiveMood,
  createMilestone,
  nudgeActiveMoodIntensity,
  evaluateActiveStates,
  ensureRelationProfileShape,
  createRelationProfile,
  applyRelationDeltaWithGuard,
  REL_LINK_TYPES,
  REL_WEB_FILTERS,
  getLinkTypeMeta,
  upsertNpcLink,
  removeNpcLink,
  toggleNpcLinkPin,
  clampRelWebPos,
  computeRelationshipWebLayout,
  buildRelationshipWebSvgHtml,
  resolveActivePlayerLabel,
  analyzeNpcLinksSeparateLane,
  buildRelationsBehavioralDirective,
  syncRelationsInjection,
  analyzeRelationsSeparateLane,
  scanCastFromContextSeparateLane,
} from '../modules/relations.js';
import {
  WORLD_CATEGORIES,
  WORLD_SCAN_DEPTHS,
  ATLAS_INJECT_MODES,
  ensureWorldStateShape,
  createWorldInventoryItem,
  createWorldKbEntry,
  upsertWorldLocation,
  deduplicateWorldLocations,
  flattenLocationTree,
  filterVisibleLocationTree,
  buildVisualBlueprintSvgHtml,
  buildNpcTokenMeta,
  moveNpcToLocation,
  toggleNpcPlacementLock,
  getRoomDroppedItems,
  dropItemInRoom,
  pickUpRoomItem,
  inferLocalNpcPlacements,
  autoPlaceNpcsSeparateLane,
  wouldCreateLocationCycle,
  getLocationBreadcrumb,
  insertWorldActionToSTInput,
  travelToWorldLocation,
  consumeInventoryItem,
  filterWorldKbEntries,
  buildWorldStateDirective,
  syncWorldInjection,
  suggestConnectedLocationsSeparateLane,
  scanWorldSeparateLane,
} from '../modules/worldState.js';
import {
  PROSE_SCAN_DEPTHS,
  PROSE_REWRITE_STYLES,
  createDefaultProseConfig,
  scanLocalThaiProseHeat,
  buildProseDirective,
  syncProseInjection,
  splitParagraphs,
  rewriteParagraphSeparateLane,
  exportProseBanLibrary,
  parseProseBanLibrary,
} from '../modules/prose.js';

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
  const ctx = window.SillyTavern?.getContext?.();
  return Array.isArray(ctx?.chat) ? ctx.chat : [];
}

function getLatestAssistantMessage() {
  const chat = getSTChatMessages();
  for (let i = chat.length - 1; i >= 0; i--) {
    const m = chat[i];
    if (m && !m.is_user && !m.is_system && typeof m.mes === 'string' && m.mes.trim()) {
      return { index: i, msg: m };
    }
  }
  return null;
}

export function createPhase3State() {
  return {
    relations: {
      subTab: 'mind', // 'mind' | 'web' | 'milestones' | 'axes'
      selectedNpc: '',
      webFilter: 'all',
      webTypeFilter: '',
      webViewMode: 'status', // 'status' | 'feelings'
      webScanScope: 'recent', // 'recent' | 'first' | 'range' | 'all'
      webScanCount: 20,
      webScanStart: 1,
      webScanEnd: 30,
      selectedWebNodeId: '',
      selectedWebEdgeId: '',
      webLinkLoading: false,
      showCastSetup: false,
      castScanCandidates: [],
      castScanLoading: false,
      showAddNpc: false,
      showAddMood: false,
      showAddMilestone: false,
      loading: false,
      statusMsg: '',
      error: '',
    },
    world: {
      subTab: 'map', // 'map' | 'bag' | 'kb'
      mapViewMode: 'visual', // 'visual' | 'tree'
      collapsedLocIds: [],
      selectedMapNodeId: '',
      selectedTokenName: '',
      mapZoom: 1,
      autoPlaceLoading: false,
      bagOwner: 'all',
      editingContext: false,
      prefillParentId: '',
      suggestedRooms: [],
      kbQuery: '',
      kbCategory: 'all',
      loading: false,
      suggestLoading: false,
      statusMsg: '',
      error: '',
    },
    prose: {
      subTab: 'scan', // 'scan' | 'library' | 'rewrite'
      heatResult: null,
      rewriteStyle: 'natural',
      selectedParaIdx: 0,
      rewriteDiff: null,
      loading: false,
      statusMsg: '',
      error: '',
    },
  };
}

/* ──────────────────────── 1. RELATIONS v3.6 (VN / OTOME BOND FOLIO + CAST MODE SCANNER) ──────────────────────── */
function renderHeartCrestSvg(pct = 0, visualOrSupporting = false) {
  const safePct = Math.max(0, Math.min(100, Number(pct) || 0));
  const fillY = 24 - (safePct / 100) * 20;
  const uid = `sc_hg_${Math.random().toString(36).slice(2, 7)}`;
  const isObj = visualOrSupporting && typeof visualOrSupporting === 'object';
  const color = isObj ? visualOrSupporting.color || '#94a3b8' : visualOrSupporting ? '#fbbf24' : '#f472b6';
  const crest = isObj ? visualOrSupporting.crest || 'compass' : visualOrSupporting ? 'shield' : 'heart';

  if (crest === 'alert') {
    return `
      <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0">
        <path d="M12 3L2.8 19.5h18.4L12 3z" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M12 9.5v4.5M12 16.5v.2" stroke="${color}" stroke-width="1.9" stroke-linecap="round" />
      </svg>
    `;
  }
  if (crest === 'shield') {
    return `
      <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0">
        <path d="M12 2.5l7.5 3.1v5.8c0 4.8-3.2 8.7-7.5 10.1-4.3-1.4-7.5-5.3-7.5-10.1V5.6L12 2.5z" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" />
        <path d="M9.2 12l2 2 3.8-4" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    `;
  }
  if (crest === 'star') {
    return `
      <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0">
        <path d="M12 2.5l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.5l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 2.5z" fill="${color}" fill-opacity="0.18" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" />
      </svg>
    `;
  }
  if (crest === 'compass') {
    return `
      <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0">
        <circle cx="12" cy="12" r="8.6" fill="${color}" fill-opacity="0.12" stroke="${color}" stroke-width="1.5" />
        <polygon points="12,6.5 14.2,12 12,17.5 9.8,12" fill="${color}" fill-opacity="0.5" stroke="${color}" stroke-width="0.9" />
      </svg>
    `;
  }
  return `
    <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true" style="flex-shrink:0">
      <defs>
        <clipPath id="${uid}_c">
          <rect x="0" y="${fillY.toFixed(1)}" width="24" height="24" />
        </clipPath>
      </defs>
      <path d="M12 20.6l-1.35-1.23C5.4 14.62 2 11.53 2 7.75 2 4.66 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.41 5.5 5.5 0 3.78-3.4 6.87-8.65 11.63L12 20.6z" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-opacity="0.6" stroke-width="1.4" />
      <path d="M12 20.6l-1.35-1.23C5.4 14.62 2 11.53 2 7.75 2 4.66 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.41 5.5 5.5 0 3.78-3.4 6.87-8.65 11.63L12 20.6z" fill="${color}" clip-path="url(#${uid}_c)" />
    </svg>
  `;
}

export async function renderRelationsPane(settings, chatId, p3) {
  const modSt = settings.modules.relations || { enabled: true, mode: 'piggyback' };
  const relCfg = { maxDelta: 120, scanDepth: 6, ...(settings.relations || {}) };
  const chatState = await storage.loadChatState(chatId);
  const castSetup = ensureCastSetupShape(chatState.castSetup);
  const rawNpcs = chatState.relations?.npcs || {};
  const rawLinks = Array.isArray(chatState.relations?.links) ? chatState.relations.links : [];
  const names = Object.keys(rawNpcs);

  const rs = p3.relations;
  if (!rs.selectedNpc || !rawNpcs[rs.selectedNpc]) {
    rs.selectedNpc = names[0] || '';
  }
  const active = rs.selectedNpc ? ensureRelationProfileShape(rawNpcs[rs.selectedNpc], rs.selectedNpc) : null;
  const directive = buildRelationsBehavioralDirective(rawNpcs, rs.selectedNpc, rawLinks);
  const currentCastModeMeta = STORY_CAST_MODES.find((m) => m.id === castSetup.mode) || STORY_CAST_MODES[0];
  const cardChar = detectPrimaryCardCharacter();

  const modeOpts = ['piggyback', 'lane', 'manual']
    .map((id) => `<option value="${id}" ${modSt.mode === id ? 'selected' : ''}>${esc(EXECUTION_MODES[id].label)}</option>`)
    .join('');

  const showWizard = rs.showCastSetup || (!names.length && !castSetup.configured);

  const castWizardHtml = showWizard
    ? `
      <div class="sc-hero-card">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div>
            <div style="font-size:11.5px;color:#f472b6;font-weight:700">ตั้งค่าโหมดโลก &amp; สแกนตัวละคร (Cast Setup)</div>
            <div style="font-size:14.5px;font-weight:800;margin-top:2px">เลือกรูปแบบโลกก่อนเริ่มเก็บความสัมพันธ์</div>
          </div>
          ${names.length ? `<button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="rel-toggle-cast-setup"><i class="fa-solid fa-xmark" style="font-size:11px"></i></button>` : ''}
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px">
          ${STORY_CAST_MODES.map(
            (m) => `
            <button type="button" class="sc-cast-card ${castSetup.mode === m.id ? 'is-active' : ''}" data-sc-action="rel-set-cast-mode" data-mode="${m.id}">
              <div style="font-size:12px;font-weight:800">${esc(m.shortLabel)}</div>
              <div style="font-size:10.5px;color:var(--sc-text-muted);line-height:1.35">${esc(m.label)}</div>
            </button>
          `
          ).join('')}
        </div>
        <div class="sc-card-desc">${esc(currentCastModeMeta.desc)}</div>

        ${castSetup.mode === 'custom' ? `
          <input id="sc-cast-custom-rule" class="sc-input" value="${esc(castSetup.customRule)}" placeholder="กติกาคัดตัวละครเอง เช่น ติดตามเฉพาะหัวหน้ากิลด์และเพื่อนร่วมทีม..." />
        ` : ''}

        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${cardChar ? `
            <button type="button" class="sc-btn" style="flex:1" data-sc-action="rel-import-card-char">
              <i class="fa-solid fa-user-check"></i> ดึง "${esc(cardChar.name)}" ทันที (0 API)
            </button>
          ` : ''}
          <button type="button" class="sc-btn sc-btn-primary" style="flex:1" data-sc-action="rel-scan-cast-ai" ${rs.castScanLoading ? 'disabled' : ''}>
            <i class="fa-solid fa-wand-magic-sparkles"></i> ${rs.castScanLoading ? 'กำลังสแกนการ์ด & แชท...' : 'สแกนตัวละครจากการ์ด & แชท (AI)'}
          </button>
        </div>

        ${rs.castScanCandidates.length ? `
          <div style="display:flex;flex-direction:column;gap:7px;padding-top:8px;border-top:1px solid var(--sc-border)">
            <div style="font-size:12px;font-weight:700">พบตัวละคร ${rs.castScanCandidates.length} คน — เลือกและปรับบทบาทก่อนนำเข้า:</div>
            ${rs.castScanCandidates
              .map(
                (c, idx) => `
              <div class="sc-item-card" style="padding:10px 11px;opacity:${c.selected ? '1' : '0.52'}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer;min-width:0;flex:1">
                    <input type="checkbox" data-sc-action="rel-cast-toggle-cand" data-idx="${idx}" ${c.selected ? 'checked' : ''} style="width:16px;height:16px;accent-color:#f472b6" />
                    <div style="min-width:0">
                      <div style="font-size:13px;font-weight:700">${esc(c.name)}</div>
                      <div style="font-size:11px;color:var(--sc-text-muted)">${esc(c.intro || c.mood)}</div>
                    </div>
                  </label>
                  <button type="button" class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="rel-cast-role-cand" data-idx="${idx}">
                    ${c.role === 'supporting' ? 'ตัวละครสมทบ' : '♥ สายความรัก'}
                  </button>
                </div>
              </div>
            `
              )
              .join('')}
            <button type="button" class="sc-btn sc-btn-primary" data-sc-action="rel-cast-commit">
              <i class="fa-solid fa-heart-circle-plus"></i> ยืนยันนำเข้าที่เลือกเข้า Relations (ซิงก์ร่วมกับ Phone)
            </button>
          </div>
        ` : ''}
      </div>
    `
    : '';

  const topHeader = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div class="sc-row-info">
          <div class="sc-row-name">Relations · สายใยและหัวใจ</div>
          <div class="sc-row-sub">โหมด ${esc(currentCastModeMeta.shortLabel)} · ${names.length} ตัวละคร · ฉีด <span class="sc-mono">${directive.tokens}t</span></div>
        </div>
        ${renderSwitchHtml('relations', modSt.enabled)}
      </div>
      <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
        <select class="sc-select" style="flex:1;min-width:130px" data-sc-change="module-mode" data-module="relations" ${!modSt.enabled ? 'disabled' : ''}>${modeOpts}</select>
        <button type="button" class="sc-btn" style="min-height:38px;padding:5px 10px;font-size:12px" data-sc-action="rel-toggle-cast-setup"><i class="fa-solid fa-users-viewfinder"></i> โหมดโลก/สแกน</button>
        <button type="button" class="sc-btn" style="min-height:38px;padding:5px 10px;font-size:12px" data-sc-action="rel-toggle-add-npc">+ เพิ่มเอง</button>
      </div>
      ${names.length ? `
        <div class="sc-vn-ribbon">
          ${names
            .map((n) => {
              const p = ensureRelationProfileShape(rawNpcs[n], n);
              const initial = Array.from(p.name)[0] || '?';
              const isSupport = p.role === 'supporting';
              return `
                <button type="button" class="sc-vn-chip ${n === rs.selectedNpc ? 'is-active' : ''}" data-sc-action="rel-select" data-name="${esc(n)}">
                  <span class="sc-vn-chip-avatar ${isSupport ? 'is-support' : ''}">${esc(initial)}</span>
                  <span>${esc(n)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      ` : ''}
      ${rs.showAddNpc ? `
        <div style="display:flex;gap:6px;padding-top:4px">
          <input id="sc-rel-new-name" class="sc-input" style="flex:1" placeholder="ชื่อตัวละครที่ต้องการเพิ่ม..." />
          <select id="sc-rel-new-role" class="sc-select-compact">
            <option value="love_interest">สายความรัก</option>
            <option value="supporting">ตัวละครสมทบ</option>
          </select>
          <button type="button" class="sc-btn sc-btn-primary" data-sc-action="rel-add">เพิ่ม</button>
        </div>
      ` : ''}
    </div>
  `;

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${rs.subTab === 'mind' ? 'is-active' : ''}" data-sc-action="rel-subtab" data-subtab="mind"><i class="fa-solid fa-heart"></i> สายใย</button>
      <button type="button" class="sc-seg-btn ${rs.subTab === 'web' ? 'is-active' : ''}" data-sc-action="rel-subtab" data-subtab="web"><i class="fa-solid fa-diagram-project"></i> ใยสัมพันธ์</button>
      <button type="button" class="sc-seg-btn ${rs.subTab === 'milestones' ? 'is-active' : ''}" data-sc-action="rel-subtab" data-subtab="milestones"><i class="fa-solid fa-bookmark"></i> หมุด</button>
      <button type="button" class="sc-seg-btn ${rs.subTab === 'axes' ? 'is-active' : ''}" data-sc-action="rel-subtab" data-subtab="axes"><i class="fa-solid fa-sliders"></i> แกน</button>
    </div>
  `;

  const statusHtml = rs.error
    ? `<div class="sc-card" style="border-color:var(--sc-danger);color:var(--sc-danger);font-size:12px">${esc(rs.error)}</div>`
    : rs.statusMsg
      ? `<div class="sc-card" style="border-color:var(--sc-ok);color:var(--sc-ok);font-size:12px">${esc(rs.statusMsg)}</div>`
      : '';

  if (!active) {
    return `${topHeader}${statusHtml}${castWizardHtml}<div class="sc-card"><p class="sc-card-desc">เลือกโหมดโลกและกดสแกนตัวละครด้านบน หรือกด "+ เพิ่มเอง" เพื่อเริ่มบันทึกสายสัมพันธ์ในแชทนี้</p></div>`;
  }

  const stage = computeStageProgression(active);
  const activeStates = evaluateActiveStates(active.axes);
  const visual = computeBondVisualMeta(active);
  const initial = Array.from(active.name)[0] || '?';
  const whisperQuote = active.activeMoods[0]?.thought || active.lastThought || stage.current.desc;

  if (rs.subTab === 'mind') {
    const intPct = Math.round(((active.axes.intimacy + 2000) / 4000) * 100);
    const romPct = active.role === 'supporting' ? 0 : Math.round(((active.axes.romance + 2000) / 4000) * 100);
    const truPct = Math.round(((active.axes.trust + 2000) / 4000) * 100);

    const moodsHtml = active.activeMoods.length
      ? active.activeMoods
          .map(
            (m) => `
          <div class="sc-vn-mood-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
              <div style="min-width:0;flex:1">
                <div style="font-size:13.5px;font-weight:700">${esc(m.label)} <span class="sc-mono" style="font-size:12px;color:#f472b6">${m.intensity}%</span></div>
                <div style="font-size:11.5px;color:var(--sc-text-muted)">อารมณ์ค้างอยู่ · เหลือ ${m.turnsLeft} เทิร์น</div>
              </div>
              <div style="display:flex;align-items:center;gap:5px;flex-shrink:0">
                <button type="button" class="sc-qty-btn" style="padding:0 8px;font-size:11.5px" data-sc-action="rel-mood-nudge" data-id="${esc(m.id)}" data-delta="-10">-10</button>
                <button type="button" class="sc-qty-btn" style="padding:0 8px;font-size:11.5px" data-sc-action="rel-mood-nudge" data-id="${esc(m.id)}" data-delta="10">+10</button>
                <button type="button" class="sc-icon-btn" style="width:32px;height:32px" data-sc-action="rel-mood-del" data-id="${esc(m.id)}" aria-label="ลบอารมณ์"><i class="fa-solid fa-xmark" style="font-size:11px"></i></button>
              </div>
            </div>
            <div class="sc-vn-meter-bar"><div class="sc-vn-bar-romance" style="height:100%;width:${m.intensity}%"></div></div>
            ${m.thought ? `<div style="font-size:12px;color:var(--sc-text-muted);font-style:italic;line-height:1.5">&ldquo;${esc(m.thought)}&rdquo;</div>` : ''}
          </div>
        `
          )
          .join('')
      : '<p class="sc-card-desc">ยังไม่มีอารมณ์ชั่วคราวที่ค้างอยู่ — กด "+ เพิ่มอารมณ์" หรือให้ AI วิเคราะห์หลังจบเทิร์น</p>';

    const relAutoStrip = renderInlineAutoScanStripHtml({ taskId: 'relations', settings, chatState, chatId });
    return `
      ${topHeader}${castWizardHtml}${segBar}${relAutoStrip}${statusHtml}
      <div class="sc-vn-hero aura-${visual.aura}" style="--sc-bond-color:${visual.color}">
        <div style="display:flex;align-items:center;gap:12px">
          <div class="sc-vn-portrait ${visual.isSupporting ? 'is-support' : ''}">
            <div class="sc-vn-portrait-inner">${esc(initial)}</div>
          </div>
          <div style="min-width:0;flex:1">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-size:18px;font-weight:800;letter-spacing:-0.01em">${esc(active.name)}</span>
              <span style="font-size:10.5px;padding:2px 8px;border-radius:999px;background:color-mix(in srgb, ${visual.color} 18%, transparent);color:${visual.color};border:1px solid color-mix(in srgb, ${visual.color} 38%, transparent);font-weight:700">${esc(visual.stateTag)}</span>
              <span style="font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(148,163,184,0.14);color:var(--sc-text-muted);font-weight:600">${active.role === 'supporting' ? 'ตัวละครสมทบ' : visual.isRomanticActive ? '♥ สายความรัก' : 'จีบได้'}</span>
            </div>
            <div style="font-size:12.5px;font-weight:700;margin-top:2px;color:${visual.color}">${esc(stage.current.label)} <span style="font-weight:500;color:var(--sc-text-muted)">· ${esc(active.mood)}</span></div>
            <div style="font-size:11px;color:var(--sc-text-muted);margin-top:1px">${esc(visual.auraLabel)}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:center;gap:1px">
            ${renderHeartCrestSvg(visual.heartPct, visual)}
            <span class="sc-mono" style="font-size:11px;font-weight:800;color:${visual.color}">${visual.heartPct}%</span>
          </div>
        </div>

        <div class="sc-vn-whisper">
          <div style="font-size:10.5px;font-style:normal;font-weight:700;color:${visual.color};margin-bottom:2px">เสียงในใจของ${esc(active.name)} (ฝั่งตัวละคร → คุณ)</div>
          &ldquo;${esc(whisperQuote)}&rdquo;
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px">
            <span style="color:var(--sc-text-muted)">ความคืบหน้าสายสัมพันธ์</span>
            <span style="font-weight:700">${stage.next ? `ก้าวสู่: ${esc(stage.next.label)}` : 'ผูกพันระดับสูงสุด'}</span>
          </div>
          <div class="sc-progress-track"><div class="sc-progress-fill" style="width:${stage.progressPct}%;background:${visual.color}"></div></div>
        </div>

        <div class="sc-vn-meter-grid">
          <div class="sc-vn-meter">
            <div style="display:flex;justify-content:space-between;font-size:11px"><span style="color:var(--sc-text-muted)">สนิทสนม</span><strong class="sc-mono">${active.axes.intimacy}</strong></div>
            <div class="sc-vn-meter-bar"><div class="sc-vn-bar-intimacy" style="height:100%;width:${intPct}%"></div></div>
          </div>
          <div class="sc-vn-meter">
            <div style="display:flex;justify-content:space-between;font-size:11px"><span style="color:var(--sc-text-muted)">โรแมนติก</span><strong class="sc-mono">${active.role === 'supporting' ? 'ล็อค' : active.axes.romance}</strong></div>
            <div class="sc-vn-meter-bar"><div class="sc-vn-bar-romance" style="height:100%;width:${romPct}%"></div></div>
          </div>
          <div class="sc-vn-meter">
            <div style="display:flex;justify-content:space-between;font-size:11px"><span style="color:var(--sc-text-muted)">ไว้ใจ</span><strong class="sc-mono">${active.axes.trust}</strong></div>
            <div class="sc-vn-meter-bar"><div class="sc-vn-bar-trust" style="height:100%;width:${truPct}%"></div></div>
          </div>
        </div>

        <div class="sc-behavior-box">
          <strong style="color:${visual.color}">บุคลิกและท่าทีต่อคุณตอนนี้:</strong> ${esc(stage.current.behavior)}
        </div>

        <button type="button" class="sc-btn sc-btn-primary" data-sc-action="rel-analyze-ai" ${rs.loading ? 'disabled' : ''}>
          <i class="fa-solid fa-sparkles"></i> ${rs.loading ? 'กำลังอ่านความรู้สึก...' : `วิเคราะห์ความสัมพันธ์ล่าสุด (${relCfg.scanDepth} แชท)`}
        </button>
      </div>

      ${activeStates.length ? `
        <div class="sc-card">
          <h3 class="sc-card-title">เคมีพิเศษที่กำลังทำงาน</h3>
          ${activeStates.map((s) => `<div class="sc-vn-keepsake"><strong style="font-size:12.5px">${esc(s.label)}</strong><div style="font-size:12px;color:var(--sc-text-muted)">${esc(s.directive)}</div></div>`).join('')}
        </div>
      ` : ''}

      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h3 class="sc-card-title">คลื่นอารมณ์ที่ค้างอยู่ (${active.activeMoods.length})</h3>
          <button type="button" class="sc-btn" style="min-height:32px;padding:4px 10px;font-size:12px" data-sc-action="rel-toggle-add-mood">+ เพิ่มอารมณ์</button>
        </div>
        ${rs.showAddMood ? `
          <div class="sc-item-card">
            <input id="sc-rel-mood-label" class="sc-input" placeholder="เช่น ใจเต้นไม่เป็นจังหวะ / เขินอายแต่ฟอร์มจัด" />
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <input id="sc-rel-mood-int" class="sc-input" type="number" min="10" max="100" value="70" placeholder="ความเข้มข้น (%)" />
              <input id="sc-rel-mood-turns" class="sc-input" type="number" min="1" max="10" value="3" placeholder="อยู่กี่เทิร์น" />
            </div>
            <input id="sc-rel-mood-thought" class="sc-input" placeholder="เสียงในใจสั้นๆ (ไม่บังคับ)..." />
            <button type="button" class="sc-btn sc-btn-primary" data-sc-action="rel-mood-add">บันทึกอารมณ์ชั่วคราว</button>
          </div>
        ` : ''}
        ${moodsHtml}
      </div>
    `;
  }

  if (rs.subTab === 'web') {
    const rawPositions = chatState.relations?.webPositions && typeof chatState.relations.webPositions === 'object'
      ? chatState.relations.webPositions
      : {};
    const viewMode = rs.webViewMode === 'feelings' ? 'feelings' : 'status';
    const scanScope = ['recent', 'first', 'range', 'all'].includes(rs.webScanScope) ? rs.webScanScope : 'recent';
    const playerLabel = resolveActivePlayerLabel();
    const webLayout = computeRelationshipWebLayout(rawNpcs, rawLinks, {
      filter: rs.webFilter || 'all',
      typeFilter: rs.webTypeFilter || '',
      viewMode,
      customPositions: rawPositions,
      playerLabel,
    });
    const selEdge = rs.selectedWebEdgeId ? webLayout.edges.find((e) => e.id === rs.selectedWebEdgeId) : null;
    const selNode = rs.selectedWebNodeId ? webLayout.nodes.find((n) => n.id === rs.selectedWebNodeId) : null;
    const selNpcLink = selEdge?.kind === 'npc' && selEdge.linkId
      ? rawLinks.find((l) => l.id === selEdge.linkId) || null
      : null;

    const filterChips = REL_WEB_FILTERS.map(
      (f) => `<button type="button" class="sc-filter-btn ${(rs.webFilter || 'all') === f.id && !rs.webTypeFilter ? 'is-active' : ''}" data-sc-action="rel-web-filter" data-filter="${f.id}">${esc(f.label)}</button>`
    ).join('');
    const legendHtml = REL_LINK_TYPES.map((lt) => {
      const isAct = rs.webTypeFilter === lt.id;
      return `
        <button type="button" class="sc-rw-legend-btn ${isAct ? 'is-active' : ''}" data-sc-action="rel-web-type-filter" data-type="${lt.id}" style="--sc-lt-color:${lt.color}" title="แตะเพื่อเน้นเฉพาะ ${esc(lt.label)}">
          <svg width="20" height="8" aria-hidden="true">
            <path d="M1 4 L19 4" fill="none" stroke="${lt.color}" stroke-width="2" stroke-linecap="round" stroke-dasharray="${lt.dashed ? '4 3' : 'none'}" />
          </svg>
          <span>${esc(lt.short)}</span>
        </button>
      `;
    }).join('');

    const renderFeelingPairHtml = (fromA, toB, fAB, fBA) => {
      if (!fAB && !fBA) return '';
      const renderSide = (src, dst, f) => {
        if (!f) return '';
        const fm = getLinkTypeMeta(f.type);
        return `
          <div style="padding:7px 9px;border-radius:9px;border:1px solid color-mix(in srgb, ${fm.color} 35%, transparent);background:color-mix(in srgb, ${fm.color} 10%, transparent)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:11.5px;color:${fm.color}">${esc(src)} → ${esc(dst)} · ${esc(f.label || fm.short)}</strong>
              <span class="sc-mono" style="font-size:10.5px;color:var(--sc-text-muted)">${f.strength >= 0 ? `+${f.strength}` : f.strength}</span>
            </div>
            ${f.note ? `<div class="sc-rw-detail-full" style="margin-top:3px">${esc(f.note)}</div>` : ''}
          </div>
        `;
      };
      return `<div style="display:flex;flex-direction:column;gap:5px;margin-top:6px">${renderSide(fromA, toB, fAB)}${renderSide(toB, fromA, fBA)}</div>`;
    };

    const inspectorHtml = selEdge
      ? `
        <div class="sc-rw-inspector">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div style="min-width:0;flex:1">
              <div style="font-size:11px;font-weight:700;color:${selEdge.color}">
                ${esc(selEdge.typeLabel)} · ${selEdge.kind === 'npc' ? (selEdge.directed ? 'ความรู้สึกฝั่งเดียว' : 'NPC ↔ NPC') : `ทิศทางเดียว (NPC → ${esc(playerLabel)})`}${selNpcLink?.pinned ? ' · ปักหมุดล็อค (AI ไม่ทับ)' : ''}
              </div>
              <div style="font-size:14px;font-weight:800;margin-top:1px">${esc(selEdge.fromName)} ${selEdge.directed || selEdge.kind === 'player' ? '→' : '↔'} ${esc(selEdge.toName)}</div>
            </div>
            ${selEdge.kind === 'npc' && selEdge.linkId
              ? `<div style="display:flex;gap:5px;flex-shrink:0">
                  <button type="button" class="sc-icon-btn" style="width:30px;height:30px;${selNpcLink?.pinned ? 'border-color:var(--sc-accent);color:var(--sc-accent)' : ''}" data-sc-action="rel-link-pin" data-id="${esc(selEdge.linkId)}" title="${selNpcLink?.pinned ? 'ปลดล็อคเส้นสัมพันธ์' : 'ปักหมุดล็อคไม่ให้ AI สแกนทับ'}"><i class="fa-solid fa-thumbtack" style="font-size:11px"></i></button>
                  <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="rel-link-del" data-id="${esc(selEdge.linkId)}" title="ลบเส้นสัมพันธ์"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
                </div>`
              : ''}
          </div>
          <div class="sc-rw-detail-full" style="margin-top:4px">
            <strong>${esc(selEdge.label)}</strong>${selEdge.note ? ` — ${esc(selEdge.note)}` : ''} · น้ำหนัก <strong class="sc-mono">${selEdge.strength}</strong>
          </div>
          ${selNpcLink ? renderFeelingPairHtml(selNpcLink.from, selNpcLink.to, selNpcLink.feelingAB, selNpcLink.feelingBA) : ''}
        </div>
      `
      : selNode
        ? `
          <div class="sc-rw-inspector">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div style="min-width:0;flex:1">
                <div style="font-size:11px;font-weight:700;color:${selNode.color}">${esc(selNode.stageLabel)} · ${esc(selNode.mood)}</div>
                <div style="font-size:14px;font-weight:800">${esc(selNode.name)} <span class="sc-mono" style="font-size:11px;color:var(--sc-text-muted)">(${selNode.progressPct}%)</span></div>
              </div>
              <button type="button" class="sc-btn sc-btn-primary" style="min-height:30px;padding:4px 10px;font-size:11.5px;flex-shrink:0" data-sc-action="rel-web-open-npc" data-name="${esc(selNode.name)}">ดูจิตใจ</button>
            </div>
            <div class="sc-rw-detail-full" style="margin-top:3px">สนิท <strong class="sc-mono">${selNode.axes.intimacy}</strong> · โรแมนติก <strong class="sc-mono">${selNode.role === 'supporting' ? 'ล็อค' : selNode.axes.romance}</strong> · ไว้ใจ <strong class="sc-mono">${selNode.axes.trust}</strong></div>
            ${rawNpcs[selNode.name]?.lastThought ? `<div class="sc-rw-detail-full" style="margin-top:4px;font-style:italic">เสียงในใจต่อคุณ: &ldquo;${esc(rawNpcs[selNode.name].lastThought)}&rdquo;</div>` : ''}
          </div>
        `
        : `<div class="sc-rw-inspector" style="font-size:11.5px;color:var(--sc-text-muted);line-height:1.45">แตะตัวละครหรือเส้นเพื่ออ่านคำอธิบายฉบับเต็ม · ลากวงกลมตัวละครจัดตำแหน่งเองได้ (บันทึกอัตโนมัติ 0 API) · เส้นเข้าหา ${esc(playerLabel)} แสดงความรู้สึกฝั่งตัวละคร → ${esc(playerLabel)}</div>`;

    const linksListHtml = rawLinks.length
      ? rawLinks
          .map((lnk) => {
            const meta = getLinkTypeMeta(lnk.type);
            return `
              <div style="border:1px solid ${lnk.pinned ? 'color-mix(in srgb, var(--sc-accent) 48%, var(--sc-border))' : 'var(--sc-border)'};border-radius:11px;padding:10px 11px;background:var(--sc-surface-alt);display:flex;flex-direction:column;gap:4px">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
                  <div style="min-width:0;flex:1">
                    <div style="font-size:13px;font-weight:800;line-height:1.35">${esc(lnk.from)} ↔ ${esc(lnk.to)} <span style="font-size:11px;font-weight:700;color:${meta.color}">· ${esc(lnk.label || meta.short)}</span></div>
                    <div style="font-size:11px;color:var(--sc-text-muted);margin-top:2px">${esc(meta.label)} · น้ำหนัก <strong class="sc-mono">${lnk.strength}</strong>${lnk.pinned ? ' · <span style="color:var(--sc-accent);font-weight:700">ปักหมุดล็อค</span>' : ''}</div>
                  </div>
                  <div style="display:flex;gap:5px;flex-shrink:0">
                    <button type="button" class="sc-icon-btn" style="width:30px;height:30px;${lnk.pinned ? 'border-color:var(--sc-accent);color:var(--sc-accent)' : ''}" data-sc-action="rel-link-pin" data-id="${esc(lnk.id)}" title="${lnk.pinned ? 'ปลดล็อคเส้นสัมพันธ์' : 'ปักหมุดล็อคไม่ให้ AI สแกนทับ'}"><i class="fa-solid fa-thumbtack" style="font-size:11px"></i></button>
                    <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="rel-link-del" data-id="${esc(lnk.id)}" title="ลบเส้นสัมพันธ์"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
                  </div>
                </div>
                ${lnk.note ? `<div class="sc-rw-detail-full" style="margin-top:2px">${esc(lnk.note)}</div>` : ''}
                ${renderFeelingPairHtml(lnk.from, lnk.to, lnk.feelingAB, lnk.feelingBA)}
              </div>
            `;
          })
          .join('')
      : '<p class="sc-card-desc">ยังไม่มีเส้นเชื่อมระหว่างตัวละคร NPC ด้วยกัน — เลือกขอบเขตแชทแล้วกด "AI สแกนใย" ด้านบนได้เลย</p>';

    const scanScopeBarHtml = names.length >= 2
      ? `
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:8px 10px;border-top:1px solid var(--sc-border);background:var(--sc-surface-alt)">
          <select class="sc-select-compact" style="min-height:30px;font-size:11px" data-sc-change="rel-web-scan-scope">
            <option value="recent" ${scanScope === 'recent' ? 'selected' : ''}>อ่าน N ข้อความล่าสุด</option>
            <option value="first" ${scanScope === 'first' ? 'selected' : ''}>อ่าน N ข้อความแรก</option>
            <option value="range" ${scanScope === 'range' ? 'selected' : ''}>ช่วงข้อความ X–Y</option>
            <option value="all" ${scanScope === 'all' ? 'selected' : ''}>สแกนทั้งแชท (สุ่มครอบคลุม)</option>
          </select>
          ${scanScope === 'recent' || scanScope === 'first' ? `
            <input class="sc-input" type="number" min="3" max="200" value="${Number(rs.webScanCount) || 20}" style="width:68px;min-height:30px;padding:3px 7px;font-size:11px" data-sc-change="rel-web-scan-count" title="จำนวนข้อความ" />
          ` : ''}
          ${scanScope === 'range' ? `
            <input class="sc-input" type="number" min="1" max="5000" value="${Number(rs.webScanStart) || 1}" style="width:60px;min-height:30px;padding:3px 6px;font-size:11px" data-sc-change="rel-web-scan-start" title="เริ่มที่ข้อความ" />
            <span style="font-size:11px;color:var(--sc-text-muted)">–</span>
            <input class="sc-input" type="number" min="1" max="5000" value="${Number(rs.webScanEnd) || 30}" style="width:60px;min-height:30px;padding:3px 6px;font-size:11px" data-sc-change="rel-web-scan-end" title="ถึงข้อความ" />
          ` : ''}
          <button type="button" class="sc-btn sc-btn-primary" style="min-height:30px;padding:3px 10px;font-size:11px;margin-left:auto" data-sc-action="rel-analyze-links-ai" ${rs.webLinkLoading ? 'disabled' : ''}>
            <i class="fa-solid fa-wand-magic-sparkles"></i> ${rs.webLinkLoading ? 'กำลังสแกน...' : 'AI สแกนใย'}
          </button>
        </div>
      `
      : '';

    const relWebAutoStrip = renderInlineAutoScanStripHtml({ taskId: 'relations_web', settings, chatState, chatId });
    return `
      ${topHeader}${castWizardHtml}${segBar}${relWebAutoStrip}${statusHtml}
      <div class="sc-rw-frame">
        <div class="sc-rw-toolbar">
          <span style="font-weight:700">ใยสัมพันธ์ <span class="sc-mono" style="color:var(--sc-accent)">0 API</span> · <span class="sc-mono" style="font-weight:500;color:var(--sc-text-muted)">${names.length} ตัว / ${rawLinks.length} เส้น</span></span>
          <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
            <button type="button" class="sc-btn" style="min-height:28px;padding:3px 9px;font-size:11px" data-sc-action="rel-web-reset-pos" ${webLayout.hasCustomPositions ? '' : 'disabled'} title="รีเซ็ตตำแหน่งวงกลมกลับผังวงกลมตั้งต้น"><i class="fa-solid fa-rotate-left"></i> รีเซ็ตผัง</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 10px 0">
          <button type="button" class="sc-btn ${viewMode === 'status' ? 'sc-btn-primary' : ''}" style="min-height:30px;font-size:11px;justify-content:center" data-sc-action="rel-web-view-mode" data-mode="status">สถานะความสัมพันธ์ (A ↔ B)</button>
          <button type="button" class="sc-btn ${viewMode === 'feelings' ? 'sc-btn-primary' : ''}" style="min-height:30px;font-size:11px;justify-content:center" data-sc-action="rel-web-view-mode" data-mode="feelings">ความรู้สึกสองฝั่ง (A → B)</button>
        </div>
        ${scanScopeBarHtml}
        <div class="sc-filter-strip" style="padding:8px 10px 2px">${filterChips}</div>
        <div class="sc-rw-canvas">
          ${buildRelationshipWebSvgHtml(rawNpcs, rawLinks, {
            filter: rs.webFilter || 'all',
            typeFilter: rs.webTypeFilter || '',
            viewMode,
            customPositions: rawPositions,
            selectedNodeId: rs.selectedWebNodeId || '',
            selectedEdgeId: rs.selectedWebEdgeId || '',
            playerLabel,
          })}
        </div>
        <div class="sc-rw-legend">
          ${legendHtml}
          ${rs.webTypeFilter ? `<button type="button" class="sc-rw-legend-btn" data-sc-action="rel-web-type-filter" data-type="">ล้างตัวกรองสี</button>` : ''}
        </div>
        ${inspectorHtml}
      </div>

      ${names.length >= 2 ? `
        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 class="sc-card-title">สายสัมพันธ์ระหว่าง NPC ↔ NPC (${rawLinks.length})</h3>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">${linksListHtml}</div>
          <details style="margin-top:8px;border-top:1px solid var(--sc-border);padding-top:8px">
            <summary style="font-size:12px;font-weight:700;cursor:pointer;color:var(--sc-text-muted)">+ เพิ่มหรือแก้ไขเส้น NPC ↔ NPC ด้วยตัวเอง</summary>
            <div style="display:flex;flex-direction:column;gap:7px;margin-top:8px">
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <select id="sc-link-from" class="sc-select">
                  ${names.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}
                </select>
                <select id="sc-link-to" class="sc-select">
                  ${names.map((n, i) => `<option value="${esc(n)}" ${i === 1 ? 'selected' : ''}>${esc(n)}</option>`).join('')}
                </select>
              </div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
                <select id="sc-link-type" class="sc-select">
                  ${REL_LINK_TYPES.map((t) => `<option value="${t.id}">${esc(t.label)}</option>`).join('')}
                </select>
                <input id="sc-link-strength" class="sc-input" type="number" min="-100" max="100" value="55" placeholder="น้ำหนัก (-100 ถึง 100)" />
              </div>
              <input id="sc-link-label" class="sc-input" placeholder="คำจำกัดความสั้นๆ เช่น หุ้นส่วนลับ, พี่สาวที่ไว้ใจ, คู่แข่ง..." />
              <textarea id="sc-link-note" class="sc-textarea" style="min-height:56px;font-family:inherit" placeholder="รายละเอียดเพิ่มเติม (ไม่บังคับ — แสดงครบไม่ตัดข้อความ)"></textarea>
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="rel-link-add">เชื่อมสายสัมพันธ์ NPC ↔ NPC</button>
            </div>
          </details>
        </div>
      ` : '<div class="sc-card"><p class="sc-card-desc">เพิ่มตัวละครอย่างน้อย 2 คนเพื่อสร้างเส้นเชื่อม NPC ↔ NPC บนผังใยสัมพันธ์</p></div>'}
    `;
  }

  if (rs.subTab === 'milestones') {
    const msHtml = active.milestones.length
      ? active.milestones
          .map(
            (m) => `
          <div class="sc-vn-keepsake">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div style="min-width:0;flex:1">
                <div style="font-size:13px;font-weight:700;line-height:1.45">${esc(m.text)}</div>
                <div style="font-size:11px;color:var(--sc-text-muted);margin-top:4px">${esc(m.tag)} · ${esc(m.storyTime)}${m.pinned ? ' · ปักหมุดในใจ' : ''}</div>
              </div>
              <div style="display:flex;gap:5px;flex-shrink:0">
                <button type="button" class="sc-icon-btn" style="width:32px;height:32px;${m.pinned ? 'border-color:#f472b6;color:#f472b6' : ''}" data-sc-action="rel-ms-pin" data-id="${esc(m.id)}" title="ปักหมุด">
                  <i class="fa-solid fa-thumbtack" style="font-size:11px"></i>
                </button>
                <button type="button" class="sc-icon-btn" style="width:32px;height:32px" data-sc-action="rel-ms-del" data-id="${esc(m.id)}" title="ลบ">
                  <i class="fa-solid fa-trash" style="font-size:11px"></i>
                </button>
              </div>
            </div>
          </div>
        `
          )
          .join('')
      : '<p class="sc-card-desc">ยังไม่มีหมุดความทรงจำสำคัญ — กด "+ เพิ่มหมุด" เพื่อล็อคจุดเปลี่ยนความสัมพันธ์ให้ตัวละครจำไม่ลืม</p>';

    const diaryHtml = active.diary.length
      ? active.diary
          .slice(0, 12)
          .map(
            (d) => `
          <div class="sc-row">
            <div class="sc-row-info">
              <div class="sc-row-name">${esc(d.reason || 'อัปเดตความสัมพันธ์')}</div>
              <div class="sc-row-sub">
                ${(d.changes || [])
                  .map((c) => `${c.label} ${c.delta >= 0 ? `+${c.delta}` : c.delta}${c.clamped ? ' (Guard)' : ''}`)
                  .join(' · ') || `อารมณ์: ${esc(d.mood || '-')}`}
              </div>
            </div>
            <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="rel-del-diary" data-id="${esc(d.id)}">
              <i class="fa-solid fa-trash" style="font-size:11px"></i>
            </button>
          </div>
        `
          )
          .join('')
      : '<p class="sc-card-desc">ยังไม่มีประวัติจุดเปลี่ยนในสมุดความทรงจำ</p>';

    return `
      ${topHeader}${castWizardHtml}${segBar}${statusHtml}
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <h3 class="sc-card-title">หมุดความทรงจำที่สลักใจ (${active.milestones.length})</h3>
          <button type="button" class="sc-btn" style="min-height:32px;padding:4px 10px;font-size:12px" data-sc-action="rel-toggle-add-ms">+ เพิ่มหมุด</button>
        </div>
        ${rs.showAddMilestone ? `
          <div class="sc-item-card">
            <textarea id="sc-rel-ms-text" class="sc-textarea" style="min-height:64px;font-family:inherit" placeholder="เช่น ยื่นร่มให้กลางสายฝน หรือยอมเล่าความลับในอดีตให้ฟัง..."></textarea>
            <button type="button" class="sc-btn sc-btn-primary" data-sc-action="rel-ms-add">บันทึกหมุดความทรงจำ</button>
          </div>
        ` : ''}
        ${msHtml}
      </div>

      <div class="sc-card">
        <h3 class="sc-card-title">สมุดบันทึกจุดเปลี่ยน (Memory Journal · ${active.diary.length})</h3>
        ${diaryHtml}
      </div>
    `;
  }

  // Tab: axes & settings
  const axesHtml = REL_AXES.map((ax) => {
    const locked = ax.romantic && active.role === 'supporting';
    const val = locked ? 0 : Number(active.axes?.[ax.id] || 0);
    const pct = Math.round(((val - ax.min) / (ax.max - ax.min)) * 100);
    return `
      <div style="display:flex;flex-direction:column;gap:5px">
        <div style="display:flex;justify-content:space-between;font-size:12.5px">
          <span>${esc(ax.label)} <small style="color:var(--sc-text-muted)">${locked ? '(ล็อคสายไม่จีบ)' : `· ${esc(getTierLabel(val))}`}</small></span>
          <strong class="sc-mono">${val}</strong>
        </div>
        <div class="sc-progress-track"><div class="sc-progress-fill" style="width:${pct}%"></div></div>
        ${locked ? '' : `
          <div style="display:flex;gap:5px;justify-content:flex-end">
            <button type="button" class="sc-qty-btn" style="padding:0 9px;font-size:11.5px" data-sc-action="rel-nudge" data-axis="${ax.id}" data-delta="-60">-60</button>
            <button type="button" class="sc-qty-btn" style="padding:0 9px;font-size:11.5px" data-sc-action="rel-nudge" data-axis="${ax.id}" data-delta="50">+50</button>
            <button type="button" class="sc-qty-btn" style="padding:0 9px;font-size:11.5px" data-sc-action="rel-nudge" data-axis="${ax.id}" data-delta="180">+180</button>
          </div>
        `}
      </div>
    `;
  }).join('');

  return `
    ${topHeader}${segBar}${statusHtml}
    <div class="sc-card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3 class="sc-card-title">3 แกนความสัมพันธ์ (-2000 ถึง 2000)</h3>
        <select class="sc-select-compact" data-sc-change="rel-role">
          <option value="love_interest" ${active.role !== 'supporting' ? 'selected' : ''}>จีบได้</option>
          <option value="supporting" ${active.role === 'supporting' ? 'selected' : ''}>สายเพื่อน/ครอบครัว</option>
        </select>
      </div>
      ${axesHtml}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:8px;border-top:1px solid var(--sc-border)">
        <select class="sc-select" data-sc-change="rel-apply-preset">
          <option value="">-- Preset 8 แบบ --</option>
          ${REL_PRESETS.map((p) => `<option value="${p.id}">${esc(p.label)}</option>`).join('')}
        </select>
        <select class="sc-select" data-sc-change="rel-mood">
          ${REL_MOODS.map((m) => `<option value="${esc(m)}" ${active.mood === m ? 'selected' : ''}>อารมณ์: ${esc(m)}</option>`).join('')}
        </select>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <select class="sc-select" data-sc-change="rel-ll-primary">
          ${REL_LOVE_LANGUAGES.map((l) => `<option value="${l.id}" ${active.loveLanguagePrimary === l.id ? 'selected' : ''}>หลัก ×1.5: ${esc(l.label)}</option>`).join('')}
        </select>
        <select class="sc-select" data-sc-change="rel-ll-secondary">
          ${REL_LOVE_LANGUAGES.map((l) => `<option value="${l.id}" ${active.loveLanguageSecondary === l.id ? 'selected' : ''}>รอง ×1.2: ${esc(l.label)}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="sc-card">
      <div style="display:flex;justify-content:space-between;font-size:12px">
        <span>เพดาน Delta Guard ต่อเทิร์น</span>
        <strong class="sc-mono" style="color:var(--sc-accent)">±${relCfg.maxDelta}</strong>
      </div>
      <input type="range" min="20" max="400" step="10" value="${relCfg.maxDelta}" data-sc-change="rel-max-delta" />
      <select class="sc-select" data-sc-change="rel-scan-depth">
        ${REL_SCAN_DEPTHS.map((d) => `<option value="${d}" ${relCfg.scanDepth === d ? 'selected' : ''}>Separate Lane สแกนย้อนหลัง ${d} ข้อความ</option>`).join('')}
      </select>
      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700">
        <span>Behavioral Cues ที่ฉีดเข้า Prompt</span>
        <span class="sc-mono" style="color:var(--sc-accent)">${directive.tokens}t</span>
      </div>
      <pre class="sc-pre">${esc(directive.text || '0 tokens')}</pre>
    </div>
  `;
}

/* ──────────────────────── 2. WORLD ATLAS & TACTICAL BAG v3.5 ──────────────────────── */
export async function renderWorldPane(settings, chatId, p3) {
  const modSt = settings.modules.world || { enabled: true, mode: 'piggyback' };
  const worldCfg = { scanDepth: 10, ...(settings.world || {}) };
  const chatState = await storage.loadChatState(chatId);
  const w = ensureWorldStateShape(chatState.world);
  const ws = p3.world;

  const activeLoc = w.locations.find((l) => l.id === w.currentLocationId) || w.locations[0] || null;
  const breadcrumb = activeLoc ? getLocationBreadcrumb(w.locations, activeLoc.id) : w.liveScene.location || 'ยังไม่ระบุพิกัด';
  const directive = buildWorldStateDirective(w, chatState.storyClock);
  const itemCount = w.inventory.filter((i) => i.kind === 'item').length;
  const bodyCount = w.inventory.filter((i) => i.kind === 'body').length;

  const modeOpts = ['piggyback', 'lane', 'manual']
    .map((id) => `<option value="${id}" ${modSt.mode === id ? 'selected' : ''}>${esc(EXECUTION_MODES[id].label)}</option>`)
    .join('');

  const topHeader = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div style="display:flex;align-items:center;gap:11px;min-width:0;flex:1">
          <span class="sc-squircle"><i class="fa-solid fa-map"></i></span>
          <div class="sc-row-info">
            <div class="sc-row-name">แผนที่ฉากและกระเป๋าด่วน</div>
            <div class="sc-row-sub">${esc(breadcrumb)} · ${w.locations.length} สถานที่ · ${itemCount} สิ่งของ · ${bodyCount} สถานะร่างกาย</div>
          </div>
        </div>
        ${renderSwitchHtml('world', modSt.enabled)}
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <select class="sc-select" style="flex:1" data-sc-change="module-mode" data-module="world" ${!modSt.enabled ? 'disabled' : ''}>${modeOpts}</select>
        <select class="sc-select-compact" data-sc-change="world-scan-depth">
          ${WORLD_SCAN_DEPTHS.map((d) => `<option value="${d}" ${worldCfg.scanDepth === d ? 'selected' : ''}>สแกน ${d} แชท</option>`).join('')}
        </select>
      </div>
      ${renderInlineAutoScanStripHtml({ taskId: 'world', settings, chatState, chatId })}
    </div>
  `;

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${ws.subTab === 'map' ? 'is-active' : ''}" data-sc-action="world-subtab" data-subtab="map"><i class="fa-solid fa-compass"></i> แผนที่ฉาก</button>
      <button type="button" class="sc-seg-btn ${ws.subTab === 'bag' ? 'is-active' : ''}" data-sc-action="world-subtab" data-subtab="bag"><i class="fa-solid fa-briefcase"></i> กระเป๋า &amp; สถานะ</button>
      <button type="button" class="sc-seg-btn ${ws.subTab === 'kb' ? 'is-active' : ''}" data-sc-action="world-subtab" data-subtab="kb"><i class="fa-solid fa-book"></i> คลังโลก (${w.knowledgeBase.length})</button>
    </div>
  `;

  const statusHtml = ws.error
    ? `<div class="sc-card" style="border-color:var(--sc-danger);color:var(--sc-danger);font-size:12px">${esc(ws.error)}</div>`
    : ws.statusMsg
      ? `<div class="sc-card" style="border-color:var(--sc-ok);color:var(--sc-ok);font-size:12px">${esc(ws.statusMsg)}</div>`
      : '';

  if (ws.subTab === 'bag') {
    const owners = ['all', 'ฉากกลาง', ...new Set(w.inventory.map((i) => i.owner).filter((o) => o && o !== 'ฉากกลาง'))];
    const matchesOwner = (item) => ws.bagOwner === 'all' || item.owner === ws.bagOwner;
    const bagItems = w.inventory.filter((i) => i.kind === 'item' && matchesOwner(i));
    const bodyItems = w.inventory.filter((i) => i.kind === 'body' && matchesOwner(i));
    const wearItems = w.inventory.filter((i) => (i.kind === 'wardrobe' || i.kind === 'environment') && matchesOwner(i));

    return `
      ${topHeader}${segBar}${statusHtml}
      <div class="sc-filter-strip">
        ${owners
          .map(
            (o) =>
              `<button type="button" class="sc-filter-btn ${ws.bagOwner === o ? 'is-active' : ''}" data-sc-action="world-bag-owner" data-owner="${esc(o)}">${o === 'all' ? 'ทั้งหมด' : esc(o)}</button>`
          )
          .join('')}
      </div>

      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3 class="sc-card-title">สิ่งของในกระเป๋าและอุปกรณ์ที่ถือ</h3>
          <span class="sc-mono" style="font-size:11.5px;color:var(--sc-text-muted)">${bagItems.length} รายการ</span>
        </div>
        ${bagItems.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีสิ่งของในกระเป๋า เพิ่มรายการใหม่ด้านล่างหรือกดสแกนฉากล่าสุด</p>'
          : bagItems
              .map(
                (item) => `
              <div class="sc-item-card ${item.equipped ? 'is-current' : ''}">
                <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
                  <div style="display:flex;gap:10px;min-width:0;flex:1">
                    <span class="sc-squircle"><i class="fa-solid fa-bag-shopping"></i></span>
                    <div style="min-width:0">
                      <div style="font-size:13.5px;font-weight:700">${esc(item.name)}${item.equipped ? ' · กำลังถือ' : ''}</div>
                      <div style="font-size:11.5px;color:var(--sc-text-muted);margin-top:2px">${esc(item.owner)}${item.description ? ` · ${esc(item.description)}` : ''}</div>
                    </div>
                  </div>
                  <button type="button" class="sc-icon-btn" style="width:32px;height:32px" data-sc-action="world-inv-del" data-id="${esc(item.id)}"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
                </div>
                <div class="sc-actions-row">
                  <button type="button" class="sc-qty-btn" data-sc-action="world-inv-qty" data-id="${esc(item.id)}" data-delta="-1">−</button>
                  <span class="sc-mono" style="font-size:12.5px;font-weight:700;padding:0 4px">×${item.qty}</span>
                  <button type="button" class="sc-qty-btn" data-sc-action="world-inv-qty" data-id="${esc(item.id)}" data-delta="1">+</button>
                  <button type="button" class="sc-btn ${item.equipped ? 'sc-btn-primary' : ''}" style="min-height:34px;padding:4px 10px;font-size:12px" data-sc-action="world-inv-equip" data-id="${esc(item.id)}">${item.equipped ? 'ถืออยู่' : 'ถือ'}</button>
                  <button type="button" class="sc-btn" style="min-height:34px;padding:4px 10px;font-size:12px" data-sc-action="world-inv-insert" data-id="${esc(item.id)}">ลงช่องพิมพ์</button>
                  <button type="button" class="sc-btn sc-btn-primary" style="min-height:34px;padding:4px 11px;font-size:12px" data-sc-action="world-inv-use" data-id="${esc(item.id)}">ใช้ 1 ชิ้น</button>
                </div>
              </div>
            `
              )
              .join('')}
      </div>

      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3 class="sc-card-title">สถานะร่างกายและอาการบาดเจ็บ</h3>
          <span class="sc-mono" style="font-size:11.5px;color:var(--sc-text-muted)">${bodyItems.length} รายการ</span>
        </div>
        ${bodyItems.length === 0
          ? '<p class="sc-card-desc">สภาพร่างกายปกติ ไม่มีอาการบาดเจ็บหรือสถานะพิเศษที่บันทึกไว้</p>'
          : bodyItems
              .map(
                (b) => `
              <div class="sc-item-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div><div style="font-size:13px;font-weight:700">${esc(b.name)} · ${esc(b.owner)}</div><div class="sc-card-desc">${esc(b.description)}</div></div>
                  <button type="button" class="sc-icon-btn" style="width:32px;height:32px" data-sc-action="world-inv-del" data-id="${esc(b.id)}"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
                </div>
              </div>
            `
              )
              .join('')}
      </div>

      <div class="sc-card">
        <h3 class="sc-card-title">เครื่องแต่งกายและสิ่งแวดล้อมฉาก (${wearItems.length})</h3>
        ${wearItems.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีข้อมูลเครื่องแต่งกายหรือวัตถุในสิ่งแวดล้อม</p>'
          : wearItems
              .map(
                (o) => `
              <div class="sc-item-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div style="display:flex;gap:10px;min-width:0;flex:1">
                    <span class="sc-squircle"><i class="fa-solid ${o.kind === 'wardrobe' ? 'fa-shirt' : 'fa-cloud-sun'}"></i></span>
                    <div style="min-width:0"><div style="font-size:13px;font-weight:700">${esc(o.name)} · ${o.kind === 'wardrobe' ? 'เครื่องแต่งกาย' : 'สิ่งแวดล้อม'}</div><div class="sc-card-desc">${esc(o.description)}</div></div>
                  </div>
                  <button type="button" class="sc-icon-btn" style="width:32px;height:32px" data-sc-action="world-inv-del" data-id="${esc(o.id)}"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
                </div>
              </div>
            `
              )
              .join('')}
      </div>

      <div class="sc-card">
        <h3 class="sc-card-title">+ เพิ่มสิ่งของ สถานะ หรือชุดใหม่</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <select id="sc-inv-kind" class="sc-select">
            <option value="item">สิ่งของ/อุปกรณ์</option>
            <option value="body">สถานะร่างกาย/บาดเจ็บ</option>
            <option value="wardrobe">เครื่องแต่งกาย</option>
            <option value="environment">สิ่งแวดล้อมฉาก</option>
          </select>
          <input id="sc-inv-owner" class="sc-input" value="${ws.bagOwner !== 'all' ? esc(ws.bagOwner) : ''}" placeholder="เจ้าของ (เช่น ชื่อตัวละคร / ฉากกลาง)" />
        </div>
        <div style="display:flex;gap:8px">
          <input id="sc-inv-name" class="sc-input" style="flex:1" placeholder="ชื่อรายการ เช่น ผ้าขนหนูและกาแฟอุ่น" />
          <input id="sc-inv-qty" class="sc-input" style="width:70px" type="number" min="1" value="1" />
        </div>
        <input id="sc-inv-desc" class="sc-input" placeholder="รายละเอียดหรือผลการใช้งาน..." />
        <button type="button" class="sc-btn sc-btn-primary" data-sc-action="world-inv-add">เพิ่มเข้ากระเป๋า / สถานะ</button>
      </div>
    `;
  }

  if (ws.subTab === 'kb') {
    const filtered = filterWorldKbEntries(w.knowledgeBase, { query: ws.kbQuery, category: ws.kbCategory });
    return `
      ${topHeader}${segBar}${statusHtml}
      <div class="sc-card">
        <h3 class="sc-card-title">+ เพิ่มรายการเข้าคลังความรู้โลกถาวร (World KB)</h3>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <select id="sc-wkb-cat" class="sc-select">
            ${WORLD_CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}
          </select>
          <input id="sc-wkb-owner" class="sc-input" placeholder="เจ้าของ/เกี่ยวข้อง" />
        </div>
        <input id="sc-wkb-name" class="sc-input" placeholder="ชื่อสถานที่ / ไอเทม / กฎของโลก..." />
        <textarea id="sc-wkb-desc" class="sc-textarea" style="min-height:56px;font-family:inherit" placeholder="รายละเอียดสำคัญที่ต้องการให้ AI จำ..."></textarea>
        <button type="button" class="sc-btn sc-btn-primary" data-sc-action="world-kb-add">บันทึกเข้า World KB</button>
      </div>

      <div class="sc-card">
        <div style="display:flex;gap:6px">
          <input id="sc-wkb-search" class="sc-input" style="flex:1" type="search" value="${esc(ws.kbQuery)}" placeholder="ค้นภาษาไทยในคลังโลก..." />
          <select class="sc-select-compact" data-sc-change="world-kb-cat-filter">
            <option value="all" ${ws.kbCategory === 'all' ? 'selected' : ''}>ทุกหมวด</option>
            ${WORLD_CATEGORIES.map((c) => `<option value="${c.id}" ${ws.kbCategory === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
          </select>
        </div>
        ${filtered.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีรายการในหมวดนี้</p>'
          : filtered
              .map((e) => {
                const catLabel = WORLD_CATEGORIES.find((c) => c.id === e.category)?.label || e.category;
                return `
                  <div class="sc-row">
                    <div class="sc-row-info">
                      <div class="sc-row-name">[${esc(catLabel)}] ${esc(e.name)}</div>
                      <div class="sc-row-sub">${esc(e.description)}</div>
                    </div>
                    <div style="display:flex;gap:5px;flex-shrink:0">
                      <button type="button" class="sc-btn ${e.active !== false ? 'sc-btn-primary' : ''}" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="world-kb-toggle" data-id="${esc(e.id)}">${e.active !== false ? 'เปิด' : 'ปิด'}</button>
                      <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="world-kb-del" data-id="${esc(e.id)}"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
                    </div>
                  </div>
                `;
              })
              .join('')}
      </div>

      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700">
          <span>Prompt ที่ฉีดเข้าแชทหลัก</span>
          <span class="sc-mono" style="color:var(--sc-accent)">${directive.tokens}t</span>
        </div>
        <pre class="sc-pre">${esc(directive.text || '0 tokens')}</pre>
      </div>
    `;
  }

  // Default sub-tab: map (Living Scene Atlas v4.0 — Collapsible Tree + Zero-API Visual Blueprint Map)
  const orderedNodes = flattenLocationTree(w.locations);
  const visibleNodes = filterVisibleLocationTree(w.locations, ws.collapsedLocIds || []);
  const depthLabels = ['โซนหลัก', 'ชั้น / ส่วน', 'ห้องย่อย', 'มุมย่อย'];
  const parentCount = orderedNodes.filter((n) => n.childCount > 0).length;
  const selectedId = ws.selectedMapNodeId || w.currentLocationId || w.locations[0]?.id || '';
  const selectedLoc = w.locations.find((l) => l.id === selectedId) || activeLoc || null;
  const selectedEntry = orderedNodes.find((n) => n.node.id === selectedLoc?.id) || null;
  const selectedIsCollapsed = Boolean(selectedLoc && (ws.collapsedLocIds || []).includes(selectedLoc.id));
  const zoomPct = Math.round((ws.mapZoom || 1) * 100);

  const locationsTreeHtml = visibleNodes.length
    ? visibleNodes
        .map(({ node: loc, depth, childCount, descendantCount, isCollapsed }) => {
          const isCurrent = loc.id === w.currentLocationId;
          const depthClass = depth >= 3 ? 'sc-tree-depth-3' : depth === 2 ? 'sc-tree-depth-2' : depth === 1 ? 'sc-tree-depth-1' : '';
          const depthTag = depthLabels[Math.min(depth, depthLabels.length - 1)];
          const parentOptions = [
            `<option value="" ${!loc.parentId ? 'selected' : ''}>โซนระดับบนสุด</option>`,
            ...w.locations
              .filter((other) => other.id !== loc.id && !wouldCreateLocationCycle(w.locations, loc.id, other.id))
              .map(
                (other) =>
                  `<option value="${esc(other.id)}" ${loc.parentId === other.id ? 'selected' : ''}>อยู่ใน: ${esc(getLocationBreadcrumb(w.locations, other.id) || other.name)}</option>`
              ),
          ].join('');

          return `
            <div class="sc-item-card sc-tree-node ${isCurrent ? 'is-current' : ''} ${depthClass}">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px">
                <div style="display:flex;gap:8px;min-width:0;flex:1;align-items:flex-start">
                  ${childCount > 0
                    ? `<button type="button" class="sc-collapse-btn" data-sc-action="world-loc-collapse" data-id="${esc(loc.id)}" title="${isCollapsed ? 'ขยายห้องย่อย' : 'ย่อห้องย่อย'}">
                        <i class="fa-solid ${isCollapsed ? 'fa-chevron-right' : 'fa-chevron-down'}" style="font-size:11px"></i>
                      </button>`
                    : ''}
                  <span class="sc-squircle"><i class="fa-solid ${depth === 0 ? 'fa-house-chimney' : depth === 1 ? 'fa-layer-group' : 'fa-door-open'}"></i></span>
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <span style="font-size:14px;font-weight:700">${esc(loc.name)}</span>
                      <span style="font-size:10.5px;color:var(--sc-text-muted)">${esc(depthTag)}</span>
                      ${isCollapsed ? `<span class="sc-mono" style="font-size:11px;color:var(--sc-accent);font-weight:700">· ซ่อนอยู่ ${descendantCount} จุด</span>` : ''}
                      ${isCurrent ? '<span style="font-size:11px;color:var(--sc-accent);font-weight:700">★ อยู่ที่นี่</span>' : ''}
                    </div>
                    ${loc.description ? `<div class="sc-card-desc" style="margin-top:2px">${esc(loc.description)}</div>` : ''}
                    ${loc.present?.length ? `<div style="font-size:11.5px;color:var(--sc-text-muted);margin-top:4px"><i class="fa-solid fa-users" style="margin-right:4px"></i>${esc(loc.present.join(' · '))}</div>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:5px;flex-shrink:0">
                  <button type="button" class="sc-icon-btn" style="width:32px;height:32px;${loc.pinned ? 'border-color:var(--sc-accent);color:var(--sc-accent)' : ''}" data-sc-action="world-loc-pin" data-id="${esc(loc.id)}" title="ปักหมุด"><i class="fa-solid fa-thumbtack" style="font-size:11px"></i></button>
                  <button type="button" class="sc-icon-btn" style="width:32px;height:32px" data-sc-action="world-loc-del" data-id="${esc(loc.id)}" title="ลบสถานที่"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
                </div>
              </div>
              <div class="sc-actions-row">
                ${isCurrent
                  ? '<button type="button" class="sc-btn" style="min-height:34px;padding:4px 11px;font-size:12px;opacity:.75" disabled><i class="fa-solid fa-location-arrow"></i> อยู่ที่นี่แล้ว</button>'
                  : `<button type="button" class="sc-btn sc-btn-primary" style="min-height:34px;padding:4px 12px;font-size:12px" data-sc-action="world-loc-travel" data-id="${esc(loc.id)}"><i class="fa-solid fa-paper-plane"></i> ไปที่นี่</button>`}
                <button type="button" class="sc-btn" style="min-height:34px;padding:4px 10px;font-size:12px" data-sc-action="world-loc-sub" data-id="${esc(loc.id)}">+ ชั้น/ห้องย่อย</button>
                <select class="sc-select-compact" style="flex:1;min-width:120px" data-sc-change="world-loc-parent" data-id="${esc(loc.id)}">${parentOptions}</select>
              </div>
            </div>
          `;
        })
        .join('')
    : '<p class="sc-card-desc">ยังไม่มีสถานที่ในแผนที่ — เพิ่มด้านล่างหรือกดสแกนฉากล่าสุด (AI)</p>';

  const knownCastNames = Object.keys(chatState.relations?.npcs || {});
  const placedNamesSet = new Set(w.locations.flatMap((l) => (Array.isArray(l.present) ? l.present : [])));
  const unplacedCast = knownCastNames.filter((n) => !placedNamesSet.has(n));
  const selectedTokens = Array.isArray(selectedLoc?.present) ? selectedLoc.present.filter(Boolean) : [];
  const otherLocOptions = w.locations
    .filter((l) => l.id !== selectedLoc?.id)
    .map((l) => `<option value="${esc(l.id)}">ย้ายไป: ${esc(l.name)}</option>`)
    .join('');

  const lockedNpcSet = new Set(Array.isArray(w.lockedNpcPositions) ? w.lockedNpcPositions : []);
  const selectedRoomDropped = selectedLoc ? getRoomDroppedItems(w, selectedLoc.id) : [];
  const bagDropCandidates = w.inventory.filter((i) => i.kind === 'item' && !i.locationId);

  const visualMapHtml = `
    <div class="sc-bp-frame">
      <div class="sc-bp-toolbar">
        <span style="color:var(--sc-text-muted)">แตะห้องหรือเหรียญ NPC · ฟรี 0 API</span>
        <div style="display:flex;align-items:center;gap:4px">
          <button type="button" class="sc-btn" style="min-height:28px;padding:2px 8px;font-size:11.5px" data-sc-action="world-map-zoom" data-dir="out">−</button>
          <span class="sc-mono" style="font-size:11px;min-width:36px;text-align:center">${zoomPct}%</span>
          <button type="button" class="sc-btn" style="min-height:28px;padding:2px 8px;font-size:11.5px" data-sc-action="world-map-zoom" data-dir="in">+</button>
          <button type="button" class="sc-btn" style="min-height:28px;padding:2px 8px;font-size:11px" data-sc-action="world-map-zoom" data-dir="reset">รีเซ็ต</button>
        </div>
      </div>
      <div class="sc-bp-toolbar" style="border-top:none;background:color-mix(in srgb, var(--sc-surface) 60%, var(--sc-card))">
        <label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11.5px;font-weight:700">
          <input type="checkbox" data-sc-change="world-autoplace-mode" ${w.autoPlaceMode !== 'manual' ? 'checked' : ''} style="width:15px;height:15px;accent-color:var(--sc-accent)" />
          <span>ให้ AI จัดวาง NPC อัตโนมัติ</span>
        </label>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="sc-btn" style="min-height:28px;padding:2px 9px;font-size:11px" data-sc-action="world-autoplace-local">จัดวางด่วน (0 API)</button>
          <button type="button" class="sc-btn sc-btn-primary" style="min-height:28px;padding:2px 9px;font-size:11px" data-sc-action="world-autoplace-ai" ${ws.autoPlaceLoading ? 'disabled' : ''}>
            <i class="fa-solid fa-wand-magic-sparkles"></i> ${ws.autoPlaceLoading ? 'กำลังจัดวาง...' : 'AI จัดวาง NPC'}
          </button>
        </div>
      </div>
      ${unplacedCast.length ? `
        <div style="display:flex;align-items:center;gap:6px;padding:6px 12px;border-bottom:1px solid var(--sc-border);flex-wrap:wrap;font-size:11px">
          <span style="color:var(--sc-text-muted)">ยังไม่วางบนแผนที่:</span>
          ${unplacedCast
            .map((name) => {
              const tk = buildNpcTokenMeta(name);
              return `<button type="button" class="sc-bp-token-pill" style="cursor:pointer" data-sc-action="world-place-here" data-name="${esc(name)}" data-loc="${esc(selectedLoc?.id || w.currentLocationId)}"><span class="sc-bp-token-dot" style="background:${tk.color}">${esc(tk.initial)}</span><span>+ ${esc(name)}</span></button>`;
            })
            .join('')}
        </div>
      ` : ''}
      <div class="sc-bp-viewport">
        <div class="sc-bp-canvas-wrap" style="transform:scale(${ws.mapZoom || 1})">
          ${buildVisualBlueprintSvgHtml(w.locations, {
            collapsedIds: ws.collapsedLocIds || [],
            currentLocationId: w.currentLocationId,
            selectedId,
            inventory: w.inventory,
          })}
        </div>
      </div>
      ${selectedLoc ? `
        <div class="sc-bp-inspector">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
            <div style="min-width:0;flex:1">
              <div style="font-size:11px;color:var(--sc-accent);font-weight:700">${esc(getLocationBreadcrumb(w.locations, selectedLoc.id) || selectedLoc.name)}</div>
              <div style="font-size:14px;font-weight:800;margin-top:2px">${esc(selectedLoc.name)} ${selectedLoc.id === w.currentLocationId ? '· ★ อยู่ที่นี่' : ''}</div>
              ${selectedLoc.description ? `<div class="sc-card-desc" style="margin-top:2px">${esc(selectedLoc.description)}</div>` : ''}
            </div>
            <button type="button" class="sc-icon-btn" style="width:32px;height:32px;${selectedLoc.pinned ? 'border-color:var(--sc-accent);color:var(--sc-accent)' : ''}" data-sc-action="world-loc-pin" data-id="${esc(selectedLoc.id)}" title="ปักหมุด"><i class="fa-solid fa-thumbtack" style="font-size:11px"></i></button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;padding-top:4px;border-top:1px solid var(--sc-border)">
            <div style="font-size:11px;font-weight:700;color:var(--sc-text-muted)">ตัวละครในห้องนี้ (${selectedTokens.length}) · แตะแม่กุญแจเพื่อล็อคไม่ให้ AI ย้าย</div>
            ${selectedTokens.length
              ? `<div class="sc-bp-token-strip">
                  ${selectedTokens
                    .map((name) => {
                      const tk = buildNpcTokenMeta(name);
                      const isPicked = ws.selectedTokenName === name;
                      const isLocked = lockedNpcSet.has(name);
                      return `
                        <div class="sc-bp-token-pill" style="${isPicked || isLocked ? 'border-color:var(--sc-accent)' : ''}">
                          <span class="sc-bp-token-dot" style="background:${tk.color}">${esc(tk.initial)}</span>
                          <span>${esc(name)}</span>
                          <button type="button" class="sc-icon-btn" style="width:22px;height:22px;border-radius:6px;${isLocked ? 'border-color:var(--sc-accent);color:var(--sc-accent)' : ''}" data-sc-action="world-npc-lock-toggle" data-name="${esc(name)}" title="${isLocked ? 'ปลดล็อคตำแหน่ง NPC' : 'ล็อคตำแหน่ง NPC นี้ไม่ให้ AI สแกนย้าย'}">
                            <i class="fa-solid ${isLocked ? 'fa-lock' : 'fa-lock-open'}" style="font-size:9.5px"></i>
                          </button>
                          <select class="sc-select-compact" style="min-height:22px;padding:0 4px;font-size:10.5px" data-sc-change="world-move-token" data-name="${esc(name)}">
                            <option value="">ย้าย…</option>
                            ${otherLocOptions}
                            <option value="__unplaced__">นำออก</option>
                          </select>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
              : '<div style="font-size:11px;color:var(--sc-text-muted)">ยังไม่มีตัวละครในห้องนี้ — กด + จากแถบด้านบนหรือให้ AI จัดวาง</div>'}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;padding-top:6px;border-top:1px solid var(--sc-border)">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <div style="font-size:11px;font-weight:700;color:var(--sc-text-muted)">สิ่งของที่วางทิ้งไว้ในห้องนี้ (${selectedRoomDropped.length})</div>
            </div>
            ${selectedRoomDropped.length
              ? `<div style="display:flex;flex-direction:column;gap:5px">
                  ${selectedRoomDropped
                    .map(
                      (item) => `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:9px;border:1px solid var(--sc-border);background:var(--sc-surface-alt)">
                      <div style="min-width:0;flex:1">
                        <div style="font-size:12px;font-weight:700">${esc(item.name)}${item.qty > 1 ? ` <span class="sc-mono" style="color:var(--sc-accent)">×${item.qty}</span>` : ''}</div>
                        ${item.description ? `<div style="font-size:10.5px;color:var(--sc-text-muted)">${esc(item.description)}</div>` : ''}
                      </div>
                      <button type="button" class="sc-btn" style="min-height:26px;padding:2px 8px;font-size:10.5px;white-space:nowrap" data-sc-action="world-item-pickup" data-id="${esc(item.id)}">เก็บเข้ากระเป๋า</button>
                    </div>
                  `
                    )
                    .join('')}
                </div>`
              : '<div style="font-size:11px;color:var(--sc-text-muted)">ยังไม่มีสิ่งของวางทิ้งไว้ในห้องนี้</div>'}
            ${bagDropCandidates.length ? `
              <select class="sc-select-compact" style="min-height:30px;font-size:11px" data-sc-change="world-item-drop-existing" data-loc="${esc(selectedLoc.id)}">
                <option value="">+ วางของจากกระเป๋าลงในห้องนี้…</option>
                ${bagDropCandidates.map((it) => `<option value="${esc(it.id)}">${esc(it.name)} (${esc(it.owner || 'ฉากกลาง')}${it.qty > 1 ? ` ×${it.qty}` : ''})</option>`).join('')}
              </select>
            ` : ''}
            <div style="display:flex;gap:6px">
              <input id="sc-world-room-drop-name" class="sc-input" style="flex:1;min-height:32px;font-size:11.5px" placeholder="วางสิ่งของใหม่ลงห้องนี้ เช่น กุญแจสำรอง, จดหมาย..." />
              <button type="button" class="sc-btn" style="min-height:32px;padding:3px 10px;font-size:11px;white-space:nowrap" data-sc-action="world-item-drop-new" data-loc="${esc(selectedLoc.id)}">วางลงห้อง</button>
            </div>
          </div>
          <div class="sc-actions-row">
            ${selectedLoc.id === w.currentLocationId
              ? '<button type="button" class="sc-btn" style="min-height:34px;padding:4px 11px;font-size:12px;opacity:.75" disabled>อยู่ที่นี่แล้ว</button>'
              : `<button type="button" class="sc-btn sc-btn-primary" style="min-height:34px;padding:4px 12px;font-size:12px" data-sc-action="world-loc-travel" data-id="${esc(selectedLoc.id)}"><i class="fa-solid fa-paper-plane"></i> ไปที่นี่</button>`}
            <button type="button" class="sc-btn" style="min-height:34px;padding:4px 10px;font-size:12px" data-sc-action="world-loc-sub" data-id="${esc(selectedLoc.id)}">+ ห้องย่อย</button>
            ${selectedEntry?.childCount > 0
              ? `<button type="button" class="sc-btn" style="min-height:34px;padding:4px 10px;font-size:12px" data-sc-action="world-loc-collapse" data-id="${esc(selectedLoc.id)}">${selectedIsCollapsed ? `ขยาย (${selectedEntry.childCount})` : 'ย่อห้องลูก'}</button>`
              : ''}
          </div>
        </div>
      ` : ''}
    </div>
  `;

  return `
    ${topHeader}${segBar}${statusHtml}
    <div class="sc-hero-card">
      <div style="display:flex;gap:12px;align-items:flex-start">
        <span class="sc-squircle"><i class="fa-solid fa-location-crosshairs"></i></span>
        <div style="min-width:0;flex:1">
          <div style="font-size:11.5px;color:var(--sc-accent);font-weight:700">พิกัดปัจจุบัน · ส่งผังโลก <span class="sc-mono">${directive.tokens}t</span></div>
          <div style="font-size:16px;font-weight:800;margin-top:2px;line-height:1.35">${esc(breadcrumb)}</div>
          ${activeLoc?.present?.length ? `<div style="font-size:12px;color:var(--sc-text-muted);margin-top:4px"><i class="fa-solid fa-user-group" style="margin-right:5px"></i>${esc(activeLoc.present.join(' · '))}</div>` : ''}
        </div>
      </div>

      <label style="display:flex;align-items:center;gap:9px;padding:9px 12px;border-radius:12px;background:var(--sc-input-bg);border:1px solid var(--sc-border);font-size:12.5px;cursor:pointer">
        <input type="checkbox" data-sc-change="world-always-inject" ${w.alwaysInjectAtlas ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--sc-accent)" />
        <span>ส่งผังสถานที่ทั้งหมดให้ AI จำเสมอ (กันแต่งผังผิด/สร้างที่ซ้ำ)</span>
      </label>

      ${w.alwaysInjectAtlas ? `
        <select class="sc-select" data-sc-change="world-atlas-mode">
          ${ATLAS_INJECT_MODES.map((m) => `<option value="${m.id}" ${w.atlasInjectMode === m.id ? 'selected' : ''}>${esc(m.label)}</option>`).join('')}
        </select>
      ` : ''}

      <label style="display:flex;align-items:center;gap:9px;padding:9px 12px;border-radius:12px;background:var(--sc-input-bg);border:1px solid var(--sc-border);font-size:12.5px;cursor:pointer">
        <input type="checkbox" data-sc-change="world-travel-narrate" ${w.travelNarration ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--sc-accent)" />
        <span>ใส่คำบรรยายเดินทางลงช่องพิมพ์ ST อัตโนมัติ</span>
      </label>

      <button type="button" class="sc-btn sc-btn-primary" data-sc-action="world-scan-ai" ${ws.loading ? 'disabled' : ''}>
        <i class="fa-solid fa-wand-magic-sparkles"></i> ${ws.loading ? 'กำลังสแกนฉากล่าสุด...' : `สแกนฉากล่าสุด (AI · ${worldCfg.scanDepth} แชท)`}
      </button>

      ${ws.editingContext ? `
        <div style="display:flex;flex-direction:column;gap:8px">
          <textarea id="sc-world-ctx-desc" class="sc-textarea" style="min-height:68px;font-family:inherit" placeholder="บรรยากาศหรือบริบทของพิกัดปัจจุบัน...">${esc(activeLoc?.description || w.liveScene.weather || '')}</textarea>
          <input id="sc-world-ctx-present" class="sc-input" value="${esc((activeLoc?.present || []).join(', '))}" placeholder="ตัวละครที่อยู่ในฉาก (คั่นด้วยจุลภาค)" />
          <div style="display:flex;gap:8px">
            <button type="button" class="sc-btn sc-btn-primary" style="flex:1" data-sc-action="world-save-ctx">บันทึกบริบท</button>
            <button type="button" class="sc-btn" data-sc-action="world-toggle-ctx">ยกเลิก</button>
          </div>
        </div>
      ` : `
        <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:10px">
          <div class="sc-card-desc" style="flex:1">${esc(activeLoc?.description || w.liveScene.weather || 'ยังไม่ได้ใส่คำบรรยายบรรยากาศของฉากนี้')}</div>
          <button type="button" class="sc-btn" style="min-height:32px;padding:4px 10px;font-size:12px" data-sc-action="world-toggle-ctx"><i class="fa-solid fa-pen"></i> แก้บริบท</button>
        </div>
      `}
    </div>

    <div class="sc-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div>
          <h3 class="sc-card-title">ผังโครงสร้างสถานที่ (${w.locations.length} จุด)</h3>
          <div style="font-size:11px;color:var(--sc-text-muted)">ย่อ-ขยายได้ไม่รก · วาดผังอัตโนมัติ 0 API · กันชื่อซ้ำ</div>
        </div>
        <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap">
          ${parentCount > 0 ? `
            <button type="button" class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="world-collapse-all">ย่อทั้งหมด</button>
            <button type="button" class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="world-expand-all">ขยายทั้งหมด</button>
          ` : ''}
          <button type="button" class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="world-dedup-locs"><i class="fa-solid fa-broom"></i> ตรวจรวมที่ซ้ำ</button>
        </div>
      </div>

      <div class="sc-segbar">
        <button type="button" class="sc-seg-btn ${ws.mapViewMode === 'visual' ? 'is-active' : ''}" data-sc-action="world-map-view" data-mode="visual"><i class="fa-solid fa-diagram-project"></i> แผนที่ภาพ (0 API)</button>
        <button type="button" class="sc-seg-btn ${ws.mapViewMode === 'tree' ? 'is-active' : ''}" data-sc-action="world-map-view" data-mode="tree"><i class="fa-solid fa-list-tree"></i> รายการย่อขยาย</button>
      </div>

      ${ws.mapViewMode === 'visual' ? visualMapHtml : locationsTreeHtml}
    </div>

    <div class="sc-card">
      <h3 class="sc-card-title">สำรวจพื้นที่เชื่อมต่อ (AI Explorer)</h3>
      <input id="sc-world-explore-hint" class="sc-input" placeholder="ทิศทางที่อยากสำรวจ เช่น ชั้น 2, ห้องครัว, ระเบียง, ดาดฟ้า..." />
      <button type="button" class="sc-btn sc-btn-primary" data-sc-action="world-suggest-rooms" ${ws.suggestLoading ? 'disabled' : ''}>
        <i class="fa-solid fa-sparkles"></i> ${ws.suggestLoading ? 'กำลังคิดจุดเชื่อม...' : 'ให้ AI เสนอจุดเชื่อม (ห้ามซ้ำเดิม)'}
      </button>
      ${ws.suggestedRooms.length ? ws.suggestedRooms.map((s, idx) => `
        <div class="sc-item-card">
          <div style="font-size:13px;font-weight:700">${esc(s.name)}</div>
          <div class="sc-card-desc">${esc(s.description || '')}</div>
          <div style="display:flex;gap:6px">
            <button type="button" class="sc-btn" style="flex:1;min-height:34px;font-size:12px" data-sc-action="world-accept-suggest" data-idx="${idx}" data-travel="0">เพิ่มลงแผนที่</button>
            <button type="button" class="sc-btn sc-btn-primary" style="flex:1;min-height:34px;font-size:12px" data-sc-action="world-accept-suggest" data-idx="${idx}" data-travel="1">เพิ่มและไปเลย</button>
          </div>
        </div>
      `).join('') : ''}
    </div>

    <div class="sc-card">
      <h3 class="sc-card-title">+ เพิ่มโซน / ชั้น / ห้องย่อยเอง</h3>
      <input id="sc-world-new-name" class="sc-input" placeholder="ชื่อสถานที่ เช่น บ้านทาวน์เฮ้าส์, ชั้น 1, ห้องครัว..." />
      <select id="sc-world-new-parent" class="sc-select">
        <option value="">โซนระดับบนสุด (ไม่มีโซนแม่)</option>
        ${orderedNodes.map(({ node: l, depth }) => `<option value="${esc(l.id)}" ${ws.prefillParentId === l.id ? 'selected' : ''}>${'— '.repeat(depth)}${esc(getLocationBreadcrumb(w.locations, l.id) || l.name)}</option>`).join('')}
      </select>
      <input id="sc-world-new-desc" class="sc-input" placeholder="คำอธิบายละเอียด เช่น บ้าน 2 ชั้นสไตล์โมเดิร์นอบอุ่นในหมู่บ้าน..." />
      <div style="display:flex;gap:8px">
        <button type="button" class="sc-btn" style="flex:1" data-sc-action="world-add-loc" data-travel="0">เพิ่มลงแผนที่</button>
        <button type="button" class="sc-btn sc-btn-primary" style="flex:1" data-sc-action="world-add-loc" data-travel="1">เพิ่มและไปเลย</button>
      </div>
    </div>
  `;
}

/* ──────────────────────── 3. PROSE v2 (FRESHNESS HERO + LOCAL THAI HEAT + DIFF) ──────────────────────── */
export async function renderProsePane(settings, chatIdOrP3, maybeP3) {
  const chatId = typeof chatIdOrP3 === 'string' ? chatIdOrP3 : 'default';
  const p3 = typeof chatIdOrP3 === 'string' ? maybeP3 : chatIdOrP3;
  const modSt = settings.modules.prose || { enabled: true, mode: 'passive' };
  const cfg = { ...createDefaultProseConfig(), ...(settings.prose || {}) };
  const chatState = await storage.loadChatState(chatId);
  const ps = p3.prose;
  const directive = buildProseDirective(cfg);
  const savedHot = Array.isArray(chatState.prose?.hotPhrases) ? chatState.prose.hotPhrases : [];
  const scanRes =
    ps.heatResult ||
    (savedHot.length ? { hits: savedHot, scannedMessages: cfg.scanDepth || 8, fromAutoScan: true } : null);
  const hotHits = (scanRes?.hits || []).filter((h) => h.heat === 'hot').length;

  const topHeader = `
    <div class="sc-card">
      <div class="sc-row" style="border:none;padding:0">
        <div style="display:flex;align-items:center;gap:11px;min-width:0;flex:1">
          <span class="sc-squircle"><i class="fa-solid fa-feather-pointed"></i></span>
          <div class="sc-row-info">
            <div class="sc-row-name">Prose Guard · คุมสำนวนภาษาไทย</div>
            <div class="sc-row-sub">ฉีด Top ${directive.injectedCount}/${cfg.topNCap} (กัน Pink Elephant) · <span class="sc-mono">${directive.tokens}t</span></div>
          </div>
        </div>
        ${renderSwitchHtml('prose', modSt.enabled)}
      </div>
      ${renderInlineAutoScanStripHtml({ taskId: 'prose', settings, chatState, chatId })}
    </div>
  `;

  const segBar = `
    <div class="sc-segbar">
      <button type="button" class="sc-seg-btn ${ps.subTab === 'scan' ? 'is-active' : ''}" data-sc-action="prose-subtab" data-subtab="scan">ตรวจคำซ้ำ (ฟรี)</button>
      <button type="button" class="sc-seg-btn ${ps.subTab === 'library' ? 'is-active' : ''}" data-sc-action="prose-subtab" data-subtab="library">คลังคำแบน (${cfg.bannedPermanent.length + cfg.coolingPool.length})</button>
      <button type="button" class="sc-seg-btn ${ps.subTab === 'rewrite' ? 'is-active' : ''}" data-sc-action="prose-subtab" data-subtab="rewrite">Rewriter Diff</button>
    </div>
  `;

  const statusHtml = ps.error
    ? `<div class="sc-card" style="border-color:var(--sc-danger);color:var(--sc-danger);font-size:12px">${esc(ps.error)}</div>`
    : ps.statusMsg
      ? `<div class="sc-card" style="border-color:var(--sc-ok);color:var(--sc-ok);font-size:12px">${esc(ps.statusMsg)}</div>`
      : '';

  if (ps.subTab === 'library') {
    return `
      ${topHeader}${segBar}${statusHtml}
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;font-size:12.5px">
          <span>Anti-Pink-Elephant Top-N Cap</span>
          <strong class="sc-mono" style="color:var(--sc-accent)">สูงสุด ${cfg.topNCap} คำ/เทิร์น</strong>
        </div>
        <input type="range" min="2" max="15" step="1" value="${cfg.topNCap}" data-sc-change="prose-topn" />
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <input id="sc-prose-add-phrase" class="sc-input" placeholder="คำซ้ำที่อยากเลี่ยง..." />
          <input id="sc-prose-add-alt" class="sc-input" placeholder="แนวทางให้ใช้แทน..." />
        </div>
        <div style="display:flex;gap:8px">
          <button type="button" class="sc-btn sc-btn-primary" style="flex:1" data-sc-action="prose-add-perm">+ แบนถาวร</button>
          <button type="button" class="sc-btn" style="flex:1" data-sc-action="prose-add-cool">+ พัก ${cfg.coolingTurns} เทิร์น</button>
        </div>
      </div>

      <div class="sc-card">
        <h3 class="sc-card-title">พักชั่วคราว (Cooling Pool · ${cfg.coolingPool.length})</h3>
        ${cfg.coolingPool.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีคำใน Cooling Pool (นับถอยหลังปลดแบนอัตโนมัติทุกเทิร์น)</p>'
          : cfg.coolingPool
              .map(
                (c) => `
              <div class="sc-row">
                <div class="sc-row-info"><div class="sc-row-name">${esc(c.phrase)} · <span class="sc-mono" style="color:var(--sc-accent)">เหลือ ${c.turnsLeft} เทิร์น</span></div><div class="sc-row-sub">${esc(c.alt || '')}</div></div>
                <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="prose-remove-cool" data-phrase="${esc(c.phrase)}"><i class="fa-solid fa-xmark" style="font-size:11px"></i></button>
              </div>
            `
              )
              .join('')}
      </div>

      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <h3 class="sc-card-title">แบนถาวร (${cfg.bannedPermanent.length}) · Whitelist (${cfg.whitelist.length})</h3>
          <div style="display:flex;gap:6px">
            <button type="button" class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px" data-sc-action="prose-export">Export</button>
            <label class="sc-btn" style="min-height:30px;padding:3px 9px;font-size:11px;cursor:pointer">Import<input type="file" accept=".json" style="display:none" data-sc-change="prose-import" /></label>
          </div>
        </div>
        ${cfg.bannedPermanent
          .map(
            (b) => `
          <div class="sc-row">
            <div class="sc-row-info"><div class="sc-row-name">${esc(b.phrase)}</div><div class="sc-row-sub">${esc(b.alt || 'เปลี่ยนวิธีบรรยาย')}</div></div>
            <button type="button" class="sc-icon-btn" style="width:30px;height:30px" data-sc-action="prose-remove-perm" data-phrase="${esc(b.phrase)}"><i class="fa-solid fa-trash" style="font-size:11px"></i></button>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  if (ps.subTab === 'rewrite') {
    const latest = getLatestAssistantMessage();
    const paras = latest ? splitParagraphs(latest.msg.mes) : [];
    const selectedIdx = Math.min(ps.selectedParaIdx || 0, Math.max(0, paras.length - 1));
    return `
      ${topHeader}${segBar}${statusHtml}
      <div class="sc-card">
        <h3 class="sc-card-title">เกลาสำนวนเฉพาะย่อหน้า (Before / After Diff)</h3>
        ${paras.length === 0
          ? '<p class="sc-card-desc">ยังไม่มีข้อความของ AI ในแชทปัจจุบันให้เลือกปรับสำนวน</p>'
          : `
            <select class="sc-select" data-sc-change="prose-select-para">
              ${paras.map((p, idx) => `<option value="${idx}" ${idx === selectedIdx ? 'selected' : ''}>ย่อหน้าที่ ${idx + 1}: ${esc(p.slice(0, 52))}...</option>`).join('')}
            </select>
            <div style="display:flex;gap:8px">
              <select class="sc-select" style="flex:1" data-sc-change="prose-rewrite-style">
                ${Object.values(PROSE_REWRITE_STYLES)
                  .map((s) => `<option value="${s.id}" ${ps.rewriteStyle === s.id ? 'selected' : ''}>${esc(s.label)}</option>`)
                  .join('')}
              </select>
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="prose-run-rewrite" ${ps.loading ? 'disabled' : ''}>${ps.loading ? 'กำลังเกลา...' : 'เกลาสำนวน'}</button>
            </div>
            <input id="sc-prose-rw-note" class="sc-input" placeholder="คำสั่งเสริม เช่น ลดคำว่าขบกราม เพิ่มภาษากาย..." />
          `}
      </div>
      ${ps.rewriteDiff ? `
        <div class="sc-hero-card">
          <div style="font-size:13px;font-weight:700">Before / After Diff · ${esc(ps.rewriteDiff.styleLabel)}</div>
          <div class="sc-card-desc" style="text-decoration:line-through;opacity:.75">${esc(ps.rewriteDiff.original)}</div>
          <div class="sc-behavior-box">${esc(ps.rewriteDiff.rewritten)}</div>
          <button type="button" class="sc-btn sc-btn-primary" data-sc-action="prose-apply-rewrite">แทนที่ย่อหน้านี้ในแชท ST ทันที</button>
        </div>
      ` : ''}
    `;
  }

  return `
    ${topHeader}${segBar}${statusHtml}
    <div class="sc-hero-card">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-size:11.5px;color:var(--sc-accent);font-weight:700">Zero-Cost Local Thai Heat Detector</div>
          <div style="font-size:15.5px;font-weight:800;margin-top:2px">สแกนคำซ้ำภาษาไทยฟรีในเครื่อง (0 API)</div>
        </div>
        ${scanRes ? `<div class="sc-mono" style="font-size:13px;font-weight:700;color:${hotHits ? 'var(--sc-danger)' : 'var(--sc-ok)'}">${scanRes.hits.length} คำซ้ำ</div>` : ''}
      </div>
      <div style="display:flex;gap:8px">
        <select class="sc-select" style="flex:1" data-sc-change="prose-scan-depth">
          ${PROSE_SCAN_DEPTHS.map((d) => `<option value="${d}" ${cfg.scanDepth === d ? 'selected' : ''}>สแกนย้อนหลัง ${d} ข้อความ</option>`).join('')}
        </select>
        <button type="button" class="sc-btn sc-btn-primary" data-sc-action="prose-run-local-scan">สแกนฟรีตอนนี้</button>
      </div>
      <label style="display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:var(--sc-input-bg);border:1px solid var(--sc-border);font-size:11.5px;cursor:pointer">
        <input type="checkbox" data-sc-change="prose-auto-apply" ${cfg.autoApplyEnabled ? 'checked' : ''} style="width:15px;height:15px;accent-color:var(--sc-accent)" />
        <span>เมื่อ Auto-Scan พบคำซ้ำ ≥ ${cfg.autoApplyThreshold || 3} ครั้ง ให้ส่งเข้า Cooling Pool อัตโนมัติ</span>
      </label>
    </div>

    ${scanRes ? `
      <div class="sc-card">
        <h3 class="sc-card-title">ผลการสแกน ${scanRes.scannedMessages} ข้อความล่าสุด</h3>
        ${scanRes.hits.length === 0
          ? '<p class="sc-card-desc">ภาษาสดใหม่มาก ยังไม่พบคำซ้ำหรือสำนวนจำเจ</p>'
          : scanRes.hits
              .map(
                (h) => `
              <div class="sc-item-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <div style="font-size:13px;font-weight:700">${esc(h.phrase)}</div>
                  <span class="sc-mono" style="font-size:12px;font-weight:700;color:${h.heat === 'hot' ? 'var(--sc-danger)' : 'var(--sc-accent)'}">×${h.count} · ${h.msgHits} แชท</span>
                </div>
                <div class="sc-progress-track"><div class="sc-progress-fill" style="width:${Math.min(100, h.count * 22)}%"></div></div>
                <div class="sc-card-desc">${esc(h.alt || '')}</div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="sc-btn" style="flex:1;min-height:32px;font-size:11.5px" data-sc-action="prose-quick-cool" data-phrase="${esc(h.phrase)}" data-alt="${esc(h.alt || '')}">พัก ${cfg.coolingTurns} เทิร์น</button>
                  <button type="button" class="sc-btn sc-btn-primary" style="flex:1;min-height:32px;font-size:11.5px" data-sc-action="prose-quick-ban" data-phrase="${esc(h.phrase)}" data-alt="${esc(h.alt || '')}">แบนถาวร</button>
                  <button type="button" class="sc-btn" style="min-height:32px;padding:4px 10px;font-size:11.5px" data-sc-action="prose-quick-wl" data-phrase="${esc(h.phrase)}">ข้าม</button>
                </div>
              </div>
            `
              )
              .join('')}
      </div>
    ` : ''}

    <div class="sc-card">
      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700">
        <span>Directive ที่ฉีดอยู่ (Top-${directive.injectedCount} Cap)</span>
        <span class="sc-mono" style="color:var(--sc-accent)">${directive.tokens}t</span>
      </div>
      <pre class="sc-pre">${esc(directive.text || '0 tokens')}</pre>
    </div>
  `;
}

/* ──────────────────────── EVENT HANDLERS ──────────────────────── */
export async function handlePhase3Action({ action, dataset, dialog, p3, chatId, render }) {
  const settings = storage.getGlobalSettings();

  // Relations v3.5 actions
  if (action === 'rel-subtab' && dataset.subtab) {
    p3.relations.subTab = dataset.subtab;
    p3.relations.error = '';
    render();
    return true;
  }
  if (action === 'rel-select' && dataset.name) {
    p3.relations.selectedNpc = dataset.name;
    render();
    return true;
  }
  if (action === 'rel-web-view-mode' && dataset.mode) {
    p3.relations.webViewMode = dataset.mode === 'feelings' ? 'feelings' : 'status';
    p3.relations.selectedWebEdgeId = '';
    render();
    return true;
  }
  if (action === 'rel-web-filter' && dataset.filter) {
    p3.relations.webFilter = dataset.filter;
    p3.relations.webTypeFilter = '';
    p3.relations.selectedWebEdgeId = '';
    render();
    return true;
  }
  if (action === 'rel-web-type-filter') {
    const nextType = dataset.type || '';
    p3.relations.webTypeFilter = p3.relations.webTypeFilter === nextType ? '' : nextType;
    if (p3.relations.webTypeFilter) p3.relations.webFilter = 'all';
    p3.relations.selectedWebEdgeId = '';
    render();
    return true;
  }
  if (action === 'rel-web-reset-pos') {
    const state = await storage.loadChatState(chatId);
    state.relations.webPositions = {};
    await storage.saveChatState(chatId, state);
    p3.relations.statusMsg = 'รีเซ็ตผังใยสัมพันธ์กลับตำแหน่งวงกลมตั้งต้นแล้ว';
    render();
    return true;
  }
  if (action === 'rel-web-node' && dataset.id) {
    p3.relations.selectedWebNodeId = dataset.id === '__player__' ? '' : dataset.id;
    p3.relations.selectedWebEdgeId = '';
    render();
    return true;
  }
  if (action === 'rel-web-edge' && dataset.id) {
    p3.relations.selectedWebEdgeId = dataset.id;
    p3.relations.selectedWebNodeId = '';
    render();
    return true;
  }
  if (action === 'rel-web-open-npc' && dataset.name) {
    p3.relations.selectedNpc = dataset.name;
    p3.relations.subTab = 'mind';
    render();
    return true;
  }
  if (action === 'rel-link-add') {
    const from = dialog?.querySelector('#sc-link-from')?.value || '';
    const to = dialog?.querySelector('#sc-link-to')?.value || '';
    const type = dialog?.querySelector('#sc-link-type')?.value || 'friend';
    const strength = Number(dialog?.querySelector('#sc-link-strength')?.value || 50);
    const label = dialog?.querySelector('#sc-link-label')?.value?.trim() || '';
    const note = dialog?.querySelector('#sc-link-note')?.value?.trim() || '';
    if (!from || !to || from === to) {
      p3.relations.error = 'กรุณาเลือกตัวละคร 2 คนที่ต่างกัน';
      render();
      return true;
    }
    const state = await storage.loadChatState(chatId);
    const up = upsertNpcLink(state.relations?.links || [], { from, to, type, strength, label, note });
    state.relations.links = up.links;
    await storage.saveChatState(chatId, state);
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: p3.relations.selectedNpc });
    p3.relations.error = '';
    p3.relations.statusMsg = up.updated ? `อัปเดตสายสัมพันธ์ ${from} ↔ ${to} แล้ว` : `เพิ่มสายสัมพันธ์ ${from} ↔ ${to} บนผังแล้ว`;
    render();
    return true;
  }
  if (action === 'rel-link-pin' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const existingLinks = state.relations?.links || [];
    const targetLink = existingLinks.find((l) => l && l.id === dataset.id);
    const nextPinned = !targetLink?.pinned;
    state.relations.links = toggleNpcLinkPin(existingLinks, dataset.id);
    await storage.saveChatState(chatId, state);
    p3.relations.statusMsg = nextPinned
      ? 'ปักหมุดล็อคเส้นความสัมพันธ์แล้ว (AI สแกนจะไม่เขียนทับ)'
      : 'ปลดล็อคเส้นความสัมพันธ์แล้ว';
    render();
    return true;
  }
  if (action === 'rel-link-del' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    state.relations.links = removeNpcLink(state.relations?.links || [], dataset.id);
    await storage.saveChatState(chatId, state);
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: p3.relations.selectedNpc });
    if (p3.relations.selectedWebEdgeId === dataset.id) p3.relations.selectedWebEdgeId = '';
    p3.relations.statusMsg = 'ลบเส้นความสัมพันธ์แล้ว';
    render();
    return true;
  }
  if (action === 'rel-analyze-links-ai') {
    p3.relations.webLinkLoading = true;
    p3.relations.error = '';
    render();
    try {
      const scopeMode = ['recent', 'first', 'range', 'all'].includes(p3.relations.webScanScope)
        ? p3.relations.webScanScope
        : 'recent';
      const scanDepth = Math.max(3, Math.min(200, Number(p3.relations.webScanCount) || 20));
      const rangeStart = Math.max(1, Number(p3.relations.webScanStart) || 1);
      const rangeEnd = Math.max(rangeStart, Number(p3.relations.webScanEnd) || 30);
      const res = await analyzeNpcLinksSeparateLane({
        apiConfig: settings.api,
        chatId,
        chatMessages: getSTChatMessages(),
        scanDepth,
        scopeMode,
        rangeStart,
        rangeEnd,
      });
      await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: p3.relations.selectedNpc });
      p3.relations.statusMsg = `AI สแกนใยสัมพันธ์สำเร็จ (${res.count} เส้น · ${res.scopeLabel || scopeMode})`;
    } catch (err) {
      p3.relations.error = err?.message || 'วิเคราะห์ใยสัมพันธ์ไม่สำเร็จ';
    } finally {
      p3.relations.webLinkLoading = false;
      render();
    }
    return true;
  }
  if (action === 'rel-toggle-add-npc') {
    p3.relations.showAddNpc = !p3.relations.showAddNpc;
    render();
    return true;
  }
  if (action === 'rel-toggle-add-mood') {
    p3.relations.showAddMood = !p3.relations.showAddMood;
    render();
    return true;
  }
  if (action === 'rel-toggle-add-ms') {
    p3.relations.showAddMilestone = !p3.relations.showAddMilestone;
    render();
    return true;
  }
  if (action === 'rel-add') {
    const name = dialog?.querySelector('#sc-rel-new-name')?.value?.trim();
    const role = dialog?.querySelector('#sc-rel-new-role')?.value || 'love_interest';
    if (!name) return true;
    const state = await storage.loadChatState(chatId);
    if (!state.relations.npcs[name]) {
      state.relations.npcs[name] = createRelationProfile(name, { role });
      state.castSetup = { ...ensureCastSetupShape(state.castSetup), configured: true };
      await storage.saveChatState(chatId, state);
    }
    p3.relations.selectedNpc = name;
    p3.relations.showAddNpc = false;
    p3.relations.statusMsg = `เพิ่มตัวละคร ${name} แล้ว`;
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: name });
    render();
    return true;
  }
  if (action === 'rel-toggle-cast-setup') {
    p3.relations.showCastSetup = !p3.relations.showCastSetup;
    render();
    return true;
  }
  if (action === 'rel-set-cast-mode' && dataset.mode) {
    const state = await storage.loadChatState(chatId);
    const prev = ensureCastSetupShape(state.castSetup);
    state.castSetup = ensureCastSetupShape({
      ...prev,
      mode: dataset.mode,
      allowAutoNewNpcs: dataset.mode === 'rpg',
    });
    await storage.saveChatState(chatId, state);
    p3.relations.statusMsg = `เปลี่ยนโหมดโลกเป็น "${STORY_CAST_MODES.find((m) => m.id === dataset.mode)?.label || dataset.mode}" แล้ว`;
    render();
    return true;
  }
  if (action === 'rel-import-card-char') {
    const cardChar = detectPrimaryCardCharacter();
    if (!cardChar?.name) return true;
    const state = await storage.loadChatState(chatId);
    if (!state.relations.npcs[cardChar.name]) {
      state.relations.npcs[cardChar.name] = createRelationProfile(cardChar.name, {
        role: cardChar.role,
        presetId: cardChar.presetId,
        mood: cardChar.mood,
      });
    }
    state.castSetup = { ...ensureCastSetupShape(state.castSetup), configured: true, scannedAt: Date.now() };
    await storage.saveChatState(chatId, state);
    p3.relations.selectedNpc = cardChar.name;
    p3.relations.showCastSetup = false;
    p3.relations.statusMsg = `ดึงตัวละครหลัก "${cardChar.name}" จากการ์ดเข้า Relations แล้ว (0 API)`;
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cardChar.name });
    render();
    return true;
  }
  if (action === 'rel-scan-cast-ai') {
    const state = await storage.loadChatState(chatId);
    const castSetup = ensureCastSetupShape(state.castSetup);
    const customRule = dialog?.querySelector('#sc-cast-custom-rule')?.value?.trim() || castSetup.customRule;
    state.castSetup = { ...castSetup, customRule };
    await storage.saveChatState(chatId, state);
    p3.relations.castScanLoading = true;
    p3.relations.error = '';
    render();
    try {
      p3.relations.castScanCandidates = await scanCastFromContextSeparateLane({
        apiConfig: settings.api,
        chatMessages: getSTChatMessages(),
        mode: castSetup.mode,
        customRule,
        scanDepth: settings.relations?.scanDepth || 10,
      });
      p3.relations.statusMsg = `สแกนพบตัวละคร ${p3.relations.castScanCandidates.length} คน — ตรวจสอบแล้วกดยืนยันด้านล่าง`;
    } catch (err) {
      p3.relations.error = err?.message || 'สแกนตัวละครไม่สำเร็จ';
    } finally {
      p3.relations.castScanLoading = false;
      render();
    }
    return true;
  }
  if (action === 'rel-cast-toggle-cand') {
    const idx = Number(dataset.idx);
    if (p3.relations.castScanCandidates[idx]) {
      p3.relations.castScanCandidates[idx].selected = !p3.relations.castScanCandidates[idx].selected;
      render();
    }
    return true;
  }
  if (action === 'rel-cast-role-cand') {
    const idx = Number(dataset.idx);
    const c = p3.relations.castScanCandidates[idx];
    if (c) {
      c.role = c.role === 'supporting' ? 'love_interest' : 'supporting';
      render();
    }
    return true;
  }
  if (action === 'rel-cast-commit') {
    const chosen = (p3.relations.castScanCandidates || []).filter((c) => c.selected && c.name);
    if (!chosen.length) {
      p3.relations.error = 'กรุณาเลือกอย่างน้อย 1 ตัวละคร';
      render();
      return true;
    }
    const state = await storage.loadChatState(chatId);
    let added = 0;
    for (const c of chosen) {
      if (!state.relations.npcs[c.name]) {
        const prof = createRelationProfile(c.name, { role: c.role, presetId: c.presetId, mood: c.mood });
        if (c.loveLanguagePrimary) prof.loveLanguagePrimary = c.loveLanguagePrimary;
        if (c.intro) prof.lastThought = c.intro;
        state.relations.npcs[c.name] = prof;
        added += 1;
      }
    }
    state.castSetup = { ...ensureCastSetupShape(state.castSetup), configured: true, scannedAt: Date.now() };
    await storage.saveChatState(chatId, state);
    p3.relations.selectedNpc = chosen[0].name;
    p3.relations.castScanCandidates = [];
    p3.relations.showCastSetup = false;
    p3.relations.statusMsg = `นำเข้าตัวละคร ${added} คนเรียบร้อย (พร้อมซิงก์ร่วมกับ Phone Suite)`;
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: chosen[0].name });
    render();
    return true;
  }
  if (action === 'rel-mood-add') {
    const label = dialog?.querySelector('#sc-rel-mood-label')?.value?.trim();
    if (!label) return true;
    const intensity = Number(dialog?.querySelector('#sc-rel-mood-int')?.value || 70);
    const turnsLeft = Number(dialog?.querySelector('#sc-rel-mood-turns')?.value || 3);
    const thought = dialog?.querySelector('#sc-rel-mood-thought')?.value?.trim() || '';
    const state = await storage.loadChatState(chatId);
    const cur = ensureRelationProfileShape(state.relations.npcs[p3.relations.selectedNpc], p3.relations.selectedNpc);
    cur.activeMoods = [createActiveMood({ label, intensity, turnsLeft, thought }), ...cur.activeMoods].slice(0, 4);
    state.relations.npcs[cur.name] = cur;
    await storage.saveChatState(chatId, state);
    p3.relations.showAddMood = false;
    p3.relations.statusMsg = `เพิ่มอารมณ์ "${label}" (${intensity}%) แล้ว`;
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cur.name });
    render();
    return true;
  }
  if (action === 'rel-mood-nudge' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const cur = state.relations.npcs[p3.relations.selectedNpc];
    if (!cur) return true;
    state.relations.npcs[p3.relations.selectedNpc] = nudgeActiveMoodIntensity(cur, dataset.id, Number(dataset.delta || 0));
    await storage.saveChatState(chatId, state);
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: p3.relations.selectedNpc });
    render();
    return true;
  }
  if (action === 'rel-mood-del' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const cur = ensureRelationProfileShape(state.relations.npcs[p3.relations.selectedNpc], p3.relations.selectedNpc);
    cur.activeMoods = cur.activeMoods.filter((m) => m.id !== dataset.id);
    state.relations.npcs[cur.name] = cur;
    await storage.saveChatState(chatId, state);
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cur.name });
    render();
    return true;
  }
  if (action === 'rel-ms-add') {
    const text = dialog?.querySelector('#sc-rel-ms-text')?.value?.trim();
    if (!text) return true;
    const state = await storage.loadChatState(chatId);
    const cur = ensureRelationProfileShape(state.relations.npcs[p3.relations.selectedNpc], p3.relations.selectedNpc);
    cur.milestones.unshift(createMilestone({ text, storyTime: state.storyClock?.time || 'บันทึกเอง', pinned: true }));
    state.relations.npcs[cur.name] = cur;
    await storage.saveChatState(chatId, state);
    p3.relations.showAddMilestone = false;
    p3.relations.statusMsg = 'ปักหมุดเหตุการณ์สำคัญแล้ว';
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cur.name });
    render();
    return true;
  }
  if (action === 'rel-ms-pin' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const cur = ensureRelationProfileShape(state.relations.npcs[p3.relations.selectedNpc], p3.relations.selectedNpc);
    cur.milestones = cur.milestones.map((m) => (m.id === dataset.id ? { ...m, pinned: !m.pinned } : m));
    state.relations.npcs[cur.name] = cur;
    await storage.saveChatState(chatId, state);
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cur.name });
    render();
    return true;
  }
  if (action === 'rel-ms-del' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const cur = ensureRelationProfileShape(state.relations.npcs[p3.relations.selectedNpc], p3.relations.selectedNpc);
    cur.milestones = cur.milestones.filter((m) => m.id !== dataset.id);
    state.relations.npcs[cur.name] = cur;
    await storage.saveChatState(chatId, state);
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cur.name });
    render();
    return true;
  }
  if (action === 'rel-nudge' && dataset.axis) {
    const delta = Number(dataset.delta || 0);
    const state = await storage.loadChatState(chatId);
    const cur = state.relations.npcs[p3.relations.selectedNpc];
    if (!cur) return true;
    const maxDelta = Number(settings.relations?.maxDelta || 120);
    const applied = applyRelationDeltaWithGuard(cur, {
      deltas: { [dataset.axis]: delta },
      reason: `ปรับมือ (${delta > 0 ? `+${delta}` : delta})`,
      maxDelta,
    });
    state.relations.npcs[p3.relations.selectedNpc] = applied.profile;
    await storage.saveChatState(chatId, state);
    p3.relations.statusMsg = applied.changes.some((c) => c.clamped)
      ? `ปรับค่าแล้ว (Delta Guard คุมเพดาน ±${maxDelta})`
      : 'อัปเดตค่าความสัมพันธ์แล้ว';
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cur.name });
    render();
    return true;
  }
  if (action === 'rel-del-diary' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const cur = state.relations.npcs[p3.relations.selectedNpc];
    if (cur && Array.isArray(cur.diary)) {
      cur.diary = cur.diary.filter((d) => d.id !== dataset.id);
      await storage.saveChatState(chatId, state);
    }
    render();
    return true;
  }
  if (action === 'rel-analyze-ai') {
    p3.relations.loading = true;
    p3.relations.error = '';
    render();
    try {
      const results = await analyzeRelationsSeparateLane({
        apiConfig: settings.api,
        chatId,
        chatMessages: getSTChatMessages(),
        targetName: p3.relations.selectedNpc,
        scanDepth: settings.relations?.scanDepth || 6,
        maxDelta: settings.relations?.maxDelta || 120,
      });
      p3.relations.statusMsg = `วิเคราะห์สำเร็จ (${results.length} ตัวละคร)`;
      await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: p3.relations.selectedNpc });
    } catch (err) {
      p3.relations.error = err?.message || 'วิเคราะห์ความสัมพันธ์ไม่สำเร็จ';
    } finally {
      p3.relations.loading = false;
      render();
    }
    return true;
  }

  // World Atlas & Tactical Bag v3.5 actions
  if (action === 'world-subtab' && dataset.subtab) {
    p3.world.subTab = dataset.subtab;
    p3.world.error = '';
    render();
    return true;
  }
  if (action === 'world-bag-owner' && dataset.owner) {
    p3.world.bagOwner = dataset.owner;
    render();
    return true;
  }
  if (action === 'world-toggle-ctx') {
    p3.world.editingContext = !p3.world.editingContext;
    render();
    return true;
  }
  if (action === 'world-save-ctx') {
    const desc = dialog?.querySelector('#sc-world-ctx-desc')?.value?.trim() || '';
    const presentRaw = dialog?.querySelector('#sc-world-ctx-present')?.value || '';
    const present = presentRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    const cur = w.locations.find((l) => l.id === w.currentLocationId);
    if (cur) {
      cur.description = desc;
      cur.present = present;
    }
    w.liveScene.weather = desc;
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.editingContext = false;
    p3.world.statusMsg = 'อัปเดตบริบทพิกัดปัจจุบันแล้ว';
    render();
    return true;
  }
  if (action === 'world-loc-travel' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    const res = travelToWorldLocation(w, dataset.id, { withNarration: w.travelNarration });
    state.world = res.world;
    if (res.breadcrumb) state.storyClock.location = res.breadcrumb;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    if (res.narration) insertWorldActionToSTInput(res.narration);
    p3.world.statusMsg = `ย้ายพิกัดไปยัง "${res.target?.name}"${res.narration ? ' + ใส่คำบรรยายลงช่องพิมพ์แล้ว' : ''}`;
    render();
    return true;
  }
  if (action === 'world-loc-sub' && dataset.id) {
    p3.world.prefillParentId = dataset.id;
    p3.world.statusMsg = 'เลือกโซนแม่เรียบร้อย — กรอกชื่อห้องย่อยด้านล่างได้เลย';
    render();
    return true;
  }
  if (action === 'world-loc-pin' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.locations = w.locations.map((l) => (l.id === dataset.id ? { ...l, pinned: !l.pinned } : l));
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (action === 'world-loc-del' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.locations = w.locations.filter((l) => l.id !== dataset.id);
    if (w.currentLocationId === dataset.id) w.currentLocationId = w.locations[0]?.id || '';
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (action === 'world-map-view' && dataset.mode) {
    p3.world.mapViewMode = dataset.mode === 'tree' ? 'tree' : 'visual';
    render();
    return true;
  }
  if (action === 'world-map-select' && dataset.id) {
    p3.world.selectedMapNodeId = dataset.id;
    p3.world.selectedTokenName = '';
    render();
    return true;
  }
  if (action === 'world-token-select' && dataset.name) {
    p3.world.selectedMapNodeId = dataset.loc || p3.world.selectedMapNodeId;
    p3.world.selectedTokenName = dataset.name;
    p3.world.statusMsg = `เลือกเหรียญตัวละคร "${dataset.name}" — เลือกห้องปลายทางใน Inspector ด้านล่างเพื่อย้าย`;
    render();
    return true;
  }
  if (action === 'world-place-here' && dataset.name && dataset.loc) {
    const state = await storage.loadChatState(chatId);
    state.world = moveNpcToLocation(state.world, dataset.name, dataset.loc);
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = `วาง "${dataset.name}" ลงห้องนี้แล้ว`;
    render();
    return true;
  }
  if (action === 'world-npc-lock-toggle' && dataset.name) {
    const state = await storage.loadChatState(chatId);
    const res = toggleNpcPlacementLock(state.world, dataset.name);
    state.world = res.world;
    await storage.saveChatState(chatId, state);
    p3.world.statusMsg = res.locked
      ? `ล็อคตำแหน่ง "${dataset.name}" แล้ว (AI สแกน/จัดวางจะไม่ย้าย)`
      : `ปลดล็อคตำแหน่ง "${dataset.name}" แล้ว`;
    render();
    return true;
  }
  if (action === 'world-item-pickup' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const res = pickUpRoomItem(state.world, dataset.id, 'ผู้เล่น');
    state.world = res.world;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = res.item ? `เก็บ "${res.item.name}" เข้ากระเป๋าแล้ว` : 'เก็บสิ่งของแล้ว';
    render();
    return true;
  }
  if (action === 'world-item-drop-new' && dataset.loc) {
    const name = dialog?.querySelector('#sc-world-room-drop-name')?.value?.trim();
    if (!name) return true;
    const state = await storage.loadChatState(chatId);
    const res = dropItemInRoom(state.world, { name, qty: 1, locationId: dataset.loc });
    state.world = res.world;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = `วาง "${name}" ทิ้งไว้ในห้องนี้แล้ว`;
    render();
    return true;
  }
  if (action === 'world-autoplace-local') {
    const state = await storage.loadChatState(chatId);
    const res = inferLocalNpcPlacements(state.world, getSTChatMessages(), Object.keys(state.relations?.npcs || {}));
    state.world = res.world;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg =
      res.placedCount > 0
        ? `จัดวางตำแหน่งตัวละครอัตโนมัติ ${res.placedCount} คนแล้ว (0 API)`
        : 'ยังไม่พบชื่อตัวละครและสถานที่ในข้อความล่าสุด — ลองกด "AI จัดวาง NPC"';
    render();
    return true;
  }
  if (action === 'world-autoplace-ai') {
    p3.world.autoPlaceLoading = true;
    p3.world.error = '';
    render();
    try {
      const state = await storage.loadChatState(chatId);
      const res = await autoPlaceNpcsSeparateLane({
        apiConfig: settings.api,
        chatId,
        chatMessages: getSTChatMessages(),
        knownNpcNames: Object.keys(state.relations?.npcs || {}),
        scanDepth: Math.max(8, Number(settings.world?.scanDepth) || 12),
      });
      await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
      p3.world.statusMsg = `AI จัดวางตัวละคร ${res.placedCount} คนบนแผนที่แล้ว${res.createdRooms ? ` (+สร้างห้องใหม่ ${res.createdRooms})` : ''}`;
    } catch (err) {
      p3.world.error = err?.message || 'AI จัดวางตำแหน่งไม่สำเร็จ';
    } finally {
      p3.world.autoPlaceLoading = false;
      render();
    }
    return true;
  }
  if (action === 'world-map-zoom') {
    const cur = p3.world.mapZoom || 1;
    if (dataset.dir === 'in') p3.world.mapZoom = Math.min(1.4, Number((cur + 0.15).toFixed(2)));
    else if (dataset.dir === 'out') p3.world.mapZoom = Math.max(0.65, Number((cur - 0.15).toFixed(2)));
    else p3.world.mapZoom = 1;
    render();
    return true;
  }
  if (action === 'world-loc-collapse' && dataset.id) {
    const list = Array.isArray(p3.world.collapsedLocIds) ? p3.world.collapsedLocIds : [];
    p3.world.collapsedLocIds = list.includes(dataset.id)
      ? list.filter((id) => id !== dataset.id)
      : [...list, dataset.id];
    render();
    return true;
  }
  if (action === 'world-collapse-all') {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    const ordered = flattenLocationTree(w.locations);
    p3.world.collapsedLocIds = ordered.filter((n) => n.childCount > 0).map((n) => n.node.id);
    render();
    return true;
  }
  if (action === 'world-expand-all') {
    p3.world.collapsedLocIds = [];
    render();
    return true;
  }
  if (action === 'world-dedup-locs') {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    const res = deduplicateWorldLocations(w.locations, w.currentLocationId);
    w.locations = res.locations;
    w.currentLocationId = res.currentLocationId;
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = res.mergedCount > 0 ? `ตรวจพบและรวมสถานที่ซ้ำ ${res.mergedCount} จุดเรียบร้อยแล้ว` : 'แผนที่สะอาดดีแล้ว ไม่มีชื่อสถานที่ซ้ำกัน';
    render();
    return true;
  }
  if (action === 'world-add-loc') {
    const name = dialog?.querySelector('#sc-world-new-name')?.value?.trim();
    const parentId = dialog?.querySelector('#sc-world-new-parent')?.value || '';
    const description = dialog?.querySelector('#sc-world-new-desc')?.value?.trim() || '';
    if (!name) return true;
    const state = await storage.loadChatState(chatId);
    let w = ensureWorldStateShape(state.world);
    const up = upsertWorldLocation(w, { name, parentId, description, pinned: true }, { mergeOnDuplicate: true });
    w = up.world;
    const node = up.node;
    if (dataset.travel === '1' && node) {
      const res = travelToWorldLocation(w, node.id, { withNarration: w.travelNarration });
      w = res.world;
      if (res.narration) insertWorldActionToSTInput(res.narration);
      p3.world.statusMsg = up.wasMerged
        ? `พบสถานที่ "${node.name}" อยู่แล้ว — อัปเดตรายละเอียดแทนการสร้างซ้ำ และย้ายพิกัดไปที่นี่แล้ว`
        : `เพิ่ม "${name}" และย้ายพิกัดไปที่นี่แล้ว`;
    } else {
      p3.world.statusMsg = up.wasMerged
        ? `ป้องกันชื่อซ้ำ: พบ "${node?.name}" อยู่แล้ว จึงอัปเดตรายละเอียดเข้าไปในจุดเดิมแทน`
        : `เพิ่ม "${name}" ลงแผนที่แล้ว`;
    }
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.prefillParentId = '';
    render();
    return true;
  }
  if (action === 'world-suggest-rooms') {
    const hint = dialog?.querySelector('#sc-world-explore-hint')?.value || '';
    const state = await storage.loadChatState(chatId);
    p3.world.suggestLoading = true;
    p3.world.error = '';
    render();
    try {
      p3.world.suggestedRooms = await suggestConnectedLocationsSeparateLane({
        apiConfig: settings.api,
        worldData: state.world,
        directionHint: hint,
      });
    } catch (err) {
      p3.world.error = err?.message || 'ไม่สามารถเสนอจุดเชื่อมได้';
    } finally {
      p3.world.suggestLoading = false;
      render();
    }
    return true;
  }
  if (action === 'world-accept-suggest') {
    const item = p3.world.suggestedRooms[Number(dataset.idx)];
    if (!item) return true;
    const state = await storage.loadChatState(chatId);
    let w = ensureWorldStateShape(state.world);
    const up = upsertWorldLocation(
      w,
      {
        name: item.name,
        parentId: item.isSubRoom ? w.currentLocationId : '',
        description: item.description || '',
        pinned: true,
        iconType: item.iconType || 'room',
      },
      { mergeOnDuplicate: true }
    );
    w = up.world;
    if (dataset.travel === '1' && up.node) {
      const res = travelToWorldLocation(w, up.node.id, { withNarration: w.travelNarration });
      w = res.world;
      if (res.narration) insertWorldActionToSTInput(res.narration);
    }
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.suggestedRooms = p3.world.suggestedRooms.filter((_, i) => i !== Number(dataset.idx));
    p3.world.statusMsg = up.wasMerged
      ? `อัปเดตรายละเอียดเข้าสถานที่ "${up.node?.name}" เดิม (ไม่สร้างซ้ำ)`
      : `เพิ่ม "${item.name}" ลงแผนที่แล้ว`;
    render();
    return true;
  }
  if (action === 'world-inv-add') {
    const kind = dialog?.querySelector('#sc-inv-kind')?.value || 'item';
    const owner = dialog?.querySelector('#sc-inv-owner')?.value?.trim() || 'ฉากกลาง';
    const name = dialog?.querySelector('#sc-inv-name')?.value?.trim();
    const qty = Number(dialog?.querySelector('#sc-inv-qty')?.value || 1);
    const description = dialog?.querySelector('#sc-inv-desc')?.value?.trim() || '';
    if (!name) return true;
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.inventory.unshift(createWorldInventoryItem({ kind, owner, name, qty, description }));
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = `เพิ่ม "${name}" แล้ว`;
    render();
    return true;
  }
  if (action === 'world-inv-qty' && dataset.id) {
    const delta = Number(dataset.delta || 0);
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.inventory = w.inventory
      .map((i) => (i.id === dataset.id ? { ...i, qty: (Number(i.qty) || 1) + delta } : i))
      .filter((i) => i.qty > 0);
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (action === 'world-inv-equip' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.inventory = w.inventory.map((i) => (i.id === dataset.id ? { ...i, equipped: !i.equipped } : i));
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (action === 'world-inv-insert' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    const item = w.inventory.find((i) => i.id === dataset.id);
    if (item) {
      insertWorldActionToSTInput(`*หยิบ "${item.name}" ขึ้นมาดู${item.description ? ` (${item.description})` : ''}*`);
      p3.world.statusMsg = `ใส่ "${item.name}" ลงช่องพิมพ์ ST แล้ว`;
      render();
    }
    return true;
  }
  if (action === 'world-inv-use' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const res = consumeInventoryItem(state.world, dataset.id);
    state.world = res.world;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    if (res.narration) insertWorldActionToSTInput(res.narration);
    p3.world.statusMsg = `ใช้ "${res.item?.name}" 1 ชิ้นแล้ว (เหลือ ${res.remaining}) + ใส่ลงช่องพิมพ์`;
    render();
    return true;
  }
  if (action === 'world-inv-del' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.inventory = w.inventory.filter((i) => i.id !== dataset.id);
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (action === 'world-kb-add') {
    const category = dialog?.querySelector('#sc-wkb-cat')?.value || 'location';
    const owner = dialog?.querySelector('#sc-wkb-owner')?.value?.trim() || '';
    const name = dialog?.querySelector('#sc-wkb-name')?.value?.trim() || '';
    const description = dialog?.querySelector('#sc-wkb-desc')?.value?.trim() || '';
    if (!name) return true;
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.knowledgeBase.unshift(createWorldKbEntry({ category, owner, name, description, active: true }));
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = `เพิ่ม "${name}" เข้า World KB แล้ว`;
    render();
    return true;
  }
  if (action === 'world-kb-toggle' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.knowledgeBase = w.knowledgeBase.map((e) => (e.id === dataset.id ? { ...e, active: e.active === false } : e));
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (action === 'world-kb-del' && dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.knowledgeBase = w.knowledgeBase.filter((e) => e.id !== dataset.id);
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (action === 'world-scan-ai') {
    p3.world.loading = true;
    p3.world.error = '';
    render();
    try {
      const res = await scanWorldSeparateLane({
        apiConfig: settings.api,
        chatId,
        chatMessages: getSTChatMessages(),
        scanDepth: settings.world?.scanDepth || 10,
      });
      await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
      p3.world.statusMsg = `สแกนฉากสำเร็จ (${res.currentLocationName || 'อัปเดตพิกัด'}${res.placedCount ? ` · จัดวาง NPC ${res.placedCount}` : ''}${res.droppedCount ? ` · ของในห้อง +${res.droppedCount}` : ''} · +${res.addedInv} กระเป๋า · +${res.addedKb} KB)`;
    } catch (err) {
      p3.world.error = err?.message || 'สแกนฉากไม่สำเร็จ';
    } finally {
      p3.world.loading = false;
      render();
    }
    return true;
  }

  // Prose v2 actions
  if (action === 'prose-subtab' && dataset.subtab) {
    p3.prose.subTab = dataset.subtab;
    p3.prose.error = '';
    render();
    return true;
  }
  if (action === 'prose-run-local-scan') {
    const proseCfg = { ...createDefaultProseConfig(), ...(settings.prose || {}) };
    p3.prose.heatResult = scanLocalThaiProseHeat(getSTChatMessages(), proseCfg);
    p3.prose.statusMsg = `สแกนฟรีเสร็จแล้ว (ตรวจ ${p3.prose.heatResult.scannedMessages} ข้อความ · 0 API)`;
    render();
    return true;
  }
  if (action === 'prose-quick-ban' || action === 'prose-quick-cool' || action === 'prose-quick-wl') {
    const phrase = (dataset.phrase || '').trim();
    const alt = (dataset.alt || '').trim();
    if (!phrase) return true;
    const cfg = { ...createDefaultProseConfig(), ...(settings.prose || {}) };
    if (action === 'prose-quick-ban') {
      if (!cfg.bannedPermanent.some((b) => b.phrase === phrase)) cfg.bannedPermanent.unshift({ phrase, alt });
      p3.prose.statusMsg = `เพิ่ม "${phrase}" เข้าแบนถาวรแล้ว`;
    } else if (action === 'prose-quick-cool') {
      if (!cfg.coolingPool.some((c) => c.phrase === phrase)) cfg.coolingPool.unshift({ phrase, alt, turnsLeft: cfg.coolingTurns || 5 });
      p3.prose.statusMsg = `พักคำว่า "${phrase}" ${cfg.coolingTurns || 5} เทิร์น`;
    } else {
      if (!cfg.whitelist.includes(phrase)) cfg.whitelist.push(phrase);
      p3.prose.statusMsg = `ข้าม "${phrase}" เข้า Whitelist แล้ว`;
    }
    storage.saveGlobalSettings({ prose: cfg });
    syncProseInjection({ enabled: Boolean(settings.modules.prose?.enabled), proseConfig: cfg });
    eventBus.emit('injection:updated', {});
    render();
    return true;
  }
  if (action === 'prose-add-perm' || action === 'prose-add-cool') {
    const phrase = dialog?.querySelector('#sc-prose-add-phrase')?.value?.trim();
    const alt = dialog?.querySelector('#sc-prose-add-alt')?.value?.trim() || '';
    if (!phrase) return true;
    const cfg = { ...createDefaultProseConfig(), ...(settings.prose || {}) };
    if (action === 'prose-add-perm') {
      if (!cfg.bannedPermanent.some((b) => b.phrase === phrase)) cfg.bannedPermanent.unshift({ phrase, alt });
    } else {
      if (!cfg.coolingPool.some((c) => c.phrase === phrase)) cfg.coolingPool.unshift({ phrase, alt, turnsLeft: cfg.coolingTurns || 5 });
    }
    storage.saveGlobalSettings({ prose: cfg });
    syncProseInjection({ enabled: Boolean(settings.modules.prose?.enabled), proseConfig: cfg });
    render();
    return true;
  }
  if (action === 'prose-remove-perm' && dataset.phrase) {
    const cfg = { ...createDefaultProseConfig(), ...(settings.prose || {}) };
    cfg.bannedPermanent = cfg.bannedPermanent.filter((b) => b.phrase !== dataset.phrase);
    storage.saveGlobalSettings({ prose: cfg });
    syncProseInjection({ enabled: Boolean(settings.modules.prose?.enabled), proseConfig: cfg });
    render();
    return true;
  }
  if (action === 'prose-remove-cool' && dataset.phrase) {
    const cfg = { ...createDefaultProseConfig(), ...(settings.prose || {}) };
    cfg.coolingPool = cfg.coolingPool.filter((c) => c.phrase !== dataset.phrase);
    storage.saveGlobalSettings({ prose: cfg });
    syncProseInjection({ enabled: Boolean(settings.modules.prose?.enabled), proseConfig: cfg });
    render();
    return true;
  }
  if (action === 'prose-export') {
    const json = exportProseBanLibrary(settings.prose);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sillycore-prose-library.json';
    a.click();
    URL.revokeObjectURL(url);
    p3.prose.statusMsg = 'ดาวน์โหลดคลังคำแบน JSON แล้ว';
    render();
    return true;
  }
  if (action === 'prose-run-rewrite') {
    const latest = getLatestAssistantMessage();
    const paras = latest ? splitParagraphs(latest.msg.mes) : [];
    const target = paras[p3.prose.selectedParaIdx || 0];
    if (!target) return true;
    const customNote = dialog?.querySelector('#sc-prose-rw-note')?.value?.trim() || '';
    p3.prose.loading = true;
    p3.prose.error = '';
    render();
    try {
      p3.prose.rewriteDiff = await rewriteParagraphSeparateLane({
        apiConfig: settings.api,
        paragraph: target,
        styleId: p3.prose.rewriteStyle,
        customNote,
      });
    } catch (err) {
      p3.prose.error = err?.message || 'เกลาสำนวนไม่สำเร็จ';
    } finally {
      p3.prose.loading = false;
      render();
    }
    return true;
  }
  if (action === 'prose-apply-rewrite' && p3.prose.rewriteDiff) {
    const ctx = window.SillyTavern?.getContext?.();
    const latest = getLatestAssistantMessage();
    if (latest) {
      const paras = splitParagraphs(latest.msg.mes);
      const idx = Math.min(p3.prose.selectedParaIdx || 0, paras.length - 1);
      paras[idx] = p3.prose.rewriteDiff.rewritten;
      const nextText = paras.join('\n\n');
      latest.msg.mes = nextText;
      if (Array.isArray(latest.msg.swipes) && typeof latest.msg.swipes[latest.msg.swipe_id || 0] === 'string') {
        latest.msg.swipes[latest.msg.swipe_id || 0] = nextText;
      }
      if (typeof ctx?.saveChat === 'function') ctx.saveChat();
      p3.prose.rewriteDiff = null;
      p3.prose.statusMsg = 'แทนที่ย่อหน้าในแชท ST สำเร็จแล้ว';
      render();
    }
    return true;
  }

  return false;
}

export async function handlePhase3Change({ changeType, el, p3, chatId, render }) {
  const settings = storage.getGlobalSettings();

  if (changeType === 'rel-web-scan-scope') {
    p3.relations.webScanScope = ['recent', 'first', 'range', 'all'].includes(el.value) ? el.value : 'recent';
    render();
    return true;
  }
  if (changeType === 'rel-web-scan-count') {
    p3.relations.webScanCount = Math.max(3, Math.min(200, Number(el.value) || 20));
    render();
    return true;
  }
  if (changeType === 'rel-web-scan-start') {
    p3.relations.webScanStart = Math.max(1, Number(el.value) || 1);
    render();
    return true;
  }
  if (changeType === 'rel-web-scan-end') {
    p3.relations.webScanEnd = Math.max(1, Number(el.value) || 30);
    render();
    return true;
  }
  if (changeType === 'rel-scan-depth') {
    storage.saveGlobalSettings({ relations: { ...(settings.relations || {}), scanDepth: Number(el.value) || 6 } });
    render();
    return true;
  }
  if (changeType === 'rel-max-delta') {
    storage.saveGlobalSettings({ relations: { ...(settings.relations || {}), maxDelta: Number(el.value) || 120 } });
    render();
    return true;
  }
  if (changeType === 'rel-role' || changeType === 'rel-mood' || changeType === 'rel-ll-primary' || changeType === 'rel-ll-secondary' || changeType === 'rel-apply-preset') {
    const state = await storage.loadChatState(chatId);
    const cur = ensureRelationProfileShape(state.relations.npcs[p3.relations.selectedNpc], p3.relations.selectedNpc);
    if (changeType === 'rel-role') {
      cur.role = el.value;
      if (cur.role === 'supporting') cur.axes.romance = 0;
    }
    if (changeType === 'rel-mood') cur.mood = el.value;
    if (changeType === 'rel-ll-primary') cur.loveLanguagePrimary = el.value;
    if (changeType === 'rel-ll-secondary') cur.loveLanguageSecondary = el.value;
    if (changeType === 'rel-apply-preset' && el.value) {
      const preset = REL_PRESETS.find((p) => p.id === el.value);
      if (preset) {
        cur.role = preset.role || cur.role;
        cur.axes = {
          intimacy: preset.values.intimacy,
          romance: cur.role === 'supporting' ? 0 : preset.values.romance,
          trust: preset.values.trust,
        };
        p3.relations.statusMsg = `ปรับเป็น Preset "${preset.label}" แล้ว`;
      }
    }
    state.relations.npcs[cur.name] = cur;
    await storage.saveChatState(chatId, state);
    await syncRelationsInjection(chatId, { enabled: Boolean(settings.modules.relations?.enabled), focusName: cur.name });
    render();
    return true;
  }

  if (changeType === 'world-scan-depth') {
    storage.saveGlobalSettings({ world: { ...(settings.world || {}), scanDepth: Number(el.value) || 10 } });
    render();
    return true;
  }
  if (changeType === 'world-always-inject') {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.alwaysInjectAtlas = Boolean(el.checked);
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = w.alwaysInjectAtlas ? 'เปิดส่งผังสถานที่ทั้งหมดให้ AI จำเสมอแล้ว' : 'ปิดการส่งผังต้นไม้ทั้งหมด (เหลือเฉพาะพิกัดปัจจุบัน)';
    render();
    return true;
  }
  if (changeType === 'world-atlas-mode') {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.atlasInjectMode = el.value || 'tree_compact';
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (changeType === 'world-travel-narrate') {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.travelNarration = Boolean(el.checked);
    state.world = w;
    await storage.saveChatState(chatId, state);
    render();
    return true;
  }
  if (changeType === 'world-autoplace-mode') {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    w.autoPlaceMode = el.checked ? 'auto' : 'manual';
    state.world = w;
    await storage.saveChatState(chatId, state);
    p3.world.statusMsg = el.checked ? 'เปิดให้ AI จัดวาง NPC บนแผนที่อัตโนมัติแล้ว' : 'สลับเป็นโหมดย้ายตำแหน่ง NPC ด้วยตัวเอง';
    render();
    return true;
  }
  if (changeType === 'world-move-token' && el.dataset.name && el.value) {
    const state = await storage.loadChatState(chatId);
    state.world = moveNpcToLocation(state.world, el.dataset.name, el.value);
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg =
      el.value === '__unplaced__' ? `นำ "${el.dataset.name}" ออกจากแผนที่แล้ว` : `ย้าย "${el.dataset.name}" เรียบร้อยแล้ว`;
    render();
    return true;
  }
  if (changeType === 'world-loc-parent' && el.dataset.id) {
    const state = await storage.loadChatState(chatId);
    const w = ensureWorldStateShape(state.world);
    if (wouldCreateLocationCycle(w.locations, el.dataset.id, el.value || '')) {
      p3.world.error = 'ไม่สามารถย้ายเข้าไปในห้องย่อยของตัวเองได้';
      render();
      return true;
    }
    w.locations = w.locations.map((l) => (l.id === el.dataset.id ? { ...l, parentId: el.value || '' } : l));
    state.world = w;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    render();
    return true;
  }
  if (changeType === 'world-item-drop-existing' && el.dataset.loc && el.value) {
    const state = await storage.loadChatState(chatId);
    const res = dropItemInRoom(state.world, { itemId: el.value, locationId: el.dataset.loc });
    state.world = res.world;
    await storage.saveChatState(chatId, state);
    await syncWorldInjection(chatId, { enabled: Boolean(settings.modules.world?.enabled) });
    p3.world.statusMsg = 'วางสิ่งของจากกระเป๋าลงในห้องนี้แล้ว';
    render();
    return true;
  }
  if (changeType === 'world-kb-cat-filter') {
    p3.world.kbCategory = el.value;
    render();
    return true;
  }

  if (changeType === 'prose-scan-depth') {
    storage.saveGlobalSettings({ prose: { ...createDefaultProseConfig(), ...(settings.prose || {}), scanDepth: Number(el.value) || 8 } });
    render();
    return true;
  }
  if (changeType === 'prose-auto-apply') {
    const cfg = { ...createDefaultProseConfig(), ...(settings.prose || {}), autoApplyEnabled: Boolean(el.checked) };
    storage.saveGlobalSettings({ prose: cfg });
    p3.prose.statusMsg = cfg.autoApplyEnabled
      ? 'เปิดส่งคำซ้ำเข้า Cooling Pool อัตโนมัติหลัง Auto-Scan แล้ว'
      : 'ปิดการส่งคำซ้ำอัตโนมัติ (แจ้งเตือนอย่างเดียว)';
    render();
    return true;
  }
  if (changeType === 'prose-topn') {
    const cfg = { ...createDefaultProseConfig(), ...(settings.prose || {}), topNCap: Number(el.value) || 6 };
    storage.saveGlobalSettings({ prose: cfg });
    syncProseInjection({ enabled: Boolean(settings.modules.prose?.enabled), proseConfig: cfg });
    render();
    return true;
  }
  if (changeType === 'prose-select-para') {
    p3.prose.selectedParaIdx = Number(el.value) || 0;
    render();
    return true;
  }
  if (changeType === 'prose-rewrite-style') {
    p3.prose.rewriteStyle = el.value;
    render();
    return true;
  }
  if (changeType === 'prose-import' && el.files?.[0]) {
    try {
      const imported = parseProseBanLibrary(await el.files[0].text());
      const cfg = {
        ...createDefaultProseConfig(),
        ...(settings.prose || {}),
        bannedPermanent: imported.bannedPermanent,
        whitelist: imported.whitelist,
      };
      storage.saveGlobalSettings({ prose: cfg });
      syncProseInjection({ enabled: Boolean(settings.modules.prose?.enabled), proseConfig: cfg });
      p3.prose.statusMsg = `นำเข้าคำแบน ${imported.bannedPermanent.length} คำแล้ว`;
    } catch (err) {
      p3.prose.error = err?.message || 'ไฟล์ไม่ถูกต้อง';
    }
    render();
    return true;
  }

  return false;
}

/**
 * Attach delegated pure-SVG pointer drag-to-rearrange handler for Relations v4 Relationship Web.
 * Mount once on the SillyCore dialog element (no duplicate listeners on re-render).
 */
export function attachPhase3WebDrag({ dialog, p3, getCurrentChatId, render }) {
  if (!dialog) return;

  let active = null;

  const clientToSvg = (svg, clientX, clientY) => {
    const ctm = svg.getScreenCTM?.();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const inv = ctm.inverse();
    const res = pt.matrixTransform(inv);
    return { x: res.x, y: res.y };
  };

  dialog.addEventListener('pointerdown', (e) => {
    const nodeEl = e.target?.closest?.('[data-sc-drag-node="1"]');
    if (!nodeEl) return;
    const svg = nodeEl.closest('svg[data-sc-rw-svg="1"]');
    if (!svg) return;
    const svgPt = clientToSvg(svg, e.clientX, e.clientY);
    if (!svgPt) return;

    const id = nodeEl.dataset.id || '';
    const name = nodeEl.dataset.name || '';
    if (!id || !name) return;

    e.preventDefault();
    try {
      nodeEl.setPointerCapture?.(e.pointerId);
    } catch {
      // ignore if unsupported
    }

    active = {
      pointerId: e.pointerId,
      svg,
      nodeEl,
      id,
      name,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startSvgX: svgPt.x,
      startSvgY: svgPt.y,
      lastX: svgPt.x,
      lastY: svgPt.y,
      moved: false,
    };
  });

  dialog.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== active.pointerId) return;
    const dist = Math.hypot(e.clientX - active.startClientX, e.clientY - active.startClientY);
    if (!active.moved && dist < 6) return;
    active.moved = true;

    const svgPt = clientToSvg(active.svg, e.clientX, e.clientY);
    if (!svgPt) return;
    const clamped = clampRelWebPos(svgPt.x, svgPt.y);
    const dx = clamped.x - active.startSvgX;
    const dy = clamped.y - active.startSvgY;
    active.lastX = clamped.x;
    active.lastY = clamped.y;
    active.nodeEl.setAttribute('transform', `translate(${Math.round(dx)}, ${Math.round(dy)})`);
  });

  const finishDrag = async (e) => {
    if (!active || e.pointerId !== active.pointerId) return;
    const drag = active;
    active = null;
    try {
      drag.nodeEl.releasePointerCapture?.(e.pointerId);
    } catch {
      // ignore
    }

    if (!drag.moved) {
      // Simple tap → select node / toggle Spotlight Focus
      p3.relations.selectedWebNodeId = p3.relations.selectedWebNodeId === drag.id ? '' : drag.id;
      p3.relations.selectedWebEdgeId = '';
      render();
      return;
    }

    const chatId = typeof getCurrentChatId === 'function' ? getCurrentChatId() : 'default';
    const state = await storage.loadChatState(chatId);
    state.relations = state.relations || { npcs: {}, links: [], webPositions: {}, history: [] };
    state.relations.webPositions = {
      ...(state.relations.webPositions || {}),
      [drag.name]: clampRelWebPos(drag.lastX, drag.lastY),
    };
    await storage.saveChatState(chatId, state);
    render();
  };

  dialog.addEventListener('pointerup', finishDrag);
  dialog.addEventListener('pointercancel', finishDrag);
}

