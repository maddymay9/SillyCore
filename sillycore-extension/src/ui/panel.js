/**
 * SillyCore — Frosted-Glass App-Launcher Extension Panel (v0.2.0)
 * Smartphone-style App Grid Home + Segmented Sub-Tabs + Phase 2 Writing & Scene Suite.
 */

import {
  APP_VERSION,
  RELEASE_DATE_TH,
  ROADMAP_PHASES,
  hasUnseenUpdate,
} from '../core/changelog.js';
import { MODULES, EXECUTION_MODES, getModuleDef } from '../core/modulesRegistry.js';
import { storage, STORAGE_MODES } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { buildPiggybackDirective, extractPiggybackBlock, applyPiggybackPayload } from '../core/piggyback.js';
import { searchMemoryVault, tokenizeThaiAware, MEMORY_ANCHOR_TYPES } from '../core/memorySearch.js';
import { getLorebookDiagnostics } from '../core/lorebook.js';
import { listConnectionProfiles } from '../core/apiEngine.js';
import { eventBus } from '../core/eventBus.js';
import { renderUpdateStripHtml, openWhatsNewModal } from './whatsNewModal.js';
import {
  createPhase2State,
  renderReplyStudioPane,
  renderDirectorPane,
  renderEnhancePane,
  renderNpcForgePane,
  handlePhase2Action,
  handlePhase2Change,
} from './phase2Panes.js';

const DIALOG_ID = 'sillycore-main-dialog';

const THEME_SWATCHES = [
  { id: 'slate', label: 'Slate', color: '#38bdf8' },
  { id: 'sapphire', label: 'Sapphire', color: '#3b82f6' },
  { id: 'gold', label: 'Gold', color: '#d4a574' },
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
  { id: 'midnight', label: 'Midnight', color: '#8b5cf6' },
  { id: 'pastel', label: 'Pastel', color: '#f472b6' },
  { id: 'lavender', label: 'Lavender', color: '#a78bfa' },
  { id: 'mint', label: 'Mint', color: '#34d399' },
];

const APP_TILES = [
  { id: 'timeline', label: 'Timeline', icon: 'fa-solid fa-clock-rotate-left', grad: 'linear-gradient(135deg,#f59e0b,#d97706)', moduleId: 'timeline' },
  { id: 'replyStudio', label: 'Reply Studio', icon: 'fa-solid fa-wand-magic-sparkles', grad: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', moduleId: 'replyStudio' },
  { id: 'npcForge', label: 'NPC Forge', icon: 'fa-solid fa-user-plus', grad: 'linear-gradient(135deg,#10b981,#047857)', moduleId: 'npcForge' },
  { id: 'relations', label: 'Relations', icon: 'fa-solid fa-heart', grad: 'linear-gradient(135deg,#f43f5e,#be123c)', moduleId: 'relations' },
  { id: 'world', label: 'World', icon: 'fa-solid fa-globe', grad: 'linear-gradient(135deg,#06b6d4,#0e7490)', moduleId: 'world' },
  { id: 'phone', label: 'Phone', icon: 'fa-solid fa-mobile-screen-button', grad: 'linear-gradient(135deg,#a78bfa,#6d28d9)', moduleId: 'phone' },
  { id: 'enhance', label: 'Enhance', icon: 'fa-solid fa-pen-nib', grad: 'linear-gradient(135deg,#ec4899,#be185d)', moduleId: 'enhance' },
  { id: 'prose', label: 'Prose', icon: 'fa-solid fa-feather-pointed', grad: 'linear-gradient(135deg,#ea580c,#9a3412)', moduleId: 'prose' },
  { id: 'director', label: 'Director', icon: 'fa-solid fa-clapperboard', grad: 'linear-gradient(135deg,#6366f1,#4338ca)', moduleId: 'director' },
  { id: 'piggyback', label: 'Piggyback', icon: 'fa-solid fa-bolt', grad: 'linear-gradient(135deg,#0ea5e9,#0369a1)', moduleId: null },
  { id: 'roadmap', label: 'Roadmap', icon: 'fa-solid fa-list-check', grad: 'linear-gradient(135deg,#14b8a6,#0f766e)', moduleId: null },
  { id: 'control', label: 'Settings', icon: 'fa-solid fa-sliders', grad: 'linear-gradient(135deg,#64748b,#334155)', moduleId: null },
];

function esc(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSwitch(moduleId, checked) {
  return `
    <label class="sc-switch" aria-label="เปิดปิด ${esc(moduleId)}">
      <input type="checkbox" data-sc-change="module-toggle" data-module="${esc(moduleId)}" ${checked ? 'checked' : ''} />
      <span class="sc-switch-track"></span>
    </label>
  `;
}

export class SillyCorePanel {
  constructor({ getCurrentChatId }) {
    this.getCurrentChatId = getCurrentChatId || (() => 'default');
    this.activePane = 'home';
    this.controlSubTab = 'modules'; // 'modules' | 'themes' | 'storage' | 'inspector'
    this.timelineSubTab = 'search'; // 'search' | 'add'
    this.showQuickSwitches = false;
    this.memoryQuery = '';
    this.dialog = null;
    this.p2 = createPhase2State();
  }

  open(pane = 'home') {
    this.activePane = pane || 'home';
    if (!this.dialog) {
      this._createDialog();
    }
    this.render();
    if (!this.dialog.open) {
      this.dialog.showModal();
    }
  }

  close() {
    if (this.dialog?.open) this.dialog.close();
  }

  _createDialog() {
    const old = document.getElementById(DIALOG_ID);
    if (old) old.remove();

    const dialog = document.createElement('dialog');
    dialog.id = DIALOG_ID;
    dialog.className = 'sc-dialog sc-root';
    document.body.appendChild(dialog);
    this.dialog = dialog;

    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) {
        this.close();
        return;
      }
      const btn = e.target.closest('[data-sc-action]');
      if (!btn) return;
      this._handleAction(btn.dataset.scAction, btn.dataset);
    });

    dialog.addEventListener('change', (e) => {
      const el = e.target.closest('[data-sc-change]');
      if (!el) return;
      this._handleChange(el.dataset.scChange, el);
    });

    dialog.addEventListener('input', (e) => {
      if (e.target.id === 'sc-mem-search') {
        this.memoryQuery = e.target.value;
        this._refreshMemoryResults();
      }
    });
  }

  _getPaneTitle() {
    if (this.activePane === 'home') return 'SillyCore';
    const tile = APP_TILES.find((t) => t.id === this.activePane);
    return tile ? tile.label : 'SillyCore';
  }

  async render() {
    if (!this.dialog) return;
    const settings = storage.getGlobalSettings();
    const theme = settings.theme || 'slate';
    this.dialog.setAttribute('data-sc-theme', theme);

    const unseen = hasUnseenUpdate(settings.lastSeenVersion);
    const isHome = this.activePane === 'home';
    const chatId = this.getCurrentChatId();
    const bodyHtml = await this._renderPaneBody(settings, chatId);

    this.dialog.innerHTML = `
      <div class="sc-modal">
        <header class="sc-head">
          <div class="sc-head-left">
            ${isHome
              ? '<span style="width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,var(--sc-accent),var(--sc-accent2));display:inline-flex;align-items:center;justify-content:center;color:var(--sc-accent-fg);font-weight:800;font-size:13px;flex-shrink:0">SC</span>'
              : '<button type="button" class="sc-icon-btn" data-sc-action="go-home" aria-label="กลับหน้าหลัก"><i class="fa-solid fa-chevron-left"></i></button>'}
            <span class="sc-head-title">${esc(this._getPaneTitle())}</span>
          </div>
          <div class="sc-head-right">
            <button type="button" class="sc-ver-btn ${unseen ? 'has-update' : ''}" data-sc-action="open-whats-new">
              v${esc(APP_VERSION)}${unseen ? ' · ใหม่' : ''}
            </button>
            <button type="button" class="sc-icon-btn" data-sc-action="close-panel" aria-label="ปิดหน้าต่าง">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </header>
        ${renderUpdateStripHtml(settings)}
        <div class="sc-body" id="sc-panel-body">${bodyHtml}</div>
      </div>
    `;
  }

  async _renderPaneBody(settings, chatId) {
    if (this.activePane === 'home') return this._renderHomePane(settings);
    if (this.activePane === 'control') return this._renderControlPane(settings);
    if (this.activePane === 'timeline') return this._renderTimelinePane(settings, chatId);
    if (this.activePane === 'replyStudio') return renderReplyStudioPane(settings, this.p2);
    if (this.activePane === 'director') return renderDirectorPane(settings, chatId, this.p2);
    if (this.activePane === 'enhance') return renderEnhancePane(settings);
    if (this.activePane === 'npcForge') return renderNpcForgePane(settings, chatId, this.p2);
    if (this.activePane === 'piggyback') return this._renderPiggybackPane(settings);
    if (this.activePane === 'roadmap') return this._renderRoadmapPane();
    return this._renderModuleDetailPane(settings, this.activePane);
  }

  _renderHomePane(settings) {
    const enabledCount = MODULES.filter((m) => !m.isSystem && settings.modules[m.id]?.enabled).length;
    const totalTokens = injector.getTotalTokens();

    const tilesHtml = APP_TILES.map((tile) => {
      const modState = tile.moduleId ? settings.modules[tile.moduleId] : null;
      const isOff = tile.moduleId ? !modState?.enabled : false;
      const badgeHtml = tile.moduleId
        ? `<span class="sc-app-badge ${modState?.enabled ? 'is-on' : ''}">${modState?.enabled ? 'ON' : 'OFF'}</span>`
        : '';
      const subText = tile.moduleId
        ? modState?.enabled
          ? EXECUTION_MODES[modState.mode]?.shortLabel || 'เปิด'
          : 'ปิด'
        : tile.id === 'control'
          ? 'ตั้งค่า'
          : tile.id === 'piggyback'
            ? 'Sync Lab'
            : `v${APP_VERSION}`;

      return `
        <button type="button" class="sc-app-tile ${isOff ? 'is-off' : ''}" data-sc-action="open-pane" data-pane="${esc(tile.id)}">
          <span class="sc-app-glyph" style="background:${tile.grad}">
            <i class="${tile.icon}" style="font-size:21px"></i>
            ${badgeHtml}
          </span>
          <span class="sc-app-label">${esc(tile.label)}</span>
          <span class="sc-app-sub">${esc(subText)}</span>
        </button>
      `;
    }).join('');

    const quickDrawerHtml = this.showQuickSwitches
      ? `
        <div class="sc-card">
          ${MODULES.filter((m) => !m.isSystem)
            .map((m) => {
              const st = settings.modules[m.id] || { enabled: false, mode: m.defaultMode };
              return `
                <div class="sc-row">
                  <div class="sc-row-info">
                    <div class="sc-row-name">${esc(m.name)}</div>
                    <div class="sc-row-sub">${esc(st.enabled ? EXECUTION_MODES[st.mode]?.label || 'เปิดอยู่' : 'ปิด (0 tokens)')}</div>
                  </div>
                  ${renderSwitch(m.id, st.enabled)}
                </div>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    return `
      <div class="sc-app-grid">${tilesHtml}</div>

      <div class="sc-home-footer">
        <div>
          เปิด <strong style="color:var(--sc-text)" class="sc-mono">${enabledCount}/9</strong> โมดูล ·
          <strong style="color:var(--sc-text)" class="sc-mono">${totalTokens}t</strong> ·
          <span class="sc-mono">${esc(settings.storageMode)}</span>
        </div>
        <button type="button" class="sc-btn" style="min-height:30px;padding:4px 10px;font-size:11.5px" data-sc-action="toggle-quick-switches">
          ${this.showQuickSwitches ? 'ซ่อนสวิตช์' : 'สวิตช์ด่วน'}
        </button>
      </div>

      ${quickDrawerHtml}
    `;
  }

  async _renderControlPane(settings) {
    const subTabs = [
      { id: 'modules', label: 'โมดูล' },
      { id: 'themes', label: 'ธีม 8 สี' },
      { id: 'storage', label: 'Storage/API' },
      { id: 'inspector', label: 'Inspector' },
    ];

    const segBar = `
      <div class="sc-segbar">
        ${subTabs
          .map(
            (t) =>
              `<button type="button" class="sc-seg-btn ${this.controlSubTab === t.id ? 'is-active' : ''}" data-sc-action="control-subtab" data-subtab="${t.id}">${t.label}</button>`
          )
          .join('')}
      </div>
    `;

    if (this.controlSubTab === 'themes') {
      const themeHtml = THEME_SWATCHES.map(
        (t) => `
          <button type="button" class="sc-theme-chip ${settings.theme === t.id ? 'is-active' : ''}" data-sc-action="set-theme" data-theme="${esc(t.id)}">
            <span class="sc-theme-swatch" style="background:${t.color}"></span>
            <span>${esc(t.label)}</span>
          </button>
        `
      ).join('');
      return `
        ${segBar}
        <div class="sc-card">
          <h3 class="sc-card-title">เลือกธีมหน้าต่าง (8 Signature Themes)</h3>
          <p class="sc-card-desc">5 ธีมมืดกระจกฝ้า + 3 ธีมสว่างพาสเทล เปลี่ยนทันทีโดยไม่ต้องรีโหลด</p>
          <div class="sc-theme-grid">${themeHtml}</div>
        </div>
      `;
    }

    if (this.controlSubTab === 'storage') {
      const profiles = listConnectionProfiles();
      const diag = await getLorebookDiagnostics();
      return `
        ${segBar}
        <div class="sc-card">
          <h3 class="sc-card-title">โหมดจัดเก็บข้อมูล (Storage Adapter)</h3>
          <select class="sc-select" data-sc-change="storage-mode">
            ${Object.values(STORAGE_MODES)
              .map((m) => `<option value="${esc(m.id)}" ${settings.storageMode === m.id ? 'selected' : ''}>${esc(m.label)}</option>`)
              .join('')}
          </select>
          <p class="sc-card-desc">${esc(STORAGE_MODES[settings.storageMode]?.description || '')}</p>
        </div>

        <div class="sc-card">
          <h3 class="sc-card-title">แยกเลน API พื้นหลัง (Separate Cheap Lane)</h3>
          <select class="sc-select" data-sc-change="lane-mode">
            <option value="profile" ${settings.api?.laneMode === 'profile' ? 'selected' : ''}>ST Connection Profile (แนะนำ — ไม่รบกวนโมเดลหลัก)</option>
            <option value="custom" ${settings.api?.laneMode === 'custom' ? 'selected' : ''}>Custom API URL + Key</option>
            <option value="native" ${settings.api?.laneMode === 'native' ? 'selected' : ''}>Native ST Fallback</option>
          </select>
          <div class="sc-card-desc">
            Profiles ใน ST: <strong class="sc-mono">${profiles.length}</strong> · Lorebook: <strong>${esc(diag.note)}</strong>
          </div>
        </div>

        <div class="sc-card">
          <div class="sc-row" style="border:none;padding:0">
            <div class="sc-row-info">
              <div class="sc-row-name">แสดง Quick-Bar Mini HUD เหนือช่องพิมพ์แชท</div>
              <div class="sc-row-sub">ปุ่มลัด 1 แถว (Reply / Director / Enhance / NPC / Timeline) ข้างช่องพิมพ์ของ ST</div>
            </div>
            <label class="sc-switch" aria-label="เปิดปิด Quick-Bar">
              <input type="checkbox" data-sc-change="quickbar-toggle" ${settings.showQuickBar !== false ? 'checked' : ''} />
              <span class="sc-switch-track"></span>
            </label>
          </div>
        </div>
      `;
    }

    if (this.controlSubTab === 'inspector') {
      const inj = injector.getSnapshot();
      return `
        ${segBar}
        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <h3 class="sc-card-title">Unified Injection Inspector</h3>
            <span class="sc-mono" style="font-size:12px;color:var(--sc-accent)">รวม ${inj.totalTokens} tokens</span>
          </div>
          ${inj.items.length === 0
            ? '<p class="sc-card-desc">ยังไม่มี Prompt ที่ฉีดเข้า ST ในขณะนี้ (0 tokens)</p>'
            : inj.items
                .map(
                  (i) => `
                <div style="display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:1px solid var(--sc-border)">
                  <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:600">
                    <span>${esc(i.label)}</span>
                    <span class="sc-mono">${i.tokens}t</span>
                  </div>
                  <pre class="sc-pre">${esc(i.text)}</pre>
                </div>
              `
                )
                .join('')}
        </div>
      `;
    }

    // Default sub-tab: modules
    const modulesHtml = MODULES.filter((m) => !m.isSystem)
      .map((m) => {
        const st = settings.modules[m.id] || { enabled: false, mode: m.defaultMode };
        const modeOpts = m.supportedModes
          .map((id) => `<option value="${esc(id)}" ${st.mode === id ? 'selected' : ''}>${esc(EXECUTION_MODES[id].label)}</option>`)
          .join('');
        return `
          <div class="sc-row">
            <div class="sc-row-info">
              <div class="sc-row-name">${esc(m.name)}</div>
              <div class="sc-row-sub">${esc(m.subtitle)}</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-shrink:0">
              <select class="sc-select-compact" data-sc-change="module-mode" data-module="${esc(m.id)}" ${!st.enabled ? 'disabled' : ''}>${modeOpts}</select>
              ${renderSwitch(m.id, st.enabled)}
            </div>
          </div>
        `;
      })
      .join('');

    return `
      ${segBar}
      <div class="sc-card">
        <h3 class="sc-card-title">เปิด-ปิด &amp; เลือกโหมด 9 โมดูล</h3>
        <div>${modulesHtml}</div>
      </div>
    `;
  }

  async _renderTimelinePane(settings, chatId) {
    const modState = settings.modules.timeline || { enabled: true, mode: 'piggyback' };
    const chatState = await storage.loadChatState(chatId);
    const hidden = await storage.getHiddenArchive(chatId);
    const allDocs = [
      ...(chatState.timeline?.anchors || []),
      ...hidden.map((h) => ({ ...h, source: 'hidden_archive', type: 'milestone' })),
    ];

    const segBar = `
      <div class="sc-segbar">
        <button type="button" class="sc-seg-btn ${this.timelineSubTab === 'search' ? 'is-active' : ''}" data-sc-action="timeline-subtab" data-subtab="search">ค้นความจำ (${allDocs.length})</button>
        <button type="button" class="sc-seg-btn ${this.timelineSubTab === 'add' ? 'is-active' : ''}" data-sc-action="timeline-subtab" data-subtab="add">+ เพิ่มความจำ</button>
      </div>
    `;

    const headerCard = `
      <div class="sc-card">
        <div class="sc-row" style="border:none;padding:0">
          <div class="sc-row-info">
            <div class="sc-row-name">เปิดใช้งาน Timeline v3</div>
            <div class="sc-row-sub">Anchors: ${chatState.timeline?.anchors?.length || 0} · Hidden Archive: ${hidden.length} · ฟรี 0 API</div>
          </div>
          ${renderSwitch('timeline', modState.enabled)}
        </div>
      </div>
    `;

    if (this.timelineSubTab === 'add') {
      return `
        ${headerCard}
        ${segBar}
        <div class="sc-card">
          <h3 class="sc-card-title">จดความจำสำคัญ / คำสัญญา / คำสั่งกำกับ</h3>
          <select id="sc-new-anc-type" class="sc-select">
            ${Object.values(MEMORY_ANCHOR_TYPES)
              .map((t) => `<option value="${esc(t.id)}">${esc(t.label)}</option>`)
              .join('')}
          </select>
          <textarea id="sc-new-anc-text" class="sc-textarea" style="min-height:84px;font-family:inherit" placeholder="พิมพ์รายละเอียดที่ห้ามลืม..."></textarea>
          <button type="button" class="sc-btn sc-btn-primary" data-sc-action="add-memory-anchor">บันทึกเข้าคลังความจำ</button>
        </div>
      `;
    }

    return `
      ${headerCard}
      ${segBar}
      <div class="sc-card">
        <input id="sc-mem-search" class="sc-input" type="search" value="${esc(this.memoryQuery)}" placeholder="ค้นความจำภาษาไทย เช่น สัญญา, แผนการ, ชื่อคน..." />
        <div id="sc-mem-results">${this._buildMemoryResultsHtml(allDocs, this.memoryQuery)}</div>
      </div>
    `;
  }

  _buildMemoryResultsHtml(docs, query) {
    const tokens = tokenizeThaiAware(query);
    const hits = searchMemoryVault(query, docs, { topK: 10 });
    const tokenLine = tokens.length
      ? `<div class="sc-card-desc" style="margin-bottom:8px">ตัดคำไทย: <span class="sc-mono">${esc(tokens.join(' · '))}</span></div>`
      : '';

    if (!hits.length) {
      return `${tokenLine}<p class="sc-card-desc">ยังไม่มีข้อมูลความจำในแชทนี้ — กดแท็บ "+ เพิ่มความจำ" หรือเปิด Piggyback</p>`;
    }

    return (
      tokenLine +
      hits
        .map(
          (h) => `
        <div class="sc-row">
          <div class="sc-row-info">
            <div class="sc-row-name">${esc(MEMORY_ANCHOR_TYPES[h.doc.type]?.label || 'ความทรงจำ')} <span class="sc-mono" style="font-size:11px;color:var(--sc-accent)">${query.trim() ? `BM25 ${h.score.toFixed(2)}` : ''}</span></div>
            <div class="sc-row-sub" style="color:var(--sc-text)">${esc(h.doc.text)}</div>
          </div>
        </div>
      `
        )
        .join('')
    );
  }

  async _refreshMemoryResults() {
    const box = this.dialog?.querySelector('#sc-mem-results');
    if (!box) return;
    const chatId = this.getCurrentChatId();
    const chatState = await storage.loadChatState(chatId);
    const hidden = await storage.getHiddenArchive(chatId);
    const allDocs = [
      ...(chatState.timeline?.anchors || []),
      ...hidden.map((h) => ({ ...h, source: 'hidden_archive', type: 'milestone' })),
    ];
    box.innerHTML = this._buildMemoryResultsHtml(allDocs, this.memoryQuery);
  }

  _renderPiggybackPane(settings) {
    const pb = buildPiggybackDirective(settings.modules, settings.piggyback);
    return `
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <h3 class="sc-card-title">Piggyback Directive ปัจจุบัน</h3>
          <span class="sc-mono" style="font-size:12px;color:var(--sc-accent)">${pb.tokens} tokens</span>
        </div>
        <p class="sc-card-desc">โมดูลที่คิดรวมในเทิร์นเดียว: <strong>${esc(pb.modules.join(', ') || 'ไม่มี')}</strong></p>
        <pre class="sc-pre">${esc(pb.text || 'ยังไม่มีโมดูลที่เปิดโหมด Piggyback')}</pre>
      </div>

      <div class="sc-card">
        <h3 class="sc-card-title">ทดสอบแกะแท็ก &lt;sillycore_sync&gt;</h3>
        <textarea id="sc-pb-test-input" class="sc-textarea" placeholder="วางข้อความที่มี <sillycore_sync>{...}</sillycore_sync> เพื่อทดสอบแกะและตัดแท็ก..."></textarea>
        <button type="button" class="sc-btn sc-btn-primary" data-sc-action="test-piggyback">ทดสอบ Parse &amp; บันทึก Snapshot</button>
        <div id="sc-pb-test-out" class="sc-card-desc"></div>
      </div>
    `;
  }

  _renderRoadmapPane() {
    const phasesHtml = ROADMAP_PHASES.map((phase) => `
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
          <h3 class="sc-card-title">${esc(phase.title)}</h3>
          <span class="sc-mono" style="font-size:11.5px;color:var(--sc-text-muted)">${esc(phase.version)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;font-size:12.5px">
          ${phase.tasks
            .map(
              (t) =>
                `<div style="color:${t.done ? 'var(--sc-text)' : 'var(--sc-text-muted)'}">${t.done ? '✓' : '○'} ${esc(t.label)}</div>`
            )
            .join('')}
        </div>
      </div>
    `).join('');

    return `
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
          <div>
            <h3 class="sc-card-title">SillyCore v${esc(APP_VERSION)}</h3>
            <p class="sc-card-desc">อัปเดตล่าสุด ${esc(RELEASE_DATE_TH)} · เอกสารกลาง PROJECT_MASTER.md</p>
          </div>
          <button type="button" class="sc-btn sc-btn-primary" data-sc-action="open-whats-new">What's New</button>
        </div>
      </div>
      ${phasesHtml}
    `;
  }

  _renderModuleDetailPane(settings, moduleId) {
    const mod = getModuleDef(moduleId);
    const st = settings.modules[moduleId] || { enabled: false, mode: mod?.defaultMode || 'manual' };
    const modeOpts = (mod?.supportedModes || ['manual'])
      .map((id) => `<option value="${esc(id)}" ${st.mode === id ? 'selected' : ''}>${esc(EXECUTION_MODES[id].label)}</option>`)
      .join('');

    return `
      <div class="sc-card">
        <div class="sc-row" style="border:none;padding:0">
          <div class="sc-row-info">
            <div class="sc-row-name">${esc(mod?.name || moduleId)}</div>
            <div class="sc-row-sub">${esc(mod?.subtitle || '')}</div>
          </div>
          ${renderSwitch(moduleId, st.enabled)}
        </div>
        <div>
          <label class="sc-card-desc" style="display:block;margin-bottom:6px">โหมดการทำงานของโมดูลนี้</label>
          <select class="sc-select" data-sc-change="module-mode" data-module="${esc(moduleId)}" ${!st.enabled ? 'disabled' : ''}>${modeOpts}</select>
        </div>
      </div>
      <div class="sc-card">
        <h3 class="sc-card-title">สถานะการพัฒนา: ${esc(mod?.phase || 'Planned')}</h3>
        <p class="sc-card-desc">
          สวิตช์เปิด-ปิดและโหมดการทำงานของโมดูลนี้เชื่อมต่อกับ Core Engine แล้ว ส่วน UI เฉพาะของโมดูลนี้จะเปิดให้ใช้งานเต็มรูปแบบใน <strong>${esc(mod?.phase || 'เฟสถัดไป')}</strong>
        </p>
      </div>
    `;
  }

  async _handleAction(action, dataset) {
    if (
      await handlePhase2Action({
        action,
        dataset,
        dialog: this.dialog,
        p2: this.p2,
        chatId: this.getCurrentChatId(),
        render: () => this.render(),
      })
    ) {
      return;
    }
    if (action === 'close-panel') this.close();
    if (action === 'go-home') {
      this.activePane = 'home';
      this.render();
    }
    if (action === 'open-pane' && dataset.pane) {
      this.activePane = dataset.pane;
      this.render();
    }
    if (action === 'toggle-quick-switches') {
      this.showQuickSwitches = !this.showQuickSwitches;
      this.render();
    }
    if (action === 'control-subtab' && dataset.subtab) {
      this.controlSubTab = dataset.subtab;
      this.render();
    }
    if (action === 'timeline-subtab' && dataset.subtab) {
      this.timelineSubTab = dataset.subtab;
      this.render();
    }
    if (action === 'open-whats-new') {
      const settings = storage.getGlobalSettings();
      openWhatsNewModal(settings.theme);
    }
    if (action === 'dismiss-whats-new') {
      storage.markVersionSeen(APP_VERSION);
      this.render();
    }
    if (action === 'set-theme' && dataset.theme) {
      storage.saveGlobalSettings({ theme: dataset.theme });
      this.render();
    }
    if (action === 'add-memory-anchor') {
      const typeEl = this.dialog?.querySelector('#sc-new-anc-type');
      const textEl = this.dialog?.querySelector('#sc-new-anc-text');
      const text = textEl?.value?.trim();
      if (!text) return;
      const chatId = this.getCurrentChatId();
      const chatState = await storage.loadChatState(chatId);
      chatState.timeline.anchors.unshift({
        id: `anc_${Date.now()}`,
        type: typeEl?.value || 'promise',
        text,
        importance: 3,
        status: 'open',
        storyDate: chatState.storyClock?.time || 'บันทึกเอง',
        tags: tokenizeThaiAware(text).slice(0, 5),
        pinned: true,
        createdAt: Date.now(),
      });
      await storage.saveChatState(chatId, chatState);
      this.timelineSubTab = 'search';
      this.render();
    }
    if (action === 'test-piggyback') {
      const input = this.dialog?.querySelector('#sc-pb-test-input')?.value || '';
      const out = this.dialog?.querySelector('#sc-pb-test-out');
      const extracted = extractPiggybackBlock(input);
      if (!extracted.found) {
        if (out) out.textContent = 'ไม่พบแท็ก <sillycore_sync>...</sillycore_sync> ในข้อความ';
        return;
      }
      if (!extracted.parseOk) {
        if (out) out.textContent = `แกะ JSON ไม่สำเร็จ: ${extracted.parseError}`;
        return;
      }
      const res = await applyPiggybackPayload({
        chatId: this.getCurrentChatId(),
        messageId: Date.now(),
        swipeId: 0,
        payload: extracted.parsed,
      });
      if (out) out.textContent = `อัปเดตสำเร็จ (${res.applied.join(', ')}) และตัดแท็กออกเรียบร้อย`;
    }
  }

  _handleChange(changeType, el) {
    if (handlePhase2Change({ changeType, el, p2: this.p2, render: () => this.render() })) {
      return;
    }
    const settings = storage.getGlobalSettings();
    if (changeType === 'module-toggle') {
      const modId = el.dataset.module;
      settings.modules[modId].enabled = Boolean(el.checked);
      if (!el.checked) injector.clearModulePrompt(modId);
      storage.saveGlobalSettings({ modules: settings.modules });
      eventBus.emit('module:toggled', { moduleId: modId, ...settings.modules[modId] });
      this.render();
    }
    if (changeType === 'module-mode') {
      const modId = el.dataset.module;
      settings.modules[modId].mode = el.value;
      storage.saveGlobalSettings({ modules: settings.modules });
      eventBus.emit('module:toggled', { moduleId: modId, ...settings.modules[modId] });
      this.render();
    }
    if (changeType === 'storage-mode') {
      storage.setStorageMode(el.value);
      this.render();
    }
    if (changeType === 'lane-mode') {
      storage.saveGlobalSettings({ api: { ...settings.api, laneMode: el.value } });
      this.render();
    }
  }
}
