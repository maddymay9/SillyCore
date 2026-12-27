import { useMemo, useState } from 'react';
import {
  Heart,
  Map as MapIcon,
  Compass,
  Briefcase,
  BookOpen,
  Feather,
  Sparkles,
  Trash2,
  Download,
  Upload,
  Search,
  Check,
  ShieldAlert,
  Wand2,
  FastForward,
  Pin,
  Navigation,
  MapPin,
  Users,
  Edit3,
  Plus,
  ShoppingBag,
  Shirt,
  CloudSun,
  Activity,
  ChevronDown,
  ChevronRight,
  Network,
  ListTree,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { EXECUTION_MODES } from '../../sillycore-extension/src/core/modulesRegistry.js';
import {
  REL_AXES,
  REL_PRESETS,
  REL_MOODS,
  REL_LOVE_LANGUAGES,
  REL_SCAN_DEPTHS,
  STORY_CAST_MODES,
  computeBondVisualMeta,
  getTierLabel,
  computeStageProgression,
  createActiveMood,
  createMilestone,
  nudgeActiveMoodIntensity,
  tickAllActiveMoods,
  evaluateActiveStates,
  ensureRelationProfileShape,
  createRelationProfile,
  applyRelationDeltaWithGuard,
  buildRelationsBehavioralDirective,
} from '../../sillycore-extension/src/modules/relations.js';
import {
  WORLD_CATEGORIES,
  WORLD_SCAN_DEPTHS,
  ATLAS_INJECT_MODES,
  ensureWorldStateShape,
  createWorldLocation,
  createWorldInventoryItem,
  createWorldKbEntry,
  upsertWorldLocation,
  deduplicateWorldLocations,
  flattenLocationTree,
  filterVisibleLocationTree,
  computeVisualBlueprintLayout,
  getLocationGlyphSvgPaths,
  wouldCreateLocationCycle,
  getLocationBreadcrumb,
  travelToWorldLocation,
  consumeInventoryItem,
  filterWorldKbEntries,
  buildWorldStateDirective,
} from '../../sillycore-extension/src/modules/worldState.js';
import {
  PROSE_SCAN_DEPTHS,
  PROSE_REWRITE_STYLES,
  createDefaultProseConfig,
  scanLocalThaiProseHeat,
  buildProseDirective,
  tickProseCoolingPool,
  splitParagraphs,
  exportProseBanLibrary,
  parseProseBanLibrary,
} from '../../sillycore-extension/src/modules/prose.js';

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

/* ──────────────────────── INITIAL DEMO DATA (v3.5) ──────────────────────── */
export function createInitialDemoRelations(): Record<string, any> {
  const kirin: any = createRelationProfile('คิริน', { role: 'love_interest', presetId: 'enemies_to_lovers', mood: 'หวั่นไหว' });
  kirin.axes = { intimacy: 480, romance: 320, trust: 210 };
  kirin.activeMoods = [
    createActiveMood({
      label: 'ใจเต้นไม่เป็นจังหวะ',
      intensity: 70,
      turnsLeft: 3,
      thought: 'คนคนนี้... รู้จักวิธีทำลายกำแพงของฉันเก่งเกินไปแล้ว',
    }),
    createActiveMood({
      label: 'เขินอายแต่ฟอร์มจัด',
      intensity: 75,
      turnsLeft: 2,
      thought: 'พยายามรักษาความนิ่งเงียบและกลบเกลื่อนอาการหวั่นไหวไว้',
    }),
  ];
  kirin.milestones = [
    createMilestone({
      text: 'ยอมให้เข้ามาป้วนเปี้ยนในห้องทำงานส่วนตัวชั้นสองโดยไม่ไล่',
      tag: 'จุดเปลี่ยน',
      storyTime: 'วันที่ 1 · 17:59',
      pinned: true,
    }),
    createMilestone({
      text: 'ยอมเล่าความลับเรื่องนาฬิกาพกสีเงินของคุณปู่ให้ฟังเป็นครั้งแรก',
      tag: 'ความลับ',
      storyTime: 'วันที่ 2 · 20:15',
      pinned: true,
    }),
  ];
  kirin.diary = [
    {
      id: 'rd_seed_1',
      reason: 'จำรายละเอียดนาฬิกาพกสีเงินและสัญญาในวันฝนตกได้แม่นยำ',
      mood: 'หวั่นไหว',
      changes: [
        { axisId: 'intimacy', label: 'ความสนิทสนม', delta: 65, clamped: false },
        { axisId: 'trust', label: 'ความไว้วางใจ', delta: 80, clamped: false },
      ],
      createdAt: Date.now() - 3600_000,
    },
  ];

  const rinda: any = createRelationProfile('รินดา', { role: 'supporting', presetId: 'family_mentor', mood: 'อบอุ่น' });
  rinda.axes = { intimacy: 860, romance: 0, trust: 1050 };
  rinda.activeMoods = [
    createActiveMood({
      label: 'ห่วงใยแบบพี่สาว',
      intensity: 60,
      turnsLeft: 4,
      thought: 'อยากให้ตรวจสอบสัญญาหุ้นส่วนให้รอบคอบก่อนเซ็นชื่อ',
    }),
  ];
  rinda.milestones = [
    createMilestone({
      text: 'รับปากช่วยดูเอกสารสัญญาคาเฟ่ให้แบบลับๆ',
      tag: 'พันธมิตร',
      storyTime: 'วันที่ 1 · 14:20',
      pinned: true,
    }),
  ];

  return { คิริน: kirin, รินดา: rinda };
}

export function createInitialDemoWorld() {
  const townhouse = createWorldLocation({
    name: 'บ้านทาวน์เฮ้าส์',
    description: 'บ้านทาวน์เฮ้าส์สองชั้นสไตล์โมเดิร์นอบอุ่นในหมู่บ้านเงียบสงบ รอบรั้วมีต้นโมกและไฟทางเดินสีอุ่น',
    present: [],
    pinned: true,
    iconType: 'zone',
  });
  const floor1 = createWorldLocation({
    name: 'ชั้น 1',
    parentId: townhouse.id,
    description: 'โถงล่างโปร่งโล่ง ปูพื้นไม้สีอ่อน เชื่อมโซนรับแขกกับโซนครัว',
    present: [],
    pinned: true,
    iconType: 'floor',
  });
  const livingRoom = createWorldLocation({
    name: 'ห้องนั่งเล่น',
    parentId: floor1.id,
    description: 'โซฟาผ้าลินินสีครีม โต๊ะกลางไม้โอ๊ค และหน้าต่างบานใหญ่รับแสงฝนยามค่ำ',
    present: ['คิริน', 'ผู้เล่น'] as never[],
    pinned: true,
    iconType: 'room',
  });
  const kitchen = createWorldLocation({
    name: 'ห้องครัว',
    parentId: floor1.id,
    description: 'เคาน์เตอร์หินอ่อนสีขาว มีกาต้มน้ำดริปกาแฟและกลิ่นเมล็ดคั่วอ่อนๆ',
    present: [],
    pinned: false,
    iconType: 'room',
  });
  const floor2 = createWorldLocation({
    name: 'ชั้น 2',
    parentId: townhouse.id,
    description: 'โถงบันไดชั้นบนเงียบสงบ นำไปสู่ห้องนอนและห้องทำงานส่วนตัว',
    present: [],
    pinned: false,
    iconType: 'floor',
  });
  const bedroom = createWorldLocation({
    name: 'ห้องนอนใหญ่',
    parentId: floor2.id,
    description: 'เตียงผ้าฝ้ายสีเทาอ่อน โคมไฟหัวเตียงอุ่น และระเบียงเล็กด้านหน้าบ้าน',
    present: [],
    pinned: false,
    iconType: 'room',
  });
  const cafeRoot = createWorldLocation({
    name: 'คาเฟ่ริมแม่น้ำ "แสงจันทร์"',
    description: 'ตึกแถวเก่า 2 ชั้นริมแม่น้ำ บรรยากาศอบอุ่นด้วยแสงไฟสีส้มสลัวและกลิ่นเมล็ดกาแฟคั่ว',
    present: ['รินดา'] as never[],
    pinned: true,
    iconType: 'cafe',
  });

  return ensureWorldStateShape({
    locations: [townhouse, floor1, livingRoom, kitchen, floor2, bedroom, cafeRoot],
    currentLocationId: livingRoom.id,
    travelNarration: true,
    alwaysInjectAtlas: true,
    atlasInjectMode: 'tree_compact',
    inventory: [
      createWorldInventoryItem({
        kind: 'item',
        name: 'ผ้าขนหนูและกาแฟอุ่น',
        description: 'วางอยู่บนโต๊ะทำงานเพื่อดูแลคนเปียกฝน',
        owner: 'ฉากกลาง',
        qty: 1,
        equipped: false,
      }),
      createWorldInventoryItem({
        kind: 'item',
        name: 'นาฬิกาพกสีเงินสลัก K.M.',
        description: 'ของดูต่างหน้าคุณปู่ เข็มวินาทีหยุดที่ 21:15 น.',
        owner: 'คิริน',
        qty: 1,
        equipped: true,
      }),
      createWorldInventoryItem({
        kind: 'item',
        name: 'แฟ้มสัญญาหุ้นส่วนฉบับร่าง',
        description: 'หน้า 7 มีเงื่อนไขลับเรื่องสิทธิ์ขาดพื้นที่ชั้นสอง',
        owner: 'ผู้เล่น',
        qty: 2,
        equipped: false,
      }),
      createWorldInventoryItem({
        kind: 'body',
        name: 'ไหล่ซ้ายตึงล้าจากการทำงานหนัก',
        description: 'เผลอยกมือจับไหล่เวลาเครียดหรืออากาศเย็น',
        owner: 'คิริน',
      }),
      createWorldInventoryItem({
        kind: 'wardrobe',
        name: 'ชุดของคิริน',
        description: 'เสื้อเชิ้ตผ้าลินินสีเทาหม่นพับแขน กับกางเกงสแล็คสีดำ',
        owner: 'คิริน',
      }),
      createWorldInventoryItem({
        kind: 'environment',
        name: 'สายฝนยามค่ำหลังกระจกบานใหญ่',
        description: 'ฝนตกปรอยๆ สะท้อนไฟถนนสีอำพัน เสียงนาฬิกาเดินชัดในความเงียบ',
        owner: 'ฉากกลาง',
      }),
    ],
    knowledgeBase: [
      createWorldKbEntry({
        category: 'health',
        name: 'อาการแพ้กลิ่นดอกลิลลี่',
        owner: 'คิริน',
        description: 'หากอยู่ในห้องที่มีดอกลิลลี่สดนานเกิน 10 นาทีจะเริ่มคัดจมูกและปวดศีรษะ',
        active: true,
      }),
      createWorldKbEntry({
        category: 'location',
        name: 'รหัสตู้เซฟหลังชั้นหนังสือ',
        owner: 'คาเฟ่แสงจันทร์',
        description: 'รหัส 4 หลักเชื่อมโยงกับเวลาที่เข็มนาฬิกาพกหยุดเดิน (2115)',
        active: true,
      }),
    ],
  });
}

const SAMPLE_PROSE_CHAT = [
  {
    is_user: false,
    mes: 'คิรินขบกรามแน่นพลางมองออกไปนอกกระจกที่เต็มไปด้วยหยดฝน ความเงียบเข้าปกคลุมห้องทำงานชั้นสองจนได้ยินเสียงเข็มนาฬิกา หัวใจเต้นระรัวอย่างควบคุมไม่ได้เมื่อเขาก้าวเข้ามาใกล้จนสัมผัสได้ถึงลมหายใจอุ่นร้อน\n\n"คุณแน่ใจนะว่าจะเดินหมากนี้ต่อ" เขาเอ่ยเสียงต่ำ มุมปากยกยิ้มบางๆ ขณะจ้องลึกเข้าไปในดวงตาของคุณราวกับกำลังอ่านความคิดทุกอย่าง',
  },
  {
    is_user: false,
    mes: 'เขาขบกรามแน่นอีกครั้งเมื่อได้ยินชื่อหุ้นส่วนเก่า มือหนาวางแฟ้มลงบนโต๊ะเบาๆ ความเงียบเข้าปกคลุมบรรยากาศรอบตัวอีกครา ก่อนที่มุมปากยกยิ้มจางๆ จะปรากฏขึ้นเมื่อคุณยื่นถ้วยโกโก้อุ่นให้ ลมหายใจอุ่นร้อนเป่ารดขอบถ้วยอย่างแผ่วเบา',
  },
  {
    is_user: false,
    mes: 'สายฝนยังคงโปรยปรายไม่ขาดสาย คิรินจ้องลึกเข้าไปในดวงตาของคุณด้วยแววตาที่อ่านไม่ออก หัวใจเต้นระรัวในอกขณะเขาวางนาฬิกาพกสีเงินลงกลางโต๊ะ แล้วขบกรามแน่นเพื่อข่มอารมณ์ที่ปะทุอยู่ข้างใน',
  },
];

/* ──────────────────────── 1. RELATIONS v3.5 PREVIEW (MIND, STAGE, MOODS & MILESTONES) ──────────────────────── */
export function RelationsPreviewPane({
  enabled,
  mode,
  config,
  npcs,
  onToggle,
  onChangeMode,
  onUpdateConfig,
  onChangeNpcs,
  showToast,
}: {
  enabled: boolean;
  mode: string;
  config: any;
  npcs: Record<string, any>;
  onToggle: (v: boolean) => void;
  onChangeMode: (m: string) => void;
  onUpdateConfig: (patch: Record<string, any>) => void;
  onChangeNpcs: (next: Record<string, any>) => void;
  showToast: (msg: string) => void;
}) {
  const names = Object.keys(npcs);
  const [subTab, setSubTab] = useState<'mind' | 'milestones' | 'axes'>('mind');
  const [selectedNpc, setSelectedNpc] = useState<string>(names[0] || '');
  const [castMode, setCastMode] = useState<'single' | 'rpg' | 'custom'>('rpg');
  const [customCastRule, setCustomCastRule] = useState('');
  const [showCastSetup, setShowCastSetup] = useState(false);
  const [castCandidates, setCastCandidates] = useState<Array<any>>([]);
  const [showAddNpc, setShowAddNpc] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'love_interest' | 'supporting'>('love_interest');

  const [showAddMood, setShowAddMood] = useState(false);
  const [moodLabel, setMoodLabel] = useState('');
  const [moodInt, setMoodInt] = useState(70);
  const [moodTurns, setMoodTurns] = useState(3);
  const [moodThought, setMoodThought] = useState('');

  const [showAddMs, setShowAddMs] = useState(false);
  const [msText, setMsText] = useState('');
  const [llBoost, setLlBoost] = useState<'none' | 'primary' | 'secondary'>('none');

  const cfg = { maxDelta: 120, scanDepth: 6, ...(config || {}) };
  const activeKey = npcs[selectedNpc] ? selectedNpc : names[0] || '';
  const active = activeKey ? ensureRelationProfileShape(npcs[activeKey], activeKey) : null;
  const stage = active ? computeStageProgression(active) : null;
  const visual = active ? computeBondVisualMeta(active) : null;
  const activeStates = active ? evaluateActiveStates(active.axes) : [];
  const directive = useMemo(() => buildRelationsBehavioralDirective(npcs, activeKey), [npcs, activeKey]);
  const currentCastModeMeta = STORY_CAST_MODES.find((m) => m.id === castMode) || STORY_CAST_MODES[0];

  const handleSimulateCastScan = () => {
    const sample =
      castMode === 'single'
        ? [
            {
              name: 'คิริน',
              role: 'love_interest',
              presetId: 'enemies_to_lovers',
              mood: 'หวั่นไหว',
              intro: 'สถาปนิกหนุ่มสายเย็นชาแต่แอบใส่ใจรายละเอียดเล็กๆ ของคุณ',
              selected: true,
            },
          ]
        : [
            {
              name: 'ธันวา',
              role: 'love_interest',
              presetId: 'rivals',
              mood: 'ขี้เล่น',
              intro: 'คู่แข่งทางธุรกิจสายคารมดีที่ชอบแวะมาหยอกล้อที่คาเฟ่',
              selected: true,
            },
            {
              name: 'ป้าแจ่ม',
              role: 'supporting',
              presetId: 'family_mentor',
              mood: 'อบอุ่น',
              intro: 'เพื่อนบ้านในหมู่บ้านทาวน์เฮ้าส์ที่มักแบ่งขนมไทยให้เสมอ',
              selected: true,
            },
          ];
    setCastCandidates(sample);
    showToast(`สแกนตัวละครในโหมด ${currentCastModeMeta.shortLabel} พบ ${sample.length} คน — เลือกยืนยันด้านล่าง`);
  };

  const updateActive = (nextProfile: any) => {
    onChangeNpcs({ ...npcs, [nextProfile.name]: nextProfile });
  };

  const handleAddNpc = () => {
    const clean = newName.trim();
    if (!clean) return;
    if (!npcs[clean]) {
      onChangeNpcs({ ...npcs, [clean]: createRelationProfile(clean, { role: newRole }) });
    }
    setSelectedNpc(clean);
    setNewName('');
    setShowAddNpc(false);
    showToast(`เพิ่มตัวละคร "${clean}" เข้า Relations แล้ว`);
  };

  const handleAddMood = () => {
    if (!active || !moodLabel.trim()) return;
    const nextMood = createActiveMood({ label: moodLabel, intensity: moodInt, turnsLeft: moodTurns, thought: moodThought });
    updateActive({ ...active, activeMoods: [nextMood, ...active.activeMoods].slice(0, 4) });
    setMoodLabel('');
    setMoodThought('');
    setShowAddMood(false);
    showToast(`เพิ่มอารมณ์ "${nextMood.label}" (${nextMood.intensity}%) แล้ว`);
  };

  const handleAddMilestone = () => {
    if (!active || !msText.trim()) return;
    const ms = createMilestone({ text: msText, tag: 'จุดเปลี่ยน', storyTime: 'วันที่ 2 · 20:45', pinned: true });
    updateActive({ ...active, milestones: [ms, ...active.milestones] });
    setMsText('');
    setShowAddMs(false);
    showToast('ปักหมุดเหตุการณ์สำคัญและซิงก์เข้า Prompt แล้ว');
  };

  const handleNudgeAxis = (axisId: string, rawDelta: number) => {
    if (!active) return;
    const hit = llBoost === 'none' ? null : llBoost;
    const applied = applyRelationDeltaWithGuard(active, {
      deltas: { [axisId]: rawDelta },
      reason: `ปรับค่า (${rawDelta > 0 ? `+${rawDelta}` : rawDelta}${hit ? ` · LoveLang ${hit}` : ''})`,
      maxDelta: cfg.maxDelta,
      loveLanguageHit: hit,
    });
    updateActive(applied.profile);
    showToast(
      applied.changes.some((c: any) => c.clamped)
        ? `Delta Guard ทำงาน! คุมเพดานไว้ที่ ±${cfg.maxDelta}`
        : 'อัปเดตขั้นความสัมพันธ์และ Behavioral Cues แล้ว'
    );
  };

  const handleSimulateAnalyze = () => {
    if (!active) return;
    const applied = applyRelationDeltaWithGuard(active, {
      deltas: { intimacy: 55, romance: active.role === 'supporting' ? 0 : 75, trust: 45 },
      mood: 'หวั่นไหว',
      activeMood: {
        label: 'อบอุ่นและประหม่า',
        intensity: 65,
        turnsLeft: 3,
        thought: 'ไม่คิดเลยว่าจะมีคนจำเรื่องเล็กๆ น้อยๆ ของฉันได้ละเอียดขนาดนี้',
      },
      reason: `วิเคราะห์ Separate Lane (${cfg.scanDepth} แชท): บทสนทนามีความจริงใจและใส่ใจรายละเอียด`,
      maxDelta: cfg.maxDelta,
    });
    updateActive(applied.profile);
    showToast(`วิเคราะห์จิตใจ ${active.name} สำเร็จ (+เพิ่มอารมณ์ชั่วคราว & บันทึก Diary)`);
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Module Header + Portrait Ribbon */}
      <div className="rounded-2xl border sc-hairline p-3.5 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, rgba(244,114,182,0.22), rgba(168,85,247,0.16))',
                border: '1px solid rgba(244,114,182,0.36)',
                color: '#f472b6',
              }}
            >
              <Heart className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold truncate">Relations · สายใยและหัวใจ</div>
              <div className="text-[11px] sc-text-muted font-mono-tabular">
                โหมด {currentCastModeMeta.shortLabel} · {names.length} ตัวละคร · ฉีด {directive.tokens}t
              </div>
            </div>
          </div>
          <MiniToggle checked={enabled} onChange={onToggle} label="เปิดปิด Relations" />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          <select
            disabled={!enabled}
            value={mode}
            onChange={(e) => onChangeMode(e.target.value)}
            className="flex-1 min-w-[125px] rounded-xl border sc-hairline px-2.5 py-2 text-xs disabled:opacity-45"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          >
            {(['piggyback', 'lane', 'manual'] as const).map((m) => (
              <option key={m} value={m}>
                {(EXECUTION_MODES as any)[m].label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowCastSetup((v) => !v)}
            className="px-2.5 py-2 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer whitespace-nowrap inline-flex items-center gap-1"
            style={{
              background: showCastSetup ? 'rgba(244,114,182,0.16)' : 'var(--sc-surface-alt)',
              borderColor: showCastSetup ? 'rgba(244,114,182,0.5)' : undefined,
            }}
          >
            <Users className="w-3.5 h-3.5" />
            โหมดโลก/สแกน
          </button>
          <button
            type="button"
            onClick={() => setShowAddNpc((v) => !v)}
            className="px-2.5 py-2 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer whitespace-nowrap"
            style={{ background: 'var(--sc-surface-alt)' }}
          >
            + เพิ่มเอง
          </button>
        </div>

        {/* Floating Portrait Avatar Ribbon */}
        <div className="flex gap-2 overflow-x-auto pb-0.5">
          {names.map((n) => {
            const p = ensureRelationProfileShape(npcs[n], n);
            const initial = Array.from(p.name)[0] || '?';
            const isActive = n === activeKey;
            const isSup = p.role === 'supporting';
            return (
              <button
                key={n}
                type="button"
                onClick={() => setSelectedNpc(n)}
                className="inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-all border"
                style={{
                  borderColor: isActive ? 'rgba(244,114,182,0.68)' : 'var(--sc-border)',
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(244,114,182,0.18), color-mix(in srgb, var(--sc-accent) 12%, var(--sc-card)))'
                    : 'var(--sc-input-bg)',
                  color: 'var(--sc-text)',
                }}
              >
                <span
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-extrabold text-white"
                  style={{
                    background: isSup
                      ? 'linear-gradient(135deg, #fbbf24, #6366f1)'
                      : 'linear-gradient(135deg, #f472b6, var(--sc-accent))',
                  }}
                >
                  {initial}
                </span>
                <span>{n}</span>
              </button>
            );
          })}
        </div>

        {showAddNpc && (
          <div className="flex gap-1.5 pt-1">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="ชื่อตัวละคร..."
              className="flex-1 rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as any)}
              className="rounded-xl border sc-hairline px-2 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              <option value="love_interest">สายความรัก</option>
              <option value="supporting">ตัวละครสมทบ</option>
            </select>
            <button type="button" onClick={handleAddNpc} className="sc-accent-bg px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer">
              เพิ่ม
            </button>
          </div>
        )}
      </div>

      {/* STORY CAST MODE & PRE-SCANNER DRAWER (SINGLE / RPG / CUSTOM — Shared with Phone!) */}
      {showCastSetup && (
        <div className="rounded-2xl p-4 space-y-3 sc-hero-surface">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold" style={{ color: '#f472b6' }}>
                ตั้งค่าโหมดโลก &amp; สแกนตัวละคร (Cast Setup)
              </div>
              <div className="text-sm font-extrabold mt-0.5">เลือกรูปแบบโลกก่อนเริ่มเก็บความสัมพันธ์ &amp; มือถือ</div>
            </div>
            <button
              type="button"
              onClick={() => setShowCastSetup(false)}
              className="px-2 py-1 rounded-lg border sc-hairline text-[11px] sc-text-muted cursor-pointer"
            >
              ซ่อน
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {STORY_CAST_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setCastMode(m.id as any);
                  showToast(`เปลี่ยนโหมดโลกเป็น "${m.label}" แล้ว`);
                }}
                className="p-2.5 rounded-xl border text-left cursor-pointer transition-all"
                style={{
                  borderColor: castMode === m.id ? 'rgba(244,114,182,0.65)' : 'var(--sc-border)',
                  background: castMode === m.id ? 'rgba(244,114,182,0.12)' : 'var(--sc-input-bg)',
                }}
              >
                <div className="text-xs font-extrabold">{m.shortLabel}</div>
                <div className="text-[10.5px] sc-text-muted mt-0.5 leading-snug">{m.label}</div>
              </button>
            ))}
          </div>

          <p className="text-[11.5px] sc-text-muted leading-relaxed">{currentCastModeMeta.desc}</p>

          {castMode === 'custom' && (
            <input
              value={customCastRule}
              onChange={(e) => setCustomCastRule(e.target.value)}
              placeholder="กติกาคัดตัวละครเอง เช่น ติดตามเฉพาะเพื่อนร่วมทีมและบอส..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
          )}

          <button
            type="button"
            onClick={handleSimulateCastScan}
            className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            สแกนตัวละครจากการ์ด &amp; แชท ({currentCastModeMeta.shortLabel})
          </button>

          {castCandidates.length > 0 && (
            <div className="space-y-2 pt-2 border-t sc-hairline">
              <div className="text-xs font-bold">พบตัวละคร {castCandidates.length} คน — ปรับบทบาทก่อนนำเข้า:</div>
              {castCandidates.map((c, idx) => (
                <div
                  key={c.name}
                  className="p-2.5 rounded-xl border sc-hairline flex items-center justify-between gap-2"
                  style={{ background: 'var(--sc-input-bg)', opacity: c.selected ? 1 : 0.5 }}
                >
                  <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={c.selected}
                      onChange={() =>
                        setCastCandidates((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, selected: !x.selected } : x))
                        )
                      }
                      className="w-4 h-4"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold">{c.name}</div>
                      <div className="text-[11px] sc-text-muted truncate">{c.intro}</div>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setCastCandidates((prev) =>
                        prev.map((x, i) =>
                          i === idx ? { ...x, role: x.role === 'supporting' ? 'love_interest' : 'supporting' } : x
                        )
                      )
                    }
                    className="px-2.5 py-1 rounded-lg border sc-hairline text-[11px] font-semibold cursor-pointer shrink-0"
                    style={{ background: 'var(--sc-surface)' }}
                  >
                    {c.role === 'supporting' ? 'ตัวละครสมทบ' : '♥ สายความรัก'}
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => {
                  const chosen = castCandidates.filter((c) => c.selected);
                  if (!chosen.length) return;
                  const next = { ...npcs };
                  for (const c of chosen) {
                    if (!next[c.name]) {
                      const prof: any = createRelationProfile(c.name, { role: c.role, presetId: c.presetId, mood: c.mood });
                      prof.lastThought = c.intro;
                      next[c.name] = prof;
                    }
                  }
                  onChangeNpcs(next);
                  setSelectedNpc(chosen[0].name);
                  setCastCandidates([]);
                  setShowCastSetup(false);
                  showToast(`นำเข้าตัวละคร ${chosen.length} คนเรียบร้อยแล้ว`);
                }}
                className="w-full sc-accent-bg py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                ยืนยันนำเข้าที่เลือกเข้า Relations (ซิงก์ร่วมกับ Phone)
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3 Clean Segmented Tabs */}
      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'mind', label: 'สายใย & อารมณ์' },
          { id: 'milestones', label: `หมุด & บันทึก (${(active?.milestones?.length || 0) + (active?.diary?.length || 0)})` },
          { id: 'axes', label: 'ปรับแกน & ตั้งค่า' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`flex-1 py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {active && stage && visual && subTab === 'mind' && (() => {
        const initial = Array.from(active.name)[0] || '?';
        const intPct = Math.round(((active.axes.intimacy + 2000) / 4000) * 100);
        const romPct = active.role === 'supporting' ? 0 : Math.round(((active.axes.romance + 2000) / 4000) * 100);
        const truPct = Math.round(((active.axes.trust + 2000) / 4000) * 100);
        const whisperQuote = active.activeMoods[0]?.thought || active.lastThought || stage.current.desc;
        const fillY = 24 - (visual.heartPct / 100) * 20;

        return (
          <div className="space-y-3.5">
            {/* ROMANTIC VISUAL NOVEL / OTOME BOND HERO CARD */}
            <div className={`rounded-[22px] p-4 space-y-3.5 ${visual.isSupporting ? 'sc-vn-hero-gold' : 'sc-vn-hero-surface'}`}>
              <div className="flex items-center gap-3">
                {/* Portrait Medallion */}
                <div
                  className={`w-14 h-14 rounded-[18px] p-[2.5px] shrink-0 ${
                    visual.isSupporting ? 'sc-vn-portrait-ring-support' : 'sc-vn-portrait-ring'
                  }`}
                >
                  <div
                    className="w-full h-full rounded-[15.5px] flex items-center justify-center text-xl font-extrabold"
                    style={{
                      background: 'linear-gradient(155deg, color-mix(in srgb, #f472b6 22%, var(--sc-surface)), var(--sc-card))',
                    }}
                  >
                    {initial}
                  </div>
                </div>

                {/* Character Title & Aura */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[18px] font-extrabold tracking-tight">{active.name}</span>
                    <span
                      className="text-[10.5px] px-2 py-0.5 rounded-full font-bold"
                      style={{
                        background: visual.isSupporting ? 'rgba(251,191,36,0.18)' : 'rgba(244,114,182,0.18)',
                        color: visual.isSupporting ? '#fcd34d' : '#f9a8d4',
                      }}
                    >
                      {visual.isSupporting ? 'ตัวละครสมทบ' : 'สายความรัก'}
                    </span>
                  </div>
                  <div className="text-xs font-bold sc-accent-text mt-0.5">
                    {stage.current.label} <span className="font-medium sc-text-muted">· {active.mood}</span>
                  </div>
                  <div className="text-[11px] sc-text-muted">{visual.auraLabel}</div>
                </div>

                {/* Custom SVG Heart / Star Affinity Crest */}
                <div className="flex flex-col items-center shrink-0">
                  {visual.isSupporting ? (
                    <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M12 2.5l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 16.5l-5.4 2.8 1-6.1-4.4-4.3 6.1-.9L12 2.5z"
                        fill="rgba(251,191,36,0.25)"
                        stroke="#fbbf24"
                        strokeWidth="1.6"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">
                      <defs>
                        <linearGradient id="sc_prev_hg" x1="0" y1="1" x2="1" y2="0">
                          <stop offset="0%" stopColor="#ec4899" />
                          <stop offset="100%" stopColor="#fb7185" />
                        </linearGradient>
                        <clipPath id="sc_prev_hc">
                          <rect x="0" y={fillY.toFixed(1)} width="24" height="24" />
                        </clipPath>
                      </defs>
                      <path
                        d="M12 20.6l-1.35-1.23C5.4 14.62 2 11.53 2 7.75 2 4.66 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.41 5.5 5.5 0 3.78-3.4 6.87-8.65 11.63L12 20.6z"
                        fill="rgba(244,114,182,0.14)"
                        stroke="rgba(244,114,182,0.58)"
                        strokeWidth="1.4"
                      />
                      <path
                        d="M12 20.6l-1.35-1.23C5.4 14.62 2 11.53 2 7.75 2 4.66 4.42 2.25 7.5 2.25c1.74 0 3.41.81 4.5 2.09 1.09-1.28 2.76-2.09 4.5-2.09 3.08 0 5.5 2.41 5.5 5.5 0 3.78-3.4 6.87-8.65 11.63L12 20.6z"
                        fill="url(#sc_prev_hg)"
                        clipPath="url(#sc_prev_hc)"
                      />
                    </svg>
                  )}
                  <span
                    className="font-mono-tabular text-[11px] font-extrabold"
                    style={{ color: visual.isSupporting ? '#fbbf24' : '#f472b6' }}
                  >
                    {stage.progressPct}%
                  </span>
                </div>
              </div>

              {/* Inner Monologue Whisper Bubble */}
              <div className="p-3 rounded-2xl sc-vn-whisper-box space-y-1">
                <div className="text-[10.5px] font-bold" style={{ color: visual.isSupporting ? '#fbbf24' : '#f472b6' }}>
                  เสียงในใจของ{active.name}
                </div>
                <p className="text-xs italic leading-relaxed">&ldquo;{whisperQuote}&rdquo;</p>
              </div>

              {/* Stage Progress Ribbon */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="sc-text-muted">ความคืบหน้าสายสัมพันธ์</span>
                  <span className="font-bold">{stage.next ? `ก้าวสู่: ${stage.next.label}` : 'ผูกพันระดับสูงสุด'}</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${stage.progressPct}%`,
                      background: 'linear-gradient(90deg, #f472b6, var(--sc-accent))',
                    }}
                  />
                </div>
              </div>

              {/* 3-Heart / 3-Crystal Mini Meter Strip */}
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl border sc-hairline space-y-1.5" style={{ background: 'var(--sc-input-bg)' }}>
                  <div className="flex justify-between text-[10.5px]">
                    <span className="sc-text-muted">สนิทสนม</span>
                    <strong className="font-mono-tabular">{active.axes.intimacy}</strong>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(148,163,184,0.16)' }}>
                    <div className="h-full rounded-full" style={{ width: `${intPct}%`, background: 'linear-gradient(90deg,#f59e0b,#fbbf24)' }} />
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border sc-hairline space-y-1.5" style={{ background: 'var(--sc-input-bg)' }}>
                  <div className="flex justify-between text-[10.5px]">
                    <span className="sc-text-muted">โรแมนติก</span>
                    <strong className="font-mono-tabular">{active.role === 'supporting' ? 'ล็อค' : active.axes.romance}</strong>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(148,163,184,0.16)' }}>
                    <div className="h-full rounded-full" style={{ width: `${romPct}%`, background: 'linear-gradient(90deg,#ec4899,#fb7185)' }} />
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border sc-hairline space-y-1.5" style={{ background: 'var(--sc-input-bg)' }}>
                  <div className="flex justify-between text-[10.5px]">
                    <span className="sc-text-muted">ไว้ใจ</span>
                    <strong className="font-mono-tabular">{active.axes.trust}</strong>
                  </div>
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(148,163,184,0.16)' }}>
                    <div className="h-full rounded-full" style={{ width: `${truPct}%`, background: 'linear-gradient(90deg,#38bdf8,#818cf8)' }} />
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-xl border sc-hairline text-xs leading-relaxed" style={{ background: 'var(--sc-input-bg)' }}>
                <span className="font-bold sc-accent-text">ท่าทีต่อคุณตอนนี้: </span>
                {stage.current.behavior}
              </div>

              <button
                type="button"
                onClick={handleSimulateAnalyze}
                className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform"
              >
                <Sparkles className="w-4 h-4" />
                วิเคราะห์ความสัมพันธ์ &amp; อารมณ์ล่าสุด (AI)
              </button>
            </div>

            {activeStates.length > 0 && (
              <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
                <div className="text-xs font-bold sc-accent-text">เคมีพิเศษที่กำลังทำงาน</div>
                {activeStates.map((s: any) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl border sc-hairline text-xs space-y-1"
                    style={{ background: 'var(--sc-input-bg)', borderLeftWidth: 3, borderLeftColor: '#f472b6' }}
                  >
                    <div className="font-bold">{s.label}</div>
                    <div className="sc-text-muted leading-relaxed">{s.directive}</div>
                  </div>
                ))}
              </div>
            )}

            {/* ACTIVE TEMPORARY MOODS STACK */}
            <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold">คลื่นอารมณ์ที่ค้างอยู่ ({active.activeMoods.length})</div>
                <div className="flex items-center gap-1.5">
                  {active.activeMoods.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const ticked = tickAllActiveMoods(npcs);
                        onChangeNpcs(ticked.npcs);
                        showToast('จำลองจบ 1 เทิร์น — อารมณ์ชั่วคราวลดลงตามธรรมชาติแล้ว');
                      }}
                      className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      <FastForward className="w-3 h-3" />
                      +1 เทิร์น
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAddMood((v) => !v)}
                    className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    style={{ background: 'var(--sc-surface-alt)' }}
                  >
                    <Plus className="w-3 h-3" />
                    เพิ่มอารมณ์
                  </button>
                </div>
              </div>

              {showAddMood && (
                <div className="p-3 rounded-xl border sc-hairline space-y-2" style={{ background: 'var(--sc-input-bg)' }}>
                  <input
                    value={moodLabel}
                    onChange={(e) => setMoodLabel(e.target.value)}
                    placeholder="ชื่ออารมณ์ เช่น ใจเต้นไม่เป็นจังหวะ"
                    className="w-full rounded-lg border sc-hairline px-3 py-2 text-xs outline-none"
                    style={{ background: 'var(--sc-surface)', color: 'var(--sc-text)' }}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={moodInt}
                      onChange={(e) => setMoodInt(Number(e.target.value))}
                      className="rounded-lg border sc-hairline px-3 py-1.5 text-xs font-mono-tabular"
                      style={{ background: 'var(--sc-surface)', color: 'var(--sc-text)' }}
                      placeholder="ความเข้มข้น %"
                    />
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={moodTurns}
                      onChange={(e) => setMoodTurns(Number(e.target.value))}
                      className="rounded-lg border sc-hairline px-3 py-1.5 text-xs font-mono-tabular"
                      style={{ background: 'var(--sc-surface)', color: 'var(--sc-text)' }}
                      placeholder="จำนวนเทิร์น"
                    />
                  </div>
                  <input
                    value={moodThought}
                    onChange={(e) => setMoodThought(e.target.value)}
                    placeholder="เสียงในใจสั้นๆ..."
                    className="w-full rounded-lg border sc-hairline px-3 py-2 text-xs outline-none"
                    style={{ background: 'var(--sc-surface)', color: 'var(--sc-text)' }}
                  />
                  <button type="button" onClick={handleAddMood} className="w-full sc-accent-bg py-2 rounded-lg text-xs font-semibold cursor-pointer">
                    บันทึกอารมณ์ชั่วคราว
                  </button>
                </div>
              )}

              {active.activeMoods.length === 0 ? (
                <p className="text-xs sc-text-muted">ยังไม่มีอารมณ์ชั่วคราวที่ติดค้าง</p>
              ) : (
                <div className="space-y-2.5">
                  {active.activeMoods.map((m: any) => (
                    <div key={m.id} className="p-3.5 rounded-2xl sc-vn-mood-surface space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[13px] font-bold">
                            {m.label}{' '}
                            <span className="font-mono-tabular ml-1" style={{ color: '#f472b6' }}>
                              {m.intensity}%
                            </span>
                          </div>
                          <div className="text-[11px] sc-text-muted">อารมณ์ค้างอยู่ · เหลือ {m.turnsLeft} เทิร์น</div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateActive(nudgeActiveMoodIntensity(active, m.id, -10))}
                            className="h-8 px-2.5 rounded-lg border sc-hairline text-xs font-mono-tabular font-semibold cursor-pointer"
                            style={{ background: 'var(--sc-surface)' }}
                          >
                            -10
                          </button>
                          <button
                            type="button"
                            onClick={() => updateActive(nudgeActiveMoodIntensity(active, m.id, 10))}
                            className="h-8 px-2.5 rounded-lg border sc-hairline text-xs font-mono-tabular font-semibold cursor-pointer"
                            style={{ background: 'var(--sc-surface)' }}
                          >
                            +10
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActive({ ...active, activeMoods: active.activeMoods.filter((x: any) => x.id !== m.id) })
                            }
                            className="w-8 h-8 rounded-lg inline-flex items-center justify-center sc-text-muted cursor-pointer"
                            aria-label="ลบอารมณ์"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(148,163,184,0.16)' }}>
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${m.intensity}%`, background: 'linear-gradient(90deg,#ec4899,#fb7185)' }}
                        />
                      </div>
                      {m.thought && <p className="text-xs italic sc-text-muted leading-relaxed">&ldquo;{m.thought}&rdquo;</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {active && subTab === 'milestones' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold">หมุดความทรงจำที่สลักใจ ({active.milestones.length})</div>
              <button
                type="button"
                onClick={() => setShowAddMs((v) => !v)}
                className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                style={{ background: 'var(--sc-surface-alt)' }}
              >
                <Plus className="w-3 h-3" />
                เพิ่มหมุด
              </button>
            </div>

            {showAddMs && (
              <div className="p-3 rounded-xl border sc-hairline space-y-2" style={{ background: 'var(--sc-input-bg)' }}>
                <textarea
                  rows={2}
                  value={msText}
                  onChange={(e) => setMsText(e.target.value)}
                  placeholder="บันทึกจุดเปลี่ยนสำคัญที่ตัวละครจะจำขึ้นใจ..."
                  className="w-full rounded-lg border sc-hairline p-2.5 text-xs outline-none"
                  style={{ background: 'var(--sc-surface)', color: 'var(--sc-text)' }}
                />
                <button type="button" onClick={handleAddMilestone} className="w-full sc-accent-bg py-2 rounded-lg text-xs font-semibold cursor-pointer">
                  บันทึกหมุดความทรงจำ
                </button>
              </div>
            )}

            <div className="space-y-2">
              {active.milestones.map((m: any) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-2xl border sc-hairline flex items-start justify-between gap-2.5"
                  style={{ background: 'var(--sc-input-bg)', borderLeftWidth: 3, borderLeftColor: '#f472b6' }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-relaxed">{m.text}</div>
                    <div className="text-[11px] sc-text-muted mt-1">
                      {m.tag} · {m.storyTime}
                      {m.pinned ? ' · ปักหมุดในใจ' : ''}
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        updateActive({
                          ...active,
                          milestones: active.milestones.map((x: any) => (x.id === m.id ? { ...x, pinned: !x.pinned } : x)),
                        })
                      }
                      className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer"
                      style={{ color: m.pinned ? '#f472b6' : 'var(--sc-text-muted)' }}
                      aria-label="ปักหมุด"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateActive({ ...active, milestones: active.milestones.filter((x: any) => x.id !== m.id) })
                      }
                      className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center sc-text-muted cursor-pointer"
                      aria-label="ลบหมุด"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="text-xs font-bold">บันทึกจุดเปลี่ยน (Memory Journal · {active.diary.length})</div>
            <div className="divide-y sc-hairline">
              {active.diary.map((d: any) => (
                <div key={d.id} className="py-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">{d.reason}</div>
                    <div className="text-[11px] sc-text-muted font-mono-tabular mt-0.5">
                      {(d.changes || [])
                        .map((c: any) => `${c.label} ${c.delta >= 0 ? `+${c.delta}` : c.delta}${c.clamped ? ' (Guard)' : ''}`)
                        .join(' · ')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateActive({ ...active, diary: active.diary.filter((x: any) => x.id !== d.id) })}
                    className="p-1 sc-text-muted cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {active && subTab === 'axes' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold">3 แกนความสัมพันธ์ (-2000 ถึง 2000)</div>
              <select
                value={active.role}
                onChange={(e) => {
                  const role = e.target.value;
                  updateActive({
                    ...active,
                    role,
                    axes: { ...active.axes, romance: role === 'supporting' ? 0 : active.axes.romance },
                  });
                }}
                className="rounded-lg border sc-hairline px-2 py-1 text-[11.5px]"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                <option value="love_interest">จีบได้</option>
                <option value="supporting">ไม่จีบ (ล็อค)</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-[11px] sc-text-muted">
              <span>ตัวคูณภาษารัก:</span>
              <div className="flex gap-1">
                {[
                  { id: 'none', label: '×1.0' },
                  { id: 'secondary', label: 'รอง ×1.2' },
                  { id: 'primary', label: 'หลัก ×1.5' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLlBoost(opt.id as any)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold cursor-pointer ${
                      llBoost === opt.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {REL_AXES.map((ax) => {
                const locked = ax.romantic && active.role === 'supporting';
                const val = locked ? 0 : Number((active.axes as Record<string, number>)?.[ax.id] || 0);
                const pct = Math.round(((val - ax.min) / (ax.max - ax.min)) * 100);
                return (
                  <div key={ax.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>
                        {ax.label}{' '}
                        <span className="sc-text-muted text-[11px]">
                          {locked ? '(ล็อคสายไม่จีบ)' : `· ${getTierLabel(val)}`}
                        </span>
                      </span>
                      <span className="font-mono-tabular font-bold">{val}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
                      <div className="h-full sc-progress-gradient transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    {!locked && (
                      <div className="flex justify-end gap-1.5 pt-0.5">
                        {[-60, 50, 200].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => handleNudgeAxis(ax.id, d)}
                            className="px-2.5 py-1 rounded-lg border sc-hairline text-[11px] font-mono-tabular font-semibold cursor-pointer"
                            style={{ background: 'var(--sc-surface-alt)' }}
                          >
                            {d > 0 ? `+${d}` : d}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t sc-hairline">
              <select
                value=""
                onChange={(e) => {
                  const preset = REL_PRESETS.find((p) => p.id === e.target.value);
                  if (!preset) return;
                  const role = preset.role || active.role;
                  updateActive({
                    ...active,
                    role,
                    axes: {
                      intimacy: preset.values.intimacy,
                      romance: role === 'supporting' ? 0 : preset.values.romance,
                      trust: preset.values.trust,
                    },
                  });
                  showToast(`ใช้ Preset "${preset.label}" แล้ว`);
                }}
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                <option value="">-- Preset 8 แบบ --</option>
                {REL_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <select
                value={active.mood}
                onChange={(e) => updateActive({ ...active, mood: e.target.value })}
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {REL_MOODS.map((m) => (
                  <option key={m} value={m}>
                    อารมณ์: {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                value={active.loveLanguagePrimary}
                onChange={(e) => updateActive({ ...active, loveLanguagePrimary: e.target.value })}
                className="rounded-xl border sc-hairline px-2 py-2 text-[11px]"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {REL_LOVE_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    หลัก ×1.5: {l.label}
                  </option>
                ))}
              </select>
              <select
                value={active.loveLanguageSecondary}
                onChange={(e) => updateActive({ ...active, loveLanguageSecondary: e.target.value })}
                className="rounded-xl border sc-hairline px-2 py-2 text-[11px]"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {REL_LOVE_LANGUAGES.map((l) => (
                  <option key={l.id} value={l.id}>
                    รอง ×1.2: {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="flex justify-between text-xs">
              <span className="font-semibold">เพดาน Delta Guard ต่อเทิร์น</span>
              <span className="font-mono-tabular font-bold sc-accent-text">±{cfg.maxDelta}</span>
            </div>
            <input
              type="range"
              min={20}
              max={400}
              step={10}
              value={cfg.maxDelta}
              onChange={(e) => onUpdateConfig({ maxDelta: Number(e.target.value) })}
              className="w-full"
            />
            <select
              value={cfg.scanDepth}
              onChange={(e) => onUpdateConfig({ scanDepth: Number(e.target.value) })}
              className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              {REL_SCAN_DEPTHS.map((d) => (
                <option key={d} value={d}>
                  Separate Lane สแกนย้อนหลัง {d} ข้อความ
                </option>
              ))}
            </select>
            <div className="flex justify-between text-xs font-bold pt-1">
              <span>Behavioral Cues ที่ฉีดเข้า ST</span>
              <span className="font-mono-tabular sc-accent-text">{directive.tokens}t</span>
            </div>
            <pre
              className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed"
              style={{ background: 'var(--sc-input-bg)' }}
            >
              {directive.text}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────── 2. WORLD ATLAS & TACTICAL BAG v3.5 PREVIEW ──────────────────────── */
export function WorldStatePreviewPane({
  enabled,
  mode,
  config,
  worldData,
  onToggle,
  onChangeMode,
  onUpdateConfig,
  onChangeWorld,
  onInsertToChat,
  showToast,
}: {
  enabled: boolean;
  mode: string;
  config: any;
  worldData: any;
  onToggle: (v: boolean) => void;
  onChangeMode: (m: string) => void;
  onUpdateConfig: (patch: Record<string, any>) => void;
  onChangeWorld: (next: any) => void;
  onInsertToChat: (text: string) => void;
  showToast: (msg: string) => void;
}) {
  const w = useMemo(() => ensureWorldStateShape(worldData), [worldData]);
  const [subTab, setSubTab] = useState<'map' | 'bag' | 'kb'>('map');
  const [mapViewMode, setMapViewMode] = useState<'visual' | 'tree'>('visual');
  const [collapsedIds, setCollapsedIds] = useState<string[]>([]);
  const [selectedMapNodeId, setSelectedMapNodeId] = useState<string>('');
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [bagOwner, setBagOwner] = useState('all');
  const [editingCtx, setEditingCtx] = useState(false);
  const [ctxDesc, setCtxDesc] = useState('');
  const [ctxPresent, setCtxPresent] = useState('');

  const [exploreHint, setExploreHint] = useState('');
  const [suggestions, setSuggestions] = useState<Array<{ name: string; description: string; isSubRoom: boolean }>>([]);

  const [newLocName, setNewLocName] = useState('');
  const [newLocParent, setNewLocParent] = useState('');
  const [newLocDesc, setNewLocDesc] = useState('');

  const [invKind, setInvKind] = useState<'item' | 'body' | 'wardrobe' | 'environment'>('item');
  const [invOwner, setInvOwner] = useState('คิริน');
  const [invName, setInvName] = useState('');
  const [invQty, setInvQty] = useState(1);
  const [invDesc, setInvDesc] = useState('');

  const [kbQuery, setKbQuery] = useState('');
  const [kbCat, setKbCat] = useState('all');
  const [wCat, setWCat] = useState('location');
  const [wOwner, setWOwner] = useState('');
  const [wName, setWName] = useState('');
  const [wDesc, setWDesc] = useState('');

  const cfg = { scanDepth: 10, ...(config || {}) };
  const activeLoc = w.locations.find((l: any) => l.id === w.currentLocationId) || w.locations[0] || null;
  const breadcrumb = activeLoc ? getLocationBreadcrumb(w.locations, activeLoc.id) : w.liveScene.location || 'ยังไม่ระบุพิกัด';
  const directive = useMemo(() => buildWorldStateDirective(w, { date: 'วันที่ 2', time: '20:30 น.' }), [w]);
  const filteredKb = useMemo(() => filterWorldKbEntries(w.knowledgeBase, { query: kbQuery, category: kbCat }), [w.knowledgeBase, kbQuery, kbCat]);

  const itemCount = w.inventory.filter((i: any) => i.kind === 'item').length;
  const bodyCount = w.inventory.filter((i: any) => i.kind === 'body').length;

  const orderedNodes = useMemo(() => flattenLocationTree(w.locations), [w.locations]);
  const visibleNodes = useMemo(() => filterVisibleLocationTree(w.locations, collapsedIds), [w.locations, collapsedIds]);
  const blueprint = useMemo(
    () => computeVisualBlueprintLayout(w.locations, { collapsedIds, currentLocationId: w.currentLocationId }),
    [w.locations, collapsedIds, w.currentLocationId]
  );
  const depthLabels = ['โซนหลัก', 'ชั้น / ส่วน', 'ห้องย่อย', 'มุมย่อย'];
  const parentIds = useMemo(() => orderedNodes.filter((n: any) => n.childCount > 0).map((n: any) => n.node.id), [orderedNodes]);
  const effectiveSelectedId = selectedMapNodeId || w.currentLocationId || w.locations[0]?.id || '';
  const selectedLoc = w.locations.find((l: any) => l.id === effectiveSelectedId) || activeLoc || null;
  const selectedOrdered = orderedNodes.find((n: any) => n.node.id === selectedLoc?.id) || null;
  const toggleCollapseLoc = (id: string) =>
    setCollapsedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const handleTravel = (locId: string) => {
    const res = travelToWorldLocation(w, locId, { withNarration: w.travelNarration });
    onChangeWorld(res.world);
    if (res.narration) onInsertToChat(res.narration);
    showToast(`ย้ายพิกัดไป "${res.target?.name}"${res.narration ? ' + ใส่คำบรรยายลงช่องพิมพ์แล้ว' : ''}`);
  };

  const handleAddLocation = (goNow: boolean) => {
    if (!newLocName.trim()) return;
    const up = upsertWorldLocation(
      w,
      {
        name: newLocName,
        parentId: newLocParent,
        description: newLocDesc,
        pinned: true,
      },
      { mergeOnDuplicate: true }
    );
    let nextW = up.world;
    const node = up.node;
    if (goNow && node) {
      const res = travelToWorldLocation(nextW, node.id, { withNarration: w.travelNarration });
      nextW = res.world;
      if (res.narration) onInsertToChat(res.narration);
    }
    onChangeWorld(nextW);
    setNewLocName('');
    setNewLocDesc('');
    setNewLocParent('');
    if (up.wasMerged) {
      showToast(`กันชื่อซ้ำอัตโนมัติ: พบ "${node?.name}" อยู่แล้ว จึงอัปเดตรายละเอียดเข้าจุดเดิมแทน`);
    } else {
      showToast(goNow ? `เพิ่ม "${node?.name}" และย้ายพิกัดทันทีแล้ว` : `เพิ่ม "${node?.name}" ลงแผนที่แล้ว`);
    }
  };

  const handleSuggestConnected = () => {
    const base = exploreHint.trim();
    setSuggestions([
      {
        name: base ? `${base} (โซนเชื่อมต่อ)` : 'ดาดฟ้าชมวิวแม่น้ำ',
        description: base
          ? `พื้นที่เชื่อมต่อตามทิศทาง "${base}" บรรยากาศเงียบสงบเหมาะแก่การคุยเรื่องลับ`
          : 'ดาดฟ้าเปิดโล่งหลังคาใส มองเห็นโค้งน้ำและแสงไฟเมืองยามฝนซา',
        isSubRoom: true,
      },
      {
        name: 'ห้องเก็บเอกสารและคลังเมล็ดกาแฟ',
        description: 'ห้องแคบหลังเคาน์เตอร์ มีตู้เหล็กเก่าเก็บแฟ้มบัญชีและกล่องของสะสม',
        isSubRoom: true,
      },
      {
        name: 'ท่าเรือไม้ด้านหลังร้าน',
        description: 'ทางเดินไม้ทอดลงสู่ริมน้ำ มีโคมไฟสีส้มสว่างอยู่ดวงเดียว',
        isSubRoom: false,
      },
    ]);
    showToast('AI เสนอจุดเชื่อมต่อ 3 พื้นที่ใหม่แล้ว');
  };

  const handleScanSceneSim = () => {
    const newItem = createWorldInventoryItem({
      kind: 'item',
      name: 'กุญแจทองเหลืองห้องเก็บเอกสาร',
      description: 'ซ่อนอยู่ในซองกระดาษสีน้ำตาลใต้แฟ้มสัญญา',
      owner: 'ฉากกลาง',
      qty: 1,
    });
    const exists = w.inventory.some((i: any) => i.name === newItem.name);
    onChangeWorld({
      ...w,
      inventory: exists ? w.inventory : [newItem, ...w.inventory],
    });
    showToast(`สแกนฉากล่าสุด (${cfg.scanDepth} แชท) สำเร็จ! พบสิ่งของใหม่ในฉาก`);
  };

  const owners = ['all', 'ฉากกลาง', ...new Set(w.inventory.map((i: any) => i.owner).filter((o: string) => o && o !== 'ฉากกลาง'))];
  const matchesOwner = (item: any) => bagOwner === 'all' || item.owner === bagOwner;
  const bagItems = w.inventory.filter((i: any) => i.kind === 'item' && matchesOwner(i));
  const bodyItems = w.inventory.filter((i: any) => i.kind === 'body' && matchesOwner(i));
  const wearItems = w.inventory.filter((i: any) => (i.kind === 'wardrobe' || i.kind === 'environment') && matchesOwner(i));

  return (
    <div className="space-y-3.5">
      {/* Header Summary */}
      <div className="rounded-2xl border sc-hairline p-3.5 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-10 h-10 rounded-xl sc-squircle-icon inline-flex items-center justify-center shrink-0">
              <MapIcon className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <div className="text-[13.5px] font-bold truncate">แผนที่ฉากและกระเป๋าด่วน</div>
              <div className="text-[11px] sc-text-muted truncate">
                {breadcrumb} · {w.locations.length} สถานที่ · {itemCount} สิ่งของ · {bodyCount} สถานะร่างกาย
              </div>
            </div>
          </div>
          <MiniToggle checked={enabled} onChange={onToggle} label="เปิดปิด World" />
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
            value={cfg.scanDepth}
            onChange={(e) => onUpdateConfig({ scanDepth: Number(e.target.value) })}
            className="rounded-xl border sc-hairline px-2 py-1.5 text-xs font-mono-tabular"
            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
          >
            {WORLD_SCAN_DEPTHS.map((d) => (
              <option key={d} value={d}>
                สแกน {d} แชท
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary Segmented Switch */}
      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'map', label: 'แผนที่ฉาก', icon: Compass },
          { id: 'bag', label: 'กระเป๋า & สถานะ', icon: Briefcase },
          { id: 'kb', label: `คลังโลก (${w.knowledgeBase.length})`, icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as any)}
              className={`flex-1 py-2 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ─── TAB 1: LIVING SCENE ATLAS ─── */}
      {subTab === 'map' && (
        <div className="space-y-3.5">
          {/* HERO CURRENT COORDINATE CARD */}
          <div className="rounded-2xl p-4 space-y-3 sc-hero-surface">
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-xl sc-squircle-icon inline-flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold sc-accent-text">
                  พิกัดปัจจุบัน · ส่งผังโลก <span className="font-mono-tabular">{directive.tokens}t</span>
                </div>
                <div className="text-[15.5px] font-extrabold leading-snug mt-0.5">{breadcrumb}</div>
                {activeLoc?.present?.length > 0 && (
                  <div className="text-xs sc-text-muted mt-1 inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    {activeLoc.present.join(' · ')}
                  </div>
                )}
              </div>
            </div>

            {/* Always-On Spatial Atlas Injection Toggle + Mode */}
            <label
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl border sc-hairline text-xs cursor-pointer"
              style={{ background: 'var(--sc-input-bg)' }}
            >
              <input
                type="checkbox"
                checked={w.alwaysInjectAtlas}
                onChange={(e) => {
                  onChangeWorld({ ...w, alwaysInjectAtlas: e.target.checked });
                  showToast(
                    e.target.checked
                      ? 'เปิดส่งผังสถานที่ทั้งหมดให้ AI จำเสมอแล้ว'
                      : 'ปิดส่งผังต้นไม้ทั้งหมด (เหลือเฉพาะพิกัดปัจจุบัน)'
                  );
                }}
                className="w-4 h-4 accent-current"
              />
              <span>ส่งผังสถานที่ทั้งหมดให้ AI จำเสมอ (กันแต่งผังผิด/สร้างที่ซ้ำ)</span>
            </label>

            {w.alwaysInjectAtlas && (
              <select
                value={w.atlasInjectMode}
                onChange={(e) => onChangeWorld({ ...w, atlasInjectMode: e.target.value })}
                className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {ATLAS_INJECT_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            )}

            <label
              className="flex items-center gap-2.5 px-3 py-2 rounded-xl border sc-hairline text-xs cursor-pointer"
              style={{ background: 'var(--sc-input-bg)' }}
            >
              <input
                type="checkbox"
                checked={w.travelNarration}
                onChange={(e) => onChangeWorld({ ...w, travelNarration: e.target.checked })}
                className="w-4 h-4 accent-current"
              />
              <span>ใส่คำบรรยายเดินทางลงช่องพิมพ์อัตโนมัติ</span>
            </label>

            <button
              type="button"
              onClick={handleScanSceneSim}
              className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.98] transition-transform"
            >
              <Sparkles className="w-4 h-4" />
              สแกนฉากล่าสุด (AI · {cfg.scanDepth} แชท)
            </button>

            {editingCtx ? (
              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={ctxDesc}
                  onChange={(e) => setCtxDesc(e.target.value)}
                  className="w-full rounded-xl border sc-hairline p-2.5 text-xs outline-none"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                />
                <input
                  value={ctxPresent}
                  onChange={(e) => setCtxPresent(e.target.value)}
                  placeholder="ตัวละครในฉาก (คั่นด้วยจุลภาค)"
                  className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (!activeLoc) return;
                      const present = ctxPresent.split(',').map((s) => s.trim()).filter(Boolean);
                      onChangeWorld({
                        ...w,
                        locations: w.locations.map((l: any) =>
                          l.id === activeLoc.id ? { ...l, description: ctxDesc, present } : l
                        ),
                      });
                      setEditingCtx(false);
                      showToast('อัปเดตบริบทฉากปัจจุบันแล้ว');
                    }}
                    className="flex-1 sc-accent-bg py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    บันทึกบริบท
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCtx(false)}
                    className="px-3 py-2 rounded-xl border sc-hairline text-xs cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-end justify-between gap-2.5">
                <p className="text-xs sc-text-muted leading-relaxed flex-1">
                  {activeLoc?.description || 'ยังไม่มีคำบรรยายบริบทของฉากนี้'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCtxDesc(activeLoc?.description || '');
                    setCtxPresent((activeLoc?.present || []).join(', '));
                    setEditingCtx(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[11.5px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  <Edit3 className="w-3 h-3" />
                  แก้บริบท
                </button>
              </div>
            )}
          </div>

          {/* HIERARCHICAL MULTI-LEVEL ZONE › FLOOR › ROOM ATLAS + ZERO-API VISUAL BLUEPRINT */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
              <div>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 sc-accent-text" />
                  ผังโครงสร้างสถานที่ ({w.locations.length} จุด)
                </div>
                <div className="text-[10.5px] sc-text-muted">ย่อ-ขยายได้ไม่รก · วาดผังอัตโนมัติ 0 API · กันชื่อซ้ำ</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                {parentIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCollapsedIds(parentIds)}
                      className="px-2 py-1 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      ย่อทั้งหมด
                    </button>
                    <button
                      type="button"
                      onClick={() => setCollapsedIds([])}
                      className="px-2 py-1 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      ขยายทั้งหมด
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const res = deduplicateWorldLocations(w.locations, w.currentLocationId);
                    onChangeWorld({ ...w, locations: res.locations, currentLocationId: res.currentLocationId });
                    showToast(
                      res.mergedCount > 0 ? `ตรวจรวมสถานที่ซ้ำ ${res.mergedCount} จุดเรียบร้อย` : 'แผนที่สะอาดดีแล้ว ไม่มีชื่อซ้ำ'
                    );
                  }}
                  className="px-2 py-1 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  ตรวจรวมที่ซ้ำ
                </button>
              </div>
            </div>

            {/* View Mode Toggle: Zero-API Visual Blueprint vs Collapsible Tree */}
            <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
              <button
                type="button"
                onClick={() => setMapViewMode('visual')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  mapViewMode === 'visual' ? 'sc-accent-bg' : 'sc-text-muted'
                }`}
              >
                <Network className="w-3.5 h-3.5" />
                แผนที่ภาพ (0 API)
              </button>
              <button
                type="button"
                onClick={() => setMapViewMode('tree')}
                className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  mapViewMode === 'tree' ? 'sc-accent-bg' : 'sc-text-muted'
                }`}
              >
                <ListTree className="w-3.5 h-3.5" />
                รายการย่อขยาย
              </button>
            </div>

            {/* MODE A: ZERO-API INTERACTIVE ARCHITECTURAL BLUEPRINT SVG MAP */}
            {mapViewMode === 'visual' && (
              <div className="rounded-2xl overflow-hidden sc-bp-frame-surface">
                <div
                  className="flex items-center justify-between gap-2 px-3 py-2 border-b sc-hairline text-[11px] flex-wrap"
                  style={{ background: 'var(--sc-card)' }}
                >
                  <span className="sc-text-muted">แตะห้องเพื่อดูข้อมูล / ย้ายฉาก · แตะปุ่มมุมขวาเพื่อย่อขยาย</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setMapZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                      className="w-7 h-7 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                      aria-label="ซูมออก"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono-tabular text-[11px] w-9 text-center">{Math.round(mapZoom * 100)}%</span>
                    <button
                      type="button"
                      onClick={() => setMapZoom((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))))}
                      className="w-7 h-7 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                      aria-label="ซูมเข้า"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapZoom(1)}
                      className="w-7 h-7 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                      aria-label="รีเซ็ตซูม"
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="overflow-auto max-h-[360px] p-2.5">
                  <div
                    className="inline-block origin-top-left transition-transform duration-150"
                    style={{ transform: `scale(${mapZoom})` }}
                  >
                    <svg
                      viewBox={`0 0 ${blueprint.width} ${blueprint.height}`}
                      width={blueprint.width}
                      height={blueprint.height}
                      className="block select-none"
                      role="img"
                      aria-label="ผังแผนที่สถานที่แบบภาพ"
                    >
                      <defs>
                        <pattern id="sc_prev_bp_grid" width="24" height="24" patternUnits="userSpaceOnUse">
                          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--sc-border)" strokeWidth="0.6" opacity="0.42" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill="url(#sc_prev_bp_grid)" rx="14" />
                      {/* Compass Watermark */}
                      <g opacity="0.24" transform={`translate(${blueprint.width - 36}, 14)`}>
                        <circle cx="12" cy="12" r="10" fill="none" stroke="var(--sc-text-muted)" strokeWidth="1" />
                        <path d="M12 4l2.5 8-2.5 8-2.5-8z" fill="var(--sc-accent)" />
                        <text x="12" y="3" textAnchor="middle" fontSize="7" fontWeight="700" fill="var(--sc-text-muted)">N</text>
                      </g>

                      {/* Zone Compounds */}
                      {blueprint.zoneGroups.map((z: any) => (
                        <g key={z.id}>
                          <rect
                            x={z.x}
                            y={z.y}
                            width={z.w}
                            height={z.h}
                            rx="16"
                            fill={
                              z.isActiveZone
                                ? 'color-mix(in srgb, var(--sc-accent) 7%, var(--sc-surface))'
                                : 'color-mix(in srgb, var(--sc-surface) 75%, transparent)'
                            }
                            stroke={
                              z.isActiveZone
                                ? 'color-mix(in srgb, var(--sc-accent) 44%, var(--sc-border))'
                                : 'var(--sc-border)'
                            }
                            strokeWidth={z.isActiveZone ? 1.3 : 1}
                            strokeDasharray={z.isActiveZone ? undefined : '4 4'}
                          />
                          <text
                            x={z.x + 12}
                            y={z.y + 16}
                            fontSize="10.5"
                            fontWeight="700"
                            fill={z.isActiveZone ? 'var(--sc-accent)' : 'var(--sc-text-muted)'}
                          >
                            {z.title.length > 26 ? `${z.title.slice(0, 25)}…` : z.title} · {z.totalCount} จุด
                          </text>
                        </g>
                      ))}

                      {/* Architectural Bezier Edges */}
                      {blueprint.edges.map((e: any) => (
                        <path
                          key={`${e.fromId}_${e.toId}`}
                          d={e.d}
                          fill="none"
                          stroke={
                            e.isActivePath
                              ? 'var(--sc-accent)'
                              : 'color-mix(in srgb, var(--sc-text-muted) 42%, transparent)'
                          }
                          strokeWidth={e.isActivePath ? 2.4 : 1.4}
                          strokeDasharray={e.isActivePath ? undefined : '4 3'}
                          strokeLinecap="round"
                        />
                      ))}

                      {/* Interactive Room Nodes */}
                      {blueprint.nodes.map((n: any) => {
                        const isSel = n.id === effectiveSelectedId;
                        const subText = n.isCurrent
                          ? '★ อยู่ที่นี่'
                          : n.present.length
                            ? n.present.join(', ')
                            : n.description || (n.depth === 0 ? 'โซนหลัก' : n.depth === 1 ? 'ชั้น / ส่วน' : 'ห้องย่อย');
                        return (
                          <g
                            key={n.id}
                            onClick={() => setSelectedMapNodeId(n.id)}
                            className="cursor-pointer"
                          >
                            <rect
                              x={n.x}
                              y={n.y}
                              width={n.w}
                              height={n.h}
                              rx="12"
                              fill={
                                n.isCurrent
                                  ? 'color-mix(in srgb, var(--sc-accent) 16%, var(--sc-card))'
                                  : isSel
                                    ? 'color-mix(in srgb, var(--sc-accent2) 12%, var(--sc-card))'
                                    : 'var(--sc-card)'
                              }
                              stroke={
                                n.isCurrent
                                  ? 'var(--sc-accent)'
                                  : isSel
                                    ? 'var(--sc-accent2)'
                                    : 'var(--sc-border)'
                              }
                              strokeWidth={n.isCurrent || isSel ? 2 : 1}
                            />
                            <g transform={`translate(${n.x + 9}, ${n.y + 15})`}>
                              <rect
                                x="0"
                                y="0"
                                width="28"
                                height="28"
                                rx="8"
                                fill={
                                  n.isCurrent
                                    ? 'color-mix(in srgb, var(--sc-accent) 22%, transparent)'
                                    : 'var(--sc-input-bg)'
                                }
                              />
                              <svg
                                x="5"
                                y="5"
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke={n.isCurrent ? 'var(--sc-accent)' : 'var(--sc-text)'}
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                dangerouslySetInnerHTML={{ __html: getLocationGlyphSvgPaths(n.glyph) }}
                              />
                            </g>
                            <text x={n.x + 44} y={n.y + 25} fontSize="11.5" fontWeight="700" fill="var(--sc-text)">
                              {n.name.length > 14 ? `${n.name.slice(0, 13)}…` : n.name}
                            </text>
                            <text
                              x={n.x + 44}
                              y={n.y + 42}
                              fontSize="9.5"
                              fill={n.isCurrent ? 'var(--sc-accent)' : 'var(--sc-text-muted)'}
                            >
                              {subText.length > 17 ? `${subText.slice(0, 16)}…` : subText}
                            </text>
                            {n.isCurrent && (
                              <circle
                                cx={n.x + n.w - 12}
                                cy={n.y + 12}
                                r="4.5"
                                fill="var(--sc-accent)"
                                className="sc-bp-beacon-preview"
                              />
                            )}
                            {n.childCount > 0 && (
                              <g
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleCollapseLoc(n.id);
                                }}
                                className="cursor-pointer"
                              >
                                <rect
                                  x={n.x + n.w - 28}
                                  y={n.y + n.h - 19}
                                  width="24"
                                  height="16"
                                  rx="8"
                                  fill={n.isCollapsed ? 'var(--sc-accent)' : 'var(--sc-surface-alt)'}
                                  stroke={n.isCollapsed ? 'transparent' : 'var(--sc-border)'}
                                />
                                <text
                                  x={n.x + n.w - 16}
                                  y={n.y + n.h - 8}
                                  textAnchor="middle"
                                  fontSize="9.5"
                                  fontWeight="800"
                                  fill={n.isCollapsed ? 'var(--sc-accent-fg)' : 'var(--sc-text)'}
                                >
                                  {n.isCollapsed ? `+${n.descendantCount}` : '−'}
                                </text>
                              </g>
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* Selected Room Inspector Bar */}
                {selectedLoc && (
                  <div className="p-3 border-t sc-hairline space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold sc-accent-text">
                          {getLocationBreadcrumb(w.locations, selectedLoc.id) || selectedLoc.name}
                        </div>
                        <div className="text-sm font-extrabold mt-0.5">
                          {selectedLoc.name}
                          {selectedLoc.id === w.currentLocationId && (
                            <span className="ml-1.5 text-xs sc-accent-text">★ อยู่ที่นี่</span>
                          )}
                        </div>
                        {selectedLoc.description && (
                          <p className="text-xs sc-text-muted mt-0.5 leading-relaxed">{selectedLoc.description}</p>
                        )}
                        {selectedLoc.present?.length > 0 && (
                          <div className="text-[11px] sc-text-muted mt-1 inline-flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {selectedLoc.present.join(' · ')}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeWorld({
                            ...w,
                            locations: w.locations.map((l: any) =>
                              l.id === selectedLoc.id ? { ...l, pinned: !l.pinned } : l
                            ),
                          })
                        }
                        className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer shrink-0"
                        style={{ color: selectedLoc.pinned ? 'var(--sc-accent)' : 'var(--sc-text-muted)' }}
                        aria-label="ปักหมุด"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {selectedLoc.id === w.currentLocationId ? (
                        <span
                          className="px-3 py-1.5 rounded-xl border sc-hairline text-xs font-semibold sc-text-muted inline-flex items-center gap-1"
                          style={{ background: 'var(--sc-input-bg)' }}
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          อยู่ที่นี่แล้ว
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleTravel(selectedLoc.id)}
                          className="sc-accent-bg px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          ไปที่นี่
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setNewLocParent(selectedLoc.id);
                          showToast(`เลือก "${selectedLoc.name}" เป็นโซนแม่แล้ว — กรอกชื่อห้องย่อยด้านล่างได้เลย`);
                        }}
                        className="px-2.5 py-1.5 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                        style={{ background: 'var(--sc-surface-alt)' }}
                      >
                        + ห้องย่อย
                      </button>
                      {selectedOrdered && selectedOrdered.childCount > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleCollapseLoc(selectedLoc.id)}
                          className="px-2.5 py-1.5 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                          style={{ background: 'var(--sc-surface-alt)' }}
                        >
                          {collapsedIds.includes(selectedLoc.id)
                            ? `ขยาย (${selectedOrdered.childCount})`
                            : 'ย่อห้องลูก'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* MODE B: COLLAPSIBLE MULTI-LEVEL TREE LIST */}
            {mapViewMode === 'tree' &&
              visibleNodes.map(({ node: loc, depth, childCount, descendantCount, isCollapsed }: any) => {
                const isCurrent = loc.id === w.currentLocationId;
                const depthTag = depthLabels[Math.min(depth, depthLabels.length - 1)];
                const indentPx = Math.min(depth, 3) * 14;
                return (
                  <div
                    key={loc.id}
                    className="rounded-2xl border p-3.5 space-y-2.5"
                    style={{
                      marginLeft: indentPx,
                      background: isCurrent
                        ? 'color-mix(in srgb, var(--sc-accent) 7%, var(--sc-card))'
                        : 'var(--sc-card)',
                      borderColor: isCurrent
                        ? 'color-mix(in srgb, var(--sc-accent) 55%, var(--sc-border))'
                        : 'var(--sc-border)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0 flex-1">
                        {childCount > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleCollapseLoc(loc.id)}
                            className="w-7 h-7 rounded-lg border sc-hairline inline-flex items-center justify-center shrink-0 mt-0.5 cursor-pointer"
                            style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text-muted)' }}
                            aria-label={isCollapsed ? 'ขยายห้องย่อย' : 'ย่อห้องย่อย'}
                          >
                            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[13.5px] font-bold">{loc.name}</span>
                            <span className="text-[10.5px] sc-text-muted">· {depthTag}</span>
                            {isCollapsed && (
                              <span className="text-[11px] font-mono-tabular font-bold sc-accent-text">
                                · ซ่อนอยู่ {descendantCount} จุด
                              </span>
                            )}
                            {isCurrent && <span className="text-[11px] font-bold sc-accent-text">★ อยู่ที่นี่</span>}
                          </div>
                          {loc.description && <p className="text-xs sc-text-muted mt-1 leading-relaxed">{loc.description}</p>}
                          {loc.present?.length > 0 && (
                            <div className="text-[11px] sc-text-muted mt-1.5 inline-flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              {loc.present.join(' · ')}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeWorld({
                              ...w,
                              locations: w.locations.map((l: any) => (l.id === loc.id ? { ...l, pinned: !l.pinned } : l)),
                            })
                          }
                          className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer"
                          style={{ color: loc.pinned ? 'var(--sc-accent)' : 'var(--sc-text-muted)' }}
                          aria-label="ปักหมุด"
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const remaining = w.locations.filter((l: any) => l.id !== loc.id);
                            onChangeWorld({
                              ...w,
                              locations: remaining,
                              currentLocationId: w.currentLocationId === loc.id ? remaining[0]?.id || '' : w.currentLocationId,
                            });
                          }}
                          className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center sc-text-muted cursor-pointer"
                          aria-label="ลบสถานที่"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t sc-hairline">
                      {isCurrent ? (
                        <span
                          className="px-3 py-1.5 rounded-xl border sc-hairline text-xs font-semibold sc-text-muted inline-flex items-center gap-1"
                          style={{ background: 'var(--sc-input-bg)' }}
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          อยู่ที่นี่แล้ว
                        </span>
                      ) : (
                      <button
                        type="button"
                        onClick={() => handleTravel(loc.id)}
                        className="sc-accent-bg px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        ไปที่นี่
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setNewLocParent(loc.id);
                        showToast(`เลือก "${loc.name}" เป็นโซนแม่แล้ว — กรอกชื่อชั้น/ห้องย่อยด้านล่าง`);
                      }}
                      className="px-2.5 py-1.5 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      + ชั้น/ห้องย่อย
                    </button>

                    <select
                      value={loc.parentId || ''}
                      onChange={(e) => {
                        if (wouldCreateLocationCycle(w.locations, loc.id, e.target.value)) {
                          showToast('ไม่สามารถย้ายเข้าไปในห้องย่อยของตัวเองได้');
                          return;
                        }
                        onChangeWorld({
                          ...w,
                          locations: w.locations.map((l: any) => (l.id === loc.id ? { ...l, parentId: e.target.value } : l)),
                        });
                      }}
                      className="flex-1 min-w-[120px] rounded-xl border sc-hairline px-2 py-1.5 text-[11.5px]"
                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                    >
                      <option value="">โซนระดับบนสุด</option>
                      {w.locations
                        .filter((o: any) => o.id !== loc.id && !wouldCreateLocationCycle(w.locations, loc.id, o.id))
                        .map((o: any) => (
                          <option key={o.id} value={o.id}>
                            อยู่ใน: {getLocationBreadcrumb(w.locations, o.id) || o.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          {/* AI CONNECTED EXPLORER */}
          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <input
              value={exploreHint}
              onChange={(e) => setExploreHint(e.target.value)}
              placeholder="ทิศทางที่อยากสำรวจ เช่น ระเบียงหลังบ้าน, ห้องทำงานชั้น 2..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <button
              type="button"
              onClick={handleSuggestConnected}
              className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              ให้ AI เสนอจุดเชื่อม (ห้ามซ้ำเดิม)
            </button>
            {suggestions.length > 0 && (
              <div className="space-y-2 pt-1">
                {suggestions.map((s, idx) => (
                  <div key={idx} className="p-3 rounded-xl border sc-hairline space-y-2" style={{ background: 'var(--sc-input-bg)' }}>
                    <div className="text-xs font-bold">{s.name}</div>
                    <div className="text-[11px] sc-text-muted">{s.description}</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const up = upsertWorldLocation(
                            w,
                            {
                              name: s.name,
                              parentId: s.isSubRoom ? w.currentLocationId : '',
                              description: s.description,
                              pinned: true,
                            },
                            { mergeOnDuplicate: true }
                          );
                          onChangeWorld(up.world);
                          setSuggestions((prev) => prev.filter((_, i) => i !== idx));
                          showToast(up.wasMerged ? `อัปเดตจุดเดิม "${s.name}" (ไม่สร้างซ้ำ)` : `เพิ่ม "${s.name}" ลงแผนที่แล้ว`);
                        }}
                        className="flex-1 py-1.5 rounded-lg border sc-hairline text-xs font-semibold cursor-pointer"
                        style={{ background: 'var(--sc-surface)' }}
                      >
                        เพิ่มลงแผนที่
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const up = upsertWorldLocation(
                            w,
                            {
                              name: s.name,
                              parentId: s.isSubRoom ? w.currentLocationId : '',
                              description: s.description,
                              pinned: true,
                            },
                            { mergeOnDuplicate: true }
                          );
                          const res = travelToWorldLocation(up.world, up.node?.id || '', { withNarration: w.travelNarration });
                          onChangeWorld(res.world);
                          if (res.narration) onInsertToChat(res.narration);
                          setSuggestions((prev) => prev.filter((_, i) => i !== idx));
                          showToast(`เพิ่มและเดินทางไปยัง "${s.name}" แล้ว`);
                        }}
                        className="flex-1 sc-accent-bg py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                      >
                        เพิ่มและไปเลย
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* MANUAL ADD ROOM */}
          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="text-xs font-bold">+ เพิ่มโซน / ชั้น / ห้องย่อยเอง (กันชื่อซ้ำอัตโนมัติ)</div>
            <input
              value={newLocName}
              onChange={(e) => setNewLocName(e.target.value)}
              placeholder="ชื่อสถานที่ เช่น ระเบียงหลังบ้าน หรือลองพิมพ์ 'ห้องครัว' เพื่อทดสอบกันซ้ำ"
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <select
              value={newLocParent}
              onChange={(e) => setNewLocParent(e.target.value)}
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              <option value="">โซนระดับบนสุด (ไม่มีโซนแม่)</option>
              {orderedNodes.map(({ node: l, depth }: any) => (
                <option key={l.id} value={l.id}>
                  {'— '.repeat(depth)}
                  {getLocationBreadcrumb(w.locations, l.id) || l.name}
                </option>
              ))}
            </select>
            <input
              value={newLocDesc}
              onChange={(e) => setNewLocDesc(e.target.value)}
              placeholder="คำอธิบายบรรยากาศหรือรายละเอียดในพื้นที่..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleAddLocation(false)}
                className="flex-1 py-2.5 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--sc-surface-alt)' }}
              >
                เพิ่มลงแผนที่
              </button>
              <button
                type="button"
                onClick={() => handleAddLocation(true)}
                className="flex-1 sc-accent-bg py-2.5 rounded-xl text-xs font-bold cursor-pointer"
              >
                เพิ่มและไปเลย
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: TACTICAL BAG & CHARACTER STATUS ─── */}
      {subTab === 'bag' && (
        <div className="space-y-3.5">
          {/* Owner Filter Strip */}
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {owners.map((o: any) => (
              <button
                key={o}
                type="button"
                onClick={() => setBagOwner(o)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                  bagOwner === o ? 'sc-accent-bg' : 'border sc-hairline sc-text-muted'
                }`}
                style={bagOwner === o ? undefined : { background: 'var(--sc-card)' }}
              >
                {o === 'all' ? 'ทั้งหมด' : o}
              </button>
            ))}
          </div>

          {/* Inventory Items */}
          <div className="space-y-2.5">
            <div className="flex justify-between items-center px-1">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 sc-accent-text" />
                สิ่งของในกระเป๋าและอุปกรณ์ที่ถือ
              </div>
              <span className="text-[11px] font-mono-tabular sc-text-muted">{bagItems.length} รายการ</span>
            </div>

            {bagItems.length === 0 ? (
              <div className="rounded-2xl border sc-hairline p-4 text-xs sc-text-muted text-center" style={{ background: 'var(--sc-card)' }}>
                ยังไม่มีสิ่งของในหมวดนี้ เพิ่มด้านล่างหรือกดสแกนฉากล่าสุด
              </div>
            ) : (
              bagItems.map((item: any) => (
                <div
                  key={item.id}
                  className="rounded-2xl border p-3.5 space-y-2.5"
                  style={{
                    background: item.equipped
                      ? 'color-mix(in srgb, var(--sc-accent) 7%, var(--sc-card))'
                      : 'var(--sc-card)',
                    borderColor: item.equipped
                      ? 'color-mix(in srgb, var(--sc-accent) 50%, var(--sc-border))'
                      : 'var(--sc-border)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex gap-2.5 min-w-0">
                      <span className="w-10 h-10 rounded-xl sc-squircle-icon inline-flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-bold">
                          {item.name}
                          {item.equipped && <span className="text-[11px] sc-accent-text ml-1.5">· กำลังถือ</span>}
                        </div>
                        <div className="text-[11.5px] sc-text-muted mt-0.5">
                          {item.owner}
                          {item.description ? ` · ${item.description}` : ''}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChangeWorld({ ...w, inventory: w.inventory.filter((x: any) => x.id !== item.id) })}
                      className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center sc-text-muted cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t sc-hairline">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeWorld({
                          ...w,
                          inventory: w.inventory
                            .map((x: any) => (x.id === item.id ? { ...x, qty: x.qty - 1 } : x))
                            .filter((x: any) => x.qty > 0),
                        })
                      }
                      className="w-8 h-8 rounded-lg border sc-hairline font-bold cursor-pointer"
                      style={{ background: 'var(--sc-input-bg)' }}
                    >
                      −
                    </button>
                    <span className="font-mono-tabular text-xs font-bold px-1">×{item.qty}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeWorld({
                          ...w,
                          inventory: w.inventory.map((x: any) => (x.id === item.id ? { ...x, qty: x.qty + 1 } : x)),
                        })
                      }
                      className="w-8 h-8 rounded-lg border sc-hairline font-bold cursor-pointer"
                      style={{ background: 'var(--sc-input-bg)' }}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeWorld({
                          ...w,
                          inventory: w.inventory.map((x: any) => (x.id === item.id ? { ...x, equipped: !x.equipped } : x)),
                        })
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                        item.equipped ? 'sc-accent-bg' : 'border sc-hairline'
                      }`}
                      style={item.equipped ? undefined : { background: 'var(--sc-surface-alt)' }}
                    >
                      {item.equipped ? 'ถืออยู่' : 'ถือ'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onInsertToChat(`*หยิบ "${item.name}" ขึ้นมาดู${item.description ? ` (${item.description})` : ''}*`);
                        showToast(`ใส่ "${item.name}" ลงช่องพิมพ์ #send_textarea แล้ว`);
                      }}
                      className="px-3 py-1.5 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      ลงช่องพิมพ์
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const res = consumeInventoryItem(w, item.id);
                        onChangeWorld(res.world);
                        if (res.narration) onInsertToChat(res.narration);
                        showToast(`ใช้ "${item.name}" 1 ชิ้น (เหลือ ${res.remaining}) + ใส่คำบรรยายลงช่องพิมพ์แล้ว`);
                      }}
                      className="sc-accent-bg px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer active:scale-95 transition-transform"
                    >
                      ใช้ 1 ชิ้น
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Body Conditions */}
          <div className="space-y-2">
            <div className="flex justify-between items-center px-1">
              <div className="text-xs font-bold flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 sc-accent-text" />
                สถานะร่างกายและอาการบาดเจ็บ
              </div>
              <span className="text-[11px] font-mono-tabular sc-text-muted">{bodyItems.length} รายการ</span>
            </div>
            {bodyItems.length === 0 ? (
              <div className="rounded-2xl border sc-hairline p-4 text-xs sc-text-muted" style={{ background: 'var(--sc-card)' }}>
                สภาพร่างกายปกติ ไม่มีอาการบาดเจ็บหรือสถานะพิเศษที่บันทึกไว้
              </div>
            ) : (
              bodyItems.map((b: any) => (
                <div
                  key={b.id}
                  className="rounded-2xl border sc-hairline p-3.5 flex items-center justify-between gap-2"
                  style={{ background: 'var(--sc-card)' }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold">
                      {b.name} · <span className="sc-accent-text">{b.owner}</span>
                    </div>
                    <div className="text-[11px] sc-text-muted mt-0.5">{b.description}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeWorld({ ...w, inventory: w.inventory.filter((x: any) => x.id !== b.id) })}
                    className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center sc-text-muted cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Wardrobe & Environment */}
          <div className="space-y-2">
            <div className="text-xs font-bold px-1">เครื่องแต่งกายและสิ่งแวดล้อมฉาก</div>
            {wearItems.map((o: any) => (
              <div
                key={o.id}
                className="rounded-2xl border sc-hairline p-3.5 flex items-center justify-between gap-2.5"
                style={{ background: 'var(--sc-card)' }}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-10 h-10 rounded-xl sc-squircle-icon inline-flex items-center justify-center shrink-0">
                    {o.kind === 'wardrobe' ? <Shirt className="w-4 h-4" /> : <CloudSun className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {o.name} · <span className="sc-text-muted font-normal">{o.kind === 'wardrobe' ? 'เครื่องแต่งกาย' : 'สภาพแวดล้อม'}</span>
                    </div>
                    <div className="text-[11px] sc-text-muted truncate mt-0.5">{o.description}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeWorld({ ...w, inventory: w.inventory.filter((x: any) => x.id !== o.id) })}
                  className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center sc-text-muted cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Add New Inventory / Status */}
          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="text-xs font-bold">+ เพิ่มสิ่งของหรือสถานะใหม่</div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={invKind}
                onChange={(e) => setInvKind(e.target.value as any)}
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                <option value="item">สิ่งของในกระเป๋า</option>
                <option value="body">สถานะร่างกาย/บาดเจ็บ</option>
                <option value="wardrobe">เครื่องแต่งกาย</option>
                <option value="environment">สิ่งแวดล้อมฉาก</option>
              </select>
              <input
                value={invOwner}
                onChange={(e) => setInvOwner(e.target.value)}
                placeholder="เจ้าของ เช่น คิริน / ฉากกลาง"
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
            </div>
            <div className="flex gap-2">
              <input
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                placeholder="ชื่อรายการ..."
                className="flex-1 rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
              <input
                type="number"
                min={1}
                value={invQty}
                onChange={(e) => setInvQty(Number(e.target.value))}
                className="w-16 rounded-xl border sc-hairline px-2 py-2 text-xs font-mono-tabular text-center"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
            </div>
            <input
              value={invDesc}
              onChange={(e) => setInvDesc(e.target.value)}
              placeholder="รายละเอียด..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <button
              type="button"
              onClick={() => {
                if (!invName.trim()) return;
                const item = createWorldInventoryItem({
                  kind: invKind,
                  owner: invOwner || 'ฉากกลาง',
                  name: invName,
                  qty: invQty,
                  description: invDesc,
                });
                onChangeWorld({ ...w, inventory: [item, ...w.inventory] });
                setInvName('');
                setInvDesc('');
                showToast(`เพิ่ม "${item.name}" แล้ว`);
              }}
              className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              เพิ่มเข้ากระเป๋า / สถานะ
            </button>
          </div>
        </div>
      )}

      {/* ─── TAB 3: PERSISTENT WORLD KB + LIVE PROMPT ─── */}
      {subTab === 'kb' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={wCat}
                onChange={(e) => setWCat(e.target.value)}
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {WORLD_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                value={wOwner}
                onChange={(e) => setWOwner(e.target.value)}
                placeholder="เจ้าของ/เกี่ยวข้อง"
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
            </div>
            <input
              value={wName}
              onChange={(e) => setWName(e.target.value)}
              placeholder="ชื่อข้อมูลโลกถาวร..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <textarea
              rows={2}
              value={wDesc}
              onChange={(e) => setWDesc(e.target.value)}
              placeholder="รายละเอียดสำคัญ..."
              className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs outline-none"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            />
            <button
              type="button"
              onClick={() => {
                if (!wName.trim()) return;
                const entry = createWorldKbEntry({ category: wCat, owner: wOwner, name: wName, description: wDesc, active: true });
                onChangeWorld({ ...w, knowledgeBase: [entry, ...w.knowledgeBase] });
                setWName('');
                setWOwner('');
                setWDesc('');
                showToast(`เพิ่ม "${entry.name}" เข้า World KB แล้ว`);
              }}
              className="w-full sc-accent-bg py-2 rounded-xl text-xs font-bold cursor-pointer"
            >
              + บันทึกเข้า Persistent World KB
            </button>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="flex gap-1.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 sc-text-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={kbQuery}
                  onChange={(e) => setKbQuery(e.target.value)}
                  placeholder="ค้นภาษาไทยในคลังโลก..."
                  className="w-full rounded-xl border sc-hairline pl-8 pr-2.5 py-2 text-xs outline-none"
                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                />
              </div>
              <select
                value={kbCat}
                onChange={(e) => setKbCat(e.target.value)}
                className="rounded-xl border sc-hairline px-2 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                <option value="all">ทุกหมวด</option>
                {WORLD_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="divide-y sc-hairline">
              {filteredKb.map((entry: any) => {
                const catLabel = WORLD_CATEGORIES.find((c) => c.id === entry.category)?.label || entry.category;
                const isActive = entry.active !== false;
                return (
                  <div key={entry.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold">
                        [{catLabel}] {entry.name}
                      </div>
                      <div className="text-[11px] sc-text-muted mt-0.5">{entry.description}</div>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeWorld({
                            ...w,
                            knowledgeBase: w.knowledgeBase.map((x: any) => (x.id === entry.id ? { ...x, active: !isActive } : x)),
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          isActive ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                        }`}
                      >
                        {isActive ? 'เปิด' : 'ปิด'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeWorld({
                            ...w,
                            knowledgeBase: w.knowledgeBase.filter((x: any) => x.id !== entry.id),
                          })
                        }
                        className="p-1 sc-text-muted cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
            <div className="flex justify-between text-xs font-bold">
              <span>World Atlas Directive ที่ฉีดเข้า ST</span>
              <span className="font-mono-tabular sc-accent-text">{directive.tokens}t</span>
            </div>
            <pre
              className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed"
              style={{ background: 'var(--sc-input-bg)' }}
            >
              {directive.text}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}

/* ──────────────────────── 3. PROSE v2 PREVIEW (HERO FRESHNESS + HEAT BARS + DIFF) ──────────────────────── */
export function ProseGuardPreviewPane({
  enabled,
  proseConfig,
  onToggle,
  onChangeProse,
  showToast,
}: {
  enabled: boolean;
  proseConfig: any;
  onToggle: (v: boolean) => void;
  onChangeProse: (next: any) => void;
  showToast: (msg: string) => void;
}) {
  const cfg = { ...createDefaultProseConfig(), ...(proseConfig || {}) };
  const [subTab, setSubTab] = useState<'scan' | 'library' | 'rewrite'>('scan');
  const [scanResult, setScanResult] = useState<any>(() => scanLocalThaiProseHeat(SAMPLE_PROSE_CHAT, cfg));
  const [newPhrase, setNewPhrase] = useState('');
  const [newAlt, setNewAlt] = useState('');

  const [sampleReply, setSampleReply] = useState(SAMPLE_PROSE_CHAT[0].mes);
  const paras = useMemo(() => splitParagraphs(sampleReply), [sampleReply]);
  const [paraIdx, setParaIdx] = useState(0);
  const [rwStyle, setRwStyle] = useState<'natural' | 'literary' | 'concise' | 'sensory'>('sensory');
  const [rwDiff, setRwDiff] = useState<{ original: string; rewritten: string; styleLabel: string } | null>(null);

  const directive = useMemo(() => buildProseDirective(cfg), [cfg]);

  const handleRunFreeScan = () => {
    const res = scanLocalThaiProseHeat(SAMPLE_PROSE_CHAT, cfg);
    setScanResult(res);
    showToast(`สแกนภาษาไทยฟรีในเครื่องสำเร็จ (${res.scannedMessages} ข้อความ · พบ ${res.hits.length} คำซ้ำ · 0 API)`);
  };

  const addPhrase = (target: 'perm' | 'cool' | 'wl', phrase: string, alt = '') => {
    const clean = phrase.trim();
    if (!clean) return;
    const next = { ...cfg };
    if (target === 'perm' && !next.bannedPermanent.some((b: any) => b.phrase === clean)) {
      next.bannedPermanent = [{ phrase: clean, alt }, ...next.bannedPermanent];
      showToast(`เพิ่ม "${clean}" เข้าแบนถาวรแล้ว`);
    } else if (target === 'cool' && !next.coolingPool.some((c: any) => c.phrase === clean)) {
      next.coolingPool = [{ phrase: clean, alt, turnsLeft: cfg.coolingTurns || 5 }, ...next.coolingPool];
      showToast(`พักคำว่า "${clean}" ชั่วคราว ${cfg.coolingTurns || 5} เทิร์น`);
    } else if (target === 'wl' && !next.whitelist.includes(clean)) {
      next.whitelist = [...next.whitelist, clean];
      showToast(`ข้าม "${clean}" เข้า Whitelist แล้ว`);
    }
    onChangeProse(next);
    setScanResult(scanLocalThaiProseHeat(SAMPLE_PROSE_CHAT, next));
  };

  const handleSimulateRewrite = () => {
    const orig = paras[paraIdx] || paras[0] || '';
    if (!orig) return;
    const rewrittenMap: Record<string, string> = {
      sensory:
        'ปลายนิ้วของคิรินชะงักค้างอยู่บนขอบโต๊ะไม้ขณะที่เม็ดฝนสาดกระทบกระจกเป็นจังหวะแผ่วเบา เสียงเข็มวินาทีเดินชัดขึ้นท่ามกลางห้องทำงานชั้นสองที่ไร้คำพูด จังหวะหายใจของคุณสะดุดลงเล็กน้อยเมื่อระยะห่างระหว่างทั้งคู่หดสั้นลงจนได้กลิ่นไอดินเย็นจางๆ จากเสื้อโค้ทของเขา',
      literary:
        'คิรินเบนสายตาออกไปยังม่านฝนหลังบานกระจก ปล่อยให้สายน้ำไหลพร่าเลือนแสงไฟยามค่ำคืน ห้องทำงานชั้นสองนิ่งงันจนเหลือเพียงเสียงเวลาที่ค่อยๆ เคลื่อนผ่าน ก่อนที่เงาร่างสูงจะขยับเข้าใกล้ในระยะที่ความเย็นจากชายเสื้อแผ่มาถึงปลายนิ้ว',
      concise:
        'คิรินหันมองสายฝนนอกหน้าต่างอย่างครุ่นคิด ห้องชั้นสองเงียบสนิทจนได้ยินเสียงนาฬิกา ก่อนที่เขาจะก้าวเข้ามาหยุดตรงหน้าในระยะประชิด',
      natural:
        'คิรินเงียบไปครู่หนึ่งแล้วมองออกไปนอกกระจกที่ฝนยังตกไม่หยุด ทั้งห้องเหลือแค่เสียงนาฬิกาเดินเบาๆ พอเขาก้าวเข้ามาใกล้กว่าเดิม คุณก็เผลอเกร็งขึ้นมาโดยไม่รู้ตัว',
    };
    setRwDiff({
      original: orig,
      rewritten: rewrittenMap[rwStyle] || rewrittenMap.natural,
      styleLabel: (PROSE_REWRITE_STYLES as any)[rwStyle]?.label || rwStyle,
    });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = parseProseBanLibrary(await file.text());
      onChangeProse({ ...cfg, bannedPermanent: imported.bannedPermanent, whitelist: imported.whitelist });
      showToast(`นำเข้าคำแบน ${imported.bannedPermanent.length} คำแล้ว`);
    } catch {
      showToast('ไฟล์ Prose Library JSON ไม่ถูกต้อง');
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="rounded-2xl border sc-hairline p-3.5 flex items-center justify-between gap-2" style={{ background: 'var(--sc-card)' }}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-10 h-10 rounded-xl sc-squircle-icon inline-flex items-center justify-center shrink-0">
            <Feather className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="text-[13.5px] font-bold truncate">Prose Guard · คุมสำนวนภาษาไทย</div>
            <div className="text-[11px] sc-text-muted font-mono-tabular">
              ฉีดจริง Top {directive.injectedCount}/{cfg.topNCap} (กัน Pink Elephant) · {directive.tokens}t
            </div>
          </div>
        </div>
        <MiniToggle checked={enabled} onChange={onToggle} label="เปิดปิด Prose" />
      </div>

      <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
        {[
          { id: 'scan', label: `สแกนฟรี (${scanResult?.hits?.length || 0})` },
          { id: 'library', label: `คลังคำ (${cfg.bannedPermanent.length + cfg.coolingPool.length})` },
          { id: 'rewrite', label: 'Rewriter Diff' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id as any)}
            className={`flex-1 py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              subTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {subTab === 'scan' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl p-4 space-y-3 sc-hero-surface">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold sc-accent-text">Zero-Cost Local Thai Heat Detector</div>
                <div className="text-[15px] font-extrabold mt-0.5">สแกนคำซ้ำภาษาไทยฟรีในเครื่อง (0 API)</div>
              </div>
              <span className="font-mono-tabular text-xs font-bold sc-accent-text">{scanResult?.hits?.length || 0} คำซ้ำ</span>
            </div>
            <div className="flex gap-2">
              <select
                value={cfg.scanDepth}
                onChange={(e) => onChangeProse({ ...cfg, scanDepth: Number(e.target.value) })}
                className="flex-1 rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {PROSE_SCAN_DEPTHS.map((d) => (
                  <option key={d} value={d}>
                    สแกนคำตอบ AI ล่าสุด {d} ข้อความ
                  </option>
                ))}
              </select>
              <button type="button" onClick={handleRunFreeScan} className="sc-accent-bg px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
                สแกนฟรีตอนนี้
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {(scanResult?.hits || []).map((h: any) => (
              <div key={h.phrase} className="rounded-2xl border sc-hairline p-3.5 space-y-2" style={{ background: 'var(--sc-card)' }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold">{h.phrase}</span>
                  <span
                    className="font-mono-tabular text-xs font-bold"
                    style={{ color: h.heat === 'hot' ? 'var(--sc-danger)' : 'var(--sc-accent)' }}
                  >
                    ×{h.count} · {h.msgHits} แชท
                  </span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--sc-input-bg)' }}>
                  <div className="h-full sc-progress-gradient" style={{ width: `${Math.min(100, h.count * 24)}%` }} />
                </div>
                <div className="text-[11.5px] sc-text-muted">{h.alt}</div>
                <div className="flex gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => addPhrase('cool', h.phrase, h.alt)}
                    className="flex-1 py-1.5 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                    style={{ background: 'var(--sc-surface-alt)' }}
                  >
                    พัก {cfg.coolingTurns} เทิร์น
                  </button>
                  <button
                    type="button"
                    onClick={() => addPhrase('perm', h.phrase, h.alt)}
                    className="flex-1 sc-accent-bg py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    แบนถาวร
                  </button>
                  <button
                    type="button"
                    onClick={() => addPhrase('wl', h.phrase)}
                    className="px-3 py-1.5 rounded-xl border sc-hairline text-xs sc-text-muted cursor-pointer"
                  >
                    ข้าม
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
            <div className="flex justify-between text-xs font-bold">
              <span>Prose Directive (Top-{directive.injectedCount} Cap)</span>
              <span className="font-mono-tabular sc-accent-text">{directive.tokens}t</span>
            </div>
            <pre
              className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed"
              style={{ background: 'var(--sc-input-bg)' }}
            >
              {directive.text}
            </pre>
          </div>
        </div>
      )}

      {subTab === 'library' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="flex justify-between text-xs">
              <span className="font-semibold">Anti-Pink-Elephant Top-N Cap</span>
              <span className="font-mono-tabular font-bold sc-accent-text">สูงสุด {cfg.topNCap} คำ/เทิร์น</span>
            </div>
            <input
              type="range"
              min={2}
              max={15}
              value={cfg.topNCap}
              onChange={(e) => onChangeProse({ ...cfg, topNCap: Number(e.target.value) })}
              className="w-full"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={newPhrase}
                onChange={(e) => setNewPhrase(e.target.value)}
                placeholder="คำซ้ำที่อยากเลี่ยง..."
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
              <input
                value={newAlt}
                onChange={(e) => setNewAlt(e.target.value)}
                placeholder="แนวทางให้ใช้แทน..."
                className="rounded-xl border sc-hairline px-2.5 py-2 text-xs outline-none"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  addPhrase('perm', newPhrase, newAlt);
                  setNewPhrase('');
                  setNewAlt('');
                }}
                className="flex-1 sc-accent-bg py-2 rounded-xl text-xs font-bold cursor-pointer"
              >
                + แบนถาวร
              </button>
              <button
                type="button"
                onClick={() => {
                  addPhrase('cool', newPhrase, newAlt);
                  setNewPhrase('');
                  setNewAlt('');
                }}
                className="flex-1 py-2 rounded-xl border sc-hairline text-xs font-semibold cursor-pointer"
                style={{ background: 'var(--sc-surface-alt)' }}
              >
                + พัก {cfg.coolingTurns} เทิร์น
              </button>
            </div>
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold">Cooling Pool ({cfg.coolingPool.length})</div>
              {cfg.coolingPool.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeProse(tickProseCoolingPool(cfg));
                    showToast('จำลองจบ 1 เทิร์น — ลดเวลานับถอยหลังแล้ว');
                  }}
                  className="px-2.5 py-1 rounded-lg border sc-hairline text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  <FastForward className="w-3 h-3" />
                  +1 เทิร์น
                </button>
              )}
            </div>
            {cfg.coolingPool.length === 0 ? (
              <div className="text-xs sc-text-muted">ยังไม่มีคำใน Cooling Pool</div>
            ) : (
              cfg.coolingPool.map((c: any) => (
                <div key={c.phrase} className="flex items-center justify-between gap-2 text-xs py-2 border-t sc-hairline">
                  <div>
                    <span className="font-semibold">{c.phrase}</span>{' '}
                    <span className="font-mono-tabular text-[11px] sc-accent-text">เหลือ {c.turnsLeft} เทิร์น</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeProse({ ...cfg, coolingPool: cfg.coolingPool.filter((x: any) => x.phrase !== c.phrase) })}
                    className="sc-text-muted cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold">แบนถาวร ({cfg.bannedPermanent.length}) · Whitelist ({cfg.whitelist.length})</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([exportProseBanLibrary(cfg)], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'sillycore-prose-library.json';
                    a.click();
                    URL.revokeObjectURL(url);
                    showToast('ดาวน์โหลดคลังคำแบน JSON แล้ว');
                  }}
                  className="px-2.5 py-1 rounded-lg border sc-hairline text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  <Download className="w-3 h-3" /> Export
                </button>
                <label
                  className="px-2.5 py-1 rounded-lg border sc-hairline text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  style={{ background: 'var(--sc-surface-alt)' }}
                >
                  <Upload className="w-3 h-3" /> Import
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>
            </div>
            {cfg.bannedPermanent.map((b: any) => (
              <div key={b.phrase} className="flex items-center justify-between gap-2 text-xs py-2 border-t sc-hairline">
                <div className="min-w-0">
                  <div className="font-semibold">{b.phrase}</div>
                  <div className="text-[11px] sc-text-muted truncate">{b.alt || 'เปลี่ยนวิธีบรรยาย'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onChangeProse({ ...cfg, bannedPermanent: cfg.bannedPermanent.filter((x: any) => x.phrase !== b.phrase) })}
                  className="sc-text-muted cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'rewrite' && (
        <div className="space-y-3.5">
          <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 sc-accent-text" />
              เลือกย่อหน้าจากคำตอบล่าสุดมาเกลาสำนวน
            </div>
            <select
              value={paraIdx}
              onChange={(e) => {
                setParaIdx(Number(e.target.value));
                setRwDiff(null);
              }}
              className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs"
              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
            >
              {paras.map((p, i) => (
                <option key={i} value={i}>
                  ย่อหน้าที่ {i + 1}: {p.slice(0, 52)}...
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={rwStyle}
                onChange={(e) => setRwStyle(e.target.value as any)}
                className="flex-1 rounded-xl border sc-hairline px-2.5 py-2 text-xs"
                style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
              >
                {Object.values(PROSE_REWRITE_STYLES).map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={handleSimulateRewrite} className="sc-accent-bg px-4 py-2 rounded-xl text-xs font-bold cursor-pointer">
                เกลาสำนวน
              </button>
            </div>
          </div>

          {rwDiff ? (
            <div className="rounded-2xl p-4 space-y-3 sc-hero-surface">
              <div className="text-xs font-bold">Before / After Diff · {rwDiff.styleLabel}</div>
              <div className="p-3 rounded-xl border sc-hairline text-xs sc-text-muted line-through leading-relaxed" style={{ background: 'var(--sc-input-bg)' }}>
                {rwDiff.original}
              </div>
              <div className="p-3 rounded-xl border sc-hairline text-xs leading-relaxed" style={{ background: 'var(--sc-surface)' }}>
                {rwDiff.rewritten}
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextParas = [...paras];
                  nextParas[paraIdx] = rwDiff.rewritten;
                  setSampleReply(nextParas.join('\n\n'));
                  setRwDiff(null);
                  showToast('แทนที่ย่อหน้าที่เกลาแล้วลงในข้อความสำเร็จ');
                }}
                className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                แทนที่ย่อหน้านี้ทันที
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border sc-hairline p-3.5 text-xs sc-text-muted leading-relaxed flex items-start gap-2" style={{ background: 'var(--sc-card)' }}>
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 sc-accent-text" />
              <span>ย่อหน้าปัจจุบัน: &ldquo;{paras[paraIdx] || ''}&rdquo;</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
