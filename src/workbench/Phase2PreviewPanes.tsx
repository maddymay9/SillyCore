import { useMemo, useState } from 'react';
import {
  Sparkles,
  Send,
  CopyCheck,
  Clock,
  Trash2,
  FastForward,
  ShieldCheck,
  UserPlus,
  CheckCircle2,
  Upload,
  History,
} from 'lucide-react';
import {
  REPLY_TOKEN_PRESETS,
  REPLY_COUNT_OPTIONS,
  REPLY_SCAN_DEPTHS,
  extractReplyContext,
  buildReplyStudioPrompt,
} from '../../sillycore-extension/src/modules/replyStudio.js';
import {
  DIRECTOR_MODES,
  DIRECTOR_LENGTHS,
  DIRECTOR_POVS,
  DIRECTOR_SCAN_DEPTHS,
  DIRECTOR_COUNT_OPTIONS,
  DIRECTOR_PACING_STAGES,
  getPacingStage,
  recommendNextPacing,
  computeDirectorMaxTokens,
  buildDirectorPrompt,
  formatDirectorCutText,
  applyDirectorDirective,
  addBeatToQueue,
  removeBeatFromQueue,
  tickBeatQueue,
} from '../../sillycore-extension/src/modules/director.js';
import { playSfx } from '../../sillycore-extension/src/core/sfx.js';
import {
  SCENE_PRESETS,
  ENHANCE_FOCUS_TARGETS,
  THINK_DEPTHS,
  createDefaultEnhanceConfig,
  parseSillyTavernPresetJson,
  buildEnhanceDirective,
  syncEnhanceInjection,
} from '../../sillycore-extension/src/modules/enhance.js';
import {
  NPC_COUNT_OPTIONS,
  NPC_SCAN_DEPTHS,
  collectExistingNpcNames,
  publishNpcToEcosystem,
} from '../../sillycore-extension/src/modules/npcForge.js';
import { storage } from '../../sillycore-extension/src/core/storage.js';
import { tokenizeThaiAware } from '../../sillycore-extension/src/core/memorySearch.js';
import type { DemoAnchor } from './demoData';

const DEMO_CHAT_ID = 'workbench_demo_chat';

const DEMO_PERSONA_DESC =
  'มีน (26 ปี) — สถาปนิกอิสระที่สุขุม พูดน้อยแต่ช่างสังเกต มีอารมณ์ขันแบบนิ่งๆ ไม่ชอบแสดงความอ่อนแอต่อหน้าคนอื่น และมักกลบเกลื่อนความเขินด้วยการเปลี่ยนเรื่องหรือหยิบของใกล้ตัวขึ้นมาทำ';

const DEMO_RP_CHAT = [
  {
    name: 'มีน',
    is_user: true,
    mes: 'ฉันวางแก้วเอสเปรสโซ่ลงเบาๆ เหลือบมองอีกฝ่ายผ่านขอบแว่น "ถ้าจะมาสายขนาดนี้ อย่างน้อยก็น่าจะทักมาบอกก่อนนะ คุณชาย"',
  },
  {
    name: 'คิริน',
    is_user: false,
    mes: 'เขายกมือยอมแพ้พร้อมรอยยิ้มมุมปาก ก่อนทรุดตัวลงนั่งฝั่งตรงข้าม "ติดประชุมด่วนจริงๆ ครับ อย่าเพิ่งหักคะแนนความประพฤติกันสิ"',
  },
  {
    name: 'มีน',
    is_user: true,
    mes: '"ไม่ได้หักสักหน่อย แค่จดลงบัญชีไว้เฉยๆ" ฉันเลื่อนแบบแปลนร้านกาแฟไปตรงหน้าเขา ปลายนิ้วเคาะกระดาษเบาๆ "ว่าแต่เรื่องสัญญาเช่าตึกแถวนั่น ตกลงเจรจาไปถึงไหนแล้ว"',
  },
  {
    name: 'คิริน',
    is_user: false,
    mes: 'คิรินชะงักไปเสี้ยววินาทีเมื่อได้ยินคำถามนั้น ปลายนิ้วที่กำลังหมุนปากกาหยุดนิ่งลงบนโต๊ะไม้โอ๊ค เสียงฝนข้างนอกเริ่มโปรยปรายกระทบกระจกหน้าร้านจนเกิดละอองฝ้าบางๆ บดบังแสงไฟถนนยามค่ำ เขาถอนหายใจแผ่วเบาแล้วหยิบซองเอกสารสีน้ำตาลเข้มออกมาจากกระเป๋าเอกสาร วางลงข้างแบบแปลนที่เธอเพิ่งเลื่อนมาให้ "ความจริง... เจ้าของตึกเดิมยอมลดค่าเช่าให้เราแล้วครับ แต่มีเงื่อนไขหนึ่งที่ผมยังไม่ได้บอกคุณ เพราะกลัวว่าคุณจะไม่สบายใจ" น้ำเสียงของเขาทุ้มต่ำลงกว่าปกติ แววตาที่เคยขี้เล่นแปรเปลี่ยนเป็นจริงจังอย่างหาได้ยาก "คุณรินดา—ทนายของฝั่งเจ้าของตึก—เพิ่งส่งข้อความมาเมื่อชั่วโมงก่อนว่ามีนายทุนอีกเจ้าขอซื้อตึกทั้งหลังตัดหน้าภายในวันศุกร์นี้ ถ้าเราไม่วางมัดจำและเซ็นสัญญาให้จบภายในคืนพรุ่งนี้ โครงการคาเฟ่ที่เราช่วยกันวางแผนมาสามเดือนอาจจะต้องพับไปทั้งหมด" เขาเงยหน้าขึ้นสบตาเธอตรงๆ ท่ามกลางความเงียบที่มีเพียงเสียงเครื่องบดกาแฟแผ่วๆ จากด้านหลังเคาน์เตอร์ ก่อนจะเอื้อมมือมาแตะขอบซองเอกสารเบาๆ เหมือนกำลังรอฟังการตัดสินใจ "ผมพอจะหมุนเงินสำรองส่วนตัวมาปิดยอดได้ส่วนหนึ่ง แต่... คุณยังอยากเดินหน้าต่อกับผมอยู่ไหม มีน? หรือคุณอยากให้เราถอยไปหาทำเลใหม่แทนดี?"',
  },
];

const SAMPLE_ST_PRESET = {
  name: 'Thai Novel Prose Master.json',
  prompts: [
    {
      identifier: 'pacing_guard',
      name: 'Slow-Burn Pacing & Natural Dialogue',
      role: 'system',
      enabled: true,
      content: 'Maintain grounded pacing. Let character emotions surface through micro-expressions, pauses, and subtext rather than melodramatic exposition.',
    },
    {
      identifier: 'sensory_env',
      name: 'Sensory Atmosphere Anchor',
      role: 'system',
      enabled: true,
      content: 'Weave lighting, ambient sound, temperature, and tactile texture naturally into key beats without over-describing.',
    },
    {
      identifier: 'anti_repetition',
      name: 'Anti-Cliché Thai Prose Guard',
      role: 'system',
      enabled: false,
      content: 'Avoid overused Thai romance clichés and repetitive anatomical metaphors across consecutive turns.',
    },
  ],
};

function SwitchBtn({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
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

/* ══════════════════════════ 1. REPLY STUDIO v2.1 PREVIEW ══════════════════════════ */
export function ReplyStudioPreviewPane({
  enabled,
  config,
  onToggle,
  onUpdateConfig,
  onInsertReply,
  showToast,
}: {
  enabled: boolean;
  config: any;
  onToggle: (v: boolean) => void;
  onUpdateConfig: (patch: any) => void;
  onInsertReply: (text: string, autoSend: boolean) => void;
  showToast: (m: string) => void;
}) {
  const cfg = {
    count: 4,
    tokens: 150,
    perspective: 'first',
    customStyles: '',
    scanDepth: 6,
    voiceSamples: 5,
    ...(config || {}),
  };

  const [subTab, setSubTab] = useState<'compose' | 'config' | 'context'>('compose');
  const [quickGuide, setQuickGuide] = useState('');
  const [options, setOptions] = useState<Array<{ id: string; intent: string; label: string; text: string }>>([]);

  const replyContext = useMemo(
    () =>
      extractReplyContext({
        chatOverride: DEMO_RP_CHAT,
        personaOverride: DEMO_PERSONA_DESC,
        userNameOverride: 'มีน',
        charNameOverride: 'คิริน',
        scanDepth: cfg.scanDepth,
        voiceSampleCount: cfg.voiceSamples,
      }),
    [cfg.scanDepth, cfg.voiceSamples]
  );

  const promptPreview = useMemo(
    () =>
      buildReplyStudioPrompt({
        replyContext,
        perspective: cfg.perspective,
        tokens: cfg.tokens,
        count: cfg.count,
        customStyles: cfg.customStyles,
        quickGuide,
      }),
    [replyContext, cfg.perspective, cfg.tokens, cfg.count, cfg.customStyles, quickGuide]
  );

  const handleGenerateDemo = () => {
    const g = quickGuide.trim();
    const subj = cfg.perspective === 'third' ? 'มีน' : 'ฉัน';
    const styles = String(cfg.customStyles || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const longExtra =
      Number(cfg.tokens) >= 300
        ? `\n\nสายฝนข้างนอกยังคงตกหนักไม่ขาดสาย แสงไฟสีเหลืองนวลสะท้อนลงบนซองเอกสารตรงหน้า แต่เมื่อนึกถึงแบบแปลนที่ทุ่มเทแก้มาตลอดสามเดือน ${subj}ก็รู้ดีว่าตัวเองไม่ได้อยากถอยเลยแม้แต่น้อย`
        : '';

    const pool = [
      {
        intent: styles[0] || 'ตอบรับ / ไหลตาม',
        label: 'ยืนยันเดินหน้าต่อแบบนิ่งๆ',
        text: `${subj}มองซองเอกสารตรงหน้าครู่หนึ่ง${g ? ` (${g})` : ''} ก่อนเลื่อนเข้ามาหาตัวเบาๆ "สามเดือนที่นั่งแก้แบบจนเกือบเช้า ฉันไม่ยอมพับทิ้งเพราะนายทุนที่ไหนก็ไม่รู้หรอกนะ เอาสัญญามาดูกันเถอะ"${longExtra}`,
      },
      {
        intent: styles[1] || 'บ่ายเบี่ยง / เปลี่ยนเรื่อง',
        label: 'หยอกกลบความตึงเครียด',
        text: `${subj}ยกแก้วกาแฟขึ้นมาจิบช้าๆ${g ? ` (${g})` : ''} "เพิ่งรู้ว่าคุณชายมีเงินสำรองพร้อมทุ่มขนาดนี้ด้วย... ระวังเถอะ ถ้าคาเฟ่เปิดแล้วฉันเก็บดอกเบี้ยเป็นค่าออกแบบเพิ่มจะทำยังไง"${longExtra}`,
      },
      {
        intent: styles[2] || 'ถามเจาะลึก / จับสังเกต',
        label: 'จี้ถามเรื่องคุณรินดาและนายทุน',
        text: `${subj}หรี่ตาลงเล็กน้อย ปลายนิ้วเคาะขอบโต๊ะเป็นจังหวะช้าๆ${g ? ` (${g})` : ''} "คุณรินดาเพิ่งทักมาตอนเรากำลังจะปิดดีลพอดีเลยเหรอ? ชื่อนายทุนอีกเจ้าคือใคร คุณเช็กแล้วใช่ไหมว่าไม่ใช่แค่ลูกเล่นกดราคา"${longExtra}`,
      },
      {
        intent: styles[3] || 'คุมเกม / ลงมือทำ',
        label: 'เปิดซองและแบ่งแผนคืนนี้ทันที',
        text: `ไม่พูดพร่ำทำเพลง ${subj}หยิบซองเอกสารขึ้นมาแกะเชือกออกตรงนั้นทันที${g ? ` (${g})` : ''} "ถ้าต้องเซ็นภายในคืนพรุ่งนี้ งั้นคืนนี้เคลียร์เงื่อนไขให้จบ แล้วพรุ่งนี้ฉันจะไปพบคุณรินดาพร้อมคุณด้วย"${longExtra}`,
      },
      {
        intent: styles[4] || 'เปิดเผยอารมณ์เล็กน้อย',
        label: 'ยอมรับเบาๆ ว่าอยากทำด้วยกัน',
        text: `${subj}หลุบตาลงมองแบบแปลนอยู่ครู่หนึ่งก่อนเอ่ยเสียงแผ่วลง${g ? ` (${g})` : ''} "ไม่ใช่แค่เสียดายร้านหรอกนะ... แต่ฉันไม่อยากให้เรื่องที่เราช่วยกันทำมาตั้งนานจบลงง่ายๆ แบบนี้"${longExtra}`,
      },
      {
        intent: styles[5] || 'เงียบ / ใช้ภาษากายตอบ',
        label: 'ใช้สายตากับการกระทำแทนคำพูด',
        text: `${subj}ไม่ได้ตอบทันที เพียงหยิบปากกาจากมือเขาไปหมุนเล่นช้าๆ แล้ววางทับลงบนซองเอกสาร${g ? ` (${g})` : ''} พร้อมพยักหน้าให้เขาเปิดซองออกดูด้วยกัน${longExtra}`,
      },
    ];

    setOptions(pool.slice(0, Number(cfg.count) || 4).map((p, idx) => ({ id: `opt_${Date.now()}_${idx}`, ...p })));
    showToast(`สร้าง ${cfg.count} ตัวเลือก (~${cfg.tokens}t · สแกน ${cfg.scanDepth} แชท) สำเร็จ`);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">Reply Studio (Wheel v2.1)</div>
          <div className="text-[11px] sc-text-muted truncate">
            ข้อความล่าสุดเต็ม 100% ({replyContext.latestAiMessage.length} ตัวอักษร) · อ่านย้อน {cfg.scanDepth} แชท (แยกเลน)
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="Reply Studio" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'compose', label: 'สร้างคำตอบ' },
          { id: 'config', label: `ตั้งค่า (${cfg.count} · ${cfg.scanDepth}แชท)` },
          { id: 'context', label: 'ตรวจ 4-Zone' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'context' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
          <div className="text-xs font-bold">4-Zone Context ที่ส่งเข้า Separate Lane (ไม่ตัดข้อความล่าสุดที่ 800 ตัวอักษร)</div>
          <div className="text-[11.5px] sc-text-muted">
            ผู้เล่น: <strong style={{ color: 'var(--sc-text)' }}>{replyContext.userName}</strong> · ตัวอย่างสำนวน:{' '}
            <strong className="font-mono-tabular">{replyContext.userVoiceSamples.length}</strong> · สแกนบริบท:{' '}
            <strong className="font-mono-tabular">{replyContext.scannedBgCount} แชท</strong> · ล่าสุด:{' '}
            <strong className="font-mono-tabular sc-accent-text">{replyContext.latestAiMessage.length} ตัวอักษร (100%)</strong>
          </div>
          <pre
            className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto"
            style={{ background: 'var(--sc-input-bg)' }}
          >
            {promptPreview.userPrompt}
          </pre>
        </div>
      )}

      {subTab === 'config' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <div className="text-xs font-bold">ตั้งค่าการสร้างและจำนวนข้อความที่สแกน (Separate Lane)</div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] sc-text-muted mb-1">จำนวนตัวเลือก</label>
              <select
                value={cfg.count}
                onChange={(e) => onUpdateConfig({ count: Number(e.target.value) })}
                className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {REPLY_COUNT_OPTIONS.map((n) => (
                  <option key={n} value={n}>{n} ตัวเลือก</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] sc-text-muted mb-1">ความยาว (tokens)</label>
              <select
                value={cfg.tokens}
                onChange={(e) => onUpdateConfig({ tokens: Number(e.target.value) })}
                className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {REPLY_TOKEN_PRESETS.map((p) => (
                  <option key={p.tokens} value={p.tokens}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] sc-text-muted mb-1">มุมมอง</label>
              <select
                value={cfg.perspective}
                onChange={(e) => onUpdateConfig({ perspective: e.target.value })}
                className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                <option value="first">บุคคลที่หนึ่ง (ฉัน/ผม)</option>
                <option value="third">บุคคลที่สาม</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] sc-text-muted mb-1">อ่านแชทย้อนหลัง (แยกเลน)</label>
              <select
                value={cfg.scanDepth}
                onChange={(e) => onUpdateConfig({ scanDepth: Number(e.target.value) })}
                className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {REPLY_SCAN_DEPTHS.map((n) => (
                  <option key={n} value={n}>{n} ข้อความล่าสุด</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-[11px] sc-text-muted mb-1">สไตล์ตัวเลือก (คั่นด้วยจุลภาค, ไม่บังคับ)</label>
            <input
              type="text"
              value={cfg.customStyles}
              onChange={(e) => onUpdateConfig({ customStyles: e.target.value })}
              placeholder="เช่น สดใส, ใจเย็น, หยอกกลับ (เว้นว่างเพื่อใช้เจตนาอัตโนมัติ)"
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
          </div>
        </div>
      )}

      {subTab === 'compose' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <input
            type="text"
            value={quickGuide}
            onChange={(e) => setQuickGuide(e.target.value)}
            placeholder="ไกด์สั้นๆ (ไม่บังคับ) เช่น แกล้งนิ่งแล้วหยิบซองเอกสารมาเปิดอ่าน..."
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          />
          <button
            type="button"
            onClick={handleGenerateDemo}
            className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            สร้าง {cfg.count} ตัวเลือก (~{cfg.tokens}t · สแกน {cfg.scanDepth} แชท)
          </button>

          {options.length === 0 ? (
            <p className="text-xs sc-text-muted leading-relaxed">
              ปรับจำนวนตัวเลือก ความยาว สไตล์ และจำนวนข้อความที่สแกนได้ในแท็บ "ตั้งค่า" โดยยังคงนิสัย Persona + ข้อความล่าสุดเต็ม 100%
            </p>
          ) : (
            <div className="space-y-2.5">
              {options.map((opt) => (
                <div key={opt.id} className="p-3 rounded-xl border sc-hairline space-y-2" style={{ background: 'var(--sc-input-bg)' }}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold sc-accent-text">{opt.intent}</span>
                    <span className="text-[11px] sc-text-muted">{opt.label}</span>
                  </div>
                  <p className="text-xs leading-relaxed whitespace-pre-wrap">{opt.text}</p>
                  <div className="flex justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onInsertReply(opt.text, false)}
                      className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      <CopyCheck className="w-3.5 h-3.5" />
                      ใส่ช่องพิมพ์
                    </button>
                    <button
                      type="button"
                      onClick={() => onInsertReply(opt.text, true)}
                      className="sc-accent-bg px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      ส่งทันที
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════ 2. DIRECTOR v2.1 PREVIEW ══════════════════════════ */
export function DirectorPreviewPane({
  enabled,
  config,
  onToggle,
  onUpdateConfig,
  memories,
  onAddMemory,
  onInsertToChat,
  onInjectorChanged,
  showToast,
}: {
  enabled: boolean;
  config: any;
  onToggle: (v: boolean) => void;
  onUpdateConfig: (patch: any) => void;
  memories: DemoAnchor[];
  onAddMemory: (a: DemoAnchor) => void;
  onInsertToChat: (text: string) => void;
  onInjectorChanged: () => void;
  showToast: (m: string) => void;
}) {
  const cfg = {
    mode: 'inject',
    pov: 'user',
    timeskip: true,
    scanDepth: 15,
    count: 4,
    maxTokens: 4096,
    length: 'medium',
    lengthCustom: '',
    customText: '',
    includeTimelineHooks: true,
    pacing: 'rising',
    selectedHookIds: [] as string[],
    ...(config || {}),
  };

  const [subTab, setSubTab] = useState<'direct' | 'config' | 'queue'>('direct');
  const [result, setResult] = useState<{ situation: string; flatCuts: any[]; pacing?: string } | null>(null);
  const [prevResult, setPrevResult] = useState<{ situation: string; flatCuts: any[]; pacing?: string } | null>(null);
  const [beats, setBeats] = useState<Array<{ id: string; title: string; directive: string; turnsRemaining: number; status: string }>>([
    {
      id: 'beat_demo_1',
      title: 'สายเรียกเข้าจากคุณรินดา',
      directive: 'โทรศัพท์ของคิรินดังขึ้นกลางโต๊ะอาหาร เป็นคุณรินดาโทรมาแจ้งเรื่องคู่แข่งนายทุนที่ขอซื้อตึกตัดหน้า',
      turnsRemaining: 2,
      status: 'queued',
    },
  ]);
  const [beatTitle, setBeatTitle] = useState('');
  const [beatDir, setBeatDir] = useState('');
  const [beatTurns, setBeatTurns] = useState(2);

  const openAnchors = memories.filter((m) => m.status !== 'resolved');
  const openAnchorsCount = openAnchors.length;
  const selectedHookIds: string[] = Array.isArray(cfg.selectedHookIds) ? cfg.selectedHookIds : [];
  const activePacing = getPacingStage(cfg.pacing);
  const pacingHint = recommendNextPacing(cfg.pacing, result ? [result] : []);

  const effectiveTokens = computeDirectorMaxTokens({
    count: cfg.count,
    length: cfg.length,
    timeskip: cfg.timeskip,
    userMaxTokens: cfg.maxTokens,
  });

  const promptInfo = useMemo(
    () =>
      buildDirectorPrompt({
        chatMessages: DEMO_RP_CHAT,
        chatState: {
          storyClock: { date: 'พฤหัสบดี 14 พ.ย.', time: '20:40 น.', location: 'ร้านกาแฟย่านอารีย์' },
          timeline: { anchors: memories },
          world: { liveScene: { location: 'ร้านกาแฟย่านอารีย์', weather: 'ฝนตกพรำๆ' } },
        },
        mode: cfg.mode,
        pov: cfg.pov,
        timeskip: cfg.timeskip,
        scanDepth: cfg.scanDepth,
        count: cfg.count,
        length: cfg.length,
        lengthCustom: cfg.lengthCustom,
        customNote: cfg.customText,
        includeTimelineHooks: cfg.includeTimelineHooks,
        pacing: cfg.pacing,
        selectedHookIds,
        userName: 'มีน',
        charName: 'คิริน',
      }),
    [memories, cfg, selectedHookIds]
  );

  const handleGenerate = () => {
    if (result) setPrevResult(result);
    const targetedAnchor = openAnchors.find((m) => selectedHookIds.includes(m.id));
    const firstPromise = targetedAnchor || memories.find((m) => m.type === 'promise' || m.type === 'plan');
    const noteSuffix = cfg.customText.trim() ? ` (${cfg.customText.trim()})` : '';
    const povTag = DIRECTOR_POVS[cfg.pov as keyof typeof DIRECTOR_POVS]?.label || 'เน้นฝั่ง {{user}}';
    const pacingTag = activePacing.short;

    const pool = [
      {
        category: 'เหตุการณ์แทรกทันที',
        label: 'สายด่วนจากทนายเจ้าของตึก',
        when: 'ต่อเนื่องทันที · 20:45 น.',
        where: 'ร้านกาแฟย่านอารีย์',
        skipType: 'immediate',
        isTimeSkip: false,
        directive: `[${povTag}] กระดิ่งหน้าประตูร้านดังพร้อมเสียงเรียกเข้าบนมือถือคิริน คุณรินดาแจ้งว่านายทุนอีกเจ้าขอเลื่อนกำหนดวางมัดจำเป็นเที่ยงวันพรุ่งนี้ ทำให้ทั้งคู่ต้องตัดสินใจคืนนี้ทันที${noteSuffix}`,
        timeskipNarration: '',
      },
      {
        category: 'ตัดฉากข้ามเวลา (สั้น)',
        label: 'เช้าวันศุกร์ หน้าสำนักงานคุณรินดา',
        when: 'ศุกร์ 15 พ.ย. · 09:30 น.',
        where: 'สำนักงานทนายความของคุณรินดา',
        skipType: 'short',
        isTimeSkip: true,
        directive: `[${povTag}] ตัดฉากมายังเช้าวันรุ่งขึ้นหน้าสำนักงานทนาย ทั้งคู่หอบแฟ้มสัญญามาถึงแต่กลับพบรถซีดานสีดำของนายทุนคู่แข่งจอดขวางหน้าประตูอยู่ก่อนแล้ว${noteSuffix}`,
        timeskipNarration: cfg.timeskip
          ? 'ตลอดคืนที่ผ่านมาไม่มีใครได้นอนเต็มตา เสียงฝนซาลงเมื่อฟ้าสาง เหลือเพียงกลิ่นกาแฟคั่วเข้มกับกระดาษคำนวณงบที่เรียงรายเต็มโต๊ะทำงาน ก่อนทั้งสองจะหยิบแฟ้มสัญญาออกเดินทางฝ่าหมอกจางยามเช้า'
          : '',
      },
      {
        category: 'ต่อยอดปมค้าง Timeline',
        label: 'ความจริงเบื้องหลังนายทุนคู่แข่ง',
        when: '21:00 น.',
        where: 'โต๊ะริมหน้าต่าง ร้านกาแฟ',
        skipType: 'immediate',
        isTimeSkip: false,
        directive: `[${povTag}] หยิบปม "${firstPromise?.text.slice(0, 50) || 'สัญญาคาเฟ่'}" มาขยาย — เมื่อเปิดซองเอกสารกลับพบรายชื่อบริษัทคู่แข่งที่ใช้นามสกุลเดียวกับคนรู้จักเก่าของคิริน${noteSuffix}`,
        timeskipNarration: '',
      },
      {
        category: 'ตัดฉากข้ามเวลา (ยาว)',
        label: 'หนึ่งสัปดาห์ถัดมา คืนแรกที่ได้กุญแจตึก',
        when: 'พฤหัสบดี 21 พ.ย. · 19:15 น.',
        where: 'ตึกแถวเก่า ย่านอารีย์',
        skipType: 'long',
        isTimeSkip: true,
        directive: `[${povTag}] ตัดฉากมายังโถงโล่งของตึกแถวที่เพิ่งเซ็นสัญญาเสร็จ มีเพียงโคมไฟตั้งพื้นและกล่องอาหารมื้อดึก เป็นจังหวะพักหายใจครั้งแรกหลังศึกเจรจา${noteSuffix}`,
        timeskipNarration: cfg.timeskip
          ? 'เจ็ดวันเต็มของการวิ่งวุ่นเอกสาร ธนาคาร และการเจรจาแบบหืดขึ้นคอผ่านพ้นไปอย่างรวดเร็ว แม้ขอบตาจะคล้ำจากความเหนื่อยล้า แต่รอยยิ้มตอนรับพวงกุญแจตึกแถวเก่ากลับทำให้ความตึงเครียดทั้งหมดคลายลงอย่างประหลาด'
          : '',
      },
      {
        category: 'เหตุไม่คาดฝัน',
        label: 'ไฟดับทั้งซอยกลางสายฝน',
        when: '20:50 น.',
        where: 'ร้านกาแฟย่านอารีย์',
        skipType: 'immediate',
        isTimeSkip: false,
        directive: `[${povTag}] เสียงหม้อแปลงระเบิดดังไกลๆ ก่อนไฟทั้งร้านจะดับวูบ เหลือเพียงแสงไฟหน้ารถที่สาดผ่านม่านฝน บังคับให้ทั้งคู่ขยับเข้าใกล้กันมากขึ้นเพื่ออ่านเอกสารใต้แสงไฟฉายมือถือ${noteSuffix}`,
        timeskipNarration: '',
      },
      {
        category: 'เปลี่ยนสถานที่',
        label: 'ขับรถไปดูตึกแถวกลางดึก',
        when: '22:10 น.',
        where: 'หน้าตึกแถวเก่าที่กำลังจะเช่า',
        skipType: 'short',
        isTimeSkip: true,
        directive: `[${povTag}] ทั้งคู่ตัดสินใจขับรถฝ่าฝนมาดูสภาพตึกแถวกลางดึกเป็นครั้งสุดท้ายก่อนวางมัดจำ และพบว่ามีใครบางคนเปิดไฟชั้นสองอยู่ข้างใน${noteSuffix}`,
        timeskipNarration: cfg.timeskip
          ? 'หลังแยกย้ายเก็บเอกสารจากร้านกาแฟ คิรินเสนอให้ขับรถวนไปดูสถานที่จริงให้แน่ใจสักครั้ง ถนนยามดึกเงียบสงัดจนได้ยินเพียงเสียงที่ปัดน้ำฝนทำงานเป็นจังหวะ'
          : '',
      },
    ];

    setResult({
      pacing: cfg.pacing,
      situation: `มีนและคิรินกำลังเผชิญเส้นตายเซ็นสัญญาเช่าตึกแถวคาเฟ่ (จังหวะ ${pacingTag} · สแกน ${cfg.scanDepth} แชท · ปมเลือก ${selectedHookIds.length} · ${povTag})`,
      flatCuts: pool.slice(0, Number(cfg.count) || 4),
    });
    playSfx('success');
    showToast(`สร้าง ${cfg.count} ตัวเลือก Director v3 (จังหวะ: ${pacingTag} · Auto Cap: ${effectiveTokens}t)`);
  };

  const handleApplyOption = async (opt: any) => {
    await applyDirectorDirective({ chatId: DEMO_CHAT_ID, option: opt, enabled: true, includeTimeskip: cfg.timeskip });
    if (opt.isTimeSkip) {
      onAddMemory({
        id: `skip_${Date.now()}`,
        type: 'milestone',
        text: `[Time Skip → ${opt.when}] ${opt.label}: ${opt.directive.slice(0, 90)}`,
        importance: 2,
        status: 'open',
        storyDate: opt.when,
        tags: tokenizeThaiAware(opt.label).slice(0, 4),
        pinned: false,
        source: 'anchor',
      });
    }
    onInjectorChanged();
    showToast(opt.isTimeSkip ? `ฉีดคำสั่ง + อัปเดตปฏิทินกลาง (${opt.when}) แล้ว` : `ฉีดคำสั่งกำกับฉากเข้า Inspector แล้ว`);
  };

  const handleAddBeat = async () => {
    if (!beatTitle.trim() || !beatDir.trim()) return;
    const saved = await addBeatToQueue(DEMO_CHAT_ID, { title: beatTitle.trim(), directive: beatDir.trim(), delayTurns: beatTurns });
    setBeats((prev) => [...prev, saved]);
    setBeatTitle('');
    setBeatDir('');
    showToast(`เพิ่มคิว "${saved.title}" (อีก ${saved.turnsRemaining} เทิร์น)`);
  };

  const handleDeleteBeat = async (id: string) => {
    await removeBeatFromQueue(DEMO_CHAT_ID, id);
    setBeats((prev) => prev.filter((b) => b.id !== id));
  };

  const handleSimulateTurn = async () => {
    const st = await storage.loadChatState(DEMO_CHAT_ID);
    st.directorBeats = beats.map((b) => ({ ...b }));
    await storage.saveChatState(DEMO_CHAT_ID, st);
    const res = await tickBeatQueue(DEMO_CHAT_ID, true);
    setBeats(res.remaining);
    onInjectorChanged();
    if (res.fired.length > 0) {
      showToast(`คิวทำงานแล้ว! ฉีด "${res.fired.map((b: any) => b.title).join(', ')}" เข้าเทิร์นนี้`);
    } else {
      showToast('นับถอยหลังคิวเหตุการณ์ลดลง 1 เทิร์น');
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">Director v3 (ผู้กำกับฉาก · Pacing &amp; Hooks)</div>
          <div className="text-[11px] sc-text-muted">
            จังหวะ <strong style={{ color: activePacing.color }}>{activePacing.short}</strong> · สแกน{' '}
            <strong className="font-mono-tabular">{cfg.scanDepth}</strong> แชท · ปมเลือก{' '}
            <strong className="font-mono-tabular">{selectedHookIds.length}/{openAnchorsCount}</strong>
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="Director v3" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'direct', label: 'กำกับฉาก' },
          { id: 'config', label: 'สแกน & POV' },
          { id: 'queue', label: `คิว (${beats.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'config' && (
        <div className="space-y-3">
          <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
            <div className="text-xs font-bold">บริบทและตัวเลือกการสร้าง (Separate Lane)</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] sc-text-muted mb-1">จำนวนข้อความที่อ่านย้อนหลัง</label>
                <select
                  value={cfg.scanDepth}
                  onChange={(e) => onUpdateConfig({ scanDepth: Number(e.target.value) })}
                  className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                >
                  {DIRECTOR_SCAN_DEPTHS.map((n) => (
                    <option key={n} value={n}>{n} ข้อความล่าสุด</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] sc-text-muted mb-1">จำนวนตัวเลือกที่สร้าง</label>
                <select
                  value={cfg.count}
                  onChange={(e) => onUpdateConfig({ count: Number(e.target.value) })}
                  className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                >
                  {DIRECTOR_COUNT_OPTIONS.map((n) => (
                    <option key={n} value={n}>{n} ตัวเลือก</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] sc-text-muted mb-1">ความยาวคำบรรยายต่อตัวเลือก</label>
                <select
                  value={cfg.length}
                  onChange={(e) => onUpdateConfig({ length: e.target.value })}
                  className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                >
                  {Object.values(DIRECTOR_LENGTHS).map((l: any) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] sc-text-muted mb-1">Max Tokens (Auto: {effectiveTokens})</label>
                <input
                  type="number"
                  min={512}
                  max={32768}
                  step={512}
                  value={cfg.maxTokens}
                  onChange={(e) =>
                    onUpdateConfig({ maxTokens: Math.max(512, Math.min(32768, Number(e.target.value) || 4096)) })
                  }
                  className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs font-mono-tabular"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                />
              </div>
            </div>
            {cfg.length === 'custom' && (
              <input
                type="text"
                value={cfg.lengthCustom}
                onChange={(e) => onUpdateConfig({ lengthCustom: e.target.value })}
                placeholder="ระบุความยาวที่ต้องการ เช่น ประมาณ 200 คำ, 4 ย่อหน้า..."
                className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
            )}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="min-w-0">
                <div className="text-xs font-semibold">ดึงปมค้าง Timeline + สถานะฉาก World</div>
                <div className="text-[11px] sc-text-muted">ช่วยไม่ให้ Director คิดเหตุการณ์ขัดกับปมเรื่องเดิม</div>
              </div>
              <SwitchBtn
                checked={cfg.includeTimelineHooks !== false}
                onChange={(v) => onUpdateConfig({ includeTimelineHooks: v })}
                label="Timeline Hooks"
              />
            </div>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="text-xs font-bold">มุมมองการบรรยาย (POV)</div>
            <div className="grid grid-cols-3 gap-1.5">
              {Object.values(DIRECTOR_POVS).map((p: any) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdateConfig({ pov: p.id })}
                  className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold cursor-pointer text-center ${
                    cfg.pov === p.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted sc-hairline'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] sc-text-muted">{(DIRECTOR_POVS as any)[cfg.pov]?.hint}</p>
          </div>
        </div>
      )}

      {subTab === 'queue' && (
        <div className="space-y-3">
          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="text-xs font-bold">วางคิวเหตุการณ์ล่วงหน้า (Beat Queue)</div>
            <input
              type="text"
              value={beatTitle}
              onChange={(e) => setBeatTitle(e.target.value)}
              placeholder="ชื่อเหตุการณ์ เช่น จดหมายลึกลับถูกส่งมาที่หน้าร้าน"
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <textarea
              rows={2}
              value={beatDir}
              onChange={(e) => setBeatDir(e.target.value)}
              placeholder="รายละเอียดเหตุการณ์ที่จะให้แทรกเข้ามาอัตโนมัติ..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={20}
                value={beatTurns}
                onChange={(e) => setBeatTurns(Number(e.target.value) || 1)}
                className="w-20 rounded-xl border sc-hairline px-2.5 py-1.5 text-xs font-mono-tabular"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
              <span className="text-xs sc-text-muted">เทิร์นข้างหน้า</span>
              <button type="button" onClick={handleAddBeat} className="ml-auto sc-accent-bg px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer">
                + เพิ่มเข้าคิว
              </button>
            </div>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">คิวที่กำลังรอทำงาน ({beats.length})</span>
              {beats.length > 0 && (
                <button
                  type="button"
                  onClick={handleSimulateTurn}
                  className="px-2.5 py-1 rounded-lg border sc-hairline text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  <FastForward className="w-3 h-3" />
                  จำลองผ่าน 1 เทิร์น
                </button>
              )}
            </div>
            {beats.length === 0 ? (
              <p className="text-xs sc-text-muted">ยังไม่มีคิวที่รออยู่</p>
            ) : (
              <div className="divide-y sc-hairline">
                {beats.map((b) => (
                  <div key={b.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold flex items-center gap-2">
                        <span>{b.title}</span>
                        <span className="font-mono-tabular text-[11px] sc-accent-text inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" /> อีก {b.turnsRemaining} เทิร์น
                        </span>
                      </div>
                      <p className="text-[11.5px] sc-text-muted mt-0.5 leading-relaxed">{b.directive}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteBeat(b.id)}
                      aria-label="ลบคิว"
                      className="p-1.5 rounded-lg sc-text-muted hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'direct' && (
        <div className="space-y-3">
          {/* 5-Stage Story Pacing / Tension Meter */}
          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold">จังหวะเรื่อง (Story Pacing / Tension Meter)</span>
              <span className="font-mono-tabular text-[11px] font-bold" style={{ color: activePacing.color }}>
                {activePacing.label}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 items-end">
              {DIRECTOR_PACING_STAGES.map((p: any) => {
                const isAct = cfg.pacing === p.id;
                const barH: Record<string, number> = { calm: 10, rising: 18, tense: 26, climax: 34, cooldown: 16 };
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      playSfx('toggle');
                      onUpdateConfig({ pacing: p.id });
                    }}
                    className="rounded-xl border px-1.5 py-2 flex flex-col items-center gap-1.5 cursor-pointer transition-all"
                    style={{
                      background: isAct ? 'var(--sc-surface-alt)' : 'var(--sc-input-bg)',
                      borderColor: isAct ? p.color : 'var(--sc-border)',
                    }}
                  >
                    <span
                      className="w-full rounded-md transition-opacity"
                      style={{
                        height: barH[p.id] || 16,
                        background: p.color,
                        opacity: isAct ? 0.95 : 0.3,
                      }}
                    />
                    <span
                      className="text-[10.5px] font-bold leading-none"
                      style={{ color: isAct ? p.color : 'var(--sc-text-muted)' }}
                    >
                      {p.short}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] sc-text-muted leading-relaxed">{activePacing.guide}</p>
            <div
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border sc-hairline text-[11px]"
              style={{ background: 'var(--sc-input-bg)' }}
            >
              <span className="sc-text-muted leading-snug">
                แนะนำรอบนี้:{' '}
                <strong style={{ color: 'var(--sc-text)' }}>{getPacingStage(pacingHint.nextId).short}</strong> — {pacingHint.reason}
              </span>
              {pacingHint.nextId !== cfg.pacing && (
                <button
                  type="button"
                  onClick={() => {
                    playSfx('toggle');
                    onUpdateConfig({ pacing: pacingHint.nextId });
                  }}
                  className="px-2 py-1 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer shrink-0"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  ใช้ระดับนี้
                </button>
              )}
            </div>
          </div>

          {/* Targeted Hook Picker */}
          {openAnchors.length > 0 && (
            <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">เลือกปมเฉพาะที่อยากขยี้ (Targeted Hook Picker)</span>
                {selectedHookIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ selectedHookIds: [] })}
                    className="px-2 py-0.5 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                    style={{ background: 'var(--sc-surface-alt)' }}
                  >
                    ล้าง ({selectedHookIds.length})
                  </button>
                ) : (
                  <span className="text-[11px] sc-text-muted">แตะเลือกได้หลายปม</span>
                )}
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                {openAnchors.map((anc) => {
                  const picked = selectedHookIds.includes(anc.id);
                  return (
                    <button
                      key={anc.id}
                      type="button"
                      onClick={() => {
                        playSfx('toggle');
                        const next = picked
                          ? selectedHookIds.filter((id) => id !== anc.id)
                          : [...selectedHookIds, anc.id];
                        onUpdateConfig({ selectedHookIds: next });
                      }}
                      className="w-full text-left px-2.5 py-2 rounded-xl border flex items-start gap-2 cursor-pointer transition-colors"
                      style={{
                        background: picked ? 'var(--sc-surface-alt)' : 'var(--sc-input-bg)',
                        borderColor: picked ? 'var(--sc-accent)' : 'var(--sc-border)',
                      }}
                    >
                      <span className="text-xs shrink-0" style={{ color: picked ? 'var(--sc-accent)' : 'var(--sc-text-muted)' }}>
                        {picked ? '★' : '○'}
                      </span>
                      <span className="text-[11.5px] leading-snug">
                        <strong className="sc-accent-text">[{anc.type}]</strong> {anc.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
            <div className="grid grid-cols-2 gap-1.5">
              {Object.values(DIRECTOR_MODES).map((m: any) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateConfig({ mode: m.id })}
                  className={`py-2 px-2.5 rounded-xl border text-left text-xs font-semibold cursor-pointer ${
                    cfg.mode === m.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted sc-hairline'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] sc-text-muted">{(DIRECTOR_MODES as any)[cfg.mode]?.desc}</p>

            <textarea
              rows={2}
              value={cfg.customText}
              onChange={(e) => onUpdateConfig({ customText: e.target.value })}
              placeholder={
                cfg.mode === 'custom'
                  ? 'ระบุคำสั่งกำกับฉากเอง เช่น ตัดฉากไปเช้าวันถัดไป หรือ ให้เพื่อนเก่ามาเคาะประตู...'
                  : 'คำสั่งเสริมถึงผู้กำกับ (ไม่บังคับ)...'
              }
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />

            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold">บรรยายสรุป Time Skip (แบบนิยาย)</div>
                <div className="text-[11px] sc-text-muted">สร้าง timeskip_narration เล่าเรื่องราวช่วงที่ข้ามไป</div>
              </div>
              <SwitchBtn checked={cfg.timeskip !== false} onChange={(v) => onUpdateConfig({ timeskip: v })} label="Time Skip Narration" />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleGenerate}
                className="flex-1 sc-accent-bg py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
                วิเคราะห์และสร้าง {cfg.count} ตัวเลือก ({activePacing.short})
              </button>
            {prevResult && (
              <button
                type="button"
                onClick={() => {
                  setResult(prevResult);
                  showToast('เรียกดูผลลัพธ์ครั้งก่อนแล้ว');
                }}
                className="px-3 py-2 rounded-xl border sc-hairline text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                style={{ background: 'var(--sc-surface-alt)' }}
              >
                <History className="w-3.5 h-3.5" />
                ครั้งก่อน
              </button>
            )}
          </div>

          {result ? (
            <div className="space-y-2.5">
              <div className="text-[11.5px] sc-text-muted">
                <strong style={{ color: 'var(--sc-text)' }}>สถานการณ์:</strong> {result.situation}
              </div>
              {result.flatCuts.map((opt, idx) => (
                <div key={idx} className="p-3 rounded-xl border sc-hairline space-y-2" style={{ background: 'var(--sc-input-bg)' }}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold">{opt.label}</span>
                    <span className="font-mono-tabular text-[10.5px] sc-accent-text">
                      {opt.category} · {opt.skipType}
                    </span>
                  </div>
                  <div className="text-[11px] sc-text-muted">
                    {opt.when} · {opt.where}
                  </div>
                  <p className="text-xs leading-relaxed">{opt.directive}</p>
                  {opt.timeskipNarration && (
                    <div className="p-2.5 rounded-lg border sc-hairline text-[11.5px] sc-text-muted" style={{ background: 'var(--sc-card)' }}>
                      <strong style={{ color: 'var(--sc-text)' }}>Time Skip Narration: </strong>
                      {opt.timeskipNarration}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        onInsertToChat(formatDirectorCutText(opt, { includeTimeskip: cfg.timeskip }));
                        showToast(`ใส่ "${opt.label}" ในช่องพิมพ์ #send_textarea แล้ว`);
                      }}
                      className="py-2 px-2 rounded-lg border sc-hairline text-[11px] font-semibold cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      ใส่ในช่องส่ง
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyOption(opt)}
                      className="sc-accent-bg py-2 px-2 rounded-lg text-[11px] font-semibold cursor-pointer"
                    >
                      {opt.isTimeSkip ? 'ฉีดคำสั่ง + อัปเดตปฏิทิน' : 'ฉีดคำสั่งกำกับฉาก'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[11px] sc-text-muted">
              พร้อมสแกน <span className="font-mono-tabular">{cfg.scanDepth}</span> ข้อความล่าสุด ({promptInfo.userPrompt.length} ตัวอักษร) · ปรับ POV/ความยาว/Max Tokens ในแท็บ "สแกน &amp; POV"
            </div>
          )}
        </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════ 3. ENHANCE v2.1 PREVIEW ══════════════════════════ */
export function EnhancePreviewPane({
  enabled,
  enhanceConfig,
  onToggle,
  onChangeEnhance,
  showToast,
}: {
  enabled: boolean;
  enhanceConfig: any;
  onToggle: (v: boolean) => void;
  onChangeEnhance: (next: any) => void;
  showToast: (m: string) => void;
}) {
  const cfg = { ...createDefaultEnhanceConfig(), ...(enhanceConfig || {}) };
  const [subTab, setSubTab] = useState<'compose' | 'presets' | 'preview'>('compose');
  const built = useMemo(() => buildEnhanceDirective(cfg), [cfg]);
  const presetMods = Array.isArray(cfg.presetModules) ? cfg.presetModules : [];
  const activePresetMods = presetMods.filter((m: any) => m.enabled).length;

  const updateCfg = (patch: any) => {
    const next = { ...cfg, ...patch };
    onChangeEnhance(next);
    syncEnhanceInjection({ enabled, enhanceConfig: next });
  };

  const toggleFocus = (id: string) => {
    const set = new Set<string>(cfg.focusTargets || []);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    updateCfg({ focusTargets: [...set] });
  };

  const handleUploadPreset = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = parseSillyTavernPresetJson(JSON.parse(await file.text()));
      updateCfg({ presetName: parsed.name, presetModules: parsed.modules });
      showToast(`โหลด "${parsed.name}" สำเร็จ (${parsed.totalCount} โมดูล)`);
    } catch {
      showToast('ไฟล์ Preset JSON ไม่ถูกต้อง');
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">Enhance v2.1 (Presets · Focus · Preset JSON)</div>
          <div className="text-[11px] sc-text-muted">
            {enabled
              ? `กำลังฉีด (${built.tokens}t) · ${built.usedCoT ? '<think>' : 'CoT Guard ON'}${cfg.autoClear ? ' · ล้างอัตโนมัติ 1 เทิร์น' : ''}`
              : 'ปิดการทำงาน (0 tokens)'}
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="Enhance v2.1" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'compose', label: 'โทนฉาก & Focus' },
          { id: 'presets', label: `Preset JSON (${activePresetMods})` },
          { id: 'preview', label: `พรีวิว (${built.tokens}t)` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'presets' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <div className="text-xs font-bold">อัปโหลดไฟล์ SillyTavern Preset (.json)</div>
          <p className="text-[11.5px] sc-text-muted">
            อ่าน Prompt Modules จากไฟล์ Preset แล้วเลือกเปิด-ปิดรายโมดูลเพื่อฉีดเข้า ST (เห็น Token จริงใน Inspector)
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const parsed = parseSillyTavernPresetJson(SAMPLE_ST_PRESET);
                updateCfg({ presetName: parsed.name, presetModules: parsed.modules });
                showToast(`โหลดไฟล์ตัวอย่าง "${parsed.name}" แล้ว`);
              }}
              className="px-3 py-2 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
              style={{ background: 'var(--sc-surface-alt)' }}
            >
              ลอง Preset ตัวอย่าง
            </button>
            <label className="sc-accent-bg px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              เลือกไฟล์ .json
              <input type="file" accept=".json" onChange={handleUploadPreset} className="hidden" />
            </label>
          </div>
          {presetMods.length > 0 && (
            <div className="divide-y sc-hairline pt-1">
              {presetMods.map((m: any, idx: number) => (
                <div key={m.identifier} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">
                      {m.name} <span className="font-mono-tabular text-[10.5px] sc-text-muted">({m.tokens}t)</span>
                    </div>
                    <div className="text-[11px] sc-text-muted truncate">{m.content}</div>
                  </div>
                  <SwitchBtn
                    checked={Boolean(m.enabled)}
                    onChange={(v) => {
                      const nextMods = presetMods.map((item: any, i: number) => (i === idx ? { ...item, enabled: v } : item));
                      updateCfg({ presetModules: nextMods });
                    }}
                    label={m.name}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'preview' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
          <div className="flex items-center justify-between text-xs font-bold">
            <span>ข้อความ Enhance ที่ฉีดเข้า ST จริง</span>
            <span className="font-mono-tabular sc-accent-text">{built.tokens} tokens</span>
          </div>
          <pre
            className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed"
            style={{ background: 'var(--sc-input-bg)' }}
          >
            {built.text || '(ยังไม่ได้เลือกโทนฉากหรือ Focus Targets)'}
          </pre>
        </div>
      )}

      {subTab === 'compose' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <div>
            <label className="block text-xs font-bold mb-1.5">1. โทนฉาก 1-Click (Scene Mode Preset)</label>
            <select
              value={cfg.presetId}
              onChange={(e) => updateCfg({ presetId: e.target.value })}
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              {SCENE_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} — {p.summary}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="text-xs font-bold mb-1.5">2. Focus Targets (เลือกผสมได้หลายข้อเหมือนต้นฉบับ)</div>
            <div className="grid grid-cols-2 gap-1.5">
              {ENHANCE_FOCUS_TARGETS.map((t) => {
                const active = (cfg.focusTargets || []).includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleFocus(t.id)}
                    className="p-2 rounded-xl border text-left text-[11px] font-semibold cursor-pointer transition-colors"
                    style={{
                      background: active ? 'var(--sc-surface-alt)' : 'var(--sc-input-bg)',
                      borderColor: active ? 'var(--sc-accent)' : 'var(--sc-border)',
                      color: active ? 'var(--sc-text)' : 'var(--sc-text-muted)',
                    }}
                  >
                    {active ? '✓ ' : '+ '}
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="min-w-0">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 sc-accent-text" />
                โมเดลหลักรองรับ &lt;think&gt; (CoT)
              </div>
              <div className="text-[11px] sc-text-muted">ปิดไว้เมื่อใช้โมเดลทั่วไป กันแท็ก &lt;think_guide&gt; หลุดหน้าแชท</div>
            </div>
            <SwitchBtn checked={Boolean(cfg.supportsCoT)} onChange={(v) => updateCfg({ supportsCoT: v })} label="CoT" />
          </div>

          {cfg.supportsCoT && (
            <select
              value={cfg.thinkDepth}
              onChange={(e) => updateCfg({ thinkDepth: e.target.value })}
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              {Object.values(THINK_DEPTHS).map((d: any) => (
                <option key={d.id} value={d.id}>
                  {d.label} — {d.instruction}
                </option>
              ))}
            </select>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-semibold">Auto-Clear หลัง 1 เทิร์น</div>
              <div className="text-[11px] sc-text-muted">ฉีดเฉพาะเทิร์นถัดไปแล้วล้างอัตโนมัติเมื่อ AI ตอบเสร็จ</div>
            </div>
            <SwitchBtn checked={Boolean(cfg.autoClear)} onChange={(v) => updateCfg({ autoClear: v })} label="Auto Clear" />
          </div>

          <textarea
            rows={2}
            value={cfg.customNote || ''}
            onChange={(e) => updateCfg({ customNote: e.target.value })}
            placeholder="Custom Directive เพิ่มเติมเฉพาะฉากนี้..."
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          />
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════ 4. NPC FORGE v2.1 PREVIEW ══════════════════════════ */
export function NpcForgePreviewPane({
  enabled,
  config,
  onToggle,
  onUpdateConfig,
  memories,
  onAddMemory,
  onInsertToChat,
  showToast,
}: {
  enabled: boolean;
  config: any;
  onToggle: (v: boolean) => void;
  onUpdateConfig: (patch: any) => void;
  memories: DemoAnchor[];
  onAddMemory: (a: DemoAnchor) => void;
  onInsertToChat: (text: string) => void;
  showToast: (m: string) => void;
}) {
  const cfg = {
    count: 2,
    scanDepth: 12,
    spawnStyle: 'ai',
    spawnText: '',
    loreTarget: '',
    ...(config || {}),
  };

  const [subTab, setSubTab] = useState<'forge' | 'config' | 'promote'>('forge');
  const [keyword, setKeyword] = useState('');
  const [note, setNote] = useState('');
  const [publishedIds, setPublishedIds] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<any[]>([]);

  const timelineNpcs = useMemo(() => memories.filter((m) => m.type === 'npc'), [memories]);
  const existingNames = useMemo(
    () => collectExistingNpcNames({ relations: { npcs: { คิริน: {}, รินดา: {} } }, timeline: { anchors: memories } }),
    [memories]
  );

  const handleForge = () => {
    const kw = keyword.trim() || 'บาริสต้าฝึกหัดร้านกาแฟ';
    const customIntro = cfg.spawnStyle === 'custom' && cfg.spawnText.trim() ? cfg.spawnText.trim() : '';
    const pool = [
      {
        name: 'พีท (พีรวิชญ์)',
        role: `${kw} · อายุ 22 ปี`,
        appearance: 'หนุ่มตัวสูงใส่ผ้ากันเปื้อนยีนส์ ผมหยักศกยุ่งนิดๆ กับรอยยิ้มซื่อๆ',
        personality: 'กระตือรือร้น ช่างสังเกตลูกค้าประจำ จำสูตรเครื่องดื่มของทุกคนได้แม่นยำ',
        speechStyle: 'พูดเร็วเวลาตื่นเต้น มักลงท้ายด้วย "ครับพี่!"',
        secret: 'เคยได้ยินนายทุนคู่แข่งมาคุยลับๆ ที่โต๊ะมุมร้านเมื่อวันอังคาร',
        spawnIntro: customIntro || 'พีทเดินถือถาดเสิร์ฟน้ำเปล่าเข้ามาที่โต๊ะพลางชะงักเมื่อเห็นซองเอกสารสีน้ำตาลที่คุ้นตา',
        initialMood: 'เป็นมิตร',
        tags: ['พีท', kw.split(' ')[0] || 'NPC', 'คาเฟ่'],
      },
      {
        name: 'ณิชา (ณิชากร)',
        role: `ผู้เชี่ยวชาญด้าน${kw} · อายุ 31 ปี`,
        appearance: 'หญิงสาวผมบ๊อบสั้นเรียบเนี๊ยบ สวมเบลเซอร์สีเบจ พกสมุดโน้ตปกหนังสีเข้ม',
        personality: 'เฉียบคม ตรงไปตรงมา ซื่อสัตย์กับข้อตกลงที่ให้ไว้ทุกคำ',
        speechStyle: 'น้ำเสียงนุ่มแต่หนักแน่น ชอบสรุปประเด็นเป็นข้อๆ',
        secret: 'เคยทำงานให้ฝั่งคุณรินดามาก่อนและลาออกมาเพราะขัดแย้งเรื่องจรรยาบรรณ',
        spawnIntro: customIntro || 'ณิชาหุบร่มที่หน้าประตูร้าน กวาดสายตามองไปรอบๆ ก่อนเดินตรงมายังโต๊ะของทั้งคู่',
        initialMood: 'ระแวดระวัง',
        tags: ['ณิชา', kw.split(' ')[0] || 'NPC', 'ธุรกิจ'],
      },
      {
        name: 'อาร์ต (อธิป)',
        role: `ช่างรีโนเวท / ${kw} · อายุ 29 ปี`,
        appearance: 'ชายหนุ่มผิวแทน สวมแจ็กเก็ตยีนส์เก่า มีดินสอไม้เหน็บอยู่ข้างหู',
        personality: 'อารมณ์ดี พูดจาตรงไปตรงมา รู้จักเจ้าของตึกเก่าเกือบทั้งย่านอารีย์',
        speechStyle: 'กันเอง ฟังสบาย ชอบเล่าเรื่องเบื้องหลังย่านเก่า',
        secret: 'รู้ว่าใต้พื้นชั้นหนึ่งของตึกแถวมีห้องเก็บของลับที่เจ้าของเดิมไม่เคยบอกใคร',
        spawnIntro: customIntro || 'อาร์ตเคาะกระจกหน้าร้านทักทายก่อนผลักประตูเข้ามาพร้อมสะบัดน้ำฝนจากเสื้อ',
        initialMood: 'อารมณ์ดี',
        tags: ['อาร์ต', 'ตึกแถว', 'ย่านอารีย์'],
      },
    ];
    setCandidates(
      pool.slice(0, Math.min(pool.length, Number(cfg.count) || 2)).map((c, idx) => ({ id: `npc_${Date.now()}_${idx}`, ...c }))
    );
    showToast(`สร้าง NPC ${Math.min(pool.length, Number(cfg.count) || 2)} ตัว (สแกน ${cfg.scanDepth} แชท · กันซ้ำ ${existingNames.length} ชื่อ)`);
  };

  const handlePublish = async (npc: any) => {
    const res = await publishNpcToEcosystem({
      chatId: DEMO_CHAT_ID,
      npc,
      targets: { relations: true, world: true, timeline: true, lorebook: Boolean(cfg.loreTarget) },
      lorebookName: cfg.loreTarget,
    });
    onAddMemory({
      id: `anc_npc_${Date.now()}`,
      type: 'npc',
      text: `${npc.name} (${npc.role}) — ${npc.personality} · ความลับ: ${npc.secret}`,
      importance: 2,
      status: 'open',
      storyDate: 'NPC Forge',
      tags: [npc.name, ...npc.tags].slice(0, 5),
      pinned: false,
      source: 'anchor',
    });
    setPublishedIds((prev) => [...prev, npc.id]);
    showToast(`ส่ง "${npc.name}" เข้า ${res.publishedTo.join(' + ')} เรียบร้อย`);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">NPC Forge v2.1 (Publish + Spawn)</div>
          <div className="text-[11px] sc-text-muted">
            สแกน <strong className="font-mono-tabular">{cfg.scanDepth}</strong> แชท (แยกเลน) · กันซ้ำ {existingNames.length} ชื่อเดิม
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="NPC Forge v2.1" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'forge', label: 'สร้าง NPC' },
          { id: 'config', label: 'สแกน & เปิดตัว' },
          { id: 'promote', label: `Promote (${timelineNpcs.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'config' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <div className="text-xs font-bold">ตั้งค่าสแกนแชท การโผล่ตัว และ Lorebook (Separate Lane)</div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] sc-text-muted mb-1">จำนวน NPC</label>
              <select
                value={cfg.count}
                onChange={(e) => onUpdateConfig({ count: Number(e.target.value) })}
                className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {NPC_COUNT_OPTIONS.map((n) => (
                  <option key={n} value={n}>{n} ตัว</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] sc-text-muted mb-1">อ่านแชทย้อนหลัง (แยกเลน)</label>
              <select
                value={cfg.scanDepth}
                onChange={(e) => onUpdateConfig({ scanDepth: Number(e.target.value) })}
                className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {NPC_SCAN_DEPTHS.map((n) => (
                  <option key={n} value={n}>{n} ข้อความล่าสุด</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] sc-text-muted mb-1">วิธีโผล่มาในฉาก</label>
            <select
              value={cfg.spawnStyle}
              onChange={(e) => onUpdateConfig({ spawnStyle: e.target.value })}
              className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              <option value="ai">ให้ AI คิดฉากเปิดตัวให้เอง</option>
              <option value="custom">ระบุวิธีโผล่มาเอง</option>
            </select>
          </div>
          {cfg.spawnStyle === 'custom' && (
            <input
              type="text"
              value={cfg.spawnText}
              onChange={(e) => onUpdateConfig({ spawnText: e.target.value })}
              placeholder="เช่น เดินเข้ามาจากด้านหลังพร้อมถือร่มเปียกฝน..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
          )}
        </div>
      )}

      {subTab === 'promote' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
          <div className="text-xs font-bold">ตัวประกอบที่พบใน Timeline ({timelineNpcs.length})</div>
          {timelineNpcs.length === 0 ? (
            <p className="text-xs sc-text-muted">ยังไม่มีตัวละครเสริมประเภท npc ใน Timeline</p>
          ) : (
            <div className="divide-y sc-hairline">
              {timelineNpcs.map((anc) => (
                <div key={anc.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{anc.tags?.[0] || 'NPC'}</div>
                    <div className="text-[11px] sc-text-muted line-clamp-2">{anc.text}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setKeyword(anc.text.slice(0, 60));
                      setSubTab('forge');
                      showToast('ดึงเข้า NPC Forge พร้อมขยายประวัติแล้ว');
                    }}
                    className="sc-accent-bg px-2.5 py-1.5 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer"
                  >
                    ขยายประวัติ
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'forge' && (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="คีย์เวิร์ด (ไม่บังคับ) เช่น บาร์เทนเดอร์ร้านลับ, ทนายของเจ้าของตึก..."
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          />
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="รายละเอียดสถานการณ์ (แนะนำให้ระบุแนวโลก/ความสัมพันธ์ที่ต้องการ)..."
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          />
          <button
            type="button"
            onClick={handleForge}
            className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            สร้าง NPC {cfg.count} ตัว (สแกน {cfg.scanDepth} แชท)
          </button>

          {candidates.length > 0 && (
            <div className="space-y-2.5">
              {candidates.map((c) => {
                const isPublished = publishedIds.includes(c.id);
                return (
                  <div key={c.id} className="p-3 rounded-xl border sc-hairline space-y-1.5 text-xs" style={{ background: 'var(--sc-input-bg)' }}>
                    <div className="font-bold sc-accent-text">
                      {c.name} <span className="font-normal sc-text-muted">· {c.role}</span>
                    </div>
                    <div className="leading-relaxed"><strong>บุคลิก:</strong> {c.personality}</div>
                    <div className="leading-relaxed"><strong>คำพูด:</strong> {c.speechStyle}</div>
                    <div className="leading-relaxed"><strong>ความลับ:</strong> {c.secret}</div>
                    {c.spawnIntro && <div className="leading-relaxed"><strong>ฉากเปิดตัว:</strong> {c.spawnIntro}</div>}
                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onInsertToChat(`[NPC Entrance — ${c.name}]\n${c.spawnIntro}`);
                          showToast(`ส่งฉากเปิดตัว "${c.name}" เข้า #send_textarea แล้ว`);
                        }}
                        className="py-2 px-2 rounded-lg border sc-hairline text-[11px] font-semibold cursor-pointer"
                        style={{ background: 'var(--sc-surface-alt)' }}
                      >
                        ส่งฉากเปิดตัวเข้าแชท
                      </button>
                      <button
                        type="button"
                        disabled={isPublished}
                        onClick={() => handlePublish(c)}
                        className={`py-2 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60 ${
                          isPublished ? 'sc-surface-alt sc-text-muted' : 'sc-accent-bg'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isPublished ? 'Publish แล้ว' : 'Publish (1-Click)'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
