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
} from 'lucide-react';
import {
  REPLY_LENGTHS,
  extractReplyContext,
  buildReplyStudioPrompt,
} from '../../sillycore-extension/src/modules/replyStudio.js';
import {
  DIRECTOR_MODES,
  DIRECTOR_POVS,
  buildDirectorPrompt,
  applyDirectorDirective,
  addBeatToQueue,
  removeBeatFromQueue,
  tickBeatQueue,
} from '../../sillycore-extension/src/modules/director.js';
import {
  SCENE_PRESETS,
  THINK_DEPTHS,
  buildEnhanceDirective,
  syncEnhanceInjection,
} from '../../sillycore-extension/src/modules/enhance.js';
import {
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

/* ══════════════════════════ 1. REPLY STUDIO PREVIEW ══════════════════════════ */
export function ReplyStudioPreviewPane({
  enabled,
  onToggle,
  onInsertReply,
  showToast,
}: {
  enabled: boolean;
  onToggle: (v: boolean) => void;
  onInsertReply: (text: string, autoSend: boolean) => void;
  showToast: (m: string) => void;
}) {
  const [subTab, setSubTab] = useState<'compose' | 'context'>('compose');
  const [perspective, setPerspective] = useState<'first' | 'third'>('first');
  const [lengthId, setLengthId] = useState<'short' | 'medium' | 'long'>('medium');
  const [quickGuide, setQuickGuide] = useState('');
  const [options, setOptions] = useState<Array<{ id: string; intent: string; label: string; text: string }>>([]);

  const replyContext = useMemo(
    () =>
      extractReplyContext({
        chatOverride: DEMO_RP_CHAT,
        personaOverride: DEMO_PERSONA_DESC,
        userNameOverride: 'มีน',
        charNameOverride: 'คิริน',
      }),
    []
  );

  const promptPreview = useMemo(
    () =>
      buildReplyStudioPrompt({
        replyContext,
        perspective,
        lengthId,
        quickGuide,
        count: 4,
      }),
    [replyContext, perspective, lengthId, quickGuide]
  );

  const handleGenerateDemo = () => {
    const g = quickGuide.trim();
    const isThird = perspective === 'third';
    const subj = isThird ? 'มีน' : 'ฉัน';
    const shortSuffix = lengthId === 'short';
    const longExtra =
      lengthId === 'long'
        ? `\n\nสายฝนข้างนอกยังคงตกหนักไม่ขาดสาย แสงไฟสีเหลืองนวลสะท้อนลงบนซองเอกสารตรงหน้าราวกับกำลังท้าทายการตัดสินใจของ${subj} แต่เมื่อนึกถึงแบบแปลนที่ทุ่มเทแก้มาตลอดสามเดือน ${subj}ก็รู้ดีว่าตัวเองไม่ได้อยากถอยเลยแม้แต่น้อย`
        : '';

    const generated = g
      ? [
          {
            id: 'g1',
            intent: 'ตามไกด์ · สุขุมชัดเจน',
            label: 'คงคาร์นิ่งตามไกด์',
            text: `${subj}เงียบไปครู่หนึ่งก่อนขยับตามที่คิดไว้ (${g}) แล้วเอ่ยเสียงเรียบ "วางแผนมาตั้งสามเดือนแล้ว จะให้ถอยง่ายๆ คงเสียดายแย่ ส่งเอกสารในซองนั่นมาให้ดูหน่อยสิ"${longExtra}`,
          },
          {
            id: 'g2',
            intent: 'ตามไกด์ · แหย่กลบเกลื่อน',
            label: 'ติดตลกหน้านิ่งตามสไตล์',
            text: `${subj}ทำตามจังหวะของตัวเอง (${g}) พลาางปรายตามองเขาผ่านขอบแว่น "ถามเหมือนกลัวฉันจะหนีเลยนะ... ถ้าคุณยอมควักเงินสำรอง ฉันก็ต้องลงแรงให้คุ้มหน่อยสิ"${shortSuffix ? '' : ' ' + subj + 'ดึงซองเอกสารมาเปิดอ่านอย่างใจเย็น'}${longExtra}`,
          },
          {
            id: 'g3',
            intent: 'ตามไกด์ · เชิงรุกคุมเกม',
            label: 'ตัดบทเข้าประเด็นทันที',
            text: `ไม่รอให้บรรยากาศหนักไปกว่านี้ ${subj}เลือกทำทันที (${g}) "เรื่องเงินเดี๋ยวเราแบ่งสัดส่วนกันให้ชัดคืนนี้เลย พรุ่งนี้เช้าไปเจอกับคุณรินดาด้วยกัน"${longExtra}`,
          },
          {
            id: 'g4',
            intent: 'ตามไกด์ · จับสังเกตละเอียด',
            label: 'ตั้งข้อสงสัยนายทุนตัดหน้า',
            text: `${subj}ขยับตัวช้าๆ (${g}) ขณะสายตายังจับจ้องสีหน้าจริงจังของอีกฝ่าย "เดี๋ยวนะ... นายทุนที่โผล่มาตัดหน้าก่อนเส้นตายแค่สองวัน คุณไม่คิดว่ามันบังเอิญไปหน่อยเหรอ?"${longExtra}`,
          },
        ]
      : [
          {
            id: 'o1',
            intent: 'ตอบรับ / ไหลตาม',
            label: 'ยืนยันเดินหน้าต่อแบบนิ่งๆ',
            text: `${subj}มองซองเอกสารสีน้ำตาลตรงหน้าครู่หนึ่ง ก่อนเอื้อมมือไปแตะมุมซองแล้วเลื่อนเข้ามาหาตัวเบาๆ "สามเดือนที่นั่งแก้แบบจนเกือบเช้า ฉันไม่ยอมพับทิ้งเพราะนายทุนที่ไหนก็ไม่รู้หรอกนะ"${shortSuffix ? '' : ' ' + subj + 'เงยหน้าสบตาเขาอย่างมั่นคง "เอาสัญญามาดูรายละเอียดกันเถอะ"'}${longExtra}`,
          },
          {
            id: 'o2',
            intent: 'บ่ายเบี่ยง / เปลี่ยนเรื่อง',
            label: 'หยอกกลบความตึงเครียด',
            text: `${subj}ยกแก้วกาแฟที่เริ่มอุ่นขึ้นมาจิบช้าๆ เหมือนไม่ได้ตกใจกับข่าวร้ายเท่าไหร่ "เพิ่งรู้ว่าคุณชายมีเงินสำรองพร้อมทุ่มขนาดนี้ด้วย... ระวังเถอะ ถ้าคาเฟ่เปิดแล้วฉันเก็บดอกเบี้ยเป็นค่าออกแบบเพิ่มจะทำยังไง"${longExtra}`,
          },
          {
            id: 'o3',
            intent: 'ถามเจาะลึก / จับสังเกต',
            label: 'จี้ถามเรื่องคุณรินดาและนายทุน',
            text: `${subj}หรี่ตาลงเล็กน้อย ปลายนิ้วเคาะขอบโต๊ะเป็นจังหวะช้าๆ "คุณรินดาเพิ่งทักมาตอนเรากำลังจะปิดดีลพอดีเลยเหรอ? ชื่อนายทุนอีกเจ้าคือใคร คุณเช็กแล้วใช่ไหมว่าไม่ใช่แค่ลูกเล่นกดราคา"${longExtra}`,
          },
          {
            id: 'o4',
            intent: 'คุมเกม / ลงมือทำ',
            label: 'เปิดซองและแบ่งแผนคืนนี้ทันที',
            text: `ไม่พูดพร่ำทำเพลง ${subj}หยิบซองเอกสารขึ้นมาแกะเชือกออกตรงนั้นทันที "ถ้าต้องเซ็นภายในคืนพรุ่งนี้ งั้นก็ไม่ต้องเสียเวลาถามแล้วว่าถอยไหม—คืนนี้เคลียร์เงื่อนไขให้จบ แล้วพรุ่งนี้ฉันจะไปพบคุณรินดาพร้อมคุณด้วย"${longExtra}`,
          },
        ];

    setOptions(generated);
    showToast('สร้าง 4 ตัวเลือกตามนิสัย Persona "มีน" สำเร็จ');
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">Reply Studio (Persona-Locked)</div>
          <div className="text-[11px] sc-text-muted truncate">
            ข้อความล่าสุดเต็ม 100% ({replyContext.latestAiMessage.length} ตัวอักษร) + สำนวนผู้เล่น {replyContext.userVoiceSamples.length} ข้อความ
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="Reply Studio" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'compose', label: 'สร้างคำตอบ' },
          { id: 'context', label: 'ตรวจ Persona & 4-Zone Prompt' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as 'compose' | 'context')}
            className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'context' ? (
        <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
          <div className="text-xs font-bold">4-Zone Context ที่ส่งเข้า AI (ไม่ตัดข้อความล่าสุดที่ 800 ตัวอักษร)</div>
          <div className="text-[11.5px] sc-text-muted">
            ผู้เล่น: <strong style={{ color: 'var(--sc-text)' }}>{replyContext.userName}</strong> · ตัวอย่างสำนวน:{' '}
            <strong className="font-mono-tabular">{replyContext.userVoiceSamples.length}</strong> · ข้อความล่าสุด:{' '}
            <strong className="font-mono-tabular sc-accent-text">{replyContext.latestAiMessage.length} ตัวอักษร (100%)</strong>
          </div>
          <pre
            className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto"
            style={{ background: 'var(--sc-input-bg)' }}
          >
            {promptPreview.userPrompt}
          </pre>
        </div>
      ) : (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={perspective}
              onChange={(e) => setPerspective(e.target.value as 'first' | 'third')}
              className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              <option value="first">มุมมองบุคคลที่ 1 (ฉัน/ผม)</option>
              <option value="third">มุมมองบุคคลที่ 3</option>
            </select>
            <select
              value={lengthId}
              onChange={(e) => setLengthId(e.target.value as 'short' | 'medium' | 'long')}
              className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              {Object.values(REPLY_LENGTHS).map((l: any) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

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
            สร้าง 4 ตัวเลือกตามนิสัย Persona
          </button>

          {options.length === 0 ? (
            <p className="text-xs sc-text-muted leading-relaxed">
              ลองกดปุ่มด้านบนเพื่อทดสอบสร้าง 4 ตัวเลือกที่คงนิสัยของ "มีน" 100% โดยตอบสนองตรงช่วงท้ายของข้อความล่าสุด (1,000+ ตัวอักษรเต็ม)
            </p>
          ) : (
            <div className="space-y-2.5">
              {options.map((opt) => (
                <div
                  key={opt.id}
                  className="p-3 rounded-xl border sc-hairline space-y-2"
                  style={{ background: 'var(--sc-input-bg)' }}
                >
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

/* ══════════════════════════ 2. DIRECTOR v2 PREVIEW ══════════════════════════ */
export function DirectorPreviewPane({
  enabled,
  onToggle,
  memories,
  onAddMemory,
  onInjectorChanged,
  showToast,
}: {
  enabled: boolean;
  onToggle: (v: boolean) => void;
  memories: DemoAnchor[];
  onAddMemory: (a: DemoAnchor) => void;
  onInjectorChanged: () => void;
  showToast: (m: string) => void;
}) {
  const [subTab, setSubTab] = useState<'direct' | 'queue'>('direct');
  const [mode, setMode] = useState<'twist' | 'timeskip' | 'plot_push'>('plot_push');
  const [pov, setPov] = useState<'user' | 'char' | 'third'>('user');
  const [customNote, setCustomNote] = useState('');
  const [options, setOptions] = useState<Array<{ label: string; when: string; where: string; isTimeSkip: boolean; directive: string }>>([]);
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

  const openAnchorsCount = memories.filter((m) => m.status !== 'resolved').length;

  const promptInfo = useMemo(
    () =>
      buildDirectorPrompt({
        chatMessages: DEMO_RP_CHAT,
        chatState: {
          storyClock: { date: 'พฤหัสบดี 14 พ.ย.', time: '20:40 น.', location: 'ร้านกาแฟย่านอารีย์' },
          timeline: { anchors: memories },
          world: { liveScene: { location: 'ร้านกาแฟย่านอารีย์', weather: 'ฝนตกพรำๆ' } },
        },
        mode,
        pov,
        customNote,
      }),
    [memories, mode, pov, customNote]
  );

  const handleGenerate = () => {
    const firstPromise = memories.find((m) => m.type === 'promise' || m.type === 'plan');
    const noteSuffix = customNote.trim() ? ` (${customNote.trim()})` : '';
    if (mode === 'timeskip') {
      setOptions([
        {
          label: 'ข้ามไปเช้าวันศุกร์ หน้าสำนักงานทนาย',
          when: 'ศุกร์ 15 พ.ย. · 09:30 น.',
          where: 'สำนักงานทนายความของคุณรินดา',
          isTimeSkip: true,
          directive: `ตัดฉากข้ามไปยังเช้าวันรุ่งขึ้นที่ทั้งคู่เดินทางมาพบคุณรินดาพร้อมเอกสารมัดจำ แต่กลับพบรถหรูของนายทุนคู่แข่งจอดรออยู่หน้าสำนักงานแล้ว${noteSuffix}`,
        },
        {
          label: 'ข้ามไปคืนวันอาทิตย์ หลังปิดดีลสำเร็จ',
          when: 'อาทิตย์ 17 พ.ย. · 19:00 น.',
          where: 'ตึกแถวเก่าที่เพิ่งได้กุญแจมา',
          isTimeSkip: true,
          directive: `ตัดฉากมายังห้องโถงโล่งของตึกแถวที่เพิ่งเซ็นสัญญาเช่าสำเร็จ มีเพียงแสงไฟฉายและกล่องอาหารมื้อดึกวางกลางพื้น เป็นช่วงเวลาพักหายใจครั้งแรกของทั้งสองคน${noteSuffix}`,
        },
      ]);
    } else {
      setOptions([
        {
          label: 'ต่อยอดปมค้างจาก Timeline',
          when: 'ต่อเนื่องทันที',
          where: 'ร้านกาแฟย่านอารีย์',
          isTimeSkip: false,
          directive: `หยิบปมเรื่อง "${firstPromise?.text.slice(0, 55) || 'สัญญาคาเฟ่'}" มาจุดชนวน — มีข้อความด่วนพร้อมเอกสารแนบจากแหล่งข่าววงในเผยว่านายทุนคู่แข่งคือคนรู้จักเก่าของคิริน${noteSuffix}`,
        },
        {
          label: 'เหตุการณ์แทรกหน้าประตูร้าน',
          when: '20:45 น.',
          where: 'ร้านกาแฟย่านอารีย์',
          isTimeSkip: false,
          directive: `กระดิ่งหน้าประตูร้านดังขึ้น บุคคลที่ไม่คาดคิดเดินหุบร่มเข้ามาพร้อมเอ่ยทักชื่อของคิริน ทำให้บรรยากาศบนโต๊ะเปลี่ยนไปทันที${noteSuffix}`,
        },
      ]);
    }
    showToast(`สร้างตัวเลือก Director (${DIRECTOR_MODES[mode].label}) สำเร็จ`);
  };

  const handleApplyOption = async (opt: (typeof options)[number]) => {
    await applyDirectorDirective({ chatId: DEMO_CHAT_ID, option: opt, enabled: true });
    if (opt.isTimeSkip) {
      onAddMemory({
        id: `skip_${Date.now()}`,
        type: 'milestone',
        text: `[Time Skip → ${opt.when}] ${opt.label}: ${opt.directive.slice(0, 95)}`,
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
    const saved = await addBeatToQueue(DEMO_CHAT_ID, {
      title: beatTitle.trim(),
      directive: beatDir.trim(),
      delayTurns: beatTurns,
    });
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
    // Sync preview beats into storage first so tickBeatQueue uses exact state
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
          <div className="text-[13px] font-bold">Director v2 (Context-Aware + Beat Queue)</div>
          <div className="text-[11px] sc-text-muted">
            ดึงปมค้างจาก Timeline: <strong className="font-mono-tabular">{openAnchorsCount}</strong> · คิวรอทำงาน:{' '}
            <strong className="font-mono-tabular">{beats.length}</strong>
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="Director v2" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        <button
          type="button"
          onClick={() => setSubTab('direct')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'direct' ? 'sc-accent-bg' : 'sc-text-muted'
          }`}
        >
          กำกับฉาก / Time Skip
        </button>
        <button
          type="button"
          onClick={() => setSubTab('queue')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'queue' ? 'sc-accent-bg' : 'sc-text-muted'
          }`}
        >
          คิวเหตุการณ์ ({beats.length})
        </button>
      </div>

      {subTab === 'queue' ? (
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
              <button
                type="button"
                onClick={handleAddBeat}
                className="ml-auto sc-accent-bg px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
              >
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
              <p className="text-xs sc-text-muted">ยังไม่มีคิวที่รออยู่ — เพิ่มคิวด้านบนได้เลย</p>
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
      ) : (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as any)}
              className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              {Object.values(DIRECTOR_MODES).map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <select
              value={pov}
              onChange={(e) => setPov(e.target.value as any)}
              className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              {Object.values(DIRECTOR_POVS).map((p: any) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="คำสั่งเสริมถึงผู้กำกับ (ไม่บังคับ) เช่น อยากให้มีความลับเปิดเผย..."
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          />

          <button
            type="button"
            onClick={handleGenerate}
            className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
          >
            สร้างตัวเลือกกำกับฉาก (เชื่อม Timeline ปัจจุบัน)
          </button>

          {options.length > 0 ? (
            <div className="space-y-2.5">
              {options.map((opt, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border sc-hairline space-y-2"
                  style={{ background: 'var(--sc-input-bg)' }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold">{opt.label}</span>
                    <span className="font-mono-tabular text-[10.5px] sc-accent-text">
                      {opt.isTimeSkip ? 'Time Skip Hook' : 'Immediate'}
                    </span>
                  </div>
                  <div className="text-[11px] sc-text-muted">
                    {opt.when} · {opt.where}
                  </div>
                  <p className="text-xs leading-relaxed">{opt.directive}</p>
                  <button
                    type="button"
                    onClick={() => handleApplyOption(opt)}
                    className="w-full sc-accent-bg py-2 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    {opt.isTimeSkip ? 'ฉีดคำสั่ง + อัปเดตปฏิทินกลาง & Timeline' : 'ฉีดคำสั่งกำกับฉากเข้าเทิร์นถัดไป'}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-[11px] sc-text-muted">
              ตัวอย่าง Context ที่ Director ดึงมาแล้ว: <span className="font-mono-tabular">{promptInfo.userPrompt.length} ตัวอักษร</span> (รวมปมค้างใน Timeline)
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════ 3. ENHANCE v2 PREVIEW ══════════════════════════ */
export function EnhancePreviewPane({
  enabled,
  enhanceConfig,
  onToggle,
  onChangeEnhance,
}: {
  enabled: boolean;
  enhanceConfig: { presetId: string; supportsCoT: boolean; thinkDepth: string; customNote: string };
  onToggle: (v: boolean) => void;
  onChangeEnhance: (next: { presetId: string; supportsCoT: boolean; thinkDepth: string; customNote: string }) => void;
}) {
  const built = useMemo(() => buildEnhanceDirective(enhanceConfig), [enhanceConfig]);

  const updateCfg = (patch: Partial<typeof enhanceConfig>) => {
    const next = { ...enhanceConfig, ...patch };
    onChangeEnhance(next);
    syncEnhanceInjection({ enabled, enhanceConfig: next });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">Enhance v2 (Scene Presets &amp; CoT Guard)</div>
          <div className="text-[11px] sc-text-muted">
            {enabled
              ? `กำลังฉีด (${built.tokens}t) · ${built.usedCoT ? 'โหมด <think>' : 'CoT Safety Guard ON'}`
              : 'ปิดการทำงาน (0 tokens)'}
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="Enhance v2" />
      </div>

      <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
        <div className="text-xs font-bold mb-1">เลือกโทนฉาก 1-Click (Scene Presets)</div>
        {SCENE_PRESETS.map((p) => {
          const active = enhanceConfig.presetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => updateCfg({ presetId: p.id })}
              className="w-full text-left p-2.5 rounded-xl border cursor-pointer transition-colors"
              style={{
                background: active ? 'var(--sc-surface-alt)' : 'var(--sc-input-bg)',
                borderColor: active ? 'var(--sc-accent)' : 'var(--sc-border)',
              }}
            >
              <div className="flex items-center justify-between text-xs font-bold">
                <span>{p.label}</span>
                {active && <span className="sc-accent-text text-[11px]">กำลังเลือก</span>}
              </div>
              <div className="text-[11px] sc-text-muted mt-0.5">{p.summary}</div>
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 sc-accent-text" />
              โมเดลหลักรองรับ &lt;think&gt; (CoT Reasoning)
            </div>
            <div className="text-[11px] sc-text-muted mt-0.5">
              ปิดไว้เมื่อใช้โมเดลทั่วไป เพื่อป้องกันแท็ก &lt;think_guide&gt; หลุดออกหน้าแชท
            </div>
          </div>
          <SwitchBtn
            checked={Boolean(enhanceConfig.supportsCoT)}
            onChange={(v) => updateCfg({ supportsCoT: v })}
            label="CoT Reasoning"
          />
        </div>

        {enhanceConfig.supportsCoT && (
          <select
            value={enhanceConfig.thinkDepth}
            onChange={(e) => updateCfg({ thinkDepth: e.target.value })}
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          >
            {Object.values(THINK_DEPTHS).map((d: any) => (
              <option key={d.id} value={d.id}>
                ความลึกการคิด: {d.label}
              </option>
            ))}
          </select>
        )}

        <input
          type="text"
          value={enhanceConfig.customNote || ''}
          onChange={(e) => updateCfg({ customNote: e.target.value })}
          placeholder="โน้ตกำกับเพิ่มเติมเฉพาะฉากนี้ (ซิงก์เข้า Inspector ทันที)..."
          className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
          style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
        />

        <pre
          className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed"
          style={{ background: 'var(--sc-input-bg)' }}
        >
          {built.text}
        </pre>
      </div>
    </div>
  );
}

/* ══════════════════════════ 4. NPC FORGE v2 PREVIEW ══════════════════════════ */
export function NpcForgePreviewPane({
  enabled,
  onToggle,
  memories,
  onAddMemory,
  showToast,
}: {
  enabled: boolean;
  onToggle: (v: boolean) => void;
  memories: DemoAnchor[];
  onAddMemory: (a: DemoAnchor) => void;
  showToast: (m: string) => void;
}) {
  const [subTab, setSubTab] = useState<'forge' | 'promote'>('forge');
  const [keyword, setKeyword] = useState('');
  const [note, setNote] = useState('');
  const [publishedIds, setPublishedIds] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<
    Array<{
      id: string;
      name: string;
      role: string;
      appearance: string;
      personality: string;
      speechStyle: string;
      secret: string;
      initialMood: string;
      tags: string[];
    }>
  >([]);

  const timelineNpcs = useMemo(() => memories.filter((m) => m.type === 'npc'), [memories]);
  const existingNames = useMemo(
    () => collectExistingNpcNames({ relations: { npcs: { คิริน: {}, รินดา: {} } }, timeline: { anchors: memories } }),
    [memories]
  );

  const handleForge = () => {
    const kw = keyword.trim() || 'บาริสต้าฝึกหัดร้านกาแฟ';
    setCandidates([
      {
        id: `npc_${Date.now()}_1`,
        name: 'พีท (พีรวิชญ์)',
        role: `${kw} · อายุ 22 ปี`,
        appearance: 'หนุ่มตัวสูงใส่ผ้ากันเปื้อนยีนส์ ผมหยักศกยุ่งนิดๆ กับรอยยิ้มซื่อๆ ที่หูขวาเหน็บปากกาไว้ตลอดเวลา',
        personality: 'กระตือรือร้น ช่างสังเกตลูกค้าประจำ จำสูตรเครื่องดื่มของทุกคนได้แม่นยำ แต่แอบขี้เกรงใจเกินเหตุ',
        speechStyle: 'พูดเร็วเวลาตื่นเต้น มักลงท้ายด้วย "ครับพี่!" และชอบเปรียบเทียบทุกเรื่องกับรสชาติกาแฟ',
        secret: 'เคยได้ยินนายทุนคู่แข่งมาคุยลับๆ ที่โต๊ะมุมร้านเมื่อวันอังคาร แต่ยังไม่กล้าบอกใครเพราะไม่แน่ใจ',
        initialMood: 'เป็นมิตร',
        tags: ['พีท', kw.split(' ')[0] || 'NPC', 'คาเฟ่'],
      },
      {
        id: `npc_${Date.now()}_2`,
        name: 'ณิชา (ณิชากร)',
        role: `ผู้เชี่ยวชาญด้าน${kw} · อายุ 31 ปี`,
        appearance: 'หญิงสาวผมบ๊อบสั้นเรียบเนี๊ยบ สวมเบลเซอร์สีเบจ พกแท็บเล็ตและสมุดโน้ตปกหนังสีเข้มติดตัวเสมอ',
        personality: 'เฉียบคม ตรงไปตรงมา ไม่ชอบเสียเวลาอ้อมค้อม แต่ซื่อสัตย์กับข้อตกลงที่ให้ไว้ทุกคำ',
        speechStyle: 'น้ำเสียงนุ่มแต่หนักแน่น ใช้คำสุภาพคมคาย ชอบสรุปประเด็นเป็นข้อๆ',
        secret: 'เคยทำงานให้ฝั่งคุณรินดามาก่อนและลาออกมาเพราะขัดแย้งเรื่องจรรยาบรรณ',
        initialMood: 'ระแวดระวัง',
        tags: ['ณิชา', kw.split(' ')[0] || 'NPC', 'ธุรกิจ'],
      },
    ]);
    showToast(`สร้าง NPC 2 ตัวใหม่ (กันชื่อซ้ำจาก ${existingNames.length} ชื่อเดิมแล้ว)`);
  };

  const handlePublish = async (npc: (typeof candidates)[number]) => {
    const res = await publishNpcToEcosystem({
      chatId: DEMO_CHAT_ID,
      npc,
      targets: { relations: true, world: true, timeline: true, lorebook: false },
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
    showToast(`ส่ง "${npc.name}" เข้า ${res.publishedTo.join(' + ')} เรียบร้อย (ค้นหาใน Timeline ได้ทันที!)`);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
        <div className="min-w-0">
          <div className="text-[13px] font-bold">NPC Forge v2 (1-Click Ecosystem Publish)</div>
          <div className="text-[11px] sc-text-muted">
            กันชื่อซ้ำจาก {existingNames.length} ตัวละครเดิม · ส่งเข้า Relations + World + Timeline + Lorebook ในปุ่มเดียว
          </div>
        </div>
        <SwitchBtn checked={enabled} onChange={onToggle} label="NPC Forge v2" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        <button
          type="button"
          onClick={() => setSubTab('forge')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'forge' ? 'sc-accent-bg' : 'sc-text-muted'
          }`}
        >
          สร้าง NPC ใหม่
        </button>
        <button
          type="button"
          onClick={() => setSubTab('promote')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'promote' ? 'sc-accent-bg' : 'sc-text-muted'
          }`}
        >
          Quick-Promote ({timelineNpcs.length})
        </button>
      </div>

      {subTab === 'promote' ? (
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
                      showToast('ดึงข้อมูลเข้า NPC Forge พร้อมขยายประวัติแล้ว');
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
      ) : (
        <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="บทบาท/คีย์เวิร์ด เช่น บาริสต้าฝึกหัด, ทนายของเจ้าของตึก..."
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="เงื่อนไขเพิ่มเติม (ไม่บังคับ)..."
            className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          />
          <button
            type="button"
            onClick={handleForge}
            className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            สร้างตัวเลือก NPC ใหม่ (กันชื่อซ้ำอัตโนมัติ)
          </button>

          {candidates.length > 0 && (
            <div className="space-y-2.5">
              {candidates.map((c) => {
                const isPublished = publishedIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl border sc-hairline space-y-1.5 text-xs"
                    style={{ background: 'var(--sc-input-bg)' }}
                  >
                    <div className="font-bold sc-accent-text">
                      {c.name} <span className="font-normal sc-text-muted">· {c.role}</span>
                    </div>
                    <div className="leading-relaxed">
                      <strong>บุคลิก:</strong> {c.personality}
                    </div>
                    <div className="leading-relaxed">
                      <strong>สไตล์คำพูด:</strong> {c.speechStyle}
                    </div>
                    <div className="leading-relaxed">
                      <strong>ความลับ:</strong> {c.secret}
                    </div>
                    <button
                      type="button"
                      disabled={isPublished}
                      onClick={() => handlePublish(c)}
                      className={`w-full mt-1 py-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                        isPublished ? 'sc-surface-alt sc-text-muted' : 'sc-accent-bg'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isPublished
                        ? 'ส่งเข้า Relations + World + Timeline แล้ว'
                        : 'ส่งเข้า Relations + World + Timeline (1-Click)'}
                    </button>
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
