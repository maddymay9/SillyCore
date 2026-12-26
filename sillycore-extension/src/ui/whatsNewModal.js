/**
 * SillyCore — In-Extension "What's New" Update Banner & Changelog Modal
 * Automatically alerts the user whenever manifest/changelog version advances.
 */

import {
  APP_VERSION,
  RELEASE_DATE_TH,
  CHANGELOG_ENTRIES,
  ROADMAP_PHASES,
  getLatestRelease,
  getRoadmapStats,
  hasUnseenUpdate,
} from '../core/changelog.js';
import { storage } from '../core/storage.js';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderUpdateBannerHtml(settings) {
  if (!hasUnseenUpdate(settings?.lastSeenVersion)) return '';
  const latest = getLatestRelease();
  return `
    <div class="sc-update-banner" id="sc-update-banner">
      <div>
        <strong>อัปเดตใหม่ v${escapeHtml(APP_VERSION)}</strong>
        <span style="opacity:0.7"> · ${escapeHtml(RELEASE_DATE_TH)} · ${escapeHtml(latest.title)}</span>
      </div>
      <div style="display:flex;gap:8px;flex-shrink:0">
        <button class="sc-btn sc-btn-primary" data-sc-action="open-whats-new">ดูรายละเอียดอัปเดต</button>
        <button class="sc-btn" data-sc-action="dismiss-whats-new">รับทราบแล้ว</button>
      </div>
    </div>
  `;
}

export function openWhatsNewModal(theme = 'midnight-slate') {
  const existing = document.getElementById('sc-whats-new-dialog');
  if (existing) existing.remove();

  const stats = getRoadmapStats();
  const dialog = document.createElement('dialog');
  dialog.id = 'sc-whats-new-dialog';
  dialog.className = 'sc-dialog sc-root';
  dialog.setAttribute('data-sc-theme', theme);
  dialog.style.maxWidth = '720px';
  dialog.style.height = 'auto';
  dialog.style.maxHeight = '85vh';

  const releasesHtml = CHANGELOG_ENTRIES.map(rel => `
    <div class="sc-section" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px">
        <h3 style="margin:0;font-size:15px">v${escapeHtml(rel.version)} — ${escapeHtml(rel.title)}</h3>
        <span class="sc-mono" style="font-size:12px;color:var(--sc-text-muted)">${escapeHtml(rel.dateThai)} (${escapeHtml(rel.date)})</span>
      </div>
      <p style="margin:0 0 12px;font-size:13.5px;color:var(--sc-text-muted);line-height:1.55">${escapeHtml(rel.summary)}</p>
      <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:13px;line-height:1.5">
        ${rel.highlights.map(h => `<li><strong>${escapeHtml(h.category)}:</strong> ${escapeHtml(h.text)}</li>`).join('')}
      </ul>
    </div>
  `).join('');

  const roadmapHtml = ROADMAP_PHASES.map(phase => `
    <div style="padding:10px 0;border-top:1px solid var(--sc-border)">
      <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:600;margin-bottom:6px">
        <span>${escapeHtml(phase.title)}</span>
        <span class="sc-mono" style="color:var(--sc-text-muted)">${escapeHtml(phase.version)}${phase.updatedAt ? ` · ${escapeHtml(phase.updatedAt)}` : ''}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--sc-text-muted)">
        ${phase.tasks.map(t => `<div>${t.done ? '✓' : '○'} ${escapeHtml(t.label)}</div>`).join('')}
      </div>
    </div>
  `).join('');

  dialog.innerHTML = `
    <div style="display:flex;flex-direction:column;max-height:85vh">
      <div class="sc-topbar">
        <div>
          <div style="font-weight:700;font-size:16px">ประวัติเวอร์ชันและแผนพัฒนา SillyCore</div>
          <div style="font-size:12.5px;color:var(--sc-text-muted)">
            เวอร์ชันปัจจุบัน <span class="sc-mono">v${escapeHtml(APP_VERSION)}</span> · อัปเดต ${escapeHtml(RELEASE_DATE_TH)} · ความคืบหน้ารวม ${stats.completed}/${stats.total} งาน (${stats.percent}%)
          </div>
        </div>
        <button class="sc-btn sc-btn-primary" id="sc-wn-close">รับทราบและปิด</button>
      </div>
      <div class="sc-content" style="gap:12px">
        ${releasesHtml}
        <div class="sc-section">
          <h4 style="margin:0 0 8px;font-size:14px">ความคืบหน้า Roadmap (Phase 1 – Phase 4)</h4>
          ${roadmapHtml}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(dialog);
  dialog.showModal();

  const closeAndAck = () => {
    storage.markVersionSeen(APP_VERSION);
    const banner = document.getElementById('sc-update-banner');
    if (banner) banner.remove();
    dialog.close();
    dialog.remove();
  };

  dialog.querySelector('#sc-wn-close')?.addEventListener('click', closeAndAck);
  dialog.addEventListener('cancel', closeAndAck);
}
