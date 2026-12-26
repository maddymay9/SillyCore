/**
 * SillyCore — Compact Update Strip and Changelog Dialog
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

function esc(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderUpdateStripHtml(settings) {
  if (!hasUnseenUpdate(settings?.lastSeenVersion)) return '';
  const latest = getLatestRelease();
  return [
    '<div class="sc-update-strip" id="sc-update-strip">',
    '  <button type="button" class="sc-update-strip-btn" data-sc-action="open-whats-new">',
    `    <strong style="color:var(--sc-accent)">ใหม่ v${esc(APP_VERSION)}</strong>`,
    `    <span style="color:var(--sc-text-muted)"> · ${esc(latest.title)}</span>`,
    '  </button>',
    '  <button type="button" class="sc-update-strip-dismiss" data-sc-action="dismiss-whats-new" aria-label="ปิดแถบแจ้งเตือน">&times;</button>',
    '</div>',
  ].join('\n');
}

export function openWhatsNewModal(theme = 'slate') {
  const prev = document.getElementById('sc-whats-new-dialog');
  if (prev) prev.remove();

  const stats = getRoadmapStats();
  const dialog = document.createElement('dialog');
  dialog.id = 'sc-whats-new-dialog';
  dialog.className = 'sc-dialog sc-root';
  dialog.setAttribute('data-sc-theme', theme);

  const releasesHtml = CHANGELOG_ENTRIES.map((rel) => {
    const items = rel.highlights
      .map(
        (h) =>
          `<div><strong style="color:var(--sc-accent)">${esc(h.category)}:</strong> <span style="color:var(--sc-text-muted)">${esc(h.text)}</span></div>`
      )
      .join('');
    return `
      <div class="sc-card">
        <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap">
          <h3 class="sc-card-title">v${esc(rel.version)} — ${esc(rel.title)}</h3>
          <span class="sc-mono" style="font-size:11.5px;color:var(--sc-text-muted)">${esc(rel.dateThai)}</span>
        </div>
        <p class="sc-card-desc">${esc(rel.summary)}</p>
        <div style="display:flex;flex-direction:column;gap:6px;font-size:12.5px;line-height:1.5">${items}</div>
      </div>
    `;
  }).join('');

  const roadmapHtml = ROADMAP_PHASES.map((phase) => {
    const tasks = phase.tasks
      .map(
        (t) =>
          `<div style="${t.done ? 'color:var(--sc-text)' : ''}">${t.done ? '✓' : '○'} ${esc(t.label)}</div>`
      )
      .join('');
    return `
      <div style="padding:10px 0;border-top:1px solid var(--sc-border)">
        <div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:700;margin-bottom:6px">
          <span>${esc(phase.title)}</span>
          <span class="sc-mono" style="color:var(--sc-text-muted)">${esc(phase.version)}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--sc-text-muted)">${tasks}</div>
      </div>
    `;
  }).join('');

  dialog.innerHTML = `
    <div class="sc-modal">
      <div class="sc-head">
        <div class="sc-head-left">
          <span class="sc-head-title">อัปเดตเวอร์ชัน v${esc(APP_VERSION)}</span>
        </div>
        <div class="sc-head-right">
          <button type="button" class="sc-btn sc-btn-primary" style="min-height:34px;padding:0 12px;font-size:12px" id="sc-wn-close">รับทราบแล้ว</button>
        </div>
      </div>
      <div class="sc-body">
        <div style="font-size:12px;color:var(--sc-text-muted)">
          อัปเดตล่าสุด ${esc(RELEASE_DATE_TH)} · ความคืบหน้ารวม <span class="sc-mono">${stats.completed}/${stats.total} (${stats.percent}%)</span>
        </div>
        ${releasesHtml}
        <div class="sc-card">
          <h4 class="sc-card-title">Roadmap Checklist (Phase 1 – Phase 4)</h4>
          ${roadmapHtml}
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(dialog);
  dialog.showModal();

  const closeAndAck = () => {
    storage.markVersionSeen(APP_VERSION);
    const strip = document.getElementById('sc-update-strip');
    if (strip) strip.remove();
    dialog.close();
    dialog.remove();
  };

  dialog.querySelector('#sc-wn-close')?.addEventListener('click', closeAndAck);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeAndAck();
  });
  dialog.addEventListener('cancel', closeAndAck);
}
