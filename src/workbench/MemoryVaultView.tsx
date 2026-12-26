import { useMemo, useState } from 'react';
import { Search, Pin, Plus, RotateCcw, ArrowUpRight } from 'lucide-react';
import {
  MEMORY_ANCHOR_TYPES,
  searchMemoryVault,
  tokenizeThaiAware,
  buildAutoRecallContext,
} from '../../sillycore-extension/src/core/memorySearch.js';
import type { DemoAnchor } from './demoData';

interface MemoryVaultViewProps {
  memories: DemoAnchor[];
  onTogglePin: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onAddMemory: (anchor: Omit<DemoAnchor, 'id'>) => void;
  onRecallToInjector: (text: string, label: string) => void;
}

const FILTER_OPTIONS = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'promise', label: 'คำสัญญา' },
  { id: 'plan', label: 'แผน/ธุรกิจ' },
  { id: 'quote', label: 'คำพูดสำคัญ' },
  { id: 'directive', label: 'คำสั่งกำกับ' },
  { id: 'hidden', label: 'ข้อความที่ /hide แล้ว' },
];

export function MemoryVaultView({
  memories,
  onTogglePin,
  onToggleStatus,
  onAddMemory,
  onRecallToInjector,
}: MemoryVaultViewProps) {
  const [query, setQuery] = useState('สัญญา วันเกิด นาฬิกาพก');
  const [filter, setFilter] = useState('all');
  const [tokenBudget, setTokenBudget] = useState(480);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newType, setNewType] = useState<DemoAnchor['type']>('promise');
  const [newText, setNewText] = useState('');
  const [newDate, setNewDate] = useState('วันที่ 7 · 20:00');
  const [recallNotice, setRecallNotice] = useState('');

  const segmentedPreview = useMemo(() => tokenizeThaiAware(query), [query]);

  const filteredCorpus = useMemo(() => {
    if (filter === 'hidden') return memories.filter((m) => m.source === 'hidden_archive');
    return memories;
  }, [memories, filter]);

  const results = useMemo(() => {
    return searchMemoryVault(query, filteredCorpus, {
      topK: 12,
      filterType: filter === 'hidden' ? 'all' : filter,
      includeHidden: true,
      includeResolved: true,
    });
  }, [query, filteredCorpus, filter]);

  const autoRecallPreview = useMemo(() => {
    return buildAutoRecallContext(query || 'สัญญา คาเฟ่ ธุรกิจ', memories, {
      tokenBudget,
      topK: 5,
      includeHidden: true,
    });
  }, [query, memories, tokenBudget]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddMemory({
      type: newType,
      text: newText.trim(),
      importance: newType === 'promise' || newType === 'directive' ? 3 : 2,
      status: 'open',
      storyDate: newDate.trim() || 'ปัจจุบัน',
      tags: tokenizeThaiAware(newText).slice(0, 5),
      pinned: newType === 'directive',
      source: 'anchor',
    });
    setNewText('');
    setShowAddForm(false);
  };

  const handleInjectAutoRecall = () => {
    onRecallToInjector(autoRecallPreview.text, 'Timeline Zero-Cost Recall');
    setRecallNotice(`ส่งชุดความจำ ${autoRecallPreview.items.length} รายการ (${autoRecallPreview.tokens} tokens) เข้า Injection Inspector แล้ว`);
    window.setTimeout(() => setRecallNotice(''), 3200);
  };

  const hiddenCount = memories.filter((m) => m.source === 'hidden_archive').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            Timeline v3 — Local Thai Memory Recall (Zero API Cost)
          </h2>
          <p className="text-sm sc-text-muted mt-1">
            ค้นหาความทรงจำสำคัญและข้อความเก่าที่ถูก /hide ไปแล้วด้วย Intl.Segmenter('th') + BM25 ในเครื่องทันที ไม่เสียค่า API เพิ่ม
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="sc-accent-bg px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          เพิ่มความจำ / คำสัญญา
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddSubmit} className="sc-surface rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs sc-text-muted mb-1.5">ประเภทความทรงจำ</label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value as DemoAnchor['type'])}
                className="w-full sc-surface-alt rounded-lg px-3 py-2 text-sm"
              >
                {Object.values(MEMORY_ANCHOR_TYPES).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs sc-text-muted mb-1.5">เวลาในเรื่อง (Story Calendar)</label>
              <input
                type="text"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full sc-surface-alt rounded-lg px-3 py-2 text-sm"
                placeholder="เช่น วันที่ 8 · 10:00"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs sc-text-muted mb-1.5">รายละเอียดที่ห้ามลืม</label>
            <textarea
              rows={2}
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              className="w-full sc-surface-alt rounded-lg px-3 py-2 text-sm"
              placeholder="พิมพ์คำสัญญา คำพูดสำคัญ แผนธุรกิจ หรือคำสั่งกำกับ..."
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="sc-surface-alt px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="sc-accent-bg px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer"
            >
              บันทึกเข้า Memory Vault
            </button>
          </div>
        </form>
      )}

      {/* Search & Thai Tokenizer Bar */}
      <div className="sc-surface rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 sc-text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ลองค้นภาษาไทย เช่น สัญญา, ธุรกิจ, นาฬิกาพก, แผลเป็น, รินดา..."
              className="w-full sc-surface-alt rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="sc-surface-alt px-3.5 py-2.5 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ล้างคำค้น
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sc-text-muted">
          <div>
            คำที่เบราว์เซอร์ตัดได้ (<span className="font-mono-tabular">Intl.Segmenter('th')</span>):{' '}
            <span className="font-mono-tabular" style={{ color: 'var(--sc-text)' }}>
              {segmentedPreview.length ? segmentedPreview.join(' · ') : 'แสดงตามความสำคัญ/ปักหมุด'}
            </span>
          </div>
          <div className="font-mono-tabular">
            ทั้งหมด {memories.length} รายการ · เก็บจาก /hide {hiddenCount} ข้อความ · API Cost: 0
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === opt.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted hover:opacity-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results List */}
      <div className="sc-surface rounded-xl divide-y sc-hairline">
        {results.length === 0 ? (
          <div className="p-8 text-center text-sm sc-text-muted">
            ไม่พบความทรงจำที่ตรงกับคำค้น ลองเปลี่ยนคำค้นหรือกดล้างคำค้นเพื่อดูทั้งหมด
          </div>
        ) : (
          results.map(({ doc, score, matchedTerms }) => {
            const anchor = doc as DemoAnchor;
            const typeLabel =
              anchor.source === 'hidden_archive'
                ? 'Archive ข้อความที่ /hide แล้ว'
                : MEMORY_ANCHOR_TYPES[anchor.type]?.label || 'ความทรงจำ';

            return (
              <div key={anchor.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sc-text-muted">
                    <span className="font-semibold" style={{ color: 'var(--sc-text)' }}>
                      {typeLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{anchor.storyDate}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      สถานะ: {anchor.status === 'open' ? 'ยังไม่จบ (Open)' : 'เสร็จสิ้นแล้ว'}
                    </span>
                    {query.trim() && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular sc-accent-text">BM25 {score.toFixed(2)}</span>
                      </>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed">{anchor.text}</p>

                  {matchedTerms.length > 0 && (
                    <div className="text-xs sc-text-muted">
                      คำที่จับคู่ได้: <span className="font-mono-tabular">{matchedTerms.join(', ')}</span>
                    </div>
                  )}
                </div>

                <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTogglePin(anchor.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                      anchor.pinned ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                    }`}
                  >
                    <Pin className="w-3 h-3" />
                    {anchor.pinned ? 'ปักหมุดอยู่' : 'ปักหมุด'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleStatus(anchor.id)}
                    className="sc-surface-alt px-2.5 py-1.5 rounded-md text-xs sc-text-muted whitespace-nowrap cursor-pointer"
                  >
                    {anchor.status === 'open' ? 'ทำเครื่องหมายจบแล้ว' : 'เปิดกลับมาใหม่'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Token-Budgeted Auto-Recall Preview */}
      <div className="sc-surface rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">Auto-Recall Preview (คุมงบ Token อัตโนมัติ)</h3>
            <p className="text-xs sc-text-muted mt-0.5">
              ดึงเฉพาะความทรงจำที่ปักหมุด + ตรงกับฉากปัจจุบัน คุมไม่เกินงบที่กำหนดก่อนส่งให้ ST
            </p>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs sc-text-muted flex items-center gap-2 font-mono-tabular">
              งบสูงสุด:
              <input
                type="range"
                min={200}
                max={900}
                step={40}
                value={tokenBudget}
                onChange={(e) => setTokenBudget(Number(e.target.value))}
                className="w-24"
              />
              <span>{tokenBudget}t</span>
            </label>
            <button
              type="button"
              onClick={handleInjectAutoRecall}
              className="sc-accent-bg px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              ส่งเข้า Prompt จริง
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="text-xs font-mono-tabular sc-text-muted">
          ใช้งานจริง <strong style={{ color: 'var(--sc-text)' }}>{autoRecallPreview.tokens}</strong> / {tokenBudget} tokens ·
          คัดเลือก {autoRecallPreview.items.length} รายการ
        </div>

        <pre className="sc-surface-alt rounded-lg p-3.5 text-xs font-mono-tabular whitespace-pre-wrap leading-relaxed overflow-x-auto">
          {autoRecallPreview.text || 'ยังไม่มีรายการที่ถูกคัดเลือก'}
        </pre>

        {recallNotice && (
          <div className="text-xs font-medium" style={{ color: 'var(--sc-ok)' }}>
            {recallNotice}
          </div>
        )}
      </div>
    </div>
  );
}
