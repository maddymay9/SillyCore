import { X, Check, Circle } from 'lucide-react';
import {
  APP_VERSION,
  RELEASE_DATE,
  RELEASE_DATE_TH,
  CHANGELOG_ENTRIES,
  ROADMAP_PHASES,
  getRoadmapStats,
} from '../../sillycore-extension/src/core/changelog.js';

interface WhatsNewDialogProps {
  open: boolean;
  onAcknowledge: () => void;
}

export function WhatsNewDialog({ open, onAcknowledge }: WhatsNewDialogProps) {
  if (!open) return null;
  const stats = getRoadmapStats();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(6, 9, 16, 0.72)', backdropFilter: 'blur(4px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="SillyCore Version Updates"
    >
      <div className="sc-surface w-full max-w-2xl max-h-[86vh] rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b sc-hairline">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              อัปเดตเวอร์ชันและแผนพัฒนา SillyCore
            </h2>
            <p className="text-xs sc-text-muted mt-1">
              เวอร์ชันปัจจุบัน <span className="font-mono-tabular font-medium">v{APP_VERSION}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              อัปเดตเมื่อ {RELEASE_DATE_TH} ({RELEASE_DATE})
              <span className="mx-1.5" aria-hidden="true">·</span>
              ความคืบหน้ารวม <span className="font-mono-tabular">{stats.completed}/{stats.total}</span> ({stats.percent}%)
            </p>
          </div>
          <button
            type="button"
            onClick={onAcknowledge}
            className="p-2 rounded-md sc-text-muted hover:opacity-100 opacity-80 transition-opacity cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {CHANGELOG_ENTRIES.map((release) => (
            <section key={release.version} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">
                  v{release.version} — {release.title}
                </h3>
                <span className="text-xs font-mono-tabular sc-text-muted">
                  {release.dateThai} · {release.phase}
                </span>
              </div>
              <p className="text-sm sc-text-muted leading-relaxed">{release.summary}</p>
              <ul className="space-y-2 pt-1">
                {release.highlights.map((item, idx) => (
                  <li key={idx} className="text-sm leading-relaxed flex gap-2.5">
                    <Check className="w-4 h-4 shrink-0 mt-0.5 sc-accent-text" />
                    <span>
                      <strong className="font-semibold">{item.category}:</strong>{' '}
                      <span className="sc-text-muted">{item.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section className="pt-4 border-t sc-hairline space-y-4">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold">Roadmap Checklist (Phase 1 – Phase 4)</h3>
              <span className="text-xs font-mono-tabular sc-text-muted">
                ซิงก์ตรงจาก src/core/changelog.js
              </span>
            </div>
            <div className="space-y-4">
              {ROADMAP_PHASES.map((phase) => (
                <div key={phase.id} className="space-y-2">
                  <div className="flex items-baseline justify-between text-xs font-semibold">
                    <span>{phase.title}</span>
                    <span className="font-mono-tabular sc-text-muted">
                      {phase.version}
                      {phase.updatedAt ? ` · ${phase.updatedAt}` : ' · Planned'}
                    </span>
                  </div>
                  <div className="space-y-1.5 pl-1">
                    {phase.tasks.map((task) => (
                      <div key={task.id} className="flex items-start gap-2 text-xs leading-relaxed">
                        {task.done ? (
                          <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: 'var(--sc-ok)' }} />
                        ) : (
                          <Circle className="w-3.5 h-3.5 mt-0.5 shrink-0 sc-text-muted opacity-60" />
                        )}
                        <span className={task.done ? '' : 'sc-text-muted'}>{task.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-t sc-hairline sc-surface-alt">
          <span className="text-xs sc-text-muted">
            ตัวแจ้งเตือนจะไม่เด้งซ้ำจนกว่าจะมีการอัปเดตเวอร์ชันใหม่
          </span>
          <button
            type="button"
            onClick={onAcknowledge}
            className="sc-accent-bg px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            รับทราบและบันทึกสถานะอ่านแล้ว
          </button>
        </div>
      </div>
    </div>
  );
}
