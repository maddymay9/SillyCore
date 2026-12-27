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
import {
  getLorebookDiagnostics,
  LOREBOOK_SYSTEM_MATRIX,
  isLorebookReadEnabled,
  listAvailableLorebooksWithState,
  readActiveLorebookContext,
  previewLorebookExportDiff,
  exportEntriesToLorebook,
  extractCanonFromActiveLorebooks,
  runReleaseHealthCheck,
} from '../core/lorebook.js';
import { playSfx, playSfxPreview, SFX_TYPES } from '../core/sfx.js';
import {
  buildWorldLorebookEntries,
  exportWorldToLorebook,
  upsertWorldLocation,
  ensureWorldStateShape,
} from '../modules/worldState.js';
import {
  buildRelationsLorebookEntries,
  exportRelationsToLorebook,
  createRelationProfile,
} from '../modules/relations.js';
import { buildTimelineLorebookEntries, exportTimelineToLorebook } from '../modules/timeline.js';
import { listConnectionProfiles } from '../core/apiEngine.js';
import { eventBus } from '../core/eventBus.js';
import {
  renderDualLanesCardHtml,
  renderAutoScanSchedulerCardHtml,
  handleLaneAndScanAction,
  handleLaneAndScanChange,
} from './laneAndScanUi.js';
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
import {
  createPhase3State,
  renderRelationsPane,
  renderWorldPane,
  renderProsePane,
  handlePhase3Action,
  handlePhase3Change,
  attachPhase3WebDrag,
} from './phase3Panes.js';
import {
  createPhase4State,
  renderTimelineFullPane,
  handlePhase4Action,
  handlePhase4Change,
} from './phase4Panes.js';
import {
  createPhoneUIState,
  renderPhonePane,
  handlePhoneAction,
  handlePhoneChange,
} from './phonePane.js';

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
    this.controlSubTab = 'modules'; // 'modules' | 'lorebook' | 'themes' | 'storage' | 'inspector'
    this.timelineSubTab = 'search'; // 'search' | 'add'
    this.showQuickSwitches = false;
    this.showSynergy = false;
    this.showCombinedPrompt = false;
    this._searchDebounce = null;
    this.memoryQuery = '';
    this.lorebookExportMsg = '';
    this.lbDiff = null; // { kind, worldName, counts, items }
    this.lbExtract = null; // { mode, booksScanned, totalEntriesScanned, characters, locations }
    this.lbExtractBusy = false;
    this.dialog = null;
    this.p2 = createPhase2State();
    this.p3 = createPhase3State();
    this.p4 = createPhase4State();
    this.ph = createPhoneUIState();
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
      if (btn.dataset.scAction !== 'sfx-test') playSfx('tap');
      this._handleAction(btn.dataset.scAction, btn.dataset);
    });

    dialog.addEventListener('change', (e) => {
      const el = e.target.closest('[data-sc-change]');
      if (!el) return;
      if (el.type === 'checkbox') playSfx('toggle');
      this._handleChange(el.dataset.scChange, el);
    });

    dialog.addEventListener('input', (e) => {
      if (e.target.id === 'sc-mem-search') {
        this.memoryQuery = e.target.value;
        clearTimeout(this._searchDebounce);
        this._searchDebounce = setTimeout(() => this._refreshMemoryResults(), 160);
      }
      if (e.target.id === 'sc-wkb-search') {
        this.p3.world.kbQuery = e.target.value;
        clearTimeout(this._searchDebounce);
        this._searchDebounce = setTimeout(() => this.render(), 220);
      }
      if (e.target.id === 'sc-tl-mem-search') {
        this.p4.timeline.query = e.target.value;
        clearTimeout(this._searchDebounce);
        this._searchDebounce = setTimeout(() => this.render(), 220);
      }
    });

    attachPhase3WebDrag({
      dialog,
      p3: this.p3,
      getCurrentChatId: () => this.getCurrentChatId(),
      render: () => this.render(),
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
    const isPhoneFull = this.activePane === 'phone';
    const chatId = this.getCurrentChatId();
    const bodyHtml = await this._renderPaneBody(settings, chatId);

    this.dialog.innerHTML = `
      <div class="sc-modal">
        ${isPhoneFull
          ? ''
          : `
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
        `}
        <div class="sc-body ${isPhoneFull ? 'is-phone-fullbleed' : ''}" id="sc-panel-body">${bodyHtml}</div>
      </div>
    `;
  }

  async _renderPaneBody(settings, chatId) {
    if (this.activePane === 'home') return this._renderHomePane(settings);
    if (this.activePane === 'control') return this._renderControlPane(settings);
    if (this.activePane === 'timeline') return renderTimelineFullPane(settings, chatId, this.p4);
    if (this.activePane === 'replyStudio') return renderReplyStudioPane(settings, this.p2);
    if (this.activePane === 'director') return renderDirectorPane(settings, chatId, this.p2);
    if (this.activePane === 'enhance') return renderEnhancePane(settings, this.p2);
    if (this.activePane === 'npcForge') return renderNpcForgePane(settings, chatId, this.p2);
    if (this.activePane === 'relations') return renderRelationsPane(settings, chatId, this.p3);
    if (this.activePane === 'world') return renderWorldPane(settings, chatId, this.p3);
    if (this.activePane === 'prose') return renderProsePane(settings, chatId, this.p3);
    if (this.activePane === 'phone') return renderPhonePane(settings, chatId, this.ph);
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

    const synergyLinks = [
      settings.modules.world?.enabled && { from: 'World Atlas', to: 'ST Input & Prompt', desc: 'เดินทาง/ใช้ไอเทมใส่ช่องพิมพ์ + ฉีดพิกัดและของที่ถือ' },
      settings.modules.relations?.enabled && { from: 'Relations Mind', to: 'Behavioral Cues', desc: 'ขั้นความสัมพันธ์ + อารมณ์ชั่วคราว + หมุดเหตุการณ์' },
      settings.modules.timeline?.enabled && { from: 'Timeline v3', to: 'Auto-Recall & Director', desc: 'ค้นความจำไทยฟรี + ส่งปมค้างให้ Director' },
      settings.modules.prose?.enabled && { from: 'Prose Guard', to: 'ST Chat & Prompt', desc: 'จับคำซ้ำไทยฟรี + Top-N Cap + Diff Rewriter' },
      settings.modules.director?.enabled && { from: 'Director', to: 'Story Clock & World', desc: 'Time Skip ซิงก์เวลา/สถานที่ + คิวเหตุการณ์ล่วงหน้า' },
      settings.modules.phone?.enabled && { from: 'Phone v2 (6 แอป)', to: 'World Bag · Timeline · Relations', desc: 'ช้อปเข้ากระเป๋า World + ปฏิทินเชื่อม Timeline + Smart Unread Injection' },
    ].filter(Boolean);

    const synergyDrawerHtml = this.showSynergy
      ? `
        <div class="sc-card">
          <h3 class="sc-card-title">การเชื่อมโยงข้ามระบบที่กำลังทำงาน (${synergyLinks.length})</h3>
          ${synergyLinks.length === 0
            ? '<p class="sc-card-desc">ยังไม่มีโมดูลที่เชื่อมโยงกัน — เปิดสวิตช์โมดูลที่ต้องการใช้งาน</p>'
            : synergyLinks
                .map(
                  (l) => `
                <div class="sc-row">
                  <div class="sc-row-info">
                    <div class="sc-row-name">${esc(l.from)} → ${esc(l.to)}</div>
                    <div class="sc-row-sub">${esc(l.desc)}</div>
                  </div>
                </div>
              `
                )
                .join('')}
        </div>
      `
      : '';

    return `
      <div class="sc-app-grid">${tilesHtml}</div>

      <div class="sc-synergy-bar">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          <i class="fa-solid fa-link" style="color:var(--sc-accent)"></i>
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">เชื่อมโยงข้ามระบบ · <strong class="sc-mono">${synergyLinks.length} ระบบ</strong></span>
        </div>
        <button type="button" class="sc-btn" style="min-height:30px;padding:4px 10px;font-size:11.5px" data-sc-action="toggle-synergy">
          ${this.showSynergy ? 'ซ่อน' : 'เปิดดู'}
        </button>
      </div>
      ${synergyDrawerHtml}

      <div class="sc-home-footer">
        <div>
          เปิด <strong style="color:var(--sc-text)" class="sc-mono">${enabledCount}/9</strong> โมดูล ·
          <strong style="color:var(--sc-text)" class="sc-mono">${totalTokens}t</strong> ·
          <span class="sc-mono">${esc(settings.storageMode)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px">
          <button type="button" class="sc-btn" style="min-height:30px;padding:4px 9px;font-size:11px" data-sc-action="toggle-quickbar-btn">
            Quick Select: ${settings.showQuickBar !== false ? 'เปิด' : 'ปิด'}
          </button>
          <button type="button" class="sc-btn" style="min-height:30px;padding:4px 10px;font-size:11.5px" data-sc-action="toggle-quick-switches">
            ${this.showQuickSwitches ? 'ซ่อนสวิตช์' : 'สวิตช์ด่วน'}
          </button>
        </div>
      </div>

      ${quickDrawerHtml}
    `;
  }

  async _renderControlPane(settings) {
    const subTabs = [
      { id: 'modules', label: 'โมดูล' },
      { id: 'lorebook', label: 'Lorebook & QA' },
      { id: 'storage', label: 'API/Tokens' },
      { id: 'themes', label: 'ธีม' },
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
      const sfxCfg = settings.sfx || { enabled: false, volume: 0.35 };
      const sfxVolPct = Math.round((Number(sfxCfg.volume) || 0.35) * 100);
      const sfxTestHtml = Object.values(SFX_TYPES)
        .map(
          (s) =>
            `<button type="button" class="sc-btn" style="min-height:30px;padding:4px 10px;font-size:11px" data-sc-action="sfx-test" data-sfx="${esc(s.id)}"><i class="fa-solid fa-volume-high"></i> ${esc(s.label)}</button>`
        )
        .join('');
      return `
        ${segBar}
        <div class="sc-card">
          <h3 class="sc-card-title">เลือกธีมหน้าต่าง (8 Signature Themes)</h3>
          <p class="sc-card-desc">5 ธีมมืดกระจกฝ้า + 3 ธีมสว่างพาสเทล เปลี่ยนทันทีโดยไม่ต้องรีโหลด</p>
          <div class="sc-theme-grid">${themeHtml}</div>
        </div>

        <div class="sc-card">
          <div class="sc-row" style="border:none;padding:0">
            <div class="sc-row-info">
              <div class="sc-row-name">Optional Tactile SFX (เสียงสัมผัส UI · Web Audio)</div>
              <div class="sc-row-sub">เสียงสังเคราะห์เบาๆ เมื่อแตะปุ่ม/สวิตช์/บันทึก (ปิดเป็นค่าเริ่มต้น · 0 ไฟล์เสียงภายนอก)</div>
            </div>
            <label class="sc-switch" aria-label="เปิดปิดเสียงสัมผัส UI">
              <input type="checkbox" data-sc-change="sfx-toggle" ${sfxCfg.enabled ? 'checked' : ''} />
              <span class="sc-switch-track"></span>
            </label>
          </div>
          <div style="display:flex;align-items:center;gap:10px;margin-top:8px">
            <span class="sc-card-desc" style="margin:0;white-space:nowrap">ความดัง: <strong class="sc-mono">${sfxVolPct}%</strong></span>
            <input type="range" min="10" max="100" step="5" value="${sfxVolPct}" style="flex:1;accent-color:var(--sc-accent)" data-sc-change="sfx-volume" />
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${sfxTestHtml}</div>
        </div>
      `;
    }

    if (this.controlSubTab === 'lorebook') {
      const diag = await getLorebookDiagnostics();
      const booksList = await listAvailableLorebooksWithState(settings);
      const lbPreview = await readActiveLorebookContext({
        chatText: '',
        maxTokens: Number(settings.lorebook?.readTokenBudget) || 1800,
        enabled: settings.lorebook?.enabled !== false,
        settingsOverride: settings,
      });
      const chatId = this.getCurrentChatId();
      const chatState = await storage.loadChatState(chatId);
      const qa = await runReleaseHealthCheck(settings, chatState);
      const lb = settings.lorebook || {};
      const filterMode = lb.filterMode === 'selective' ? 'selective' : 'auto';

      const booksHtml = booksList.length
        ? booksList
            .map(
              (b) => `
            <div class="sc-row">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
                <input type="checkbox" data-sc-change="lb-book-toggle" data-book="${esc(b.name)}" ${b.selected ? 'checked' : ''} style="accent-color:var(--sc-accent);width:16px;height:16px;flex-shrink:0" />
                <div class="sc-row-info">
                  <div class="sc-row-name">${esc(b.name)} ${b.priority === 'high' ? '<span class="sc-mono" style="font-size:10px;color:#fbbf24;margin-left:4px">★ หลัก</span>' : ''}</div>
                  <div class="sc-row-sub">${b.entryCount} รายการ · ~${b.approxTokens}t ${b.isActiveInST ? '· เปิดอยู่ใน ST' : ''}</div>
                </div>
              </div>
              <button type="button" class="sc-btn ${b.priority === 'high' ? 'sc-btn-primary' : ''}" style="min-height:28px;padding:3px 9px;font-size:11px;flex-shrink:0" data-sc-action="lb-book-priority" data-book="${esc(b.name)}">
                ${b.priority === 'high' ? '★ หลัก' : '☆ ปกติ'}
              </button>
            </div>
          `
            )
            .join('')
        : '<p class="sc-card-desc">ยังไม่พบ Lorebook ที่เปิดอยู่ใน SillyTavern (เปิด World Info ในการ์ดหรือแชทเพื่อคัดกรองรายเล่ม)</p>';

      const diffHtml = this.lbDiff
        ? `
          <div style="margin-top:10px;padding:10px;border-radius:12px;border:1px solid var(--sc-border);background:var(--sc-input-bg);display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
              <div style="font-size:12px;font-weight:700">พรีวิว Diff → ${esc(this.lbDiff.worldName)}</div>
              <div class="sc-mono" style="font-size:10.5px">
                <span style="color:#34d399">ใหม่ ${this.lbDiff.counts.new}</span> ·
                <span style="color:#fbbf24">อัปเดต ${this.lbDiff.counts.update}</span> ·
                <span style="color:var(--sc-text-muted)">เดิม ${this.lbDiff.counts.unchanged}</span>
              </div>
            </div>
            <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto">
              ${this.lbDiff.items
                .map((it) => {
                  const badgeColor =
                    it.status === 'new' ? '#34d399' : it.status === 'update' ? '#fbbf24' : 'var(--sc-text-muted)';
                  const badgeLabel = it.status === 'new' ? 'NEW' : it.status === 'update' ? 'UPDATE' : 'SAME';
                  return `
                    <label style="display:flex;align-items:flex-start;gap:8px;padding:7px 8px;border-radius:9px;border:1px solid var(--sc-border);background:var(--sc-card);cursor:pointer">
                      <input type="checkbox" data-sc-change="lb-diff-item" data-id="${esc(it.id)}" ${it.selected ? 'checked' : ''} style="margin-top:2px;accent-color:var(--sc-accent)" />
                      <div style="min-width:0;flex:1">
                        <div style="font-size:11.5px;font-weight:700;display:flex;justify-content:space-between;gap:6px">
                          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(it.comment)}</span>
                          <span class="sc-mono" style="font-size:10px;color:${badgeColor};flex-shrink:0">${badgeLabel}</span>
                        </div>
                        <div style="font-size:10.5px;color:var(--sc-text-muted);margin-top:2px;line-height:1.35">${esc(it.afterContent.slice(0, 140))}${it.afterContent.length > 140 ? '…' : ''}</div>
                        ${it.status === 'update' && it.beforeContent ? `<div style="font-size:10px;color:#fbbf24;margin-top:2px">เดิม: ${esc(it.beforeContent.slice(0, 90))}${it.beforeContent.length > 90 ? '…' : ''}</div>` : ''}
                      </div>
                    </label>
                  `;
                })
                .join('')}
            </div>
            <div style="display:flex;gap:6px">
              <button type="button" class="sc-btn sc-btn-primary" style="flex:1;justify-content:center;font-size:11.5px" data-sc-action="lb-diff-confirm">
                ยืนยันส่งออก (${this.lbDiff.items.filter((i) => i.selected).length} รายการ)
              </button>
              <button type="button" class="sc-btn" style="font-size:11.5px" data-sc-action="lb-diff-close">ปิด</button>
            </div>
          </div>
        `
        : '';

      const extractHtml = this.lbExtract
        ? `
          <div style="margin-top:10px;padding:10px;border-radius:12px;border:1px solid var(--sc-border);background:var(--sc-input-bg);display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:700">
              <span>ผลสกัด (${this.lbExtract.mode === 'ai' ? 'AI Lane' : '0 API ฟรี'}) · ${this.lbExtract.totalEntriesScanned} รายการ</span>
              <span class="sc-mono" style="color:var(--sc-accent)">${this.lbExtract.characters.length} ตัวละคร · ${this.lbExtract.locations.length} สถานที่</span>
            </div>
            ${this.lbExtract.characters.length === 0 && this.lbExtract.locations.length === 0
              ? '<div class="sc-card-desc">ไม่พบตัวละครหรือสถานที่ที่จำแนกได้ใน Lorebook ที่เลือก</div>'
              : `
                <div style="display:flex;flex-direction:column;gap:5px;max-height:210px;overflow-y:auto">
                  ${this.lbExtract.characters
                    .map(
                      (c) => `
                    <label style="display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:8px;border:1px solid var(--sc-border);background:var(--sc-card);cursor:pointer">
                      <input type="checkbox" data-sc-change="lb-ext-char" data-id="${esc(c.id)}" ${c.selected ? 'checked' : ''} style="margin-top:2px;accent-color:var(--sc-accent)" />
                      <div style="min-width:0;flex:1">
                        <div style="font-size:11.5px;font-weight:700">[ตัวละคร] ${esc(c.name)} <span class="sc-mono" style="font-size:10px;color:#f472b6">${esc(c.role)}</span></div>
                        <div style="font-size:10.5px;color:var(--sc-text-muted)">${esc(c.summary.slice(0, 120))}</div>
                      </div>
                    </label>
                  `
                    )
                    .join('')}
                  ${this.lbExtract.locations
                    .map(
                      (l) => `
                    <label style="display:flex;align-items:flex-start;gap:8px;padding:6px 8px;border-radius:8px;border:1px solid var(--sc-border);background:var(--sc-card);cursor:pointer">
                      <input type="checkbox" data-sc-change="lb-ext-loc" data-id="${esc(l.id)}" ${l.selected ? 'checked' : ''} style="margin-top:2px;accent-color:var(--sc-accent)" />
                      <div style="min-width:0;flex:1">
                        <div style="font-size:11.5px;font-weight:700">[สถานที่] ${esc(l.parentHint ? `${l.parentHint} › ` : '')}${esc(l.name)}</div>
                        <div style="font-size:10.5px;color:var(--sc-text-muted)">${esc(l.description.slice(0, 120))}</div>
                      </div>
                    </label>
                  `
                    )
                    .join('')}
                </div>
                <div style="display:flex;gap:6px">
                  <button type="button" class="sc-btn sc-btn-primary" style="flex:1;justify-content:center;font-size:11.5px" data-sc-action="lb-ext-import">
                    นำเข้า Relations + World Atlas (${this.lbExtract.characters.filter((c) => c.selected).length + this.lbExtract.locations.filter((l) => l.selected).length})
                  </button>
                  <button type="button" class="sc-btn" style="font-size:11.5px" data-sc-action="lb-ext-close">ปิด</button>
                </div>
              `}
          </div>
        `
        : '';

      const matrixHtml = LOREBOOK_SYSTEM_MATRIX.map((row) => {
        const readOn = isLorebookReadEnabled(settings, row.id);
        return `
          <div class="sc-row">
            <div class="sc-row-info">
              <div class="sc-row-name">
                ${esc(row.name)}
                <span class="sc-mono" style="font-size:10px;margin-left:6px;color:var(--sc-accent)">
                  ${row.canRead ? 'READ' : ''}${row.canExport ? ' + EXPORT' : ''}
                </span>
              </div>
              <div class="sc-row-sub">${esc(row.readUsage || row.readRole || '')}</div>
            </div>
            <label class="sc-switch" aria-label="เปิดปิด Lorebook ขาอ่าน ${esc(row.name)}">
              <input type="checkbox" data-sc-change="lb-module-read" data-module="${esc(row.id)}" ${readOn ? 'checked' : ''} />
              <span class="sc-switch-track"></span>
            </label>
          </div>
        `;
      }).join('');

      const qaHtml = qa.checks
        .map(
          (c) => `
          <div class="sc-row">
            <div class="sc-row-info">
              <div class="sc-row-name">${c.status === 'pass' ? '✓' : '⚠'} ${esc(c.label)}</div>
              <div class="sc-row-sub">${esc(c.detail)}</div>
            </div>
            <span class="sc-mono" style="font-size:11px;font-weight:700;color:${c.status === 'pass' ? '#34d399' : '#fbbf24'}">${c.status === 'pass' ? 'PASS' : 'CHECK'}</span>
          </div>
        `
        )
        .join('');

      return `
        ${segBar}
        <div class="sc-card">
          <div class="sc-row" style="border:none;padding:0">
            <div class="sc-row-info">
              <div class="sc-row-name">เชื่อมโยง ST Lorebook (7 ขาอ่าน · 4 ขาส่งออก)</div>
              <div class="sc-row-sub">${esc(diag.note)} · พรีวิวปัจจุบัน ~${lbPreview.tokens}t (${lbPreview.entryCount} รายการ)</div>
            </div>
            <label class="sc-switch">
              <input type="checkbox" data-sc-change="lb-global-toggle" ${lb.enabled !== false ? 'checked' : ''} />
              <span class="sc-switch-track"></span>
            </label>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
            <div>
              <div class="sc-card-desc" style="margin-bottom:4px">Lorebook เป้าหมาย (เว้นว่าง = อัตโนมัติ)</div>
              <input class="sc-input" type="text" value="${esc(lb.targetWorldName || '')}" placeholder="ใช้ Lorebook ของการ์ด/แชทอัตโนมัติ" data-sc-change="lb-target-world" />
            </div>
            <div>
              <div class="sc-card-desc" style="margin-bottom:4px">งบ Token อ่าน Lorebook (300–12,000t)</div>
              <input class="sc-input" type="number" min="300" max="12000" step="200" value="${Number(lb.readTokenBudget) || 1800}" data-sc-change="lb-read-budget" />
            </div>
          </div>
        </div>

        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
            <h3 class="sc-card-title">Multi-Lorebook Selective Filter &amp; Priority</h3>
            <div style="display:flex;gap:4px">
              <button type="button" class="sc-btn ${filterMode === 'auto' ? 'sc-btn-primary' : ''}" style="min-height:26px;padding:2px 8px;font-size:11px" data-sc-action="lb-filter-mode" data-mode="auto">อ่านทุกเล่มที่เปิด</button>
              <button type="button" class="sc-btn ${filterMode === 'selective' ? 'sc-btn-primary' : ''}" style="min-height:26px;padding:2px 8px;font-size:11px" data-sc-action="lb-filter-mode" data-mode="selective">เลือกเฉพาะเล่ม</button>
            </div>
          </div>
          <p class="sc-card-desc">ติ๊กเลือกเล่มที่จะส่งให้ SillyCore และติดดาว <strong>★ หลัก</strong> เพื่อคุ้มครองไม่ให้ถูกตัดเมื่อ Token เต็ม</p>
          <div>${booksHtml}</div>
        </div>

        <div class="sc-card">
          <h3 class="sc-card-title">1-Click Lorebook → Cast &amp; World Atlas Extractor</h3>
          <p class="sc-card-desc">สแกน Lorebook ที่เลือกแล้วดึงตัวละครเข้า Relations/Phone และสถานที่เข้า World Atlas อัตโนมัติ (กันซ้ำ)</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
            <button type="button" class="sc-btn sc-btn-primary" style="justify-content:center;font-size:11.5px" data-sc-action="lb-extract-local" ${this.lbExtractBusy ? 'disabled' : ''}>สกัดฟรี (0 API)</button>
            <button type="button" class="sc-btn" style="justify-content:center;font-size:11.5px" data-sc-action="lb-extract-ai" ${this.lbExtractBusy ? 'disabled' : ''}>${this.lbExtractBusy ? 'กำลังสกัด...' : 'สกัดด้วย AI (Separate Lane)'}</button>
          </div>
          ${extractHtml}
        </div>

        <div class="sc-card">
          <h3 class="sc-card-title">ส่งออกข้อมูลเข้า ST Lorebook + Export Diff Preview</h3>
          <p class="sc-card-desc">เทียบกับ Lorebook เดิมก่อนบันทึก (ใหม่ / อัปเดต / เหมือนเดิม) เลือกรายการที่ต้องการเขียนได้ทีละข้อ</p>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px">
            <button type="button" class="sc-btn sc-btn-primary" style="justify-content:center;font-size:11.5px" data-sc-action="lb-preview-export" data-kind="world">Diff World</button>
            <button type="button" class="sc-btn sc-btn-primary" style="justify-content:center;font-size:11.5px" data-sc-action="lb-preview-export" data-kind="relations">Diff Relations</button>
            <button type="button" class="sc-btn sc-btn-primary" style="justify-content:center;font-size:11.5px" data-sc-action="lb-preview-export" data-kind="timeline">Diff Timeline</button>
          </div>
          ${diffHtml}
          ${this.lorebookExportMsg ? `<div class="sc-card-desc" style="color:var(--sc-accent);margin-top:6px;font-weight:600">${esc(this.lorebookExportMsg)}</div>` : ''}
        </div>

        <div class="sc-card">
          <h3 class="sc-card-title">สิทธิ์การอ่าน Lorebook แยกรายระบบ</h3>
          <div>${matrixHtml}</div>
        </div>

        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <h3 class="sc-card-title">Release QA Self-Check (v${esc(APP_VERSION)})</h3>
            <span class="sc-mono" style="font-size:12px;color:${qa.allPassed ? '#34d399' : '#fbbf24'}">${qa.passCount}/${qa.totalCount} PASS</span>
          </div>
          <div>${qaHtml}</div>
        </div>
      `;
    }

    if (this.controlSubTab === 'storage') {
      const profiles = listConnectionProfiles();
      const diag = await getLorebookDiagnostics();
      const chatId = this.getCurrentChatId();
      const chatState = await storage.loadChatState(chatId);
      const curMaxTok = Number(settings.api?.maxTokens) || 4096;
      const curCtxBudget = Number(settings.api?.contextTokenBudget) || 6000;
      const presets = [2048, 4096, 8192, 16384, 32768];
      return `
        ${segBar}
        <div class="sc-card">
          <h3 class="sc-card-title">เพดาน Tokens สูงสุดของระบบ (Global Token Ceiling)</h3>
          <p class="sc-card-desc">ยกเพดาน Output Max Tokens สูงสุดถึง 32,768t เพื่อให้ JSON ของ Phone, Director, Reply Studio และ NPC Forge ไม่โดนตัดกลางคัน</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div>
              <div class="sc-card-desc" style="margin-bottom:4px">Output Max Tokens (512–32,768)</div>
              <input class="sc-input" type="number" min="512" max="32768" step="512" value="${curMaxTok}" data-sc-change="api-max-tokens" />
            </div>
            <div>
              <div class="sc-card-desc" style="margin-bottom:4px">Canon Context Budget (1,500–32,000)</div>
              <input class="sc-input" type="number" min="1500" max="32000" step="500" value="${curCtxBudget}" data-sc-change="api-context-budget" />
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
            ${presets
              .map(
                (v) =>
                  `<button type="button" class="sc-btn ${curMaxTok === v ? 'sc-btn-primary' : ''}" style="min-height:28px;padding:3px 9px;font-size:11px" data-sc-action="set-max-tokens-preset" data-val="${v}">${v.toLocaleString()}t</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="sc-card">
          <h3 class="sc-card-title">โหมดจัดเก็บข้อมูล (Storage Adapter)</h3>
          <select class="sc-select" data-sc-change="storage-mode">
            ${Object.values(STORAGE_MODES)
              .map((m) => `<option value="${esc(m.id)}" ${settings.storageMode === m.id ? 'selected' : ''}>${esc(m.label)}</option>`)
              .join('')}
          </select>
          <p class="sc-card-desc">${esc(STORAGE_MODES[settings.storageMode]?.description || '')}</p>
        </div>

        ${renderDualLanesCardHtml(settings, profiles)}

        ${renderAutoScanSchedulerCardHtml(settings, chatState, chatId)}

        <div class="sc-card">
          <div class="sc-card-desc">
            Profiles ใน ST: <strong class="sc-mono">${profiles.length}</strong> · Lorebook: <strong>${esc(diag.note)}</strong>
          </div>
        </div>

        <div class="sc-card">
          <div class="sc-row" style="border:none;padding:0">
            <div class="sc-row-info">
              <div class="sc-row-name">แสดง Quick Select Bar (กล่องลัดเหนือช่องแชท)</div>
              <div class="sc-row-sub">เปิด/ปิดแถบปุ่มลัด 1 แถวที่วางอยู่เหนือช่องพิมพ์ของ SillyTavern</div>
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
      const activeItems = inj.items || [];
      const mutedItems = inj.mutedItems || [];
      const combined = inj.combinedPreview || '';
      return `
        ${segBar}
        <div class="sc-card">
          <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
            <h3 class="sc-card-title">Live Prompt Inspector (จัดการบล็อกที่ส่งเข้า ST)</h3>
            <span class="sc-mono" style="font-size:12px;color:var(--sc-accent)">
              ส่งจริง ${inj.totalTokens}t${inj.mutedTokens ? ` · ปิดไว้ ${inj.mutedTokens}t` : ''}
            </span>
          </div>
          <p class="sc-card-desc">กด "ปิดรอบนี้" เพื่อกันบล็อกนั้นออกจากเทิร์นถัดไปทันที (ล้างใน ST จริง) หรือกด "ลบ" เพื่อเอาออกถาวรจนกว่าโมดูลจะเขียนใหม่</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="sc-btn ${this.showCombinedPrompt ? 'sc-btn-primary' : ''}" style="min-height:30px;padding:3px 10px;font-size:11px" data-sc-action="inspector-toggle-combined" ${!combined ? 'disabled' : ''}>
              <i class="fa-solid fa-eye"></i> ${this.showCombinedPrompt ? 'ซ่อน Prompt รวม' : 'ดู Prompt รวมทั้งหมดก่อนส่ง'}
            </button>
          </div>
          ${this.showCombinedPrompt && combined
            ? `<pre class="sc-pre" style="max-height:260px;overflow-y:auto;white-space:pre-wrap;word-break:break-word">${esc(combined)}</pre>`
            : ''}
          ${activeItems.length === 0
            ? '<p class="sc-card-desc">ยังไม่มี Prompt ที่ส่งเข้า ST ในขณะนี้ (0 tokens)</p>'
            : activeItems
                .map(
                  (i) => `
                <div style="display:flex;flex-direction:column;gap:6px;padding-top:9px;border-top:1px solid var(--sc-border)">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap">
                    <div style="min-width:0;flex:1">
                      <span style="font-size:12px;font-weight:700">${esc(i.label)}</span>
                      <span class="sc-mono" style="font-size:10.5px;color:var(--sc-accent);margin-left:6px">${i.tokens}t</span>
                      <div class="sc-mono" style="font-size:10px;color:var(--sc-text-muted)">${esc(i.slotKey)} · ${i.position === 0 ? 'System' : `In-Chat D${i.depth}`}</div>
                    </div>
                    <div style="display:flex;gap:5px;flex-shrink:0">
                      <button type="button" class="sc-btn" style="min-height:26px;padding:2px 8px;font-size:10.5px" data-sc-action="inspector-mute" data-module="${esc(i.moduleId)}">ปิดรอบนี้</button>
                      <button type="button" class="sc-icon-btn" style="width:26px;height:26px;color:var(--sc-danger)" data-sc-action="inspector-del" data-module="${esc(i.moduleId)}" title="ลบออก"><i class="fa-solid fa-trash" style="font-size:10px"></i></button>
                    </div>
                  </div>
                  <pre class="sc-pre" style="white-space:pre-wrap;word-break:break-word">${esc(i.text)}</pre>
                </div>
              `
                )
                .join('')}
        </div>

        ${mutedItems.length
          ? `
          <div class="sc-card" style="border-color:rgba(251,191,36,0.38)">
            <div style="display:flex;justify-content:space-between;align-items:baseline">
              <h3 class="sc-card-title" style="color:#fbbf24">บล็อกที่ปิดไว้ชั่วคราว (${mutedItems.length})</h3>
              <span class="sc-mono" style="font-size:11px;color:#fbbf24">0t ส่งออก</span>
            </div>
            ${mutedItems
              .map(
                (i) => `
              <div class="sc-row">
                <div class="sc-row-info">
                  <div class="sc-row-name" style="opacity:0.78">${esc(i.label)} <span class="sc-mono" style="font-size:10.5px;color:var(--sc-text-muted)">(${i.tokens}t)</span></div>
                  <div class="sc-row-sub">ถูกกันออกจากเทิร์นถัดไปแล้ว</div>
                </div>
                <div style="display:flex;gap:5px;flex-shrink:0">
                  <button type="button" class="sc-btn sc-btn-primary" style="min-height:26px;padding:2px 8px;font-size:10.5px" data-sc-action="inspector-unmute" data-module="${esc(i.moduleId)}">เปิดคืน</button>
                  <button type="button" class="sc-icon-btn" style="width:26px;height:26px" data-sc-action="inspector-del" data-module="${esc(i.moduleId)}" title="ลบถาวร"><i class="fa-solid fa-trash" style="font-size:10px"></i></button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        `
          : ''}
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
        <div class="sc-row" style="border:none;padding:0">
          <div class="sc-row-info">
            <div class="sc-row-name">แถบ Quick Select เหนือช่องแชท</div>
            <div class="sc-row-sub">เปิด/ปิดกล่องปุ่มลัดเหนือช่องพิมพ์ของ SillyTavern (ปิดได้ทันที)</div>
          </div>
          <label class="sc-switch" aria-label="เปิดปิดแถบ Quick Select">
            <input type="checkbox" data-sc-change="quickbar-toggle" ${settings.showQuickBar !== false ? 'checked' : ''} />
            <span class="sc-switch-track"></span>
          </label>
        </div>
      </div>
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
    if (
      await handlePhase3Action({
        action,
        dataset,
        dialog: this.dialog,
        p3: this.p3,
        chatId: this.getCurrentChatId(),
        render: () => this.render(),
      })
    ) {
      return;
    }
    if (
      await handlePhase4Action({
        action,
        dataset,
        dialog: this.dialog,
        p4: this.p4,
        chatId: this.getCurrentChatId(),
        render: () => this.render(),
      })
    ) {
      return;
    }
    if (
      await handlePhoneAction({
        action,
        dataset,
        dialog: this.dialog,
        phState: this.ph,
        chatId: this.getCurrentChatId(),
        render: () => this.render(),
      })
    ) {
      return;
    }
    if (
      await handleLaneAndScanAction({
        action,
        dataset,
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
    if (action === 'toggle-synergy') {
      this.showSynergy = !this.showSynergy;
      this.render();
    }
    if (action === 'control-subtab' && dataset.subtab) {
      this.controlSubTab = dataset.subtab;
      this.render();
    }
    if (action === 'inspector-toggle-combined') {
      this.showCombinedPrompt = !this.showCombinedPrompt;
      this.render();
    }
    if (action === 'inspector-mute' && dataset.module) {
      injector.muteSlot(dataset.module, true);
      this.render();
    }
    if (action === 'inspector-unmute' && dataset.module) {
      injector.muteSlot(dataset.module, false);
      this.render();
    }
    if (action === 'inspector-del' && dataset.module) {
      injector.deleteSlot(dataset.module);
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
    if (action === 'toggle-quickbar-btn') {
      const settings = storage.getGlobalSettings();
      const nextShow = settings.showQuickBar === false;
      storage.saveGlobalSettings({ showQuickBar: nextShow });
      eventBus.emit('module:toggled', { moduleId: 'quickBar', enabled: nextShow });
      this.render();
    }
    if (action === 'set-max-tokens-preset' && dataset.val) {
      const settings = storage.getGlobalSettings();
      const val = Math.max(512, Math.min(32768, Number(dataset.val) || 4096));
      storage.saveGlobalSettings({ api: { ...(settings.api || {}), maxTokens: val } });
      this.render();
    }
    if (action === 'sfx-test' && dataset.sfx) {
      const settings = storage.getGlobalSettings();
      playSfxPreview(dataset.sfx, settings.sfx?.volume ?? 0.35);
    }
    if (action === 'lb-filter-mode' && dataset.mode) {
      const settings = storage.getGlobalSettings();
      storage.saveGlobalSettings({
        lorebook: { ...(settings.lorebook || {}), filterMode: dataset.mode === 'selective' ? 'selective' : 'auto' },
      });
      this.render();
    }
    if (action === 'lb-book-priority' && dataset.book) {
      const settings = storage.getGlobalSettings();
      const prev = Array.isArray(settings.lorebook?.priorityBooks) ? settings.lorebook.priorityBooks : [];
      const next = prev.includes(dataset.book) ? prev.filter((n) => n !== dataset.book) : [...prev, dataset.book];
      storage.saveGlobalSettings({ lorebook: { ...(settings.lorebook || {}), priorityBooks: next } });
      this.render();
    }
    if (action === 'lb-preview-export' && dataset.kind) {
      const settings = storage.getGlobalSettings();
      const chatId = this.getCurrentChatId();
      const chatState = await storage.loadChatState(chatId);
      const targetWorld = settings.lorebook?.targetWorldName || '';
      const entries =
        dataset.kind === 'world'
          ? buildWorldLorebookEntries(chatState.world)
          : dataset.kind === 'relations'
            ? buildRelationsLorebookEntries(chatState.relations)
            : buildTimelineLorebookEntries(chatState.timeline);
      const diff = await previewLorebookExportDiff({ worldName: targetWorld, entries });
      this.lbDiff = { kind: dataset.kind, ...diff };
      this.lorebookExportMsg = diff.items.length
        ? `พร้อมตรวจ Diff (${diff.counts.new} ใหม่ · ${diff.counts.update} อัปเดต · ${diff.counts.unchanged} เดิม)`
        : 'ยังไม่มีข้อมูลสำหรับส่งออกในโมดูลนี้';
      this.render();
    }
    if (action === 'lb-diff-close') {
      this.lbDiff = null;
      this.render();
    }
    if (action === 'lb-diff-confirm' && this.lbDiff) {
      const picked = this.lbDiff.items.filter((i) => i.selected).map((i) => i.entry);
      try {
        const res = await exportEntriesToLorebook(this.lbDiff.worldName, picked);
        this.lorebookExportMsg = res.message;
        if (res.ok) playSfx('success');
        if (res.mode === 'portable_json' && res.fallbackJson && typeof Blob !== 'undefined') {
          const blob = new Blob([JSON.stringify(res.fallbackJson, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${res.worldName || 'SillyCore_Lore'}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        this.lbDiff = null;
      } catch (err) {
        this.lorebookExportMsg = `ส่งออกไม่สำเร็จ: ${err?.message || err}`;
      }
      this.render();
    }
    if (action === 'lb-extract-local' || action === 'lb-extract-ai') {
      const settings = storage.getGlobalSettings();
      this.lbExtractBusy = true;
      this.render();
      try {
        this.lbExtract = await extractCanonFromActiveLorebooks({
          settings,
          useAI: action === 'lb-extract-ai',
          apiConfig: settings.api,
        });
        playSfx('ping');
      } catch (err) {
        this.lorebookExportMsg = `สกัด Lorebook ไม่สำเร็จ: ${err?.message || err}`;
      } finally {
        this.lbExtractBusy = false;
        this.render();
      }
    }
    if (action === 'lb-ext-close') {
      this.lbExtract = null;
      this.render();
    }
    if (action === 'lb-ext-import' && this.lbExtract) {
      const chatId = this.getCurrentChatId();
      const chatState = await storage.loadChatState(chatId);
      chatState.relations = chatState.relations || { npcs: {} };
      chatState.relations.npcs = chatState.relations.npcs || {};
      let addedChars = 0;
      for (const c of this.lbExtract.characters.filter((x) => x.selected)) {
        if (!chatState.relations.npcs[c.name]) {
          const prof = createRelationProfile(c.name, { role: c.role || 'supporting' });
          if (c.summary) prof.lastThought = c.summary;
          chatState.relations.npcs[c.name] = prof;
          addedChars += 1;
        }
      }
      let nextWorld = ensureWorldStateShape(chatState.world || {});
      let addedLocs = 0;
      for (const l of this.lbExtract.locations.filter((x) => x.selected)) {
        let parentId = '';
        if (l.parentHint) {
          const pRes = upsertWorldLocation(nextWorld, { name: l.parentHint, description: '' });
          nextWorld = pRes.world;
          parentId = pRes.node?.id || '';
        }
        const res = upsertWorldLocation(nextWorld, {
          name: l.name,
          parentId,
          description: l.description || '',
        });
        nextWorld = res.world;
        if (!res.wasMerged && !res.duplicateBlocked) addedLocs += 1;
      }
      chatState.world = nextWorld;
      await storage.saveChatState(chatId, chatState);
      this.lorebookExportMsg = `นำเข้าจาก Lorebook สำเร็จ: +${addedChars} ตัวละคร (Relations/Phone) · +${addedLocs} สถานที่ (World Atlas)`;
      this.lbExtract = null;
      playSfx('unlock');
      this.render();
    }
    if (action === 'lb-export-world' || action === 'lb-export-relations' || action === 'lb-export-timeline') {
      const settings = storage.getGlobalSettings();
      const chatId = this.getCurrentChatId();
      const chatState = await storage.loadChatState(chatId);
      const targetWorld = settings.lorebook?.targetWorldName || '';
      try {
        let res;
        if (action === 'lb-export-world') res = await exportWorldToLorebook(chatState.world, targetWorld);
        else if (action === 'lb-export-relations') res = await exportRelationsToLorebook(chatState.relations, targetWorld);
        else res = await exportTimelineToLorebook(chatState.timeline, targetWorld);
        this.lorebookExportMsg = res.message;
        if (res.mode === 'portable_json' && res.fallbackJson && typeof Blob !== 'undefined') {
          const blob = new Blob([JSON.stringify(res.fallbackJson, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${res.worldName || 'SillyCore_Lore'}.json`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
      } catch (err) {
        this.lorebookExportMsg = `ส่งออกไม่สำเร็จ: ${err?.message || err}`;
      }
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

  async _handleChange(changeType, el) {
    if (handlePhase2Change({ changeType, el, p2: this.p2, render: () => this.render() })) {
      return;
    }
    if (await handlePhase3Change({ changeType, el, p3: this.p3, chatId: this.getCurrentChatId(), render: () => this.render() })) {
      return;
    }
    if (await handlePhase4Change({ changeType, el, chatId: this.getCurrentChatId(), render: () => this.render() })) {
      return;
    }
    if (await handlePhoneChange({ changeType, el, chatId: this.getCurrentChatId(), render: () => this.render() })) {
      return;
    }
    if (handleLaneAndScanChange({ changeType, el, render: () => this.render() })) {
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
    if (changeType === 'quickbar-toggle') {
      const nextShow = Boolean(el.checked);
      storage.saveGlobalSettings({ showQuickBar: nextShow });
      eventBus.emit('module:toggled', { moduleId: 'quickBar', enabled: nextShow });
      this.render();
    }
    if (changeType === 'api-max-tokens') {
      const val = Math.max(512, Math.min(32768, Number(el.value) || 4096));
      storage.saveGlobalSettings({ api: { ...(settings.api || {}), maxTokens: val } });
      this.render();
    }
    if (changeType === 'api-context-budget') {
      const val = Math.max(1500, Math.min(32000, Number(el.value) || 6000));
      storage.saveGlobalSettings({ api: { ...(settings.api || {}), contextTokenBudget: val } });
      this.render();
    }
    if (changeType === 'lb-global-toggle') {
      storage.saveGlobalSettings({ lorebook: { ...(settings.lorebook || {}), enabled: Boolean(el.checked) } });
      this.render();
    }
    if (changeType === 'lb-target-world') {
      storage.saveGlobalSettings({ lorebook: { ...(settings.lorebook || {}), targetWorldName: String(el.value || '').trim() } });
      this.render();
    }
    if (changeType === 'lb-read-budget') {
      const val = Math.max(300, Math.min(12000, Number(el.value) || 1800));
      storage.saveGlobalSettings({ lorebook: { ...(settings.lorebook || {}), readTokenBudget: val } });
      this.render();
    }
    if (changeType === 'lb-module-read' && el.dataset.module) {
      const nextMap = { ...(settings.lorebook?.readByModule || {}), [el.dataset.module]: Boolean(el.checked) };
      storage.saveGlobalSettings({ lorebook: { ...(settings.lorebook || {}), readByModule: nextMap } });
      this.render();
    }
    if (changeType === 'lb-book-toggle' && el.dataset.book) {
      const book = el.dataset.book;
      const lb = settings.lorebook || {};
      const mode = lb.filterMode === 'selective' ? 'selective' : 'auto';
      if (mode === 'selective') {
        const prevSel = Array.isArray(lb.selectedBooks) ? lb.selectedBooks : [];
        const nextSel = el.checked ? [...new Set([...prevSel, book])] : prevSel.filter((n) => n !== book);
        storage.saveGlobalSettings({ lorebook: { ...lb, selectedBooks: nextSel } });
      } else {
        const prevEx = Array.isArray(lb.excludedBooks) ? lb.excludedBooks : [];
        const nextEx = el.checked ? prevEx.filter((n) => n !== book) : [...new Set([...prevEx, book])];
        storage.saveGlobalSettings({ lorebook: { ...lb, excludedBooks: nextEx } });
      }
      this.render();
    }
    if (changeType === 'lb-diff-item' && el.dataset.id && this.lbDiff) {
      const item = this.lbDiff.items.find((i) => i.id === el.dataset.id);
      if (item) item.selected = Boolean(el.checked);
      this.render();
    }
    if (changeType === 'lb-ext-char' && el.dataset.id && this.lbExtract) {
      const item = this.lbExtract.characters.find((c) => c.id === el.dataset.id);
      if (item) item.selected = Boolean(el.checked);
      this.render();
    }
    if (changeType === 'lb-ext-loc' && el.dataset.id && this.lbExtract) {
      const item = this.lbExtract.locations.find((l) => l.id === el.dataset.id);
      if (item) item.selected = Boolean(el.checked);
      this.render();
    }
    if (changeType === 'sfx-toggle') {
      const enabled = Boolean(el.checked);
      storage.saveGlobalSettings({ sfx: { ...(settings.sfx || { volume: 0.35 }), enabled } });
      if (enabled) playSfxPreview('toggle', settings.sfx?.volume ?? 0.35);
      this.render();
    }
    if (changeType === 'sfx-volume') {
      const vol = Math.max(0.1, Math.min(1, (Number(el.value) || 35) / 100));
      storage.saveGlobalSettings({ sfx: { ...(settings.sfx || { enabled: false }), volume: vol } });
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
