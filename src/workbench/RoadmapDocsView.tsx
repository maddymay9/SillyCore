import { Check, Circle, FileText, Sparkles } from 'lucide-react';
import {
  APP_VERSION,
  RELEASE_DATE,
  RELEASE_DATE_TH,
  CURRENT_PHASE,
  CHANGELOG_ENTRIES,
  ROADMAP_PHASES,
  getRoadmapStats,
} from '../../sillycore-extension/src/core/changelog.js';

interface RoadmapDocsViewProps {
  onOpenWhatsNew: () => void;
}

export function RoadmapDocsView({ onOpenWhatsNew }: RoadmapDocsViewProps) {
  const stats = getRoadmapStats();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            เอกสารกลางโปรเจกต์ & แผนพัฒนา (PROJECT_MASTER.md)
          </h2>
          <p className="text-sm sc-text-muted mt-1">
            Single Source of Truth สำหรับทั้งผู้ใช้และ AI ในแชทใหม่ — บอกเวอร์ชัน วันที่อัปเดต สถาปัตยกรรม และ Checklist ทุกเฟส
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenWhatsNew}
          className="sc-accent-bg px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          เปิดหน้าต่างแจ้งเตือน What's New
        </button>
      </div>

      {/* Identity Summary Table */}
      <div className="sc-surface rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <div className="text-xs sc-text-muted">เวอร์ชันปัจจุบัน</div>
          <div className="text-lg font-semibold font-mono-tabular mt-1">v{APP_VERSION}</div>
        </div>
        <div>
          <div className="text-xs sc-text-muted">อัปเดตล่าสุด</div>
          <div className="text-sm font-semibold mt-1.5">{RELEASE_DATE_TH}</div>
          <div className="text-xs font-mono-tabular sc-text-muted">{RELEASE_DATE}</div>
        </div>
        <div>
          <div className="text-xs sc-text-muted">เฟสปัจจุบัน</div>
          <div className="text-sm font-semibold mt-1.5">{CURRENT_PHASE}</div>
        </div>
        <div>
          <div className="text-xs sc-text-muted">ความคืบหน้ารวม</div>
          <div className="text-lg font-semibold font-mono-tabular mt-1">
            {stats.completed}/{stats.total} งาน ({stats.percent}%)
          </div>
          <div className="w-full h-1.5 rounded-full sc-surface-alt mt-2 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${stats.percent}%`, background: 'var(--sc-accent)' }}
            />
          </div>
        </div>
      </div>

      {/* Phase Checklists */}
      <div className="sc-surface rounded-xl divide-y sc-hairline">
        {ROADMAP_PHASES.map((phase) => {
          const doneCount = phase.tasks.filter((t) => t.done).length;
          return (
            <div key={phase.id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">{phase.title}</h3>
                <div className="text-xs font-mono-tabular sc-text-muted">
                  {phase.version} · {doneCount}/{phase.tasks.length} เสร็จแล้ว
                  {phase.updatedAt ? ` · อัปเดต ${phase.updatedAt}` : ' · รอดำเนินการ'}
                </div>
              </div>
              <div className="space-y-2">
                {phase.tasks.map((task) => (
                  <div key={task.id} className="flex items-start gap-2.5 text-sm leading-relaxed">
                    {task.done ? (
                      <Check className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--sc-ok)' }} />
                    ) : (
                      <Circle className="w-4 h-4 shrink-0 mt-0.5 sc-text-muted opacity-60" />
                    )}
                    <span className={task.done ? '' : 'sc-text-muted'}>{task.label}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* AI Continuity & File Locations */}
      <div className="sc-surface rounded-xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <FileText className="w-4 h-4 sc-accent-text" />
          <span>ไฟล์เอกสารกลางและโครงสร้าง GitHub Extension จริงที่สร้างแล้วในเฟส 1</span>
        </div>
        <p className="text-xs sc-text-muted leading-relaxed">
          ทุกครั้งที่เริ่มแชทใหม่ AI สามารถอ่าน <span className="font-mono-tabular">sillycore-extension/PROJECT_MASTER.md</span> และ{' '}
          <span className="font-mono-tabular">sillycore-extension/src/core/changelog.js</span> เพื่อรับช่วงต่อได้ทันทีโดยไม่หลุดบริบท และทุกครั้งที่มีการอัปเดตเวอร์ชัน แถบแจ้งเตือนในตัว Extension จะเด้งแจ้งคุณโดยอัตโนมัติ
        </p>
        <pre className="sc-surface-alt rounded-lg p-4 text-xs font-mono-tabular leading-relaxed overflow-x-auto sc-text-muted">{`sillycore-extension/
├── manifest.json                 # v${APP_VERSION} · auto_update: true
├── index.js                      # SillyTavern lifecycle hooks (APP_READY, CHAT_CHANGED, MESSAGE_RECEIVED, SWIPED)
├── style.css + styles/*.css      # 6 Curated Themes + Streaming Stealth CSS
├── PROJECT_MASTER.md             # เอกสารกลาง + Roadmap Checklist (อัปเดต ${RELEASE_DATE})
├── CHANGELOG.md                  # ประวัติอัปเดตทุกเวอร์ชัน
├── README.md                     # คู่มือติดตั้งผ่าน GitHub URL ใน SillyTavern
├── assets/logo.svg               # โลโก้ SVG ในตัว
└── src/
    ├── core/
    │   ├── changelog.js          # Single source of truth ของตัวแจ้งเตือนเวอร์ชัน
    │   ├── modulesRegistry.js    # ทะเบียน 10 โมดูล + Master Switch + Mode
    │   ├── eventBus.js           # Shared Event Bus เชื่อมข้ามโมดูล
    │   ├── storage.js            # 3-Mode Storage Adapter (IndexedDB / Hybrid / Server File)
    │   ├── apiEngine.js          # Dual-Lane (Connection Profiles / Custom API / Native ST)
    │   ├── piggyback.js          # Single-Pass <sillycore_sync> Builder, Parser & Swipe Snapshots
    │   ├── memorySearch.js       # Zero-Cost Thai BM25 Recall (Intl.Segmenter)
    │   ├── lorebook.js           # Native ST world-info.js Bridge
    │   ├── injector.js           # Unified Prompt Injector + Token Inspector
    │   └── migration.js          # Legacy Tavern Helper Sanitizer & Importer
    └── ui/
        ├── whatsNewModal.js      # แถบแจ้งเตือนและหน้าต่างอัปเดตเวอร์ชันใน ST
        └── panel.js              # UI Shell หลักแบบ Lazy Render`}</pre>
      </div>

      {/* Latest Changelog Preview */}
      <div className="sc-surface rounded-xl p-5 space-y-3">
        <h3 className="text-sm font-semibold">บันทึกการเปลี่ยนแปลงล่าสุด ({CHANGELOG_ENTRIES[0].dateThai})</h3>
        <ul className="space-y-2 text-xs leading-relaxed">
          {CHANGELOG_ENTRIES[0].highlights.map((h, i) => (
            <li key={i}>
              <strong>{h.category}:</strong> <span className="sc-text-muted">{h.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
