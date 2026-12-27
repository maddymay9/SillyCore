/**
 * SillyCore — Quick-Bar Mini HUD (Mounts right above SillyTavern's chat input bar)
 * Optional, zero-clutter 1-row quick launcher with 1-click Hide (×) toggle.
 */

import { APP_VERSION } from '../core/changelog.js';
import { MODULES } from '../core/modulesRegistry.js';
import { storage } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { eventBus } from '../core/eventBus.js';

const QUICKBAR_ID = 'sillycore-quickbar-hud';

export class SillyCoreQuickBar {
  constructor({ onOpenPane }) {
    this.onOpenPane = onOpenPane || (() => {});
  }

  sync() {
    const settings = storage.getGlobalSettings();
    const existing = document.getElementById(QUICKBAR_ID);

    if (settings.showQuickBar === false) {
      if (existing) existing.remove();
      return;
    }

    const sendForm = document.getElementById('send_form');
    if (!sendForm || !sendForm.parentElement) return;

    const enabledCount = MODULES.filter((m) => !m.isSystem && settings.modules[m.id]?.enabled).length;
    const totalTokens = injector.getTotalTokens();

    let bar = existing;
    if (!bar) {
      bar = document.createElement('div');
      bar.id = QUICKBAR_ID;
      bar.className = 'sc-quickbar sc-root';
      bar.addEventListener('click', (e) => {
        const hideBtn = e.target.closest('[data-sc-hide-qb]');
        if (hideBtn) {
          storage.saveGlobalSettings({ showQuickBar: false });
          bar.remove();
          eventBus.emit('module:toggled', { moduleId: 'quickBar', enabled: false });
          return;
        }
        const btn = e.target.closest('[data-sc-pane]');
        if (!btn) return;
        this.onOpenPane(btn.dataset.scPane);
      });
      sendForm.parentElement.insertBefore(bar, sendForm);
    }

    bar.setAttribute('data-sc-theme', settings.theme || 'slate');
    bar.innerHTML = `
      <button type="button" class="sc-qb-btn is-brand" data-sc-pane="home">SC v${APP_VERSION}</button>
      <button type="button" class="sc-qb-btn" data-sc-pane="replyStudio"><i class="fa-solid fa-wand-magic-sparkles"></i> คิดคำตอบ</button>
      <button type="button" class="sc-qb-btn" data-sc-pane="director"><i class="fa-solid fa-clapperboard"></i> กำกับฉาก</button>
      <button type="button" class="sc-qb-btn" data-sc-pane="timeline"><i class="fa-solid fa-magnifying-glass"></i> ความจำ</button>
      <button type="button" class="sc-qb-btn" data-sc-pane="phone"><i class="fa-solid fa-mobile-screen-button"></i> มือถือ</button>
      <button type="button" class="sc-qb-btn" data-sc-pane="enhance"><i class="fa-solid fa-pen-nib"></i> Enhance</button>
      <span class="sc-qb-meta sc-mono">${enabledCount}/9 · ${totalTokens}t</span>
      <button type="button" class="sc-qb-btn" data-sc-hide-qb="1" title="ซ่อนแถบ Quick Select (เปิดคืนได้ใน Settings)" aria-label="ซ่อนแถบ Quick Select" style="padding:3px 7px;margin-left:2px;opacity:.72">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;
  }
}
