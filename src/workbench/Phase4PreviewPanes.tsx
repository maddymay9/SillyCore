import { useMemo, useState } from 'react';
import {
  Clock,
  Search,
  Pin,
  Trash2,
  Plus,
  Sparkles,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  EyeOff,
  CheckCircle2,
  Circle,
  BookOpen,
  Star,
} from 'lucide-react';
import { EXECUTION_MODES } from '../../sillycore-extension/src/core/modulesRegistry.js';
import {
  MEMORY_ANCHOR_TYPES,
  searchMemoryVault,
  tokenizeThaiAware,
} from '../../sillycore-extension/src/core/memorySearch.js';
import {
  TIMELINE_SCAN_DEPTHS,
  ensureTimelineShape,
  createTurnDigest,
  createMemoryAnchor,
  createLocalArcRollup,
  deleteStoryArc,
  computeSafeHidePlan,
  buildTimelineDirective,
} from '../../sillycore-extension/src/modules/timeline.js';
import { INITIAL_DEMO_MEMORIES } from './demoData';

function MiniToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="relative inline-flex items-center shrink-0 cursor-pointer transition-colors"
      style={{
        width: 44,
        height: 24,
        borderRadius: 999,
        background: checked ? 'var(--sc-accent)' : 'var(--sc-surface-alt)',
        border: `1px solid ${checked ? 'var(--sc-accent)' : 'var(--sc-border)'}`,
      }}
    >
      <span
        className="block rounded-full transition-transform"
        style={{
          width: 18,
          height: 18,
          background: checked ? 'var(--sc-accent-fg)' : 'var(--sc-text)',
          transform: checked ? 'translateX(22px)' : 'translateX(2px)',
        }}
      />
    </button>
  );
}

/**
 * Preview-only Demo Timeline + Simulated ST Chat Messages (never bundled into SillyTavern Extension!)
 */
export function createInitialDemoTimelineState() {
  const arc1 = {
    id: 'arc_demo_1',
    title: 'บทที่ 1: คืนฝนตกกับคำสัญญาคาเฟ่ริมน้ำ',
    storySpan: 'วันที่ 1 · 18:30 → 22:00 น.',
    summary:
      'คิรินและคุณตกลงร่วมกันรีโนเวทคาเฟ่แสงจันทร์ภายใน 3 เดือน คิรินให้คำมั่นเรื่องความโปร่งใสทางการเงิน และคุณรับรู้ความลับเรื่องนาฬิกาพกที่คุณแม่เขาทิ้งไว้ก่อนจากไป',
    keyHighlights: [
      'เริ่มแผนรีโนเวทคาเฟ่ริมน้ำภายใน 3 เดือน',
      'คิรินเปิดใจเรื่องนาฬิกาพกและบาดแผลในอดีต',
    ],
    turnIds: ['turn_demo_old1', 'turn_demo_old2'],
    active: true,
    createdAt: Date.now() - 86400_000,
  };

  const turns = [
    {
      id: 'turn_demo_3',
      storyDate: 'วันที่ 2 · 20:30 น.',
      location: 'บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องครัว',
      summary: 'คิรินชงกาแฟอุ่นให้หลังฝนตกและนำแฟ้มสัญญาเช่าที่ดินมาวางให้ตรวจร่วมกันที่เคาน์เตอร์ครัว',
      mood: 'อบอุ่นแต่แอบกังวล',
      arcId: '',
      createdAt: Date.now() - 1800_000,
    },
    {
      id: 'turn_demo_2',
      storyDate: 'วันที่ 2 · 17:45 น.',
      location: 'บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องนั่งเล่น',
      summary: 'รินดาโทรเข้ามาเตือนเรื่องคู่แข่งย่านริมน้ำที่อาจเสนอราคาตัดหน้าสัญญาเช่า',
      mood: 'ตึงเครียด',
      arcId: '',
      createdAt: Date.now() - 5400_000,
    },
    {
      id: 'turn_demo_old2',
      storyDate: 'วันที่ 1 · 21:40 น.',
      location: 'คาเฟ่แสงจันทร์',
      summary: 'คุณช่วยซ่อมสายนาฬิกาพกให้คิรินและสัญญาว่าจะไม่ทิ้งโปรเจกต์นี้ไปกลางทาง',
      mood: 'ซาบซึ้ง',
      arcId: 'arc_demo_1',
      createdAt: Date.now() - 90000_000,
    },
    {
      id: 'turn_demo_old1',
      storyDate: 'วันที่ 1 · 18:30 น.',
      location: 'คาเฟ่แสงจันทร์',
      summary: 'เริ่มวางแผนธุรกิจรีโนเวทคาเฟ่และแบ่งงบประมาณส่วนแรก 250,000 บาท',
      mood: 'มุ่งมั่น',
      arcId: 'arc_demo_1',
      createdAt: Date.now() - 95000_000,
    },
  ];

  const anchors = INITIAL_DEMO_MEMORIES.filter((m) => m.source !== 'hidden_archive');
  const hiddenArchive = INITIAL_DEMO_MEMORIES.filter((m) => m.source === 'hidden_archive');

  const simulatedChat = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    name: i % 2 === 0 ? 'คุณ' : 'คิริน',
    is_user: i % 2 === 0,
    is_system: false,
    mes:
      i === 2
        ? 'คิรินพูดเบาๆ ว่าถ้ารีโนเวทคาเฟ่เสร็จเมื่อไหร่ อยากชวนไปดูดาวบนดาดฟ้าริมน้ำในคืนวันเกิด'
        : i === 5
          ? 'สัญญาเช่าที่ดินฉบับใหม่ต้องส่งภายในวันศุกร์นี้ รินดาช่วยตรวจข้อกฎหมายไว้แล้ว'
          : `ข้อความจำลองเทิร์นที่ ${i + 1} ในบทสนทนา RP ที่บ้านทาวน์เฮ้าส์และคาเฟ่แสงจันทร์`,
  }));

  return {
    timeline: ensureTimelineShape({
      turns,
      arcs: [arc1],
      anchors,
      hiddenRanges: [],
      config: { keepRecentVisible: 10, scanDepth: 10, tokenBudget: 520, includeActiveArcs: true },
    }),
    hiddenArchive,
    simulatedChat,
  };
}

export function TimelineFullPreviewPane({
  enabled,
  mode,
  timelineData,
  hiddenArchive,
  simulatedChat,
  autoScanTask,
  onUpdateAutoScanTask,
  onToggle,
  onChangeMode,
  onChangeTimeline,
  onChangeHiddenArchive,
  onChangeSimulatedChat,
  showToast,
}: {
  enabled: boolean;
  mode: string;
  timelineData: any;
  hiddenArchive: any[];
  simulatedChat: any[];
  autoScanTask?: { enabled?: boolean; everyN?: number };
  onUpdateAutoScanTask?: (patch: { enabled?: boolean; everyN?: number }) => void;
  onToggle: (v: boolean) => void;
  onChangeMode: (m: string) => void;
  onChangeTimeline: (next: any) => void;
  onChangeHiddenArchive: (next: any[]) => void;
  onChangeSimulatedChat: (next: any[]) => void;
  showToast: (msg: string) => void;
}) {
  const tl = useMemo(() => ensureTimelineShape(timelineData), [timelineData]);
  const [subTab, setSubTab] = useState<'chronicle' | 'anchors' | 'hide' | 'recall'>('chronicle');
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [expandedArcIds, setExpandedArcIds] = useState<string[]>([]);

  const [showAddTurn, setShowAddTurn] = useState(false);
  const [turnDate, setTurnDate] = useState('วันที่ 2 · 21:15 น.');
  const [turnLoc, setTurnLoc] = useState('บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องครัว');
  const [turnSummary, setTurnSummary] = useState('');
  const [arcTitleInput, setArcTitleInput] = useState('');

  const [showAddAnc, setShowAddAnc] = useState(false);
  const [ancType, setAncType] = useState('promise');
  const [ancImp, setAncImp] = useState(3);
  const [ancText, setAncText] = useState('');

  const directive = useMemo(
    () =>
      buildTimelineDirective(tl, query || 'สัญญา คาเฟ่ นาฬิกาพก วันเกิด', hiddenArchive, {
        tokenBudget: tl.config.tokenBudget,
        includeHidden: true,
        includeActiveArcs: tl.config.includeActiveArcs,
      }),
    [tl, query, hiddenArchive]
  );

  const unrolledTurns = useMemo(() => tl.turns.filter((t: any) => !t.arcId), [tl.turns]);
  const hidePlan = useMemo(
    () => computeSafeHidePlan(simulatedChat, tl.config.keepRecentVisible),
    [simulatedChat, tl.config.keepRecentVisible]
  );

  const segmentedTokens = useMemo(() => tokenizeThaiAware(query), [query]);
  const memoryHits = useMemo(() => {
    const allDocs = [
      ...tl.anchors,
      ...hiddenArchive.map((h) => ({ ...h, source: 'hidden_archive', type: 'milestone' })),
    ];
    let corpus = allDocs;
    if (filterType === 'hidden') corpus = allDocs.filter((d) => d.source === 'hidden_archive');
    else if (filterType === 'open') corpus = tl.anchors.filter((d: any) => d.status !== 'resolved');
    else if (filterType === 'resolved') corpus = tl.anchors.filter((d: any) => d.status === 'resolved');
    else if (filterType !== 'all') corpus = allDocs.filter((d) => d.type === filterType);
    return searchMemoryVault(query, corpus, { topK: 15, includeResolved: true, includeHidden: true });
  }, [tl.anchors, hiddenArchive, filterType, query]);

  const handleLocalRollup = (aiStyled: boolean) => {
    const res = createLocalArcRollup(tl, {
      title: arcTitleInput.trim() || (aiStyled ? `บทที่ ${tl.arcs.length + 1}: ศึกสัญญาเช่าและกาแฟยามฝนพรำ` : ''),
    });
    if (!res.arc) {
      showToast('ยังไม่มีเหตุการณ์ที่รอการย่อบท');
      return;
    }
    onChangeTimeline(res.timeline);
    setArcTitleInput('');
    showToast(
      aiStyled
        ? `สังเคราะห์บท "${res.arc.title}" จาก ${res.rolledCount} เหตุการณ์แล้ว`
        : `ย่อ ${res.rolledCount} เหตุการณ์เป็น "${res.arc.title}" (ฟรี 0 API)`
    );
  };

  const handleSafeHidePreview = () => {
    if (!hidePlan.hideCount) return;
    const toArchive: any[] = [];
    const nextChat = simulatedChat.map((m, idx) => {
      if (!hidePlan.toHideIndices.includes(idx)) return m;
      toArchive.push({
        id: `hid_prev_${idx}_${Date.now()}`,
        type: 'milestone',
        source: 'hidden_archive',
        storyDate: `แชท #${idx + 1}`,
        text: `${m.name}: ${m.mes}`,
        importance: 2,
        status: 'open',
        pinned: false,
        tags: tokenizeThaiAware(m.mes).slice(0, 6),
      });
      return { ...m, is_system: true };
    });

    const rangeRecord = {
      id: `hr_prev_${Date.now()}`,
      fromIndex: hidePlan.fromIndex,
      toIndex: hidePlan.toIndex,
      indices: hidePlan.toHideIndices,
      count: hidePlan.hideCount,
      savedTokens: hidePlan.estimatedSavedTokens,
      archivedAt: Date.now(),
    };

    onChangeSimulatedChat(nextChat);
    onChangeHiddenArchive([...toArchive, ...hiddenArchive]);
    onChangeTimeline({
      ...tl,
      hiddenRanges: [rangeRecord, ...tl.hiddenRanges],
    });
    showToast(`สำรองเข้าคลังและซ่อน ${hidePlan.hideCount} ข้อความอย่างปลอดภัย (ประหยัด ~${hidePlan.estimatedSavedTokens}t)`);
  };

  const handleUndoHidePreview = (rangeId: string) => {
    const target = tl.hiddenRanges.find((r: any) => r.id === rangeId);
    if (!target) return;
    const idxSet = new Set(target.indices || []);
    onChangeSimulatedChat(simulatedChat.map((m, idx) => (idxSet.has(idx) ? { ...m, is_system: false } : m)));
    onChangeTimeline({
      ...tl,
      hiddenRanges: tl.hiddenRanges.filter((r: any) => r.id !== rangeId),
    });
    showToast(`กู้คืน ${target.count} ข้อความกลับมาแสดงในแชทแล้ว`);
  };

  return (
    <div className="space-y-3.5">
      {/* Header */}
      <div className="rounded-2xl border sc-hairline p-3.5 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl sc-squircle-icon inline-flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold truncate">Timeline v3 · ไทม์ไลน์และความทรงจำ</div>
              <div className="text-[11px] sc-text-muted truncate font-mono-tabular">
                {tl.arcs.length} บท · {tl.turns.length} เหตุการณ์ · {tl.anchors.length} หมุดจำ · ซ่อนแล้ว {hiddenArchive.length}
              </div>
            </div>
          </div>
          <MiniToggle checked={enabled} onChange={onToggle} label="เปิดปิด Timeline" />
        </div>

        <div className="flex gap-2">
          <select
            disabled={!enabled}
            value={mode}
            onChange={(e) => onChangeMode(e.target.value)}
            className="flex-1 rounded-xl border sc-hairline px-2.5 py-1.5 text-xs disabled:opacity-45"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          >
            {(['piggyback', 'lane', 'manual'] as const).map((m) => (
              <option key={m} value={m}>
                {(EXECUTION_MODES as any)[m].label}
              </option>
            ))}
          </select>
          <select
            value={tl.config.scanDepth}
            onChange={(e) => onChangeTimeline({ ...tl, config: { ...tl.config, scanDepth: Number(e.target.value) } })}
            className="rounded-xl border sc-hairline px-2 py-1.5 text-xs font-mono-tabular"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          >
            {TIMELINE_SCAN_DEPTHS.map((d) => (
              <option key={d} value={d}>
                สแกน {d} แชท
              </option>
            ))}
          </select>
        </div>

        <div
          className="flex items-center gap-1.5 flex-wrap px-2.5 py-1.5 rounded-xl border sc-hairline text-[11px]"
          style={{ background: 'var(--sc-surface-alt)' }}
        >
          <label className="inline-flex items-center gap-1.5 font-bold cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={Boolean(autoScanTask?.enabled)}
              onChange={(e) => onUpdateAutoScanTask?.({ enabled: e.target.checked })}
            />
            <span>Auto</span>
          </label>
          <select
            value={Number(autoScanTask?.everyN) || 4}
            onChange={(e) => onUpdateAutoScanTask?.({ everyN: Number(e.target.value) || 4 })}
            className="rounded-lg border sc-hairline px-1.5 py-0.5 text-[10.5px]"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          >
            {[1, 2, 3, 4, 5, 8, 10].map((n) => (
              <option key={n} value={n}>
                ทุก {n} แชท
              </option>
            ))}
          </select>
          <span className="font-mono-tabular text-[10px] sc-text-muted flex-1 min-w-[80px] truncate">
            {autoScanTask?.enabled ? `อีก ${Number(autoScanTask?.everyN) || 4} แชท` : 'ปิด Auto'} · Scanner
          </span>
          <button
            type="button"
            onClick={() => showToast(`จำลองสแกน Timeline & สมอความจำผ่าน Scanner Lane (${tl.config.scanDepth} แชท) แล้ว`)}
            className="px-2 py-0.5 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
            style={{ background: 'var(--sc-surface)' }}
          >
            สแกนเลย
          </button>
        </div>
      </div>

      {/* 4 Clean Segmented Tabs */}
      <div className="flex gap-1 p-1 rounded-xl border sc-hairline overflow-x-auto" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'chronicle', label: 'ไทม์ไลน์' },
          { id: 'anchors', label: `ความจำ (${tl.anchors.length})` },
          { id: 'hide', label: 'ซ่อน /hide' },
          { id: 'recall', label: `Recall (${directive.tokens}t)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`flex-1 min-w-max py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: VERTICAL CHRONOLOGICAL TIMELINE & ARC ROLLUP ── */}
      {subTab === 'chronicle' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl p-4 space-y-3 sc-hero-surface">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold sc-accent-text">นาฬิกาเนื้อเรื่องกลาง (Story Clock)</div>
                <div className="text-[15.5px] font-extrabold mt-0.5">วันที่ 2 · 20:30 น. · บ้านทาวน์เฮ้าส์</div>
                <div className="text-[11.5px] sc-text-muted mt-0.5">
                  บทที่เปิดส่ง AI {tl.arcs.filter((a: any) => a.active !== false).length}/{tl.arcs.length} · รอย่อบท {unrolledTurns.length} เหตุการณ์
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddTurn((v) => !v)}
                className="px-2.5 py-1.5 rounded-xl border sc-hairline text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                style={{ background: 'var(--sc-surface-alt)' }}
              >
                <Plus className="w-3.5 h-3.5" />
                จดเหตุการณ์
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                const nt = createTurnDigest({
                  storyDate: 'วันที่ 2 · 21:00 น.',
                  location: 'บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องครัว',
                  summary: 'ตรวจเอกสารสัญญาเช่าที่ดินเสร็จและตกลงนัดพบทนายความพรุ่งนี้เช้าเวลา 09:30 น.',
                });
                onChangeTimeline({ ...tl, turns: [nt, ...tl.turns] });
                showToast(`สแกนสรุป ${tl.config.scanDepth} แชทล่าสุดสำเร็จ (+1 เหตุการณ์ใหม่)`);
              }}
              className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              สแกนสรุปเทิร์นล่าสุด (AI · {tl.config.scanDepth} แชท)
            </button>

            {showAddTurn && (
              <div className="space-y-2 pt-2 border-t sc-hairline">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={turnDate}
                    onChange={(e) => setTurnDate(e.target.value)}
                    placeholder="วัน/เวลา"
                    className="rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
                    style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                  />
                  <input
                    value={turnLoc}
                    onChange={(e) => setTurnLoc(e.target.value)}
                    placeholder="สถานที่"
                    className="rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
                    style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                  />
                </div>
                <textarea
                  rows={2}
                  value={turnSummary}
                  onChange={(e) => setTurnSummary(e.target.value)}
                  placeholder="สรุปเหตุการณ์ที่เกิดขึ้นในช่วงนี้..."
                  className="w-full rounded-xl border sc-hairline p-2.5 text-xs outline-none"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!turnSummary.trim()) return;
                    const nt = createTurnDigest({ storyDate: turnDate, location: turnLoc, summary: turnSummary });
                    onChangeTimeline({ ...tl, turns: [nt, ...tl.turns] });
                    setTurnSummary('');
                    setShowAddTurn(false);
                    showToast('บันทึกเหตุการณ์ลงเส้นเวลาแล้ว');
                  }}
                  className="w-full sc-accent-bg py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  บันทึกเหตุการณ์ลงไทม์ไลน์
                </button>
              </div>
            )}
          </div>

          {/* ARC ROLLUP ENGINE */}
          {unrolledTurns.length > 0 && (
            <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 sc-accent-text" />
                  ย่อเหตุการณ์เป็น 1 บท (Arc Rollup)
                </div>
                <p className="text-[11px] sc-text-muted mt-0.5">
                  รวม {unrolledTurns.length} เหตุการณ์ที่ยังไม่จัดบทให้กระชับ ประหยัด Token โดยไม่เสียปมสำคัญ
                </p>
              </div>
              <input
                value={arcTitleInput}
                onChange={(e) => setArcTitleInput(e.target.value)}
                placeholder={`ชื่อบท (เว้นว่างตั้งอัตโนมัติ) เช่น บทที่ ${tl.arcs.length + 1}: เงาคู่แข่งริมน้ำ`}
                className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleLocalRollup(false)}
                  className="flex-1 py-2 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  ย่อทันที (ฟรี 0 API)
                </button>
                <button
                  type="button"
                  onClick={() => handleLocalRollup(true)}
                  className="flex-1 sc-accent-bg py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  ย่อด้วย AI
                </button>
              </div>
            </div>
          )}

          {/* STORY ARCS LIST */}
          {tl.arcs.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-bold px-1">บทสรุปเรื่องราว (Story Arcs · {tl.arcs.length})</div>
              {tl.arcs.map((arc: any) => {
                const isExp = expandedArcIds.includes(arc.id);
                const linked = tl.turns.filter((t: any) => t.arcId === arc.id);
                return (
                  <div
                    key={arc.id}
                    className={`rounded-2xl p-3.5 space-y-2 ${arc.active !== false ? 'sc-hero-surface' : 'border sc-hairline opacity-65'}`}
                    style={arc.active === false ? { background: 'var(--sc-card)' } : undefined}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-extrabold">{arc.title}</div>
                        <div className="text-[11px] sc-text-muted mt-0.5">
                          {arc.storySpan} · {linked.length} เหตุการณ์
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeTimeline({
                              ...tl,
                              arcs: tl.arcs.map((a: any) => (a.id === arc.id ? { ...a, active: a.active === false } : a)),
                            })
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                            arc.active !== false ? 'sc-accent-bg' : 'border sc-hairline sc-text-muted'
                          }`}
                        >
                          {arc.active !== false ? 'ส่ง AI' : 'พักไว้'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedArcIds((prev) =>
                              prev.includes(arc.id) ? prev.filter((x) => x !== arc.id) : [...prev, arc.id]
                            )
                          }
                          className="w-7 h-7 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer"
                          aria-label="ดูเหตุการณ์ย่อย"
                        >
                          {isExp ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChangeTimeline(deleteStoryArc(tl, arc.id));
                            showToast('คลายบทกลับเป็นเหตุการณ์ย่อยแล้ว');
                          }}
                          className="w-7 h-7 rounded-lg border sc-hairline inline-flex items-center justify-center sc-text-muted cursor-pointer"
                          aria-label="คลายบท"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs leading-relaxed">{arc.summary}</p>
                    {isExp && linked.length > 0 && (
                      <div className="sc-tl-spine-preview space-y-2 pt-1">
                        {linked.map((t: any) => (
                          <div
                            key={t.id}
                            className="relative sc-tl-node-dot rounded-xl border sc-hairline p-2.5 space-y-0.5"
                            style={{ background: 'var(--sc-input-bg)' }}
                          >
                            <div className="text-[10.5px] font-bold sc-accent-text">
                              {t.storyDate} · {t.location}
                            </div>
                            <div className="text-xs leading-relaxed">{t.summary}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* VERTICAL CHRONOLOGICAL SPINE */}
          <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">เส้นเวลาเหตุการณ์ล่าสุด ({unrolledTurns.length})</span>
              <span className="text-[11px] sc-text-muted">เรียงล่าสุดขึ้นก่อน</span>
            </div>
            {unrolledTurns.length === 0 ? (
              <p className="text-xs sc-text-muted">เหตุการณ์ทั้งหมดถูกย่อเก็บเข้า Story Arcs แล้ว</p>
            ) : (
              <div className="sc-tl-spine-preview space-y-2.5">
                {unrolledTurns.map((t: any) => (
                  <div
                    key={t.id}
                    className="relative sc-tl-node-dot rounded-xl border sc-hairline p-3 space-y-1"
                    style={{ background: 'var(--sc-input-bg)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold sc-accent-text">
                        {t.storyDate}
                        {t.location ? ` · ${t.location}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => onChangeTimeline({ ...tl, turns: tl.turns.filter((x: any) => x.id !== t.id) })}
                        className="w-6 h-6 rounded-md inline-flex items-center justify-center sc-text-muted cursor-pointer"
                        aria-label="ลบ"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed">{t.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: STRUCTURED ANCHORS & ZERO-COST THAI BM25 SEARCH ── */}
      {subTab === 'anchors' && (
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 sc-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นภาษาไทยฟรี เช่น สัญญา, ธุรกิจ, ดูดาว..."
                className="w-full rounded-xl border sc-hairline pl-9 pr-3 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddAnc((v) => !v)}
              className="sc-accent-bg px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              จด
            </button>
          </div>

          {showAddAnc && (
            <div className="rounded-2xl border sc-hairline p-3.5 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={ancType}
                  onChange={(e) => setAncType(e.target.value)}
                  className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                >
                  {Object.values(MEMORY_ANCHOR_TYPES).map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <select
                  value={ancImp}
                  onChange={(e) => setAncImp(Number(e.target.value))}
                  className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                >
                  <option value={3}>★★★ สำคัญมาก (ปักหมุด)</option>
                  <option value={2}>★★ สำคัญปานกลาง</option>
                  <option value={1}>★ ทั่วไป</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={ancText}
                onChange={(e) => setAncText(e.target.value)}
                placeholder="จดคำสัญญา คำพูด แผนธุรกิจ หรือคำสั่งกำกับ..."
                className="w-full rounded-xl border sc-hairline p-2.5 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
              <button
                type="button"
                onClick={() => {
                  if (!ancText.trim()) return;
                  const created = createMemoryAnchor({
                    type: ancType,
                    text: ancText,
                    importance: ancImp,
                    storyDate: 'บันทึกเอง',
                    pinned: ancImp >= 3,
                  });
                  onChangeTimeline({ ...tl, anchors: [created, ...tl.anchors] });
                  setAncText('');
                  setShowAddAnc(false);
                  showToast('บันทึกความทรงจำใหม่เข้า Memory Vault แล้ว');
                }}
                className="w-full sc-accent-bg py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                บันทึกเข้าคลังความจำ
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'open', label: 'ยังไม่จบ' },
              { id: 'promise', label: 'คำสัญญา' },
              { id: 'plan', label: 'แผน/ธุรกิจ' },
              { id: 'directive', label: 'คำสั่งกำกับ' },
              { id: 'hidden', label: `ที่ /hide (${hiddenArchive.length})` },
              { id: 'resolved', label: 'ปิดจ๊อบแล้ว' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  filterType === f.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {segmentedTokens.length > 0 && (
            <div className="text-[11px] sc-text-muted font-mono-tabular">ตัดคำไทย (0 API): {segmentedTokens.join(' · ')}</div>
          )}

          <div className="space-y-2">
            {memoryHits.map(({ doc, score }: any) => {
              const isHidden = doc.source === 'hidden_archive';
              const isResolved = doc.status === 'resolved';
              return (
                <div
                  key={doc.id}
                  className="rounded-2xl border p-3.5 space-y-2"
                  style={{
                    background: doc.pinned ? 'color-mix(in srgb, var(--sc-accent) 7%, var(--sc-card))' : 'var(--sc-card)',
                    borderColor: doc.pinned ? 'color-mix(in srgb, var(--sc-accent) 45%, var(--sc-border))' : 'var(--sc-border)',
                    opacity: isResolved ? 0.62 : 1,
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold">
                      {isHidden ? 'Archive (/hide)' : (MEMORY_ANCHOR_TYPES as any)[doc.type]?.label || 'ความทรงจำ'}
                      {' · '}
                      <span className="font-mono-tabular font-normal sc-text-muted">{doc.storyDate}</span>
                    </span>
                    <span className="font-mono-tabular sc-accent-text font-semibold">
                      {query.trim() ? `BM25 ${score.toFixed(2)}` : '★'.repeat(doc.importance || 1)}
                    </span>
                  </div>
                  <p className={`text-xs leading-relaxed ${isResolved ? 'line-through' : ''}`}>{doc.text}</p>
                  {!isHidden && (
                    <div className="flex items-center gap-1.5 pt-1 border-t sc-hairline">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTimeline({
                            ...tl,
                            anchors: tl.anchors.map((a: any) => (a.id === doc.id ? { ...a, pinned: !a.pinned } : a)),
                          })
                        }
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          doc.pinned ? 'sc-accent-bg' : 'border sc-hairline sc-text-muted'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                        {doc.pinned ? 'ปักหมุดอยู่' : 'ปักหมุด'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTimeline({
                            ...tl,
                            anchors: tl.anchors.map((a: any) =>
                              a.id === doc.id ? { ...a, status: a.status === 'resolved' ? 'open' : 'resolved' } : a
                            ),
                          })
                        }
                        className="px-2 py-1 rounded-lg border sc-hairline text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        style={{ background: 'var(--sc-surface-alt)' }}
                      >
                        {isResolved ? <CheckCircle2 className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                        {isResolved ? 'เปิดใหม่' : 'ปิดจ๊อบ'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTimeline({
                            ...tl,
                            anchors: tl.anchors.map((a: any) =>
                              a.id === doc.id ? { ...a, importance: ((a.importance || 1) % 3) + 1 } : a
                            ),
                          })
                        }
                        className="px-2 py-1 rounded-lg border sc-hairline text-[11px] inline-flex items-center gap-0.5 cursor-pointer"
                        style={{ background: 'var(--sc-surface-alt)' }}
                      >
                        <Star className="w-3 h-3" />
                        {doc.importance || 1}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeTimeline({ ...tl, anchors: tl.anchors.filter((a: any) => a.id !== doc.id) })
                        }
                        className="ml-auto w-7 h-7 rounded-lg border sc-hairline inline-flex items-center justify-center sc-text-muted cursor-pointer"
                        aria-label="ลบ"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── TAB 3: SAFE ROLLING /HIDE + 1-CLICK UNDO ── */}
      {subTab === 'hide' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl p-4 space-y-3 sc-hero-surface">
            <div>
              <div className="text-[11px] font-bold sc-accent-text">Safe Rolling /hide · ประหยัด Token ไม่เสียความทรงจำ</div>
              <div className="text-[15.5px] font-extrabold mt-0.5">
                แชทแสดงอยู่ <span className="font-mono-tabular">{hidePlan.visibleCount}</span> · ซ่อนแล้ว{' '}
                <span className="font-mono-tabular">{hidePlan.alreadyHiddenCount}</span> ข้อความ
              </div>
              <p className="text-xs sc-text-muted mt-1 leading-relaxed">
                ระบบจะสำรองข้อความเข้า IndexedDB Hidden Archive ก่อนซ่อนเสมอ เพื่อให้ Thai BM25 ค้นกลับมาอ้างอิงได้ 100%
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>คงแชทล่าสุดไว้ให้ AI เห็น</span>
                <strong className="font-mono-tabular sc-accent-text">{tl.config.keepRecentVisible} ข้อความ</strong>
              </div>
              <input
                type="range"
                min={6}
                max={30}
                step={2}
                value={tl.config.keepRecentVisible}
                onChange={(e) =>
                  onChangeTimeline({
                    ...tl,
                    config: { ...tl.config, keepRecentVisible: Number(e.target.value) },
                  })
                }
                className="w-full"
              />
            </div>

            <div className="p-3 rounded-xl border sc-hairline text-xs" style={{ background: 'var(--sc-input-bg)' }}>
              {hidePlan.hideCount > 0 ? (
                <>
                  พร้อมซ่อนอย่างปลอดภัย <strong>{hidePlan.hideCount} ข้อความ</strong> (#{hidePlan.fromIndex + 1}–#
                  {hidePlan.toIndex + 1}) · ประหยัดประมาณ{' '}
                  <strong className="font-mono-tabular" style={{ color: 'var(--sc-ok)' }}>
                    ~{hidePlan.estimatedSavedTokens} tokens
                  </strong>
                </>
              ) : (
                <>ยังไม่ต้องซ่อน (แชทแสดงอยู่ {hidePlan.visibleCount} ข้อความ ไม่เกินเกณฑ์ {tl.config.keepRecentVisible})</>
              )}
            </div>

            <button
              type="button"
              disabled={hidePlan.hideCount === 0}
              onClick={handleSafeHidePreview}
              className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45"
            >
              <EyeOff className="w-4 h-4" />
              สำรองความจำ &amp; ซ่อนแชทเก่า ({hidePlan.hideCount} ข้อความ)
            </button>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="flex justify-between items-center text-xs font-bold">
              <span>ประวัติชุดที่ซ่อนไว้ (กู้คืน Undo ได้ทันที)</span>
              <span className="font-mono-tabular sc-text-muted">{tl.hiddenRanges.length} ชุด</span>
            </div>
            {tl.hiddenRanges.length === 0 ? (
              <p className="text-xs sc-text-muted">ลองกดปุ่มซ่อนด้านบน แล้วลองกลับไปค้นคำว่า "ดูดาว" ในแท็บความจำได้เลยครับ!</p>
            ) : (
              tl.hiddenRanges.map((r: any) => (
                <div
                  key={r.id}
                  className="p-3 rounded-xl border sc-hairline flex items-center justify-between gap-2"
                  style={{ background: 'var(--sc-input-bg)' }}
                >
                  <div>
                    <div className="text-xs font-bold">
                      ซ่อนแชท #{r.fromIndex + 1} – #{r.toIndex + 1} ({r.count} ข้อความ)
                    </div>
                    <div className="text-[11px] sc-text-muted">ประหยัด ~{r.savedTokens} tokens · ค้นคืนได้ 100%</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUndoHidePreview(r.id)}
                    className="px-2.5 py-1.5 rounded-lg border sc-hairline text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    style={{ background: 'var(--sc-surface-alt)' }}
                  >
                    <RotateCcw className="w-3 h-3" />
                    กู้คืน
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── TAB 4: RECALL PROMPT & BUDGET ── */}
      {subTab === 'recall' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">งบ Token สูงสุด (Story Arcs + Auto-Recall)</span>
            <span className="font-mono-tabular sc-accent-text font-bold">
              {directive.tokens} / {tl.config.tokenBudget}t
            </span>
          </div>
          <input
            type="range"
            min={200}
            max={4000}
            step={80}
            value={tl.config.tokenBudget}
            onChange={(e) =>
              onChangeTimeline({ ...tl, config: { ...tl.config, tokenBudget: Number(e.target.value) } })
            }
            className="w-full"
          />
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={tl.config.includeActiveArcs}
              onChange={(e) =>
                onChangeTimeline({ ...tl, config: { ...tl.config, includeActiveArcs: e.target.checked } })
              }
              className="w-4 h-4"
            />
            <span>ส่งบทสรุป Story Arcs ที่เปิดใช้งานเข้า Prompt เสมอ</span>
          </label>
          <pre
            className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed"
            style={{ background: 'var(--sc-input-bg)' }}
          >
            {directive.text || '0 tokens'}
          </pre>
        </div>
      )}
    </div>
  );
}
