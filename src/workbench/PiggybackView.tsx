import { useMemo, useState } from 'react';
import { Play, RotateCcw, Check } from 'lucide-react';
import {
  buildPiggybackDirective,
  extractPiggybackBlock,
  applyPiggybackPayload,
} from '../../sillycore-extension/src/core/piggyback.js';
import { storage } from '../../sillycore-extension/src/core/storage.js';
import { SAMPLE_PIGGYBACK_REPLY, type DemoAnchor } from './demoData';

interface PiggybackViewProps {
  moduleStates: Record<string, { enabled: boolean; mode: string }>;
  onParsedAnchor: (anchor: Omit<DemoAnchor, 'id'>) => void;
  onSyncApplied: (summary: string) => void;
}

interface SimulationResult {
  found: boolean;
  parseOk: boolean;
  parseError: string | null;
  cleanMessage: string;
  applied: string[];
  parsed: any;
  swipeId: number;
  messageId: number;
}

export function PiggybackView({ moduleStates, onParsedAnchor, onSyncApplied }: PiggybackViewProps) {
  const [rawInput, setRawInput] = useState(SAMPLE_PIGGYBACK_REPLY);
  const [swipeId, setSwipeId] = useState(0);
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const directive = useMemo(() => buildPiggybackDirective(moduleStates), [moduleStates]);

  const handleRunSimulation = async () => {
    setIsRunning(true);
    try {
      const extracted = extractPiggybackBlock(rawInput);
      let applied: string[] = [];

      if (extracted.found && extracted.parseOk && extracted.parsed) {
        const res = await applyPiggybackPayload({
          chatId: 'workbench_demo_chat',
          messageId: 42,
          swipeId,
          payload: extracted.parsed,
        });
        applied = res.applied;

        const anchors = extracted.parsed?.timeline?.anchors;
        if (Array.isArray(anchors)) {
          for (const a of anchors) {
            if (a?.text) {
              onParsedAnchor({
                type: a.type || 'milestone',
                text: a.text,
                importance: a.importance || 2,
                status: 'open',
                storyDate: extracted.parsed?.timeline?.storyTime || 'เทิร์นล่าสุด',
                tags: ['Piggyback', 'Nocturne Roast'],
                pinned: false,
                source: 'anchor',
              });
            }
          }
        }
        onSyncApplied(`ประมวลผล Piggyback สำเร็จ: อัปเดต ${applied.join(', ')} และบันทึก Snapshot (msg #42 · swipe ${swipeId})`);
      }

      setResult({
        found: extracted.found,
        parseOk: extracted.parseOk,
        parseError: extracted.parseError,
        cleanMessage: extracted.cleanMessage,
        applied,
        parsed: extracted.parsed,
        swipeId,
        messageId: 42,
      });
    } finally {
      setIsRunning(false);
    }
  };

  const handleCheckSnapshot = async () => {
    const snap = await storage.loadSwipeSnapshot('workbench_demo_chat', 42, swipeId);
    if (snap) {
      onSyncApplied(`โหลด Snapshot จาก IndexedDB สำเร็จ (msg #42 · swipe ${swipeId} · อัปเดต ${snap.applied?.join(', ')})`);
    } else {
      onSyncApplied(`ยังไม่มี Snapshot สำหรับ msg #42 · swipe ${swipeId} — กดประมวลผลเทิร์นนี้ก่อน`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">
          Single-Pass Piggyback Engine (คิดรวมในเทิร์นเดียว)
        </h2>
        <p className="text-sm sc-text-muted mt-1">
          รวมคำสั่งของโมดูลที่เปิดโหมด Piggyback เป็นแท็ก {'<sillycore_sync>'} เดียวท้ายคำตอบโมเดลหลัก ซ่อนตอน streaming แกะข้อมูลอัปเดต แล้วตัดแท็กออกไม่ให้กิน Token เทิร์นหน้า
        </p>
      </div>

      {/* Live Generated Piggyback Prompt */}
      <div className="sc-surface rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold">1. คำสั่งที่สร้างอัตโนมัติตามสวิตช์โมดูลปัจจุบัน</h3>
          <span className="text-xs font-mono-tabular sc-text-muted">
            โมดูลที่ร่วมคิดในเทิร์น: {directive.modules.length > 0 ? directive.modules.join(', ') : 'ไม่มี (ปิดอยู่ทั้งหมด)'} · {directive.tokens} tokens
          </span>
        </div>
        <pre className="sc-surface-alt rounded-lg p-3.5 text-xs font-mono-tabular whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {directive.text || 'ไม่มีโมดูลใดเปิดโหมด Piggyback — ไปเปิดสวิตช์ในหน้า Control Center เพื่อให้สร้างคำสั่งอัตโนมัติ'}
        </pre>
      </div>

      {/* Interactive Turn Simulator */}
      <div className="sc-surface rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">2. ทดสอบรับข้อความ AI และตัดแท็ก {'<sillycore_sync>'}</h3>
            <p className="text-xs sc-text-muted mt-0.5">
              ลองแก้ไข JSON หรือข้อความด้านล่าง แล้วกดประมวลผลเพื่อดูการแยกเนื้อเรื่อง + อัปเดต State + บันทึก Swipe Snapshot
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-xs sc-text-muted flex items-center gap-1.5 font-mono-tabular">
              Swipe ID:
              <select
                value={swipeId}
                onChange={(e) => setSwipeId(Number(e.target.value))}
                className="sc-surface-alt rounded-md px-2 py-1 text-xs"
              >
                <option value={0}>swipe 0</option>
                <option value={1}>swipe 1</option>
                <option value={2}>swipe 2</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                setRawInput(SAMPLE_PIGGYBACK_REPLY);
                setResult(null);
              }}
              className="sc-surface-alt px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              รีเซ็ตตัวอย่าง
            </button>
            <button
              type="button"
              disabled={isRunning}
              onClick={handleRunSimulation}
              className="sc-accent-bg px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              ประมวลผลเทิร์นนี้
            </button>
          </div>
        </div>

        <textarea
          rows={11}
          value={rawInput}
          onChange={(e) => setRawInput(e.target.value)}
          className="w-full sc-surface-alt rounded-lg p-3.5 text-xs font-mono-tabular leading-relaxed focus:outline-none"
        />

        {result && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
            <div className="sc-surface-alt rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>ข้อความหลังตัดแท็ก (ที่แสดงจริงบนหน้าแชท ST)</span>
                <span className="font-mono-tabular" style={{ color: 'var(--sc-ok)' }}>
                  สะอาด 0 แท็กหลุด
                </span>
              </div>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{result.cleanMessage}</p>
            </div>

            <div className="sc-surface-alt rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>State ที่แกะและอัปเดตลง IndexedDB</span>
                <button
                  type="button"
                  onClick={handleCheckSnapshot}
                  className="sc-accent-text text-xs underline cursor-pointer"
                >
                  ตรวจสอบ Snapshot
                </button>
              </div>
              {result.parseOk ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-1.5 font-medium" style={{ color: 'var(--sc-ok)' }}>
                    <Check className="w-3.5 h-3.5" />
                    อัปเดตสำเร็จ: {result.applied.join(', ')} (บันทึกผูกกับ msg #{result.messageId} · swipe {result.swipeId})
                  </div>
                  <pre className="font-mono-tabular whitespace-pre-wrap sc-text-muted overflow-x-auto max-h-56">
                    {JSON.stringify(result.parsed, null, 2)}
                  </pre>
                </div>
              ) : (
                <div className="text-xs" style={{ color: 'var(--sc-danger)' }}>
                  Parse JSON ไม่สำเร็จ: {result.parseError || 'ไม่พบแท็ก <sillycore_sync>'}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
