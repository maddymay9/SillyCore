import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  Wand2,
  UserPlus,
  Heart,
  Globe,
  Smartphone,
  PenTool,
  Feather,
  Clapperboard,
  Zap,
  ListChecks,
  Sliders,
  X,
  Play,
  RotateCcw,
  Upload,
  ShieldAlert,
  Check,
  Monitor,
  Link2,
  BookOpen,
  Download,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Volume2,
  Star,
  Sparkles,
  GitCompare,
} from 'lucide-react';
import {
  APP_VERSION,
  RELEASE_DATE_TH,
  ROADMAP_PHASES,
  hasUnseenUpdate,
  getLatestRelease,
  getRoadmapStats,
} from '../sillycore-extension/src/core/changelog.js';
import { MODULES, EXECUTION_MODES, getModuleDef } from '../sillycore-extension/src/core/modulesRegistry.js';
import { storage, STORAGE_MODES } from '../sillycore-extension/src/core/storage.js';
import { injector } from '../sillycore-extension/src/core/injector.js';
import { LANE_OVERRIDE_MODULES, fetchCustomApiModels, testLaneConnection } from '../sillycore-extension/src/core/apiEngine.js';
import {
  buildPiggybackDirective,
  extractPiggybackBlock,
  applyPiggybackPayload,
} from '../sillycore-extension/src/core/piggyback.js';
import { tokenizeThaiAware } from '../sillycore-extension/src/core/memorySearch.js';
import { inspectLegacyTavernHelperJson } from '../sillycore-extension/src/core/migration.js';
import {
  LOREBOOK_SYSTEM_MATRIX,
  isLorebookReadEnabled,
  listAvailableLorebooksWithState,
  readActiveLorebookContext,
  previewLorebookExportDiff,
  exportEntriesToLorebook,
  extractCanonFromActiveLorebooks,
  runReleaseHealthCheck,
} from '../sillycore-extension/src/core/lorebook.js';
import { playSfx, playSfxPreview, SFX_TYPES } from '../sillycore-extension/src/core/sfx.js';
import {
  createDefaultEnhanceConfig,
  syncEnhanceInjection,
} from '../sillycore-extension/src/modules/enhance.js';
import {
  buildRelationsBehavioralDirective,
  buildRelationsLorebookEntries,
  createRelationProfile,
} from '../sillycore-extension/src/modules/relations.js';
import {
  buildWorldStateDirective,
  buildWorldLorebookEntries,
  upsertWorldLocation,
  ensureWorldStateShape,
} from '../sillycore-extension/src/modules/worldState.js';
import { createDefaultProseConfig, syncProseInjection } from '../sillycore-extension/src/modules/prose.js';
import {
  buildTimelineDirective,
  buildTimelineLorebookEntries,
} from '../sillycore-extension/src/modules/timeline.js';
import { buildPhoneDirective } from '../sillycore-extension/src/modules/phone.js';
import {
  SAMPLE_PIGGYBACK_REPLY,
  SAMPLE_LEGACY_TH_EXPORT,
} from './workbench/demoData';
import { WhatsNewDialog } from './workbench/WhatsNewDialog';
import {
  ReplyStudioPreviewPane,
  DirectorPreviewPane,
  EnhancePreviewPane,
  NpcForgePreviewPane,
} from './workbench/Phase2PreviewPanes';
import {
  RelationsPreviewPane,
  WorldStatePreviewPane,
  ProseGuardPreviewPane,
  createInitialDemoRelations,
  createInitialDemoWorld,
} from './workbench/Phase3PreviewPanes';
import {
  TimelineFullPreviewPane,
  createInitialDemoTimelineState,
} from './workbench/Phase4PreviewPanes';
import {
  PhonePreviewPane,
  createInitialDemoPhoneState,
} from './workbench/Phase4PhonePreview';

const THEME_SWATCHES = [
  { id: 'slate', label: 'Slate', color: '#38bdf8' },
  { id: 'sapphire', label: 'Sapphire', color: '#3b82f6' },
  { id: 'gold', label: 'Gold', color: '#d4a574' },
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
  { id: 'midnight', label: 'Midnight', color: '#8b5cf6' },
  { id: 'pastel', label: 'Pastel', color: '#f472b6' },
  { id: 'lavender', label: 'Lavender', color: '#a78bfa' },
  { id: 'mint', label: 'Mint', color: '#34d399' },
] as const;

const APP_TILES = [
  { id: 'timeline', label: 'Timeline', icon: Clock, grad: 'linear-gradient(135deg,#f59e0b,#d97706)', moduleId: 'timeline' },
  { id: 'replyStudio', label: 'Reply Studio', icon: Wand2, grad: 'linear-gradient(135deg,#3b82f6,#1d4ed8)', moduleId: 'replyStudio' },
  { id: 'npcForge', label: 'NPC Forge', icon: UserPlus, grad: 'linear-gradient(135deg,#10b981,#047857)', moduleId: 'npcForge' },
  { id: 'relations', label: 'Relations', icon: Heart, grad: 'linear-gradient(135deg,#f43f5e,#be123c)', moduleId: 'relations' },
  { id: 'world', label: 'World', icon: Globe, grad: 'linear-gradient(135deg,#06b6d4,#0e7490)', moduleId: 'world' },
  { id: 'phone', label: 'Phone', icon: Smartphone, grad: 'linear-gradient(135deg,#a78bfa,#6d28d9)', moduleId: 'phone' },
  { id: 'enhance', label: 'Enhance', icon: PenTool, grad: 'linear-gradient(135deg,#ec4899,#be185d)', moduleId: 'enhance' },
  { id: 'prose', label: 'Prose', icon: Feather, grad: 'linear-gradient(135deg,#ea580c,#9a3412)', moduleId: 'prose' },
  { id: 'director', label: 'Director', icon: Clapperboard, grad: 'linear-gradient(135deg,#6366f1,#4338ca)', moduleId: 'director' },
  { id: 'piggyback', label: 'Piggyback', icon: Zap, grad: 'linear-gradient(135deg,#0ea5e9,#0369a1)', moduleId: null },
  { id: 'roadmap', label: 'Roadmap', icon: ListChecks, grad: 'linear-gradient(135deg,#14b8a6,#0f766e)', moduleId: null },
  { id: 'control', label: 'Settings', icon: Sliders, grad: 'linear-gradient(135deg,#64748b,#334155)', moduleId: null },
] as const;

// Workbench-only sample ST Lorebooks for interactive Phase 5.1 preview (never inside sillycore-extension/src)
const WORKBENCH_DEMO_LOREBOOKS = [
  {
    name: 'Canon_บ้านและย่านหลัก',
    source: 'character',
    entries: [
      {
        comment: '[Location] บ้านทาวน์เฮ้าส์',
        key: ['บ้านทาวน์เฮ้าส์', 'บ้าน'],
        content: 'ทาวน์เฮ้าส์ 2 ชั้นสไตล์โมเดิร์นอบอุ่นในหมู่บ้านจัดสรร (ฉบับเก่าใน Lorebook — ยังไม่มีรายละเอียดห้องย่อยล่าสุด)',
        constant: true,
      },
      {
        comment: '[Location] คาเฟ่เรือนกระจกซอย 4',
        key: ['คาเฟ่', 'เรือนกระจก', 'ซอย 4'],
        content: 'คาเฟ่เรือนกระจกเล็กๆ ปากซอย 4 กลิ่นกาแฟคั่วกลางอบอุ่น มีมุมโต๊ะริมหน้าต่างที่เงียบสงบสำหรับคุยเรื่องสำคัญ',
      },
      {
        comment: '[Location] บ้านทาวน์เฮ้าส์ › สวนหลังบ้าน',
        key: ['สวนหลังบ้าน', 'ระเบียงหลังบ้าน'],
        content: 'สวนหินเล็กๆ หลังบ้าน มีโต๊ะไม้เตี้ยและไฟราวสีส้มอุ่น เหมาะสำหรับนั่งรับลมตอนกลางคืน',
      },
    ],
  },
  {
    name: 'Cast_คนรอบตัวในเมือง',
    source: 'chat',
    entries: [
      {
        comment: '[NPC] พี่หมอก',
        key: ['พี่หมอก', 'หมอก'],
        content: 'ตัวละครสมทบ อาชีพบาริสต้าและเจ้าของคาเฟ่เรือนกระจก อายุ 29 ปี นิสัยอบอุ่น ขี้สังเกต รู้ข่าวความเคลื่อนไหวของคนในย่านนี้ดี',
      },
      {
        comment: '[NPC] ทนายนที',
        key: ['ทนายนที', 'นที'],
        content: 'ตัวละครสมทบ อาชีพทนายความประจำตระกูล อายุ 36 ปี สุขุม พูดน้อย ถือเอกสารสัญญาสำคัญของครอบครัวไว้',
      },
      {
        comment: '[Relation] คุณรินดา',
        key: ['คุณรินดา', 'รินดา'],
        content: 'คุณรินดา — ข้อมูลฉบับเก่าใน Lorebook ก่อนอัปเดตความสัมพันธ์ล่าสุด',
      },
    ],
  },
  {
    name: 'WorldRules_กติกาและสถานที่เสริม',
    source: 'global',
    entries: [
      {
        comment: '[Location] อาคารสำนักงานเดอะสกาย › ชั้น 18 ห้องประชุมกระจก',
        key: ['เดอะสกาย', 'ห้องประชุมกระจก'],
        content: 'ห้องประชุมผนังกระจกรอบด้านบนชั้น 18 มองเห็นวิวเมืองยามค่ำคืน ใช้เจรจาธุรกิจและเปิดเผยความลับ',
      },
      {
        comment: '[Lore] กติกาเวลาในเรื่อง',
        key: ['เวลา', 'ปฏิทิน'],
        content: 'เรื่องราวดำเนินในฤดูปลายฝนต้นหนาวของกรุงเทพฯ ทุกนัดหมายและแชทมือถือต้องตรงกับ Story Clock เสมอ',
      },
    ],
  },
];

function ToggleSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        playSfx('toggle');
        onChange(!checked);
      }}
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

export default function App() {
  const [settings, setSettings] = useState(() => storage.loadGlobalSettings());
  const [activePane, setActivePane] = useState<string>('home');
  const [viewFrame, setViewFrame] = useState<'mobile' | 'desktop'>('desktop');
  const [showQuickSwitches, setShowQuickSwitches] = useState(false);
  const [showSynergy, setShowSynergy] = useState(false);

  // Sub-tabs (zero endless scrolling)
  const [controlSubTab, setControlSubTab] = useState<'modules' | 'themes' | 'storage' | 'lorebook' | 'inspector' | 'import'>('modules');
  const [piggybackSubTab, setPiggybackSubTab] = useState<'directive' | 'simulator'>('simulator');

  // Interactive engine state (Phase 4.1 Timeline v3 Full State)
  const initialTl = useMemo(() => createInitialDemoTimelineState(), []);
  const [demoTimeline, setDemoTimeline] = useState<any>(() => initialTl.timeline);
  const [demoHiddenArchive, setDemoHiddenArchive] = useState<any[]>(() => initialTl.hiddenArchive);
  const [demoSimChat, setDemoSimChat] = useState<any[]>(() => initialTl.simulatedChat);

  const [pbInput, setPbInput] = useState(SAMPLE_PIGGYBACK_REPLY);
  const [pbSwipeId, setPbSwipeId] = useState(0);
  const [pbResult, setPbResult] = useState<any>(null);
  const [legacyReport, setLegacyReport] = useState<any>(null);
  const [qaReport, setQaReport] = useState<any>(null);
  const [lorebookExportMsg, setLorebookExportMsg] = useState('');
  const [lbBooksState, setLbBooksState] = useState<any[]>([]);
  const [lbLivePreview, setLbLivePreview] = useState<{ tokens: number; entriesCount: number; priorityBooksUsed: string[] }>({
    tokens: 0,
    entriesCount: 0,
    priorityBooksUsed: [],
  });
  const [lbDiff, setLbDiff] = useState<any>(null);
  const [lbExtract, setLbExtract] = useState<any>(null);

  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [demoRelations, setDemoRelations] = useState<Record<string, any>>(() => createInitialDemoRelations());
  const [demoWorld, setDemoWorld] = useState<any>(() => createInitialDemoWorld());
  const [demoStoryClock, setDemoStoryClock] = useState<any>({
    date: 'วันศุกร์ที่ 14 พ.ย.',
    time: '20:30 น.',
    dayCount: 3,
    location: 'บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องครัว',
  });
  const [demoPhone, setDemoPhone] = useState<any>(() => createInitialDemoPhoneState());
  const [injectionSnapshot, setInjectionSnapshot] = useState(() => injector.getSnapshot());
  const [showCombinedPrompt, setShowCombinedPrompt] = useState(false);
  const [laneBusy, setLaneBusy] = useState<Record<string, boolean>>({});
  const [laneShowKey, setLaneShowKey] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    runReleaseHealthCheck(settings, {
      phone: demoPhone,
      world: demoWorld,
      relations: demoRelations,
      timeline: demoTimeline,
    }).then((report) => {
      if (alive) setQaReport(report);
    });
    listAvailableLorebooksWithState(settings, WORKBENCH_DEMO_LOREBOOKS).then((list) => {
      if (alive) setLbBooksState(list);
    });
    readActiveLorebookContext({
      chatText: 'บ้าน คาเฟ่ ทนาย รินดา',
      maxTokens: Number(settings.lorebook?.readTokenBudget) || 1800,
      enabled: settings.lorebook?.enabled !== false,
      settingsOverride: settings,
      sampleBooks: WORKBENCH_DEMO_LOREBOOKS,
    }).then((res) => {
      if (alive) {
        setLbLivePreview({
          tokens: res.tokens || 0,
          entriesCount: res.entryCount || 0,
          priorityBooksUsed: res.priorityBooksUsed || [],
        });
      }
    });
    return () => {
      alive = false;
    };
  }, [settings, demoPhone, demoWorld, demoRelations, demoTimeline]);

  const toggleQuickBar = (nextVisible?: boolean) => {
    const val = typeof nextVisible === 'boolean' ? nextVisible : settings.showQuickBar === false;
    const next = storage.saveGlobalSettings({ showQuickBar: val });
    setSettings({ ...next });
    showToast(val ? 'เปิดแถบ Quick Select เหนือช่องแชทแล้ว' : 'ซ่อนแถบ Quick Select แล้ว — เปิดคืนได้ในหน้า Home หรือ Settings');
  };

  const handleOpenExportDiff = async (kind: 'world' | 'relations' | 'timeline') => {
    playSfx('tap');
    const targetName = settings.lorebook?.targetWorldName || 'Canon_บ้านและย่านหลัก';
    const entries =
      kind === 'world'
        ? buildWorldLorebookEntries(demoWorld)
        : kind === 'relations'
          ? buildRelationsLorebookEntries(demoRelations)
          : buildTimelineLorebookEntries(demoTimeline);
    const existingFlat = WORKBENCH_DEMO_LOREBOOKS.flatMap((b) => b.entries);
    const diff = await previewLorebookExportDiff({
      worldName: targetName,
      entries,
      existingEntriesOverride: existingFlat,
    });
    setLbDiff({ kind, ...diff });
    setLorebookExportMsg(
      `พรีวิว Diff (${kind}): ใหม่ ${diff.counts.new} · อัปเดต ${diff.counts.update} · เหมือนเดิม ${diff.counts.unchanged}`
    );
  };

  const handleConfirmExportDiff = async () => {
    if (!lbDiff) return;
    const picked = lbDiff.items.filter((i: any) => i.selected).map((i: any) => i.entry);
    const res = await exportEntriesToLorebook(lbDiff.worldName, picked);
    setLorebookExportMsg(res.message);
    showToast(res.message);
    if (res.ok) playSfx('success');
    if (res.ok && res.fallbackJson && res.mode === 'portable_json') {
      const blob = new Blob([JSON.stringify(res.fallbackJson, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${res.worldName || 'SillyCore_Lore'}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }
    setLbDiff(null);
  };

  const handleExtractCanon = async () => {
    playSfx('ping');
    const res = await extractCanonFromActiveLorebooks({
      settings,
      sampleBooks: WORKBENCH_DEMO_LOREBOOKS,
      useAI: false,
    });
    setLbExtract(res);
    showToast(`สกัดสำเร็จ (0 API): พบ ${res.characters.length} ตัวละคร · ${res.locations.length} สถานที่`);
  };

  const handleImportExtractedCanon = () => {
    if (!lbExtract) return;
    let addedChars = 0;
    const nextRels = { ...demoRelations };
    for (const c of lbExtract.characters.filter((x: any) => x.selected)) {
      if (!nextRels[c.name]) {
        const prof = createRelationProfile(c.name, { role: c.role || 'supporting' });
        if (c.summary) prof.lastThought = c.summary;
        nextRels[c.name] = prof;
        addedChars += 1;
      }
    }
    let nextWorld = ensureWorldStateShape(demoWorld);
    let addedLocs = 0;
    for (const l of lbExtract.locations.filter((x: any) => x.selected)) {
      let parentId = '';
      if (l.parentHint) {
        const pRes = upsertWorldLocation(nextWorld, { name: l.parentHint, description: '' });
        nextWorld = pRes.world;
        parentId = pRes.node?.id || '';
      }
      const res = upsertWorldLocation(nextWorld, {
        name: l.name,
        parentId,
        description: l.description || '',
      });
      nextWorld = res.world;
      if (!res.wasMerged && !res.duplicateBlocked) addedLocs += 1;
    }
    setDemoRelations(nextRels);
    setDemoWorld(nextWorld);
    setLbExtract(null);
    playSfx('unlock');
    const msg = `นำเข้าสำเร็จ: +${addedChars} ตัวละคร (Relations/Phone) · +${addedLocs} สถานที่ (World Atlas)`;
    setLorebookExportMsg(msg);
    showToast(msg);
  };

  // Sync live SillyCore Injector
  useEffect(() => {
    const pb = buildPiggybackDirective(settings.modules, settings.piggyback);
    injector.setModulePrompt('piggyback_sync', pb.text, {
      enabled: pb.modules.length > 0,
      depth: 1,
      label: `Piggyback Sync (${pb.modules.join(', ')})`,
    });

    if (settings.modules.timeline?.enabled) {
      const tlBuilt = buildTimelineDirective(demoTimeline, 'สัญญา คาเฟ่ ธุรกิจ นาฬิกาพก', demoHiddenArchive, {
        tokenBudget: demoTimeline.config?.tokenBudget || 520,
        topK: 5,
        includeHidden: true,
        includeActiveArcs: demoTimeline.config?.includeActiveArcs !== false,
      });
      injector.setModulePrompt('timeline_recall', tlBuilt.text, {
        enabled: Boolean(tlBuilt.text),
        depth: 2,
        label: `Timeline v3 (${tlBuilt.activeArcCount} Arcs · ${tlBuilt.recalledCount} Recall)`,
      });
    } else {
      injector.clearModulePrompt('timeline_recall');
    }

    syncEnhanceInjection({
      enabled: Boolean(settings.modules.enhance?.enabled),
      enhanceConfig: settings.enhance || createDefaultEnhanceConfig(),
    });

    // Phase 3 live directive syncs (Relations v3, World State v3, Prose v2)
    if (settings.modules.relations?.enabled) {
      const relBuilt = buildRelationsBehavioralDirective(demoRelations);
      injector.setModulePrompt('relations', relBuilt.text, {
        enabled: Boolean(relBuilt.text),
        depth: 2,
        label: `Relations Cues (${relBuilt.activeCount})`,
      });
    } else {
      injector.clearModulePrompt('relations');
    }

    if (settings.modules.world?.enabled) {
      const worldBuilt = buildWorldStateDirective(demoWorld, demoStoryClock);
      injector.setModulePrompt('world', worldBuilt.text, {
        enabled: Boolean(worldBuilt.text),
        depth: 2,
        label: `World State (Live + ${worldBuilt.activeKbCount} KB)`,
      });
    } else {
      injector.clearModulePrompt('world');
    }

    syncProseInjection({
      enabled: Boolean(settings.modules.prose?.enabled),
      proseConfig: settings.prose || createDefaultProseConfig(),
    });

    if (settings.modules.phone?.enabled) {
      const phBuilt = buildPhoneDirective(demoPhone, demoStoryClock);
      injector.setModulePrompt('phone', phBuilt.text, {
        enabled: Boolean(phBuilt.text),
        depth: 2,
        label: `Phone Smart Unread (${phBuilt.itemCount} รายการ)`,
      });
    } else {
      injector.clearModulePrompt('phone');
    }

    setInjectionSnapshot(injector.getSnapshot());
  }, [settings.modules, settings.piggyback, settings.enhance, settings.prose, demoTimeline, demoHiddenArchive, demoRelations, demoWorld, demoPhone, demoStoryClock]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? '' : prev)), 3000);
  };

  const toggleModule = (moduleId: string, enabled: boolean) => {
    const nextModules = {
      ...settings.modules,
      [moduleId]: { ...settings.modules[moduleId], enabled },
    };
    const next = storage.saveGlobalSettings({ modules: nextModules });
    setSettings({ ...next });
    showToast(`${enabled ? 'เปิด' : 'ปิด'} ${moduleId}${!enabled ? ' (0 tokens)' : ''}`);
  };

  const changeMode = (moduleId: string, mode: string) => {
    const nextModules = {
      ...settings.modules,
      [moduleId]: { ...settings.modules[moduleId], mode },
    };
    const next = storage.saveGlobalSettings({ modules: nextModules });
    setSettings({ ...next });
  };

  const changeTheme = (theme: string) => {
    const next = storage.saveGlobalSettings({ theme });
    setSettings({ ...next });
  };

  const changeStorageMode = (storageMode: string) => {
    storage.setStorageMode(storageMode);
    setSettings({ ...storage.getGlobalSettings() });
    showToast(`เปลี่ยน Storage เป็น ${storageMode}`);
  };

  const acknowledgeVersion = () => {
    const next = storage.markVersionSeen(APP_VERSION);
    setSettings({ ...next });
    setWhatsNewOpen(false);
  };

  const pbDirective = useMemo(() => buildPiggybackDirective(settings.modules, settings.piggyback), [settings.modules, settings.piggyback]);

  const handleRunPiggyback = async () => {
    const extracted = extractPiggybackBlock(pbInput);
    let applied: string[] = [];
    if (extracted.found && extracted.parseOk && extracted.parsed) {
      const res = await applyPiggybackPayload({
        chatId: 'workbench_demo_chat',
        messageId: 42,
        swipeId: pbSwipeId,
        payload: extracted.parsed,
      });
      applied = res.applied;
      const anchors = extracted.parsed?.timeline?.anchors;
      if (Array.isArray(anchors)) {
        const added = anchors
          .filter((a: any) => a?.text)
          .map((a: any) => ({
            id: `pb_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            type: a.type || 'plan',
            text: a.text,
            importance: a.importance || 2,
            status: 'open',
            storyDate: extracted.parsed?.timeline?.storyTime || 'เทิร์นล่าสุด',
            tags: tokenizeThaiAware(a.text).slice(0, 4),
            pinned: false,
            source: 'anchor',
          }));
        if (added.length) {
          setDemoTimeline((prev: any) => ({ ...prev, anchors: [...added, ...(prev.anchors || [])] }));
        }
      }
      showToast(`อัปเดตสำเร็จ: ${applied.join(', ')} (swipe ${pbSwipeId})`);
    }
    setPbResult({ ...extracted, applied, swipeId: pbSwipeId });
  };

  const handleLegacyFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      setLegacyReport(inspectLegacyTavernHelperJson(parsed));
      showToast(`ตรวจสอบไฟล์ ${file.name} สำเร็จ`);
    } catch {
      showToast('ไฟล์ JSON ไม่ถูกต้อง');
    }
  };

  const unseen = hasUnseenUpdate(settings.lastSeenVersion);
  const latestRelease = getLatestRelease();
  const enabledCount = MODULES.filter((m) => !m.isSystem && settings.modules[m.id]?.enabled).length;
  const activeTile = APP_TILES.find((t) => t.id === activePane);
  const paneTitle = activePane === 'home' ? 'SillyCore' : activeTile?.label || 'SillyCore';
  const stats = getRoadmapStats();

  return (
    <div
      data-sc-theme={settings.theme}
      className="min-h-screen w-full flex flex-col items-center justify-center p-3 sm:p-6 relative"
      style={{
        background:
          'radial-gradient(circle at 20% 15%, color-mix(in srgb, var(--sc-accent) 18%, transparent), transparent 46%), radial-gradient(circle at 82% 85%, color-mix(in srgb, var(--sc-accent2) 16%, transparent), transparent 50%), var(--sc-bg)',
        color: 'var(--sc-text)',
      }}
    >
      {/* Subtle Preview Frame Controls (Desktop only — lets you toggle Mobile 390px vs Modal 660px) */}
      <div className="hidden sm:flex items-center justify-between w-full max-w-[660px] mb-3 px-1 text-xs sc-text-muted">
        <span>Preview เหมือนหน้าต่างจริงใน SillyTavern 100%</span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewFrame('mobile')}
            className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
              viewFrame === 'mobile' ? 'sc-accent-bg font-semibold' : 'sc-surface-alt sc-text-muted'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            จอมือถือ
          </button>
          <button
            type="button"
            onClick={() => setViewFrame('desktop')}
            className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 cursor-pointer ${
              viewFrame === 'desktop' ? 'sc-accent-bg font-semibold' : 'sc-surface-alt sc-text-muted'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            หน้าต่างปกติ
          </button>
        </div>
      </div>

      {/* ═══ THE FROSTED-GLASS SILLYCORE MODAL (1:1 Match with SillyTavern Extension) ═══ */}
      <div
        className="w-full flex flex-col overflow-hidden transition-all"
        style={{
          maxWidth: viewFrame === 'mobile' ? 400 : 660,
          height: viewFrame === 'mobile' ? 'min(780px, 88vh)' : 'min(760px, 86vh)',
          background: 'var(--sc-glass)',
          border: '1px solid var(--sc-border)',
          borderRadius: 22,
          boxShadow: '0 24px 64px rgba(0,0,0,0.52), inset 0 1px 0 rgba(255,255,255,0.08)',
          backdropFilter: 'blur(22px) saturate(145%)',
        }}
      >
        {/* Compact 54px Single-Row Header (Hidden in Full-Bleed Phone Mode) */}
        {activePane !== 'phone' && (
          <header
            className="flex items-center justify-between gap-2 px-3.5 shrink-0 border-b sc-hairline"
            style={{ minHeight: 54, background: 'var(--sc-card)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {activePane === 'home' ? (
                <span
                  className="w-7 h-7 rounded-lg inline-flex items-center justify-center font-extrabold text-xs shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, var(--sc-accent), var(--sc-accent2))',
                    color: 'var(--sc-accent-fg)',
                  }}
                >
                  SC
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setActivePane('home')}
                  aria-label="กลับหน้าหลัก"
                  className="w-9 h-9 rounded-xl inline-flex items-center justify-center border sc-hairline cursor-pointer shrink-0"
                  style={{ background: 'var(--sc-card)' }}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              <span className="font-bold text-[15.5px] tracking-tight truncate">{paneTitle}</span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setWhatsNewOpen(true)}
                className="h-8 px-2.5 rounded-lg border font-mono-tabular text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
                style={{
                  background: 'var(--sc-card)',
                  borderColor: unseen ? 'var(--sc-accent)' : 'var(--sc-border)',
                  color: unseen ? 'var(--sc-accent)' : 'var(--sc-text-muted)',
                }}
              >
                v{APP_VERSION}
                {unseen ? ' · ใหม่' : ''}
              </button>
              {activePane !== 'home' && (
                <button
                  type="button"
                  onClick={() => setActivePane('home')}
                  aria-label="กลับหน้าแอป"
                  className="w-8 h-8 rounded-lg border sc-hairline inline-flex items-center justify-center cursor-pointer"
                  style={{ background: 'var(--sc-card)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </header>
        )}

        {/* Slim 1-Line Unseen Update Strip (Hidden in Full-Bleed Phone Mode) */}
        {unseen && activePane !== 'phone' && (
          <div
            className="flex items-center justify-between gap-2 px-3.5 py-2 border-b sc-hairline shrink-0 text-xs"
            style={{ background: 'var(--sc-surface-alt)' }}
          >
            <button
              type="button"
              onClick={() => setWhatsNewOpen(true)}
              className="flex-1 min-w-0 text-left truncate cursor-pointer"
            >
              <strong style={{ color: 'var(--sc-accent)' }}>ใหม่ v{APP_VERSION}</strong>
              <span className="sc-text-muted"> · {latestRelease.title}</span>
            </button>
            <button
              type="button"
              onClick={acknowledgeVersion}
              aria-label="ปิดแถบแจ้งเตือน"
              className="w-6 h-6 rounded-md inline-flex items-center justify-center sc-text-muted cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Modal Body (Edge-to-Edge Full-Bleed in Phone Mode) */}
        <div
          className={
            activePane === 'phone'
              ? 'flex-1 min-h-0 flex flex-col overflow-hidden'
              : 'flex-1 overflow-y-auto p-4 space-y-4'
          }
        >
          {/* ─── HOME: APP LAUNCHER GRID ─── */}
          {activePane === 'home' && (
            <>
              <div
                className={`grid gap-x-2 gap-y-3.5 ${
                  viewFrame === 'mobile' ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-4'
                }`}
              >
                {APP_TILES.map((tile) => {
                  const Icon = tile.icon;
                  const modState = tile.moduleId ? settings.modules[tile.moduleId] : null;
                  const isOff = tile.moduleId ? !modState?.enabled : false;
                  const sub = tile.moduleId
                    ? modState?.enabled
                      ? (EXECUTION_MODES as any)[modState.mode]?.shortLabel || 'เปิด'
                      : 'ปิด'
                    : tile.id === 'control'
                      ? 'ตั้งค่า'
                      : tile.id === 'piggyback'
                        ? 'Sync Lab'
                        : `v${APP_VERSION}`;

                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={() => setActivePane(tile.id)}
                      className="flex flex-col items-center gap-1.5 py-2 px-1 rounded-2xl transition-transform active:scale-95 hover:bg-white/5 cursor-pointer min-w-0"
                    >
                      <span
                        className="relative w-14 h-14 rounded-2xl flex items-center justify-center text-white transition-all"
                        style={{
                          background: tile.grad,
                          opacity: isOff ? 0.42 : 1,
                          filter: isOff ? 'grayscale(0.45)' : 'none',
                          boxShadow: '0 8px 18px rgba(0,0,0,0.26), inset 0 1px 0 rgba(255,255,255,0.28)',
                        }}
                      >
                        <Icon className="w-6 h-6" />
                        {tile.moduleId && (
                          <span
                            className="absolute -top-1 -right-1 px-1.5 h-[18px] rounded-full text-[9px] font-bold font-mono-tabular inline-flex items-center justify-center"
                            style={{
                              background: modState?.enabled ? 'var(--sc-ok)' : 'var(--sc-surface)',
                              color: modState?.enabled ? '#041b11' : 'var(--sc-text-muted)',
                              border: `1.5px solid ${modState?.enabled ? 'var(--sc-bg)' : 'var(--sc-border)'}`,
                            }}
                          >
                            {modState?.enabled ? 'ON' : 'OFF'}
                          </span>
                        )}
                      </span>
                      <span className="text-xs font-semibold leading-tight truncate max-w-full">{tile.label}</span>
                      <span className="text-[10.5px] font-mono-tabular sc-text-muted leading-none">{sub}</span>
                    </button>
                  );
                })}
              </div>

              {/* Cross-System Synergy Bar (Live Active Module Connections) */}
              {(() => {
                const links = [
                  settings.modules.world?.enabled && {
                    from: 'World Atlas',
                    to: 'ST Input & Prompt',
                    desc: 'เดินทาง/ใช้ไอเทมใส่ช่องพิมพ์ + ฉีดพิกัดและของที่ถือ',
                  },
                  settings.modules.relations?.enabled && {
                    from: 'Relations Mind',
                    to: 'Behavioral Cues',
                    desc: 'ขั้นความสัมพันธ์ + อารมณ์ชั่วคราว + หมุดเหตุการณ์',
                  },
                  settings.modules.timeline?.enabled && {
                    from: 'Timeline v3',
                    to: 'Auto-Recall & Director',
                    desc: 'ค้นความจำไทยฟรี + ส่งปมค้างให้ Director',
                  },
                  settings.modules.prose?.enabled && {
                    from: 'Prose Guard',
                    to: 'ST Chat & Prompt',
                    desc: 'จับคำซ้ำไทยฟรี + Top-N Cap + Diff Rewriter',
                  },
                  settings.modules.director?.enabled && {
                    from: 'Director',
                    to: 'Story Clock & World',
                    desc: 'Time Skip ซิงก์เวลา/สถานที่ + คิวเหตุการณ์ล่วงหน้า',
                  },
                ].filter(Boolean) as Array<{ from: string; to: string; desc: string }>;

                return (
                  <div className="space-y-2">
                    <div
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border sc-hairline text-xs"
                      style={{ background: 'var(--sc-card)' }}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Link2 className="w-3.5 h-3.5 sc-accent-text shrink-0" />
                        <span className="truncate">
                          เชื่อมโยงข้ามระบบ ·{' '}
                          <strong className="font-mono-tabular">{links.length} ระบบ</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSynergy((v) => !v)}
                        className="px-2.5 py-1 rounded-lg border sc-hairline text-[11.5px] font-semibold cursor-pointer shrink-0"
                        style={{ background: 'var(--sc-surface-alt)' }}
                      >
                        {showSynergy ? 'ซ่อน' : 'เปิดดู'}
                      </button>
                    </div>
                    {showSynergy && (
                      <div
                        className="rounded-2xl border sc-hairline px-4 py-1 divide-y sc-hairline"
                        style={{ background: 'var(--sc-card)' }}
                      >
                        {links.map((l) => (
                          <div key={l.from} className="py-2.5">
                            <div className="text-xs font-bold">
                              {l.from} → <span className="sc-accent-text">{l.to}</span>
                            </div>
                            <div className="text-[11px] sc-text-muted mt-0.5">{l.desc}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Clean Compact Status Footer + Collapsible Quick Switches */}
              <div
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border sc-hairline text-xs sc-text-muted"
                style={{ background: 'var(--sc-card)' }}
              >
                <div className="truncate">
                  เปิด <strong className="font-mono-tabular" style={{ color: 'var(--sc-text)' }}>{enabledCount}/9</strong> โมดูล ·{' '}
                  <strong className="font-mono-tabular" style={{ color: 'var(--sc-text)' }}>{injectionSnapshot.totalTokens}t</strong> ·{' '}
                  <span className="font-mono-tabular">Cap {settings.api?.maxTokens || 4096}t</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleQuickBar()}
                    className="px-2 py-1 rounded-lg border sc-hairline text-[11px] font-semibold cursor-pointer"
                    style={{
                      background: settings.showQuickBar !== false ? 'var(--sc-surface-alt)' : 'var(--sc-input-bg)',
                      color: settings.showQuickBar !== false ? 'var(--sc-accent)' : 'var(--sc-text-muted)',
                    }}
                    title="เปิด/ปิดแถบ Quick Select เหนือช่องแชท"
                  >
                    Quick Select: {settings.showQuickBar !== false ? 'เปิด' : 'ปิด'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickSwitches((v) => !v)}
                    className="px-2.5 py-1 rounded-lg border sc-hairline text-[11.5px] font-semibold cursor-pointer"
                    style={{ background: 'var(--sc-surface-alt)', color: 'var(--sc-text)' }}
                  >
                    {showQuickSwitches ? 'ซ่อนสวิตช์' : 'สวิตช์ด่วน'}
                  </button>
                </div>
              </div>

              {showQuickSwitches && (
                <div
                  className="rounded-2xl border sc-hairline px-4 py-1 divide-y sc-hairline"
                  style={{ background: 'var(--sc-card)' }}
                >
                  {MODULES.filter((m) => !m.isSystem).map((m) => {
                    const st = settings.modules[m.id] || { enabled: false, mode: m.defaultMode };
                    return (
                      <div key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold">{m.name}</div>
                          <div className="text-[11px] sc-text-muted truncate">
                            {st.enabled ? (EXECUTION_MODES as any)[st.mode]?.label : 'ปิดการทำงาน (0 tokens)'}
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={st.enabled}
                          onChange={(val) => toggleModule(m.id, val)}
                          label={m.name}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* ─── SETTINGS / CONTROL CENTER (Segmented Sub-Tabs, Zero Long Scroll) ─── */}
          {activePane === 'control' && (
            <>
              <div
                className="flex gap-1 p-1 rounded-xl border sc-hairline overflow-x-auto"
                style={{ background: 'var(--sc-input-bg)' }}
              >
                {[
                  { id: 'modules', label: 'โมดูล' },
                  { id: 'themes', label: 'ธีม 8 สี' },
                  { id: 'storage', label: 'API/Tokens' },
                  { id: 'lorebook', label: 'Lorebook & QA' },
                  { id: 'inspector', label: `Inspector (${injectionSnapshot.totalTokens}t)` },
                  { id: 'import', label: 'นำเข้าเซฟ' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setControlSubTab(t.id as any)}
                    className={`flex-1 min-w-max px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                      controlSubTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {controlSubTab === 'modules' && (
                <div className="space-y-2.5">
                  <div className="rounded-2xl border sc-hairline p-3.5 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="min-w-0">
                      <div className="text-[13px] font-bold">แถบ Quick Select เหนือช่องแชท</div>
                      <div className="text-[11px] sc-text-muted mt-0.5">
                        เปิด/ปิดกล่องปุ่มลัด 1 แถว (SC / Reply / Director / Enhance / NPC / Timeline / Phone)
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.showQuickBar !== false}
                      onChange={(v) => toggleQuickBar(v)}
                      label="แถบ Quick Select เหนือช่องแชท"
                    />
                  </div>
                  <div className="rounded-2xl border sc-hairline px-4 py-1 divide-y sc-hairline" style={{ background: 'var(--sc-card)' }}>
                    {MODULES.filter((m) => !m.isSystem).map((m) => {
                      const st = settings.modules[m.id] || { enabled: false, mode: m.defaultMode };
                      return (
                        <div key={m.id} className="py-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold">{m.name}</div>
                            <div className="text-[11px] sc-text-muted truncate">{m.subtitle}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              disabled={!st.enabled}
                              value={st.mode}
                              onChange={(e) => changeMode(m.id, e.target.value)}
                              className="rounded-lg border sc-hairline px-2 py-1 text-[11.5px] disabled:opacity-45"
                              style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                            >
                              {m.supportedModes.map((modeId: string) => (
                                <option key={modeId} value={modeId}>
                                  {(EXECUTION_MODES as any)[modeId].label}
                                </option>
                              ))}
                            </select>
                            <ToggleSwitch checked={st.enabled} onChange={(v) => toggleModule(m.id, v)} label={m.name} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {controlSubTab === 'themes' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div>
                      <h3 className="text-sm font-bold">8 Signature Themes (สไตล์ SillyCore)</h3>
                      <p className="text-xs sc-text-muted mt-0.5">แตะเพื่อเปลี่ยนธีมกระจกฝ้าทันที (5 ธีมมืด + 3 ธีมสว่างพาสเทล)</p>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {THEME_SWATCHES.map((t) => {
                        const active = settings.theme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              playSfx('tap');
                              changeTheme(t.id);
                            }}
                            className="flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-xl border cursor-pointer transition-colors"
                            style={{
                              background: active ? 'var(--sc-surface-alt)' : 'var(--sc-card)',
                              borderColor: active ? 'var(--sc-accent)' : 'var(--sc-border)',
                            }}
                          >
                            <span
                              className="w-6 h-6 rounded-full border-2"
                              style={{ background: t.color, borderColor: 'rgba(255,255,255,0.28)' }}
                            />
                            <span className="text-[11.5px] font-semibold">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Optional Tactile SFX Card (v1.1.0, OFF by default) */}
                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold flex items-center gap-1.5">
                          <Volume2 className="w-4 h-4 sc-accent-text" />
                          Optional Tactile SFX (เสียงสัมผัส UI · Web Audio)
                        </h3>
                        <p className="text-[11px] sc-text-muted mt-0.5">
                          เสียงสังเคราะห์เบาๆ เมื่อแตะปุ่ม/สวิตช์/บันทึก · ปิดเป็นค่าเริ่มต้น · ไม่ใช้ไฟล์เสียงภายนอก
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={Boolean(settings.sfx?.enabled)}
                        onChange={(v) => {
                          const next = storage.saveGlobalSettings({
                            sfx: { ...(settings.sfx || { volume: 0.35 }), enabled: v },
                          });
                          setSettings({ ...next });
                          if (v) playSfxPreview('toggle', next.sfx?.volume ?? 0.35);
                          showToast(v ? 'เปิดเสียงสัมผัส UI (Tactile SFX) แล้ว' : 'ปิดเสียงสัมผัส UI แล้ว');
                        }}
                        label="เปิดปิดเสียงสัมผัส UI"
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-[11.5px] sc-text-muted whitespace-nowrap">
                        ความดัง:{' '}
                        <strong className="font-mono-tabular" style={{ color: 'var(--sc-text)' }}>
                          {Math.round((settings.sfx?.volume ?? 0.35) * 100)}%
                        </strong>
                      </span>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        step={5}
                        value={Math.round((settings.sfx?.volume ?? 0.35) * 100)}
                        onChange={(e) => {
                          const vol = Math.max(0.1, Math.min(1, (Number(e.target.value) || 35) / 100));
                          const next = storage.saveGlobalSettings({
                            sfx: { ...(settings.sfx || { enabled: false }), volume: vol },
                          });
                          setSettings({ ...next });
                        }}
                        className="flex-1 accent-sky-400 cursor-pointer"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {Object.values(SFX_TYPES).map((s: any) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => playSfxPreview(s.id, settings.sfx?.volume ?? 0.35)}
                          className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          style={{ background: 'var(--sc-surface-alt)' }}
                        >
                          <Volume2 className="w-3 h-3 sc-accent-text" />
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {controlSubTab === 'storage' && (
                <div className="space-y-3">
                  {/* Global Token Ceiling Card (up to 32,768) */}
                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold">เพดาน Tokens สูงสุด (Output &amp; Context Ceiling)</h3>
                        <p className="text-[11px] sc-text-muted mt-0.5">
                          ปรับเพดานได้สูงสุด 32,768 tokens เพื่อรองรับโมเดลรุ่นใหม่และการตอบแบบละเอียด
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs font-bold sc-accent-text shrink-0">
                        {settings.api?.maxTokens || 4096}t
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] sc-text-muted mb-1">Max Output Tokens (512–32,768)</label>
                        <input
                          type="number"
                          min={512}
                          max={32768}
                          step={512}
                          value={settings.api?.maxTokens || 4096}
                          onChange={(e) => {
                            const val = Math.max(512, Math.min(32768, Number(e.target.value) || 4096));
                            const next = storage.saveGlobalSettings({ api: { ...settings.api, maxTokens: val } });
                            setSettings({ ...next });
                          }}
                          className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs font-mono-tabular"
                          style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] sc-text-muted mb-1">Context Token Budget (1,500–32,000)</label>
                        <input
                          type="number"
                          min={1500}
                          max={32000}
                          step={500}
                          value={settings.api?.contextTokenBudget || 6000}
                          onChange={(e) => {
                            const val = Math.max(1500, Math.min(32000, Number(e.target.value) || 6000));
                            const next = storage.saveGlobalSettings({ api: { ...settings.api, contextTokenBudget: val } });
                            setSettings({ ...next });
                          }}
                          className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs font-mono-tabular"
                          style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {[2048, 4096, 8192, 16384, 32768].map((preset) => {
                        const active = (settings.api?.maxTokens || 4096) === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              const next = storage.saveGlobalSettings({ api: { ...settings.api, maxTokens: preset } });
                              setSettings({ ...next });
                              showToast(`ตั้งเพดาน Max Output Tokens เป็น ${preset.toLocaleString()}t แล้ว`);
                            }}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono-tabular font-semibold cursor-pointer ${
                              active ? 'sc-accent-bg border-transparent' : 'sc-hairline sc-text-muted'
                            }`}
                            style={active ? undefined : { background: 'var(--sc-input-bg)' }}
                          >
                            {preset >= 1024 ? `${preset / 1024}K` : preset} ({preset})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                    <h3 className="text-sm font-bold">โหมดเก็บข้อมูล (Storage Adapter)</h3>
                    {Object.values(STORAGE_MODES).map((m: any) => {
                      const active = settings.storageMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => changeStorageMode(m.id)}
                          className="w-full text-left p-3 rounded-xl border cursor-pointer"
                          style={{
                            background: active ? 'var(--sc-surface-alt)' : 'var(--sc-input-bg)',
                            borderColor: active ? 'var(--sc-accent)' : 'var(--sc-border)',
                          }}
                        >
                          <div className="flex justify-between text-xs font-semibold">
                            <span>{m.label}</span>
                            {active && <span className="sc-accent-text">ใช้งานอยู่</span>}
                          </div>
                          <p className="text-[11.5px] sc-text-muted mt-1 leading-relaxed">{m.description}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold">Dual SillyCore Lanes (แยกเลนสแกน &amp; สร้างสรรค์)</h3>
                        <p className="text-[11px] sc-text-muted mt-0.5">
                          เลือก Connection Profile, Custom API (Sync Models + Ping) หรือ Native ST แยกอิสระ
                        </p>
                      </div>
                      <span className="font-mono-tabular text-[11px] font-bold sc-accent-text shrink-0">v1.5.0</span>
                    </div>

                    {(['scanner', 'studio'] as const).map((laneKey) => {
                      const isStudio = laneKey === 'studio';
                      const lanes = settings.api?.lanes || {};
                      const rawLane = lanes[laneKey] || {};
                      const sameAsScanner = isStudio && rawLane.sameAsScanner !== false;
                      const activeMode = rawLane.laneMode || settings.api?.laneMode || 'profile';
                      const badgeColor = laneKey === 'scanner' ? '#38bdf8' : '#c084fc';
                      const updateLane = (patch: Record<string, any>) => {
                        const next = storage.saveGlobalSettings({
                          api: {
                            ...settings.api,
                            lanes: {
                              scanner: lanes.scanner || {},
                              studio: lanes.studio || {},
                              [laneKey]: { ...rawLane, ...patch },
                            },
                            ...(laneKey === 'scanner' && patch.laneMode ? { laneMode: patch.laneMode } : {}),
                            ...(laneKey === 'scanner' && patch.model !== undefined ? { bgModel: patch.model } : {}),
                          },
                        });
                        setSettings({ ...next });
                      };
                      return (
                        <div
                          key={laneKey}
                          className="rounded-xl border sc-hairline p-3 space-y-2.5"
                          style={{ background: 'var(--sc-surface-alt)' }}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                                  style={{
                                    color: badgeColor,
                                    background: `color-mix(in srgb, ${badgeColor} 16%, transparent)`,
                                    border: `1px solid color-mix(in srgb, ${badgeColor} 40%, transparent)`,
                                  }}
                                >
                                  {isStudio ? 'Studio Lane' : 'Scanner Lane'}
                                </span>
                                <span className="text-xs font-bold">
                                  {isStudio ? 'งานสร้างสรรค์ในแผง' : 'งานสแกนพื้นหลัง / Auto-Scan'}
                                </span>
                              </div>
                              <p className="text-[11px] sc-text-muted mt-0.5">
                                {isStudio
                                  ? 'Reply Studio · Director · NPC Forge · Prose · Phone · เสนอจุดเชื่อม Atlas'
                                  : 'Relations · ผังใย NPC · World Atlas · จัดวาง NPC · Timeline · Lorebook Extract'}
                              </p>
                            </div>
                            {isStudio && (
                              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold sc-text-muted whitespace-nowrap cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={sameAsScanner}
                                  onChange={(e) => updateLane({ sameAsScanner: e.target.checked })}
                                />
                                ตาม Scanner
                              </label>
                            )}
                          </div>

                          {!sameAsScanner && (
                            <div className="space-y-2">
                              <div className="grid grid-cols-3 gap-1.5">
                                {[
                                  { id: 'profile', label: 'ST Profile' },
                                  { id: 'custom', label: 'Custom API' },
                                  { id: 'native', label: 'Native ST' },
                                ].map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => updateLane({ laneMode: opt.id })}
                                    className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                      activeMode === opt.id ? 'sc-accent-bg' : 'sc-surface sc-text-muted'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                              {activeMode === 'profile' && (
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] sc-text-muted">ใน SillyTavern จริงจะมีรายการ Connection Profile จาก ST ให้เลือกและกดทดสอบได้ทันที</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateLane({
                                        lastTest: {
                                          ok: false,
                                          latencyMs: 0,
                                          message: 'Workbench Preview อยู่นอก SillyTavern — เปิดส่วนเสริมใน ST เพื่อทดสอบโปรไฟล์จริง',
                                        },
                                      });
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg sc-accent-bg text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0"
                                  >
                                    ทดสอบโปรไฟล์
                                  </button>
                                </div>
                              )}
                              {activeMode === 'custom' && (
                                <div className="space-y-1.5">
                                  <input
                                    type="url"
                                    placeholder="Base URL เช่น https://openrouter.ai/api/v1"
                                    value={rawLane.apiUrl || ''}
                                    onChange={(e) => updateLane({ apiUrl: e.target.value })}
                                    className="w-full rounded-lg border sc-hairline px-2.5 py-1.5 text-[11px]"
                                    style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                                  />
                                  <div className="flex gap-1.5">
                                    <input
                                      type={laneShowKey[laneKey] ? 'text' : 'password'}
                                      placeholder="API Key (เก็บเฉพาะในเครื่อง)"
                                      value={rawLane.apiKey || ''}
                                      onChange={(e) => updateLane({ apiKey: e.target.value })}
                                      className="flex-1 rounded-lg border sc-hairline px-2.5 py-1.5 text-[11px]"
                                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                                    />
                                    <button
                                      type="button"
                                      onClick={() => setLaneShowKey((p) => ({ ...p, [laneKey]: !p[laneKey] }))}
                                      className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                                      style={{ background: 'var(--sc-surface)' }}
                                    >
                                      {laneShowKey[laneKey] ? 'ซ่อน' : 'ดู'}
                                    </button>
                                  </div>
                                  <div className="flex gap-1.5 flex-wrap">
                                    <button
                                      type="button"
                                      disabled={Boolean(laneBusy[`${laneKey}_sync`])}
                                      onClick={async () => {
                                        setLaneBusy((p) => ({ ...p, [`${laneKey}_sync`]: true }));
                                        try {
                                          const res = await fetchCustomApiModels({ apiUrl: rawLane.apiUrl || '', apiKey: rawLane.apiKey || '' });
                                          updateLane({
                                            ...(res.ok && res.models.length ? { syncedModels: res.models, model: rawLane.model || res.models[0] } : {}),
                                            lastTest: { ok: res.ok, latencyMs: res.latencyMs, message: res.message },
                                          });
                                        } finally {
                                          setLaneBusy((p) => ({ ...p, [`${laneKey}_sync`]: false }));
                                        }
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg border sc-hairline text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                                      style={{ background: 'var(--sc-surface)' }}
                                    >
                                      {laneBusy[`${laneKey}_sync`] ? 'กำลัง Sync...' : 'Sync Models'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={Boolean(laneBusy[`${laneKey}_test`])}
                                      onClick={async () => {
                                        setLaneBusy((p) => ({ ...p, [`${laneKey}_test`]: true }));
                                        try {
                                          const res = await testLaneConnection({ apiConfig: settings.api || {}, lane: laneKey });
                                          updateLane({ lastTest: { ok: res.ok, latencyMs: res.latencyMs, message: res.message } });
                                        } finally {
                                          setLaneBusy((p) => ({ ...p, [`${laneKey}_test`]: false }));
                                        }
                                      }}
                                      className="px-2.5 py-1.5 rounded-lg sc-accent-bg text-[11px] font-bold cursor-pointer disabled:opacity-50"
                                    >
                                      {laneBusy[`${laneKey}_test`] ? 'กำลังทดสอบ...' : 'ทดสอบการเชื่อมต่อ'}
                                    </button>
                                  </div>
                                  {Array.isArray(rawLane.syncedModels) && rawLane.syncedModels.length > 0 && (
                                    <select
                                      value={rawLane.model || ''}
                                      onChange={(e) => e.target.value && updateLane({ model: e.target.value })}
                                      className="w-full rounded-lg border sc-hairline px-2.5 py-1.5 text-[11px]"
                                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                                    >
                                      <option value="">— เลือกจาก {rawLane.syncedModels.length} โมเดลที่ซิงก์ —</option>
                                      {rawLane.syncedModels.map((m: string) => (
                                        <option key={m} value={m}>{m}</option>
                                      ))}
                                    </select>
                                  )}
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <input
                                      type="text"
                                      placeholder="Model เช่น gemini-2.5-flash"
                                      value={rawLane.model || ''}
                                      onChange={(e) => updateLane({ model: e.target.value })}
                                      className="rounded-lg border sc-hairline px-2.5 py-1.5 text-[11px]"
                                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                                    />
                                    <input
                                      type="number"
                                      min={512}
                                      max={32768}
                                      step={512}
                                      value={rawLane.maxTokens || (isStudio ? 4096 : 2048)}
                                      onChange={(e) => updateLane({ maxTokens: Math.max(512, Math.min(32768, Number(e.target.value) || 2048)) })}
                                      className="rounded-lg border sc-hairline px-2.5 py-1.5 text-[11px] font-mono-tabular"
                                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                                    />
                                  </div>
                                </div>
                              )}
                              {rawLane.lastTest?.message && (
                                <div
                                  className="px-2.5 py-2 rounded-lg border text-[11px] leading-snug"
                                  style={{
                                    borderColor: rawLane.lastTest.ok ? 'rgba(52,211,153,0.4)' : 'rgba(248,113,113,0.4)',
                                    background: rawLane.lastTest.ok ? 'rgba(52,211,153,0.1)' : 'rgba(248,113,113,0.1)',
                                    color: rawLane.lastTest.ok ? '#34d399' : '#f87171',
                                  }}
                                >
                                  <strong>{rawLane.lastTest.ok ? '✓ พร้อมใช้งาน' : '✕ ตรวจสอบการเชื่อมต่อ'}</strong>
                                  {rawLane.lastTest.latencyMs > 0 && <span className="font-mono-tabular ml-1.5">{rawLane.lastTest.latencyMs}ms</span>}
                                  <div style={{ color: 'var(--sc-text)' }} className="mt-0.5">{rawLane.lastTest.message}</div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Per-Module Lane Override (v1.5.0) */}
                    {(() => {
                      const overrides = (settings.api?.laneOverrides || {}) as Record<string, string>;
                      const activeCount = Object.values(overrides).filter((v) => v === 'scanner' || v === 'studio' || v === 'native').length;
                      return (
                        <details
                          className="rounded-xl border sc-hairline px-3 py-2"
                          style={{ background: 'var(--sc-surface-alt)' }}
                        >
                          <summary className="text-[11.5px] font-bold cursor-pointer flex items-center justify-between gap-2">
                            <span>เลือกเลนรายโมดูล (Per-Module Override)</span>
                            <span className="font-mono-tabular text-[10.5px]" style={{ color: activeCount ? 'var(--sc-accent)' : 'var(--sc-text-muted)' }}>
                              {activeCount ? `กำหนดเอง ${activeCount} โมดูล` : 'ใช้ค่าเริ่มต้นทั้งหมด'}
                            </span>
                          </summary>
                          <p className="text-[10.5px] sc-text-muted mt-1 mb-1.5">
                            กำหนดให้โมดูลเฉพาะทางข้ามไปใช้ Scanner, Studio หรือ Native ST แยกได้อิสระ
                          </p>
                          <div className="divide-y sc-hairline">
                            {LANE_OVERRIDE_MODULES.map((m) => {
                              const cur = overrides[m.id] || '';
                              const defLabel = m.defaultLane === 'scanner' ? 'Scanner' : 'Studio';
                              return (
                                <div key={m.id} className="py-1.5 flex items-center justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[11px] font-semibold truncate">{m.label}</div>
                                    <div className="text-[9.5px] sc-text-muted">ค่าเริ่มต้น: {defLabel}</div>
                                  </div>
                                  <select
                                    value={cur}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      const nextOverrides = { ...overrides };
                                      if (val === 'scanner' || val === 'studio' || val === 'native') {
                                        nextOverrides[m.id] = val;
                                      } else {
                                        delete nextOverrides[m.id];
                                      }
                                      const next = storage.saveGlobalSettings({
                                        api: { ...settings.api, laneOverrides: nextOverrides },
                                      });
                                      setSettings({ ...next });
                                    }}
                                    className="rounded-lg border sc-hairline px-2 py-1 text-[10.5px]"
                                    style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                                  >
                                    <option value="">ตามค่าเริ่มต้น ({defLabel})</option>
                                    <option value="scanner">ใช้ Scanner Lane</option>
                                    <option value="studio">ใช้ Studio Lane</option>
                                    <option value="native">ใช้ Native ST</option>
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </details>
                      );
                    })()}
                  </div>

                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold">Unified Auto-Scan Scheduler</h3>
                        <p className="text-[11px] sc-text-muted mt-0.5">
                          ตั้งเวลาสแกนอัตโนมัติทีละคิวผ่าน Scanner Lane (ค่าเริ่มต้นปิดไว้เพื่อไม่เปลือง Token)
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.autoScan?.enabled !== false}
                        onChange={(v) => {
                          const next = storage.saveGlobalSettings({
                            autoScan: { ...(settings.autoScan || {}), enabled: v },
                          });
                          setSettings({ ...next });
                        }}
                        label="Auto-Scan Scheduler"
                      />
                    </div>
                    <div className="divide-y sc-hairline">
                      {[
                        { id: 'relations', label: 'Relations · ค่าความสัมพันธ์', def: 3, isLocal: false },
                        { id: 'relations_web', label: 'Relations Web · ใยความสัมพันธ์ NPC', def: 5, isLocal: false },
                        { id: 'world', label: 'World Atlas · พิกัด & ไอเทม', def: 3, isLocal: false },
                        { id: 'timeline', label: 'Timeline · สรุปเหตุการณ์ & สมอ', def: 4, isLocal: false },
                        { id: 'prose', label: 'Prose Guard · ตรวจคำซ้ำภาษาไทย', def: 3, isLocal: true },
                      ].map((row) => {
                        const tasks = settings.autoScan?.tasks || {};
                        const t = tasks[row.id] || { enabled: false, everyN: row.def };
                        const updateTask = (patch: Record<string, any>) => {
                          const next = storage.saveGlobalSettings({
                            autoScan: {
                              ...(settings.autoScan || { enabled: true }),
                              tasks: { ...tasks, [row.id]: { ...t, ...patch } },
                            },
                          });
                          setSettings({ ...next });
                        };
                        return (
                          <div key={row.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-semibold flex items-center gap-1.5 flex-wrap">
                                <span className="truncate">{row.label}</span>
                                {row.isLocal && (
                                  <span
                                    className="font-mono-tabular text-[9.5px] px-1.5 py-0.5 rounded-full font-bold"
                                    style={{
                                      color: '#34d399',
                                      background: 'rgba(52,211,153,0.14)',
                                      border: '1px solid rgba(52,211,153,0.35)',
                                    }}
                                  >
                                    0 API
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                <select
                                  value={t.everyN || row.def}
                                  onChange={(e) => updateTask({ everyN: Number(e.target.value) || row.def })}
                                  className="rounded-lg border sc-hairline px-2 py-0.5 text-[11px]"
                                  style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                                >
                                  {[1, 2, 3, 4, 5, 8, 10].map((n) => (
                                    <option key={n} value={n}>ทุก {n} ข้อความ</option>
                                  ))}
                                </select>
                                <span className="text-[10.5px] font-mono-tabular sc-text-muted">
                                  {t.enabled ? (row.isLocal ? 'รอครบคิว · 0 API' : 'รอครบคิว · Scanner') : 'ปิดอยู่'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  showToast(
                                    row.isLocal
                                      ? `จำลองสแกน ${row.label} ในเครื่องสำเร็จ (0 API)`
                                      : `จำลองคิวสแกน ${row.label} ผ่าน Scanner Lane แล้ว`
                                  )
                                }
                                className="px-2 py-1 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                                style={{ background: 'var(--sc-surface-alt)' }}
                              >
                                สแกนเลย
                              </button>
                              <ToggleSwitch
                                checked={Boolean(t.enabled)}
                                onChange={(v) => updateTask({ enabled: v })}
                                label={row.label}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border sc-hairline p-4 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="min-w-0">
                      <div className="text-xs font-bold">แสดงแถบ Quick Select เหนือช่องพิมพ์แชท</div>
                      <div className="text-[11px] sc-text-muted mt-0.5">
                        แถบปุ่มลัด 1 แถว (SC / Reply / Director / Enhance / NPC / Timeline / Phone) ข้างช่องพิมพ์ของ ST
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.showQuickBar !== false}
                      onChange={(v) => toggleQuickBar(v)}
                      label="Quick Select Bar"
                    />
                  </div>
                </div>
              )}

              {controlSubTab === 'lorebook' && (
                <div className="space-y-3">
                  {/* Global Lorebook Settings + Live Token Preview */}
                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 sc-accent-text" />
                          Lorebook &amp; Canon Intelligence (7 อ่าน / 4 ส่งออก)
                        </h3>
                        <p className="text-[11px] sc-text-muted mt-0.5">
                          พรีวิวการอ่านหลังคัดกรอง:{' '}
                          <strong className="font-mono-tabular sc-accent-text">~{lbLivePreview.tokens}t</strong> (
                          {lbLivePreview.entriesCount} รายการ
                          {lbLivePreview.priorityBooksUsed.length ? ` · ★ ${lbLivePreview.priorityBooksUsed.length} เล่มหลัก` : ''})
                        </p>
                      </div>
                      <ToggleSwitch
                        checked={settings.lorebook?.enabled !== false}
                        onChange={(v) => {
                          const next = storage.saveGlobalSettings({
                            lorebook: { ...(settings.lorebook || {}), enabled: v },
                          });
                          setSettings({ ...next });
                          showToast(v ? 'เปิดเชื่อมต่อ Lorebook ทั้งระบบแล้ว' : 'ปิดการอ่าน Lorebook ชั่วคราว');
                        }}
                        label="เปิดเชื่อมต่อ Lorebook"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] sc-text-muted mb-1">ชื่อ Lorebook ปลายทาง (ว่าง = อัตโนมัติ)</label>
                        <input
                          type="text"
                          value={settings.lorebook?.targetWorldName || ''}
                          onChange={(e) => {
                            const next = storage.saveGlobalSettings({
                              lorebook: { ...(settings.lorebook || {}), targetWorldName: e.target.value },
                            });
                            setSettings({ ...next });
                          }}
                          placeholder="อัตโนมัติ (Lorebook การ์ดปัจจุบัน)"
                          className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs outline-none"
                          style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] sc-text-muted mb-1">งบ Token อ่าน Lorebook (400–12,000)</label>
                        <input
                          type="number"
                          min={400}
                          max={12000}
                          step={200}
                          value={settings.lorebook?.readTokenBudget || 1800}
                          onChange={(e) => {
                            const val = Math.max(400, Math.min(12000, Number(e.target.value) || 1800));
                            const next = storage.saveGlobalSettings({
                              lorebook: { ...(settings.lorebook || {}), readTokenBudget: val },
                            });
                            setSettings({ ...next });
                          }}
                          className="w-full rounded-xl border sc-hairline px-2.5 py-2 text-xs font-mono-tabular"
                          style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Multi-Lorebook Selective Filter & Priority Tiers (v1.1.0) */}
                  <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-sm font-bold">Multi-Lorebook Selective Filter &amp; Priority</h3>
                      <div className="flex gap-1">
                        {[
                          { id: 'auto', label: 'อ่านทุกเล่มที่เปิด' },
                          { id: 'selective', label: 'เลือกเฉพาะเล่ม' },
                        ].map((m) => {
                          const active = (settings.lorebook?.filterMode || 'auto') === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                playSfx('tap');
                                const next = storage.saveGlobalSettings({
                                  lorebook: { ...(settings.lorebook || {}), filterMode: m.id },
                                });
                                setSettings({ ...next });
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                active ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                              }`}
                            >
                              {m.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <p className="text-[11px] sc-text-muted">
                      ติ๊กเลือกเล่มที่จะส่งให้ SillyCore และกดดาว <strong>★ หลัก</strong> เพื่อคุ้มครองไม่ให้ถูกตัดเมื่อ Token เต็ม (Workbench จำลอง 3 เล่ม)
                    </p>
                    <div className="divide-y sc-hairline">
                      {lbBooksState.map((b: any) => (
                        <div key={b.name} className="py-2 flex items-center justify-between gap-2">
                          <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(b.selected)}
                              onChange={(e) => {
                                playSfx('toggle');
                                const lb = settings.lorebook || {};
                                const mode = lb.filterMode === 'selective' ? 'selective' : 'auto';
                                if (mode === 'selective') {
                                  const prevSel = Array.isArray(lb.selectedBooks) ? lb.selectedBooks : [];
                                  const nextSel = e.target.checked
                                    ? [...new Set([...prevSel, b.name])]
                                    : prevSel.filter((n: string) => n !== b.name);
                                  const next = storage.saveGlobalSettings({ lorebook: { ...lb, selectedBooks: nextSel } });
                                  setSettings({ ...next });
                                } else {
                                  const prevEx = Array.isArray(lb.excludedBooks) ? lb.excludedBooks : [];
                                  const nextEx = e.target.checked
                                    ? prevEx.filter((n: string) => n !== b.name)
                                    : [...new Set([...prevEx, b.name])];
                                  const next = storage.saveGlobalSettings({ lorebook: { ...lb, excludedBooks: nextEx } });
                                  setSettings({ ...next });
                                }
                              }}
                              className="w-4 h-4 accent-sky-400 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-bold truncate flex items-center gap-1.5">
                                <span>{b.name}</span>
                                {b.priority === 'high' && (
                                  <span className="text-[10px] font-mono-tabular text-amber-400">★ หลัก</span>
                                )}
                              </div>
                              <div className="text-[11px] sc-text-muted font-mono-tabular">
                                {b.entryCount} รายการ · ~{b.approxTokens}t · {b.source}
                              </div>
                            </div>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              playSfx('tap');
                              const lb = settings.lorebook || {};
                              const prev = Array.isArray(lb.priorityBooks) ? lb.priorityBooks : [];
                              const nextPrio = prev.includes(b.name)
                                ? prev.filter((n: string) => n !== b.name)
                                : [...prev, b.name];
                              const next = storage.saveGlobalSettings({ lorebook: { ...lb, priorityBooks: nextPrio } });
                              setSettings({ ...next });
                            }}
                            className={`px-2 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 ${
                              b.priority === 'high' ? 'sc-accent-bg border-transparent' : 'sc-hairline sc-text-muted'
                            }`}
                            style={b.priority === 'high' ? undefined : { background: 'var(--sc-input-bg)' }}
                          >
                            <Star className="w-3 h-3" />
                            {b.priority === 'high' ? 'หลัก' : 'ปกติ'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 1-Click Lorebook -> Cast & World Atlas Extractor (v1.1.0) */}
                  <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 sc-accent-text" />
                          1-Click Lorebook → Cast &amp; World Atlas Extractor
                        </h3>
                        <p className="text-[11px] sc-text-muted mt-0.5">
                          สกัดตัวละคร (เข้า Relations &amp; Phone) และสถานที่ (เข้า World Atlas) จากเล่มที่เลือกฟรี 0 API
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleExtractCanon}
                        className="sc-accent-bg px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer shrink-0"
                      >
                        สกัดฟรี (0 API)
                      </button>
                    </div>

                    {lbExtract && (
                      <div className="rounded-xl border sc-hairline p-3 space-y-2" style={{ background: 'var(--sc-input-bg)' }}>
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span>สแกนแล้ว {lbExtract.totalEntriesScanned} รายการ</span>
                          <span className="font-mono-tabular sc-accent-text">
                            {lbExtract.characters.length} ตัวละคร · {lbExtract.locations.length} สถานที่
                          </span>
                        </div>
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                          {lbExtract.characters.map((c: any) => (
                            <label
                              key={c.id}
                              className="flex items-start gap-2 p-2 rounded-lg border sc-hairline cursor-pointer"
                              style={{ background: 'var(--sc-card)' }}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(c.selected)}
                                onChange={(e) =>
                                  setLbExtract((prev: any) => ({
                                    ...prev,
                                    characters: prev.characters.map((x: any) =>
                                      x.id === c.id ? { ...x, selected: e.target.checked } : x
                                    ),
                                  }))
                                }
                                className="mt-0.5 accent-sky-400"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold flex items-center gap-1.5">
                                  <span>[ตัวละคร] {c.name}</span>
                                  <span className="text-[10px] font-mono-tabular text-pink-400">{c.role}</span>
                                </div>
                                <div className="text-[11px] sc-text-muted line-clamp-2">{c.summary}</div>
                              </div>
                            </label>
                          ))}
                          {lbExtract.locations.map((l: any) => (
                            <label
                              key={l.id}
                              className="flex items-start gap-2 p-2 rounded-lg border sc-hairline cursor-pointer"
                              style={{ background: 'var(--sc-card)' }}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(l.selected)}
                                onChange={(e) =>
                                  setLbExtract((prev: any) => ({
                                    ...prev,
                                    locations: prev.locations.map((x: any) =>
                                      x.id === l.id ? { ...x, selected: e.target.checked } : x
                                    ),
                                  }))
                                }
                                className="mt-0.5 accent-sky-400"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold">
                                  [สถานที่] {l.parentHint ? `${l.parentHint} › ` : ''}
                                  {l.name}
                                </div>
                                <div className="text-[11px] sc-text-muted line-clamp-2">{l.description}</div>
                              </div>
                            </label>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={handleImportExtractedCanon}
                            className="flex-1 sc-accent-bg py-2 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            นำเข้า Relations + World Atlas (
                            {lbExtract.characters.filter((c: any) => c.selected).length +
                              lbExtract.locations.filter((l: any) => l.selected).length}{' '}
                            รายการ)
                          </button>
                          <button
                            type="button"
                            onClick={() => setLbExtract(null)}
                            className="px-3 py-2 rounded-lg border sc-hairline text-xs font-semibold cursor-pointer"
                            style={{ background: 'var(--sc-surface-alt)' }}
                          >
                            ปิด
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Lorebook Export Diff Preview (v1.1.0) */}
                  <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                    <h3 className="text-sm font-bold flex items-center gap-1.5">
                      <GitCompare className="w-4 h-4 sc-accent-text" />
                      ส่งออกเข้า ST Lorebook + Export Diff Preview
                    </h3>
                    <p className="text-[11px] sc-text-muted">
                      เปรียบเทียบกับ Lorebook เดิมก่อนบันทึก (ใหม่ / อัปเดต / เหมือนเดิม) และติ๊กเลือกรายการที่จะเขียนได้ทีละข้อ
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'world', label: 'Diff World' },
                        { id: 'relations', label: 'Diff Relations' },
                        { id: 'timeline', label: 'Diff Timeline' },
                      ].map((btn) => (
                        <button
                          key={btn.id}
                          type="button"
                          onClick={() => handleOpenExportDiff(btn.id as any)}
                          className="py-2 px-2 rounded-xl border sc-hairline text-[11.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          style={{ background: 'var(--sc-surface-alt)' }}
                        >
                          <Download className="w-3.5 h-3.5 sc-accent-text" />
                          {btn.label}
                        </button>
                      ))}
                    </div>

                    {lbDiff && (
                      <div className="rounded-xl border sc-hairline p-3 space-y-2" style={{ background: 'var(--sc-input-bg)' }}>
                        <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                          <span className="font-bold">ปลายทาง: {lbDiff.worldName}</span>
                          <span className="font-mono-tabular text-[11px]">
                            <span className="text-emerald-400">ใหม่ {lbDiff.counts.new}</span> ·{' '}
                            <span className="text-amber-400">อัปเดต {lbDiff.counts.update}</span> ·{' '}
                            <span className="sc-text-muted">เดิม {lbDiff.counts.unchanged}</span>
                          </span>
                        </div>
                        <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                          {lbDiff.items.map((it: any) => (
                            <label
                              key={it.id}
                              className="flex items-start gap-2 p-2 rounded-lg border sc-hairline cursor-pointer"
                              style={{ background: 'var(--sc-card)' }}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(it.selected)}
                                onChange={(e) =>
                                  setLbDiff((prev: any) => ({
                                    ...prev,
                                    items: prev.items.map((x: any) =>
                                      x.id === it.id ? { ...x, selected: e.target.checked } : x
                                    ),
                                  }))
                                }
                                className="mt-0.5 accent-sky-400"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2 text-xs font-bold">
                                  <span className="truncate">{it.comment}</span>
                                  <span
                                    className={`font-mono-tabular text-[10px] shrink-0 ${
                                      it.status === 'new'
                                        ? 'text-emerald-400'
                                        : it.status === 'update'
                                          ? 'text-amber-400'
                                          : 'sc-text-muted'
                                    }`}
                                  >
                                    {it.status === 'new' ? 'NEW' : it.status === 'update' ? 'UPDATE' : 'SAME'}
                                  </span>
                                </div>
                                <div className="text-[11px] sc-text-muted line-clamp-2 mt-0.5">{it.afterContent}</div>
                                {it.status === 'update' && it.beforeContent && (
                                  <div className="text-[10.5px] text-amber-400/90 mt-0.5 line-clamp-1">
                                    เดิม: {it.beforeContent}
                                  </div>
                                )}
                              </div>
                            </label>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={handleConfirmExportDiff}
                            className="flex-1 sc-accent-bg py-2 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            ยืนยันส่งออก ({lbDiff.items.filter((i: any) => i.selected).length} รายการ)
                          </button>
                          <button
                            type="button"
                            onClick={() => setLbDiff(null)}
                            className="px-3 py-2 rounded-lg border sc-hairline text-xs font-semibold cursor-pointer"
                            style={{ background: 'var(--sc-surface-alt)' }}
                          >
                            ปิด
                          </button>
                        </div>
                      </div>
                    )}

                    {lorebookExportMsg && (
                      <div
                        className="rounded-xl border sc-hairline px-3 py-2 text-[11.5px]"
                        style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-accent)' }}
                      >
                        {lorebookExportMsg}
                      </div>
                    )}
                  </div>

                  {/* 7-Module Lorebook Matrix */}
                  <div className="rounded-2xl border sc-hairline px-4 py-2 divide-y sc-hairline" style={{ background: 'var(--sc-card)' }}>
                    <div className="py-2 flex items-center justify-between">
                      <span className="text-xs font-bold">ตารางการเชื่อมต่อ Lorebook รายระบบ (7 อ่าน / 4 ส่งออก)</span>
                      <span className="text-[11px] font-mono-tabular sc-accent-text">
                        อ่าน {LOREBOOK_SYSTEM_MATRIX.filter((r) => isLorebookReadEnabled(settings, r.id)).length}/7
                      </span>
                    </div>
                    {LOREBOOK_SYSTEM_MATRIX.map((row: any) => {
                      const readOn = isLorebookReadEnabled(settings, row.id);
                      return (
                        <div key={row.id} className="py-2.5 flex items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold">{row.name}</span>
                              <span
                                className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular font-semibold"
                                style={{ background: 'var(--sc-surface-alt)', color: 'var(--sc-accent)' }}
                              >
                                READ
                              </span>
                              {row.canExport && (
                                <span
                                  className="px-1.5 py-0.5 rounded text-[10px] font-mono-tabular font-semibold"
                                  style={{ background: 'rgba(16,185,129,0.16)', color: '#34d399' }}
                                >
                                  EXPORT
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] sc-text-muted mt-0.5 leading-snug">
                              {row.readUsage}
                              {row.canExport && row.exportUsage ? ` · ส่งออก: ${row.exportUsage}` : ''}
                            </div>
                          </div>
                          <ToggleSwitch
                            checked={readOn}
                            onChange={(v) => {
                              const next = storage.saveGlobalSettings({
                                lorebook: {
                                  ...(settings.lorebook || {}),
                                  readByModule: {
                                    ...(settings.lorebook?.readByModule || {}),
                                    [row.id]: v,
                                  },
                                },
                              });
                              setSettings({ ...next });
                            }}
                            label={`อ่าน Lorebook ใน ${row.name}`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Phase 4.3 Release Health Check QA */}
                  <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 sc-accent-text" />
                        <h3 className="text-sm font-bold">Phase 4.3 Release QA (v{APP_VERSION})</h3>
                      </div>
                      {qaReport && (
                        <span
                          className="font-mono-tabular text-xs font-bold"
                          style={{ color: qaReport.allPassed ? '#34d399' : '#f59e0b' }}
                        >
                          ผ่าน {qaReport.passCount}/{qaReport.totalCount}
                        </span>
                      )}
                    </div>
                    <div className="divide-y sc-hairline">
                      {(qaReport?.checks || []).map((c: any) => (
                        <div key={c.id} className="py-2 flex items-start gap-2">
                          {c.status === 'pass' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          ) : (
                            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold">{c.label}</div>
                            <div className="text-[11px] sc-text-muted leading-snug">{c.detail}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {controlSubTab === 'inspector' && (
                <div className="space-y-3">
                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex justify-between items-baseline gap-2 flex-wrap">
                      <h3 className="text-sm font-bold">Live Prompt Inspector (จัดการบล็อกก่อนส่ง)</h3>
                      <span className="font-mono-tabular text-xs font-semibold sc-accent-text">
                        ส่งจริง {injectionSnapshot.totalTokens}t
                        {injectionSnapshot.mutedTokens ? ` · ปิดไว้ ${injectionSnapshot.mutedTokens}t` : ''}
                      </span>
                    </div>
                    <p className="text-[11px] sc-text-muted">
                      ปิดรอบนี้เพื่อกันบล็อกออกจากเทิร์นถัดไปทันที (0 tokens ส่งเข้า ST) หรือลบออกจนกว่าโมดูลจะเขียนใหม่
                    </p>
                    <button
                      type="button"
                      disabled={!injectionSnapshot.combinedPreview}
                      onClick={() => setShowCombinedPrompt((v) => !v)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-40 ${
                        showCombinedPrompt ? 'sc-accent-bg border-transparent' : 'sc-hairline'
                      }`}
                      style={showCombinedPrompt ? undefined : { background: 'var(--sc-surface-alt)' }}
                    >
                      {showCombinedPrompt ? 'ซ่อน Prompt รวม' : 'ดู Prompt รวมทั้งหมดก่อนส่ง'}
                    </button>
                    {showCombinedPrompt && injectionSnapshot.combinedPreview && (
                      <pre
                        className="p-2.5 rounded-lg border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap break-words max-h-60 overflow-y-auto"
                        style={{ background: 'var(--sc-input-bg)' }}
                      >
                        {injectionSnapshot.combinedPreview}
                      </pre>
                    )}
                    {injectionSnapshot.items.length === 0 ? (
                      <p className="text-xs sc-text-muted">0 tokens — ยังไม่มีโมดูลที่ฉีด Prompt</p>
                    ) : (
                      injectionSnapshot.items.map((item) => (
                        <div key={item.moduleId} className="pt-2.5 border-t sc-hairline space-y-1.5">
                          <div className="flex justify-between items-center gap-2 flex-wrap">
                            <div className="min-w-0">
                              <span className="text-xs font-bold">{item.label}</span>
                              <span className="font-mono-tabular text-[11px] sc-accent-text ml-1.5">{item.tokens}t</span>
                              <div className="font-mono-tabular text-[10px] sc-text-muted">
                                {item.slotKey} · {item.position === 0 ? 'System' : `In-Chat D${item.depth}`}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  injector.muteSlot(item.moduleId, true);
                                  setInjectionSnapshot(injector.getSnapshot());
                                  showToast(`ปิด "${item.label}" ในรอบถัดไปแล้ว (0t)`);
                                }}
                                className="px-2.5 py-1 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                                style={{ background: 'var(--sc-surface-alt)' }}
                              >
                                ปิดรอบนี้
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  injector.deleteSlot(item.moduleId);
                                  setInjectionSnapshot(injector.getSnapshot());
                                  showToast(`ลบ "${item.label}" ออกจาก Inspector แล้ว`);
                                }}
                                className="px-2 py-1 rounded-lg border sc-hairline text-[10.5px] font-semibold cursor-pointer"
                                style={{ color: 'var(--sc-danger)' }}
                              >
                                ลบ
                              </button>
                            </div>
                          </div>
                          <pre
                            className="p-2.5 rounded-lg border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap break-words sc-text-muted max-h-40 overflow-y-auto"
                            style={{ background: 'var(--sc-input-bg)' }}
                          >
                            {item.text}
                          </pre>
                        </div>
                      ))
                    )}
                  </div>

                  {injectionSnapshot.mutedItems && injectionSnapshot.mutedItems.length > 0 && (
                    <div
                      className="rounded-2xl border p-4 space-y-2"
                      style={{ background: 'var(--sc-card)', borderColor: 'rgba(251,191,36,0.38)' }}
                    >
                      <div className="flex justify-between items-baseline">
                        <h3 className="text-xs font-bold" style={{ color: '#fbbf24' }}>
                          บล็อกที่ปิดไว้ชั่วคราว ({injectionSnapshot.mutedItems.length})
                        </h3>
                        <span className="font-mono-tabular text-[11px]" style={{ color: '#fbbf24' }}>0t ส่งออก</span>
                      </div>
                      {injectionSnapshot.mutedItems.map((item) => (
                        <div key={item.moduleId} className="flex items-center justify-between gap-2 pt-2 border-t sc-hairline">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold opacity-80">
                              {item.label} <span className="font-mono-tabular text-[10.5px] sc-text-muted">({item.tokens}t)</span>
                            </div>
                            <div className="text-[10.5px] sc-text-muted">ถูกกันออกจากเทิร์นถัดไปแล้ว</div>
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                injector.muteSlot(item.moduleId, false);
                                setInjectionSnapshot(injector.getSnapshot());
                                showToast(`เปิดคืน "${item.label}" แล้ว`);
                              }}
                              className="px-2.5 py-1 rounded-lg sc-accent-bg text-[10.5px] font-bold cursor-pointer"
                            >
                              เปิดคืน
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                injector.deleteSlot(item.moduleId);
                                setInjectionSnapshot(injector.getSnapshot());
                              }}
                              className="px-2 py-1 rounded-lg border sc-hairline text-[10.5px] sc-text-muted cursor-pointer"
                            >
                              ลบ
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {controlSubTab === 'import' && (
                <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                  <h3 className="text-sm font-bold">นำเข้าเซฟเก่า Tavern Helper (ล้างคีย์อัตโนมัติ)</h3>
                  <p className="text-xs sc-text-muted">
                    สแกนและลบ API Key ที่หลุดติดมา รวมถึงสคริปต์เก่าที่ซ้อนอยู่ในไฟล์ JSON เดิมก่อนนำเข้า
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setLegacyReport(inspectLegacyTavernHelperJson(SAMPLE_LEGACY_TH_EXPORT))}
                      className="px-3 py-2 rounded-lg border sc-hairline text-xs font-semibold cursor-pointer"
                      style={{ background: 'var(--sc-surface-alt)' }}
                    >
                      ทดสอบไฟล์ตัวอย่าง
                    </button>
                    <label className="sc-accent-bg px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      เลือกไฟล์ JSON
                      <input type="file" accept=".json" onChange={handleLegacyFile} className="hidden" />
                    </label>
                  </div>
                  {legacyReport && (
                    <div className="p-3 rounded-xl border sc-hairline space-y-2 text-xs" style={{ background: 'var(--sc-input-bg)' }}>
                      <div className="font-semibold">{legacyReport.sourceName}</div>
                      {legacyReport.secretsFound.length > 0 && (
                        <div className="flex items-start gap-1.5" style={{ color: 'var(--sc-warn)' }}>
                          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>พบและกัน API Key ออก {legacyReport.secretsFound.length} จุด</span>
                        </div>
                      )}
                      {legacyReport.bloatKeys.length > 0 && (
                        <div className="flex items-start gap-1.5" style={{ color: 'var(--sc-ok)' }}>
                          <Check className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{legacyReport.bloatKeys[0].reason}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ─── TIMELINE v3 FULL UI (PHASE 4.1) ─── */}
          {activePane === 'timeline' && (
            <TimelineFullPreviewPane
              enabled={Boolean(settings.modules.timeline?.enabled)}
              mode={settings.modules.timeline?.mode || 'piggyback'}
              timelineData={demoTimeline}
              hiddenArchive={demoHiddenArchive}
              simulatedChat={demoSimChat}
              autoScanTask={settings.autoScan?.tasks?.timeline}
              onUpdateAutoScanTask={(patch) => {
                const tasks = settings.autoScan?.tasks || {};
                const next = storage.saveGlobalSettings({
                  autoScan: {
                    ...(settings.autoScan || { enabled: true }),
                    tasks: { ...tasks, timeline: { enabled: false, everyN: 4, ...(tasks.timeline || {}), ...patch } },
                  },
                });
                setSettings({ ...next });
              }}
              onToggle={(v) => toggleModule('timeline', v)}
              onChangeMode={(m) => changeMode('timeline', m)}
              onChangeTimeline={setDemoTimeline}
              onChangeHiddenArchive={setDemoHiddenArchive}
              onChangeSimulatedChat={setDemoSimChat}
              showToast={showToast}
            />
          )}

          {/* ─── PIGGYBACK LAB ─── */}
          {activePane === 'piggyback' && (
            <>
              <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
                <button
                  type="button"
                  onClick={() => setPiggybackSubTab('simulator')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    piggybackSubTab === 'simulator' ? 'sc-accent-bg' : 'sc-text-muted'
                  }`}
                >
                  ทดสอบ Parse & ตัดแท็ก
                </button>
                <button
                  type="button"
                  onClick={() => setPiggybackSubTab('directive')}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    piggybackSubTab === 'directive' ? 'sc-accent-bg' : 'sc-text-muted'
                  }`}
                >
                  Directive ({pbDirective.tokens}t)
                </button>
              </div>

              {piggybackSubTab === 'directive' ? (
                <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                  <div className="text-xs sc-text-muted">
                    โมดูลที่คิดรวมในเทิร์น: <strong style={{ color: 'var(--sc-text)' }}>{pbDirective.modules.join(', ') || 'ไม่มี'}</strong>
                  </div>
                  <pre
                    className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap"
                    style={{ background: 'var(--sc-input-bg)' }}
                  >
                    {pbDirective.text || 'ยังไม่มีโมดูลที่เปิดโหมด Piggyback'}
                  </pre>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={pbSwipeId}
                        onChange={(e) => setPbSwipeId(Number(e.target.value))}
                        className="rounded-lg border sc-hairline px-2 py-1 text-xs font-mono-tabular"
                        style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                      >
                        <option value={0}>swipe 0</option>
                        <option value={1}>swipe 1</option>
                      </select>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPbInput(SAMPLE_PIGGYBACK_REPLY);
                            setPbResult(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border sc-hairline text-xs cursor-pointer"
                          style={{ background: 'var(--sc-surface-alt)' }}
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleRunPiggyback}
                          className="sc-accent-bg px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          ประมวลผล
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={6}
                      value={pbInput}
                      onChange={(e) => setPbInput(e.target.value)}
                      className="w-full rounded-xl border sc-hairline p-2.5 text-[11px] font-mono-tabular outline-none"
                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                    />
                  </div>

                  {pbResult && (
                    <div className="rounded-2xl border sc-hairline p-4 space-y-2.5 text-xs" style={{ background: 'var(--sc-card)' }}>
                      <div className="font-semibold" style={{ color: 'var(--sc-ok)' }}>
                        ข้อความสะอาดบนแชท ST (ตัดแท็กออกแล้ว · อัปเดต {pbResult.applied?.join(', ')})
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap">{pbResult.cleanMessage}</p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ─── ROADMAP & LIVING DOCS ─── */}
          {activePane === 'roadmap' && (
            <div className="space-y-3">
              <div
                className="rounded-2xl border sc-hairline p-4 flex items-center justify-between gap-3"
                style={{ background: 'var(--sc-card)' }}
              >
                <div>
                  <div className="text-sm font-bold">SillyCore v{APP_VERSION}</div>
                  <div className="text-xs sc-text-muted">
                    {RELEASE_DATE_TH} · ความคืบหน้า {stats.completed}/{stats.total} ({stats.percent}%)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWhatsNewOpen(true)}
                  className="sc-accent-bg px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  What's New
                </button>
              </div>
              {ROADMAP_PHASES.map((phase) => (
                <div key={phase.id} className="rounded-2xl border sc-hairline p-4 space-y-2" style={{ background: 'var(--sc-card)' }}>
                  <div className="flex justify-between text-xs font-bold">
                    <span>{phase.title}</span>
                    <span className="font-mono-tabular sc-text-muted">{phase.version}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    {phase.tasks.map((t) => (
                      <div key={t.id} className={t.done ? '' : 'sc-text-muted'}>
                        {t.done ? '✓' : '○'} {t.label}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ─── PHASE 2.1 LIVE APPS (Full Legacy Parity + v2 Upgrades) ─── */}
          {activePane === 'replyStudio' && (
            <ReplyStudioPreviewPane
              enabled={Boolean(settings.modules.replyStudio?.enabled)}
              config={settings.replyStudio}
              onToggle={(v) => toggleModule('replyStudio', v)}
              onUpdateConfig={(patch) => {
                const next = storage.saveGlobalSettings({
                  replyStudio: { ...(settings.replyStudio || {}), ...patch },
                });
                setSettings({ ...next });
              }}
              onInsertReply={(text, autoSend) => {
                setChatDraft(text);
                showToast(autoSend ? 'ส่งคำตอบเข้าช่องแชท ST ทันทีแล้ว' : 'วางคำตอบลงช่องพิมพ์ #send_textarea แล้ว');
              }}
              showToast={showToast}
            />
          )}

          {activePane === 'director' && (
            <DirectorPreviewPane
              enabled={Boolean(settings.modules.director?.enabled)}
              config={settings.director}
              onToggle={(v) => toggleModule('director', v)}
              onUpdateConfig={(patch) => {
                const next = storage.saveGlobalSettings({
                  director: { ...(settings.director || {}), ...patch },
                });
                setSettings({ ...next });
              }}
              memories={demoTimeline.anchors || []}
              onAddMemory={(anc) => setDemoTimeline((prev: any) => ({ ...prev, anchors: [anc, ...(prev.anchors || [])] }))}
              onInsertToChat={(text) => setChatDraft(text)}
              onInjectorChanged={() => setInjectionSnapshot(injector.getSnapshot())}
              showToast={showToast}
            />
          )}

          {activePane === 'enhance' && (
            <EnhancePreviewPane
              enabled={Boolean(settings.modules.enhance?.enabled)}
              enhanceConfig={settings.enhance || createDefaultEnhanceConfig()}
              onToggle={(v) => toggleModule('enhance', v)}
              onChangeEnhance={(nextEnh) => {
                const next = storage.saveGlobalSettings({ enhance: nextEnh });
                setSettings({ ...next });
                setInjectionSnapshot(injector.getSnapshot());
              }}
              showToast={showToast}
            />
          )}

          {activePane === 'npcForge' && (
            <NpcForgePreviewPane
              enabled={Boolean(settings.modules.npcForge?.enabled)}
              config={settings.npcForge}
              onToggle={(v) => toggleModule('npcForge', v)}
              onUpdateConfig={(patch) => {
                const next = storage.saveGlobalSettings({
                  npcForge: { ...(settings.npcForge || {}), ...patch },
                });
                setSettings({ ...next });
              }}
              memories={demoTimeline.anchors || []}
              onAddMemory={(anc) => setDemoTimeline((prev: any) => ({ ...prev, anchors: [anc, ...(prev.anchors || [])] }))}
              onInsertToChat={(text) => setChatDraft(text)}
              showToast={showToast}
            />
          )}

          {/* ─── PHASE 3 LIVE APPS (Relations v3, World State v3, Prose v2) ─── */}
          {activePane === 'relations' && (
            <RelationsPreviewPane
              enabled={Boolean(settings.modules.relations?.enabled)}
              mode={settings.modules.relations?.mode || 'piggyback'}
              config={settings.relations}
              npcs={demoRelations}
              autoScanTasks={settings.autoScan?.tasks || {}}
              onUpdateAutoScanTask={(taskId, patch) => {
                const tasks = settings.autoScan?.tasks || {};
                const next = storage.saveGlobalSettings({
                  autoScan: {
                    ...(settings.autoScan || { enabled: true }),
                    tasks: { ...tasks, [taskId]: { enabled: false, everyN: 3, ...(tasks[taskId] || {}), ...patch } },
                  },
                });
                setSettings({ ...next });
              }}
              onToggle={(v) => toggleModule('relations', v)}
              onChangeMode={(m) => changeMode('relations', m)}
              onUpdateConfig={(patch) => {
                const next = storage.saveGlobalSettings({
                  relations: { ...(settings.relations || {}), ...patch },
                });
                setSettings({ ...next });
              }}
              onChangeNpcs={(nextNpcs) => setDemoRelations(nextNpcs)}
              showToast={showToast}
            />
          )}

          {activePane === 'world' && (
            <WorldStatePreviewPane
              enabled={Boolean(settings.modules.world?.enabled)}
              mode={settings.modules.world?.mode || 'piggyback'}
              config={settings.world}
              worldData={demoWorld}
              knownCastNames={Object.keys(demoRelations)}
              autoScanTask={settings.autoScan?.tasks?.world}
              onUpdateAutoScanTask={(patch) => {
                const tasks = settings.autoScan?.tasks || {};
                const next = storage.saveGlobalSettings({
                  autoScan: {
                    ...(settings.autoScan || { enabled: true }),
                    tasks: { ...tasks, world: { enabled: false, everyN: 3, ...(tasks.world || {}), ...patch } },
                  },
                });
                setSettings({ ...next });
              }}
              onToggle={(v) => toggleModule('world', v)}
              onChangeMode={(m) => changeMode('world', m)}
              onUpdateConfig={(patch) => {
                const next = storage.saveGlobalSettings({
                  world: { ...(settings.world || {}), ...patch },
                });
                setSettings({ ...next });
              }}
              onChangeWorld={(nextWorld) => setDemoWorld(nextWorld)}
              onInsertToChat={(text) => setChatDraft(text)}
              showToast={showToast}
            />
          )}

          {activePane === 'prose' && (
            <ProseGuardPreviewPane
              enabled={Boolean(settings.modules.prose?.enabled)}
              proseConfig={settings.prose || createDefaultProseConfig()}
              autoScanTask={settings.autoScan?.tasks?.prose}
              onUpdateAutoScanTask={(patch) => {
                const tasks = settings.autoScan?.tasks || {};
                const next = storage.saveGlobalSettings({
                  autoScan: {
                    ...(settings.autoScan || { enabled: true }),
                    tasks: { ...tasks, prose: { enabled: false, everyN: 3, ...(tasks.prose || {}), ...patch } },
                  },
                });
                setSettings({ ...next });
              }}
              onToggle={(v) => toggleModule('prose', v)}
              onChangeProse={(nextProse) => {
                const next = storage.saveGlobalSettings({ prose: nextProse });
                setSettings({ ...next });
              }}
              showToast={showToast}
            />
          )}

          {/* ─── PHASE 4.2 PHONE 6-APP INTERACTIVE SUITE (FULL-BLEED SMARTPHONE OS) ─── */}
          {activePane === 'phone' && (
            <PhonePreviewPane
              enabled={Boolean(settings.modules.phone?.enabled)}
              mode={settings.modules.phone?.mode || 'manual'}
              phoneData={demoPhone}
              storyClock={demoStoryClock}
              worldData={demoWorld}
              timelineData={demoTimeline}
              hiddenArchive={demoHiddenArchive}
              relationsData={demoRelations}
              onToggle={(v) => toggleModule('phone', v)}
              onChangeMode={(m) => changeMode('phone', m)}
              onUpdatePhone={(next) => setDemoPhone(next)}
              onUpdateStoryClock={(next) => setDemoStoryClock(next)}
              onUpdateWorld={(next) => setDemoWorld(next)}
              onUpdateTimeline={(next) => setDemoTimeline(next)}
              onInsertToChat={(text) => setChatDraft(text)}
              onExitPhone={() => setActivePane('home')}
              showToast={showToast}
            />
          )}

          {/* ─── FALLBACK MODULE SCREEN ─── */}
          {!['home', 'control', 'timeline', 'phone', 'piggyback', 'roadmap', 'replyStudio', 'director', 'enhance', 'npcForge', 'relations', 'world', 'prose'].includes(activePane) && (() => {
            const mod = getModuleDef(activePane);
            const st = settings.modules[activePane] || { enabled: false, mode: mod?.defaultMode || 'manual' };
            return (
              <div className="space-y-3">
                <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold">{mod?.name}</div>
                      <div className="text-xs sc-text-muted mt-0.5">{mod?.subtitle}</div>
                    </div>
                    <ToggleSwitch checked={st.enabled} onChange={(v) => toggleModule(activePane, v)} label={mod?.name || activePane} />
                  </div>
                  <div>
                    <label className="block text-xs sc-text-muted mb-1.5">โหมดการทำงาน</label>
                    <select
                      disabled={!st.enabled}
                      value={st.mode}
                      onChange={(e) => changeMode(activePane, e.target.value)}
                      className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs disabled:opacity-45"
                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                    >
                      {(mod?.supportedModes || ['manual']).map((modeId: string) => (
                        <option key={modeId} value={modeId}>
                          {(EXECUTION_MODES as any)[modeId].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="rounded-2xl border sc-hairline p-4 space-y-1.5" style={{ background: 'var(--sc-card)' }}>
                  <div className="text-xs font-bold">กำหนดการพัฒนา: {mod?.phase}</div>
                  <p className="text-xs sc-text-muted leading-relaxed">
                    สวิตช์เปิด-ปิดและโหมดการทำงานเชื่อมเข้ากับ Core Engine แล้ว หน้าจอฟีเจอร์เต็มของโมดูลนี้จะทยอยเปิดใช้งานใน {mod?.phase}
                  </p>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* ═══ QUICK-BAR MINI HUD PREVIEW (Matches ST #send_form bar) ═══ */}
      {settings.showQuickBar !== false && (
        <div
          className="w-full mt-2.5 space-y-1.5 transition-all"
          style={{ maxWidth: viewFrame === 'mobile' ? 400 : 660 }}
        >
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {[
              { id: 'home', label: 'SC', icon: Sliders, mod: null },
              { id: 'replyStudio', label: 'Reply', icon: Wand2, mod: 'replyStudio' },
              { id: 'director', label: 'Director', icon: Clapperboard, mod: 'director' },
              { id: 'enhance', label: 'Enhance', icon: PenTool, mod: 'enhance' },
              { id: 'npcForge', label: 'NPC', icon: UserPlus, mod: 'npcForge' },
              { id: 'timeline', label: 'Timeline', icon: Clock, mod: 'timeline' },
              { id: 'phone', label: 'Phone', icon: Smartphone, mod: 'phone' },
            ].map((btn) => {
              const Icon = btn.icon;
              const isOn = btn.mod ? Boolean(settings.modules[btn.mod]?.enabled) : true;
              const isActive = activePane === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setActivePane(btn.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11.5px] font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
                  style={{
                    background: isActive ? 'var(--sc-accent)' : 'var(--sc-glass)',
                    color: isActive ? 'var(--sc-accent-fg)' : isOn ? 'var(--sc-text)' : 'var(--sc-text-muted)',
                    borderColor: isActive ? 'var(--sc-accent)' : isOn ? 'var(--sc-border)' : 'var(--sc-border)',
                    opacity: isOn || isActive ? 1 : 0.65,
                    backdropFilter: 'blur(12px)',
                  }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{btn.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => toggleQuickBar(false)}
              title="ซ่อนแถบ Quick Select เหนือช่องแชท"
              aria-label="ซ่อนแถบ Quick Select"
              className="ml-auto inline-flex items-center justify-center px-2 py-1.5 rounded-lg border sc-hairline sc-text-muted hover:opacity-100 opacity-75 cursor-pointer shrink-0"
              style={{ background: 'var(--sc-glass)', backdropFilter: 'blur(12px)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {chatDraft && (
            <div
              className="rounded-xl border sc-hairline px-3 py-2 flex items-start justify-between gap-2 text-xs"
              style={{ background: 'var(--sc-glass)', backdropFilter: 'blur(14px)' }}
            >
              <div className="min-w-0">
                <div className="text-[10.5px] font-mono-tabular sc-accent-text mb-0.5">#send_textarea (พร้อมส่งใน ST)</div>
                <div className="line-clamp-2 leading-relaxed">{chatDraft}</div>
              </div>
              <button
                type="button"
                onClick={() => setChatDraft('')}
                aria-label="ล้างช่องพิมพ์"
                className="p-1 sc-text-muted cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-xl border sc-hairline text-xs font-medium shadow-xl"
          style={{ background: 'var(--sc-surface)', color: 'var(--sc-text)' }}
        >
          {toastMsg}
        </div>
      )}

      <WhatsNewDialog open={whatsNewOpen} onAcknowledge={acknowledgeVersion} />
    </div>
  );
}
