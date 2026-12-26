/**
 * SillyCore — Main Native SillyTavern Extension UI Shell (Lazy-Rendered)
 *
 * Only mounts active tab DOM on demand to keep SillyTavern responsive on desktop & mobile.
 */

import { APP_VERSION, RELEASE_DATE_TH } from '../core/changelog.js';
import { MODULES, MODULE_GROUPS, EXECUTION_MODES } from '../core/modulesRegistry.js';
import { storage, STORAGE_MODES } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { buildPiggybackDirective } from '../core/piggyback.js';
import { searchMemoryVault, MEMORY_ANCHOR_TYPES } from '../core/memorySearch.js';
import { getLorebookDiagnostics } from '../core/lorebook.js';
import { listConnectionProfiles } from '../core/apiEngine.js';
import { eventBus } from '../core/eventBus.js';
import { renderUpdateBannerHtml, openWhatsNewModal } from './whatsNewModal.js';

const DIALOG_ID = 'sillycore-main-dialog';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class SillyCorePanel {
  constructor({ getCurrentChatId }) {
    this.getCurrentChatId = getCurrentChatId || (() => 'default');
    this.activeTab = 'control';
    this.dialog = null;
  }

  open(tab = null) {
    if (tab) this.activeTab = tab;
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
      const btn = e.target.closest('[data-sc-action]');
      if (!btn) return;
      this._handleAction(btn.dataset.scAction, btn.dataset);
    });

    dialog.addEventListener('change', (e) => {
      const el = e.target.closest('[data-sc-change]');
      if (!el) return;
      this._handleChange(el.dataset.scChange, el);
    });
  }

  async render() {
    if (!this.dialog) return;
    const settings = storage.getGlobalSettings();
    this.dialog.setAttribute('data-sc-theme', settings.theme || 'midnight-slate');

    const totalTokens = injector.getTotalTokens();
    const enabledCount = MODULES.filter(m => !m.isSystem && settings.modules[m.id]?.enabled).length;
    const chatId = this.getCurrentChatId();

    const sidebarHtml = MODULE_GROUPS.map(group => {
      const groupMods = MODULES.filter(m => m.group === group.id);
      return `
        <div>
          <div class="sc-nav-group-title">${escapeHtml(group.label)}</div>
          ${groupMods.map(m => {
            const st = settings.modules[m.id];
            const isOff = !m.isSystem && !st?.enabled;
            const tabKey = m.id === 'settings' ? 'control' : m.id;
            const modeTag = !m.isSystem && st?.enabled ? (EXECUTION_MODES[st.mode]?.shortLabel || '') : 'ปิด';
            return `
              <button class="sc-nav-btn ${isOff ? 'is-off' : ''}" data-sc-action="switch-tab" data-tab="${tabKey}" ${this.activeTab === tabKey ? 'aria-current="page"' : ''}>
                <span>${escapeHtml(m.name)}</span>
                <span class="sc-mono" style="font-size:11px;color:var(--sc-text-muted)">${escapeHtml(m.isSystem ? `v${APP_VERSION}` : modeTag)}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;
    }).join('');

    const bodyHtml = await this._renderActiveTab(settings, chatId);

    this.dialog.innerHTML = `
      <div class="sc-shell">
        <aside class="sc-sidebar">
          <div class="sc-brand">
            <span class="sc-brand-name">SillyCore</span>
            <span class="sc-mono" style="font-size:11.5px;color:var(--sc-text-muted)">v${escapeHtml(APP_VERSION)}</span>
          </div>
          ${sidebarHtml}
        </aside>
        <section class="sc-main">
          <header class="sc-topbar">
            <div style="font-size:13px;color:var(--sc-text-muted)">
              เปิดใช้งาน <strong style="color:var(--sc-text)" class="sc-mono">${enabledCount}/9</strong> โมดูล ·
              ฉีด Prompt รวม <strong style="color:var(--sc-text)" class="sc-mono">${totalTokens} tokens</strong> ·
              Storage: <strong style="color:var(--sc-text)">${escapeHtml(settings.storageMode)}</strong>
            </div>
            <div style="display:flex;gap:8px">
              <button class="sc-btn" data-sc-action="open-whats-new">อัปเดต v${escapeHtml(APP_VERSION)}</button>
              <button class="sc-btn" data-sc-action="close-panel">ปิด</button>
            </div>
          </header>
          ${renderUpdateBannerHtml(settings)}
          <div class="sc-content">${bodyHtml}</div>
        </section>
      </div>
    `;
  }

  async _renderActiveTab(settings, chatId) {
    if (this.activeTab === 'control') {
      const profiles = listConnectionProfiles();
      const diag = await getLorebookDiagnostics();
      const pb = buildPiggybackDirective(settings.modules, settings.piggyback);
      const inj = injector.getSnapshot();

      return `
        <div class="sc-section">
          <h3 style="margin:0 0 12px;font-size:15px">ศูนย์ควบคุม 10 โมดูล (Master Switches)</h3>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${MODULES.filter(m => !m.isSystem).map(m => {
              const st = settings.modules[m.id] || { enabled: false, mode: m.defaultMode };
              return `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid var(--sc-border)">
                  <div>
                    <div style="font-weight:600;font-size:13.5px">${escapeHtml(m.name)} <span style="font-weight:400;font-size:12px;color:var(--sc-text-muted)">· ${escapeHtml(m.phase)}</span></div>
                    <div style="font-size:12.5px;color:var(--sc-text-muted)">${escapeHtml(m.subtitle)}</div>
                  </div>
                  <div style="display:flex;align-items:center;gap:10px;flex-shrink:0">
                    <select class="sc-btn" data-sc-change="module-mode" data-module="${m.id}" ${!st.enabled ? 'disabled' : ''}>
                      ${m.supportedModes.map(modeId => `<option value="${modeId}" ${st.mode === modeId ? 'selected' : ''}>${escapeHtml(EXECUTION_MODES[modeId].label)}</option>`).join('')}
                    </select>
                    <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;cursor:pointer">
                      <input type="checkbox" data-sc-change="module-toggle" data-module="${m.id}" ${st.enabled ? 'checked' : ''} />
                      ${st.enabled ? 'เปิด' : 'ปิด'}
                    </label>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="sc-section">
          <h3 style="margin:0 0 10px;font-size:15px">โหมดเก็บข้อมูล (Storage Adapter) & เลน API</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">
            <div>
              <label style="display:block;font-size:12.5px;color:var(--sc-text-muted);margin-bottom:6px">Storage Mode</label>
              <select class="sc-btn" style="width:100%" data-sc-change="storage-mode">
                ${Object.values(STORAGE_MODES).map(m => `<option value="${m.id}" ${settings.storageMode === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label style="display:block;font-size:12.5px;color:var(--sc-text-muted);margin-bottom:6px">ธีมหน้าต่าง (Theme)</label>
              <select class="sc-btn" style="width:100%" data-sc-change="theme">
                <option value="midnight-slate" ${settings.theme === 'midnight-slate' ? 'selected' : ''}>Midnight Slate</option>
                <option value="warm-paper" ${settings.theme === 'warm-paper' ? 'selected' : ''}>Warm Paper (Light)</option>
                <option value="obsidian-gold" ${settings.theme === 'obsidian-gold' ? 'selected' : ''}>Obsidian Gold</option>
                <option value="midnight-indigo" ${settings.theme === 'midnight-indigo' ? 'selected' : ''}>Midnight Indigo</option>
                <option value="forest-moss" ${settings.theme === 'forest-moss' ? 'selected' : ''}>Forest Moss</option>
                <option value="rose-dusk" ${settings.theme === 'rose-dusk' ? 'selected' : ''}>Rose Dusk</option>
              </select>
            </div>
          </div>
          <div style="margin-top:12px;font-size:12.5px;color:var(--sc-text-muted)">
            Connection Profiles ที่พบใน ST: <span class="sc-mono">${profiles.length}</span> ·
            Native Lorebook Bridge: <strong>${escapeHtml(diag.note)}</strong> ·
            Piggyback Directive ปัจจุบัน: <span class="sc-mono">${pb.tokens} tokens</span> (${pb.modules.length} โมดูล)
          </div>
        </div>

        <div class="sc-section">
          <h3 style="margin:0 0 8px;font-size:15px">Unified Injection Inspector (${inj.totalTokens} tokens)</h3>
          ${inj.items.length === 0
            ? '<div style="font-size:13px;color:var(--sc-text-muted)">ยังไม่มีข้อความที่ฉีดเข้า Prompt ในขณะนี้</div>'
            : inj.items.map(item => `
              <div style="padding:8px 0;border-top:1px solid var(--sc-border)">
                <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:600">
                  <span>${escapeHtml(item.label)}</span>
                  <span class="sc-mono">${item.tokens} tokens</span>
                </div>
                <pre class="sc-mono" style="margin:6px 0 0;white-space:pre-wrap;font-size:11.5px;color:var(--sc-text-muted)">${escapeHtml(item.text)}</pre>
              </div>
            `).join('')}
        </div>
      `;
    }

    if (this.activeTab === 'timeline') {
      const chatState = await storage.loadChatState(chatId);
      const hidden = await storage.getHiddenArchive(chatId);
      const allDocs = [
        ...(chatState.timeline?.anchors || []),
        ...hidden.map(h => ({ ...h, source: 'hidden_archive', type: 'milestone' })),
      ];
      const topItems = searchMemoryVault('', allDocs, { topK: 10 });
      return `
        <div class="sc-section">
          <h3 style="margin:0 0 8px;font-size:15px">Timeline v3 — Local Thai Memory Vault (Phase 1 Core Ready)</h3>
          <p style="margin:0 0 12px;font-size:13px;color:var(--sc-text-muted)">
            Anchors ทั้งหมด: <span class="sc-mono">${chatState.timeline?.anchors?.length || 0}</span> ·
            ข้อความที่เก็บเข้า Archive หลัง /hide: <span class="sc-mono">${hidden.length}</span> ·
            ค้นหาได้ฟรีในเครื่องด้วย Intl.Segmenter('th') + BM25
          </p>
          ${topItems.length === 0
            ? '<div style="font-size:13px;color:var(--sc-text-muted)">ยังไม่มี Memory Anchor ในแชทนี้ — เปิดโหมด Piggyback หรือเริ่มคุยเพื่อให้ระบบบันทึกอัตโนมัติ</div>'
            : topItems.map(hit => `
              <div style="padding:8px 0;border-top:1px solid var(--sc-border);font-size:13px">
                <strong>${escapeHtml(MEMORY_ANCHOR_TYPES[hit.doc.type]?.label || 'ความทรงจำ')}</strong> · ${escapeHtml(hit.doc.text)}
              </div>
            `).join('')}
        </div>
      `;
    }

    const mod = MODULES.find(m => m.id === this.activeTab);
    return `
      <div class="sc-section">
        <h3 style="margin:0 0 8px;font-size:15px">${escapeHtml(mod?.name || this.activeTab)}</h3>
        <p style="margin:0 0 10px;font-size:13.5px;color:var(--sc-text-muted)">${escapeHtml(mod?.subtitle || '')}</p>
        <div style="font-size:13px;color:var(--sc-text-muted)">
          สถานะพัฒนาตาม Roadmap: <strong>${escapeHtml(mod?.phase || 'Planned')}</strong> ·
          เวอร์ชันปัจจุบันของ Core Engine: <span class="sc-mono">v${escapeHtml(APP_VERSION)}</span> (${escapeHtml(RELEASE_DATE_TH)})
        </div>
      </div>
    `;
  }

  _handleAction(action, dataset) {
    if (action === 'close-panel') this.close();
    if (action === 'open-whats-new') {
      const settings = storage.getGlobalSettings();
      openWhatsNewModal(settings.theme);
    }
    if (action === 'dismiss-whats-new') {
      storage.markVersionSeen(APP_VERSION);
      this.render();
    }
    if (action === 'switch-tab' && dataset.tab) {
      this.activeTab = dataset.tab;
      this.render();
    }
  }

  _handleChange(changeType, el) {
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
    if (changeType === 'theme') {
      storage.saveGlobalSettings({ theme: el.value });
      this.render();
    }
  }
}
