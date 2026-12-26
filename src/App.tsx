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
  Search,
  Pin,
  Play,
  RotateCcw,
  Upload,
  ShieldAlert,
  Check,
  Monitor,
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
import {
  buildPiggybackDirective,
  extractPiggybackBlock,
  applyPiggybackPayload,
} from '../sillycore-extension/src/core/piggyback.js';
import {
  MEMORY_ANCHOR_TYPES,
  searchMemoryVault,
  tokenizeThaiAware,
  buildAutoRecallContext,
} from '../sillycore-extension/src/core/memorySearch.js';
import { inspectLegacyTavernHelperJson } from '../sillycore-extension/src/core/migration.js';
import {
  createDefaultEnhanceConfig,
  syncEnhanceInjection,
} from '../sillycore-extension/src/modules/enhance.js';
import {
  INITIAL_DEMO_MEMORIES,
  SAMPLE_PIGGYBACK_REPLY,
  SAMPLE_LEGACY_TH_EXPORT,
  type DemoAnchor,
} from './workbench/demoData';
import { WhatsNewDialog } from './workbench/WhatsNewDialog';
import {
  ReplyStudioPreviewPane,
  DirectorPreviewPane,
  EnhancePreviewPane,
  NpcForgePreviewPane,
} from './workbench/Phase2PreviewPanes';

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

function ToggleSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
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

export default function App() {
  const [settings, setSettings] = useState(() => storage.loadGlobalSettings());
  const [activePane, setActivePane] = useState<string>('home');
  const [viewFrame, setViewFrame] = useState<'mobile' | 'desktop'>('desktop');
  const [showQuickSwitches, setShowQuickSwitches] = useState(false);

  // Sub-tabs (zero endless scrolling)
  const [controlSubTab, setControlSubTab] = useState<'modules' | 'themes' | 'storage' | 'inspector' | 'import'>('modules');
  const [timelineSubTab, setTimelineSubTab] = useState<'search' | 'recall' | 'add'>('search');
  const [piggybackSubTab, setPiggybackSubTab] = useState<'directive' | 'simulator'>('simulator');

  // Interactive engine state
  const [memories, setMemories] = useState<DemoAnchor[]>(INITIAL_DEMO_MEMORIES);
  const [memQuery, setMemQuery] = useState('สัญญา วันเกิด นาฬิกาพก');
  const [memFilter, setMemFilter] = useState('all');
  const [newAncType, setNewAncType] = useState<DemoAnchor['type']>('promise');
  const [newAncText, setNewAncText] = useState('');
  const [tokenBudget, setTokenBudget] = useState(480);

  const [pbInput, setPbInput] = useState(SAMPLE_PIGGYBACK_REPLY);
  const [pbSwipeId, setPbSwipeId] = useState(0);
  const [pbResult, setPbResult] = useState<any>(null);
  const [legacyReport, setLegacyReport] = useState<any>(null);

  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [chatDraft, setChatDraft] = useState('');
  const [injectionSnapshot, setInjectionSnapshot] = useState(() => injector.getSnapshot());

  // Sync live SillyCore Injector
  useEffect(() => {
    const pb = buildPiggybackDirective(settings.modules, settings.piggyback);
    injector.setModulePrompt('piggyback_sync', pb.text, {
      enabled: pb.modules.length > 0,
      depth: 1,
      label: `Piggyback Sync (${pb.modules.join(', ')})`,
    });

    if (settings.modules.timeline?.enabled) {
      const recall = buildAutoRecallContext(memQuery || 'สัญญา คาเฟ่ ธุรกิจ', memories, {
        tokenBudget,
        topK: 4,
        includeHidden: true,
      });
      injector.setModulePrompt('timeline_recall', recall.text, {
        enabled: Boolean(recall.text),
        depth: 2,
        label: 'Timeline Zero-Cost Recall',
      });
    } else {
      injector.clearModulePrompt('timeline_recall');
    }

    syncEnhanceInjection({
      enabled: Boolean(settings.modules.enhance?.enabled),
      enhanceConfig: settings.enhance || createDefaultEnhanceConfig(),
    });

    if (settings.modules.prose?.enabled) {
      injector.setModulePrompt(
        'prose',
        '[Prose Variety Guide — Top Hot Phrases]\nหลีกเลี่ยงคำซ้ำ: "ขบกรามแน่น", "ลมหายใจอุ่นร้อน" — เน้นภาษากายและบรรยากาศแทน',
        { enabled: true, depth: 2, label: 'Prose Guard (Top-N Cap)' }
      );
    } else {
      injector.clearModulePrompt('prose');
    }

    setInjectionSnapshot(injector.getSnapshot());
  }, [settings.modules, settings.piggyback, settings.enhance, memories, memQuery, tokenBudget]);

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

  const segmentedTokens = useMemo(() => tokenizeThaiAware(memQuery), [memQuery]);
  const memoryHits = useMemo(() => {
    const corpus = memFilter === 'hidden' ? memories.filter((m) => m.source === 'hidden_archive') : memories;
    return searchMemoryVault(memQuery, corpus, {
      topK: 10,
      filterType: memFilter === 'hidden' ? 'all' : memFilter,
      includeHidden: true,
    });
  }, [memQuery, memFilter, memories]);

  const autoRecall = useMemo(
    () => buildAutoRecallContext(memQuery || 'สัญญา คาเฟ่ ธุรกิจ', memories, { tokenBudget, topK: 5, includeHidden: true }),
    [memQuery, memories, tokenBudget]
  );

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
        const added: DemoAnchor[] = anchors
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
        if (added.length) setMemories((prev) => [...added, ...prev]);
      }
      showToast(`อัปเดตสำเร็จ: ${applied.join(', ')} (swipe ${pbSwipeId})`);
    }
    setPbResult({ ...extracted, applied, swipeId: pbSwipeId });
  };

  const handleAddMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAncText.trim()) return;
    setMemories((prev) => [
      {
        id: `anc_${Date.now()}`,
        type: newAncType,
        text: newAncText.trim(),
        importance: 3,
        status: 'open',
        storyDate: 'บันทึกเอง',
        tags: tokenizeThaiAware(newAncText).slice(0, 5),
        pinned: true,
        source: 'anchor',
      },
      ...prev,
    ]);
    setNewAncText('');
    setTimelineSubTab('search');
    showToast('บันทึกความทรงจำใหม่แล้ว');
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
        {/* Compact 54px Single-Row Header */}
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

        {/* Slim 1-Line Unseen Update Strip */}
        {unseen && (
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

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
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

              {/* Clean Compact Status Footer + Collapsible Quick Switches */}
              <div
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border sc-hairline text-xs sc-text-muted"
                style={{ background: 'var(--sc-card)' }}
              >
                <div className="truncate">
                  เปิด <strong className="font-mono-tabular" style={{ color: 'var(--sc-text)' }}>{enabledCount}/9</strong> โมดูล ·{' '}
                  <strong className="font-mono-tabular" style={{ color: 'var(--sc-text)' }}>{injectionSnapshot.totalTokens}t</strong> ·{' '}
                  <span className="font-mono-tabular">{settings.storageMode}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowQuickSwitches((v) => !v)}
                  className="px-2.5 py-1 rounded-lg border sc-hairline text-[11.5px] font-semibold cursor-pointer shrink-0"
                  style={{ background: 'var(--sc-surface-alt)', color: 'var(--sc-text)' }}
                >
                  {showQuickSwitches ? 'ซ่อนสวิตช์' : 'สวิตช์ด่วน'}
                </button>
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
                  { id: 'storage', label: 'Storage/API' },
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
              )}

              {controlSubTab === 'themes' && (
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
                          onClick={() => changeTheme(t.id)}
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
              )}

              {controlSubTab === 'storage' && (
                <div className="space-y-3">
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

                  <div className="rounded-2xl border sc-hairline p-4 space-y-2.5" style={{ background: 'var(--sc-card)' }}>
                    <h3 className="text-sm font-bold">เลน API แยก (Separate Cheap Lane)</h3>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'profile', label: 'ST Profile' },
                        { id: 'custom', label: 'Custom API' },
                        { id: 'native', label: 'Native ST' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const next = storage.saveGlobalSettings({ api: { ...settings.api, laneMode: opt.id } });
                            setSettings({ ...next });
                          }}
                          className={`py-2 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                            settings.api.laneMode === opt.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border sc-hairline p-4 flex items-center justify-between gap-3" style={{ background: 'var(--sc-card)' }}>
                    <div className="min-w-0">
                      <div className="text-xs font-bold">แสดง Quick-Bar Mini HUD เหนือช่องพิมพ์แชท</div>
                      <div className="text-[11px] sc-text-muted mt-0.5">
                        แถบปุ่มลัด 1 แถว (Reply / Director / Enhance / NPC / Timeline) ข้างช่องพิมพ์ของ ST
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={settings.showQuickBar !== false}
                      onChange={(v) => {
                        const next = storage.saveGlobalSettings({ showQuickBar: v });
                        setSettings({ ...next });
                        showToast(v ? 'เปิดแถบ Quick-Bar Mini HUD แล้ว' : 'ซ่อนแถบ Quick-Bar แล้ว');
                      }}
                      label="Quick-Bar Mini HUD"
                    />
                  </div>
                </div>
              )}

              {controlSubTab === 'inspector' && (
                <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                  <div className="flex justify-between items-baseline">
                    <h3 className="text-sm font-bold">Prompt ที่กำลังฉีดเข้า ST</h3>
                    <span className="font-mono-tabular text-xs font-semibold sc-accent-text">
                      รวม {injectionSnapshot.totalTokens} tokens
                    </span>
                  </div>
                  {injectionSnapshot.items.length === 0 ? (
                    <p className="text-xs sc-text-muted">0 tokens — ยังไม่มีโมดูลที่ฉีด Prompt</p>
                  ) : (
                    injectionSnapshot.items.map((item) => (
                      <div key={item.moduleId} className="pt-2.5 border-t sc-hairline space-y-1.5">
                        <div className="flex justify-between text-xs font-semibold">
                          <span>{item.label}</span>
                          <span className="font-mono-tabular">{item.tokens}t</span>
                        </div>
                        <pre
                          className="p-2.5 rounded-lg border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap sc-text-muted max-h-36 overflow-y-auto"
                          style={{ background: 'var(--sc-input-bg)' }}
                        >
                          {item.text}
                        </pre>
                      </div>
                    ))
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

          {/* ─── TIMELINE: THAI ZERO-COST MEMORY VAULT ─── */}
          {activePane === 'timeline' && (
            <>
              <div
                className="rounded-2xl border sc-hairline px-4 py-3 flex items-center justify-between gap-3"
                style={{ background: 'var(--sc-card)' }}
              >
                <div>
                  <div className="text-[13px] font-bold">Timeline v3 · Zero-Cost Thai Recall</div>
                  <div className="text-[11px] sc-text-muted font-mono-tabular">
                    {memories.length} ความทรงจำ · ค้นได้แม้ /hide แล้ว · API Cost 0
                  </div>
                </div>
                <ToggleSwitch
                  checked={Boolean(settings.modules.timeline?.enabled)}
                  onChange={(v) => toggleModule('timeline', v)}
                  label="Timeline"
                />
              </div>

              <div className="flex gap-1 p-1 rounded-xl border sc-hairline" style={{ background: 'var(--sc-input-bg)' }}>
                {[
                  { id: 'search', label: 'ค้นความจำ' },
                  { id: 'recall', label: `Auto-Recall (${autoRecall.tokens}t)` },
                  { id: 'add', label: '+ เพิ่มความจำ' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTimelineSubTab(t.id as any)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold cursor-pointer ${
                      timelineSubTab === t.id ? 'sc-accent-bg' : 'sc-text-muted'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {timelineSubTab === 'search' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 sc-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memQuery}
                      onChange={(e) => setMemQuery(e.target.value)}
                      placeholder="ค้นภาษาไทย เช่น สัญญา, ธุรกิจ, นาฬิกาพก..."
                      className="w-full rounded-xl border sc-hairline pl-9 pr-3 py-2 text-xs outline-none"
                      style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: 'ทั้งหมด' },
                      { id: 'promise', label: 'คำสัญญา' },
                      { id: 'plan', label: 'แผน/ธุรกิจ' },
                      { id: 'directive', label: 'คำสั่งกำกับ' },
                      { id: 'hidden', label: 'ที่ /hide แล้ว' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setMemFilter(f.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          memFilter === f.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  {segmentedTokens.length > 0 && (
                    <div className="text-[11px] sc-text-muted font-mono-tabular">
                      ตัดคำไทย: {segmentedTokens.join(' · ')}
                    </div>
                  )}
                  <div className="rounded-2xl border sc-hairline divide-y sc-hairline" style={{ background: 'var(--sc-card)' }}>
                    {memoryHits.map(({ doc, score }) => {
                      const a = doc as DemoAnchor;
                      return (
                        <div key={a.id} className="p-3.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px] sc-text-muted">
                            <span className="font-semibold" style={{ color: 'var(--sc-text)' }}>
                              {a.source === 'hidden_archive' ? 'Archive (/hide)' : (MEMORY_ANCHOR_TYPES as any)[a.type]?.label}
                              {' · '}
                              <span className="font-mono-tabular font-normal sc-text-muted">{a.storyDate}</span>
                            </span>
                            <div className="flex items-center gap-2">
                              {memQuery.trim() && (
                                <span className="font-mono-tabular sc-accent-text">{score.toFixed(2)}</span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setMemories((prev) => prev.map((m) => (m.id === a.id ? { ...m, pinned: !m.pinned } : m)))
                                }
                                className="cursor-pointer"
                                style={{ color: a.pinned ? 'var(--sc-accent)' : 'var(--sc-text-muted)' }}
                                aria-label="ปักหมุด"
                              >
                                <Pin className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <p className="text-xs leading-relaxed">{a.text}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {timelineSubTab === 'recall' && (
                <div className="rounded-2xl border sc-hairline p-4 space-y-3" style={{ background: 'var(--sc-card)' }}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">คุมงบ Token สูงสุด</span>
                    <span className="font-mono-tabular sc-accent-text">{autoRecall.tokens} / {tokenBudget}t</span>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={900}
                    step={40}
                    value={tokenBudget}
                    onChange={(e) => setTokenBudget(Number(e.target.value))}
                    className="w-full"
                  />
                  <pre
                    className="p-3 rounded-xl border sc-hairline text-[11px] font-mono-tabular whitespace-pre-wrap leading-relaxed"
                    style={{ background: 'var(--sc-input-bg)' }}
                  >
                    {autoRecall.text}
                  </pre>
                </div>
              )}

              {timelineSubTab === 'add' && (
                <form
                  onSubmit={handleAddMemory}
                  className="rounded-2xl border sc-hairline p-4 space-y-3"
                  style={{ background: 'var(--sc-card)' }}
                >
                  <select
                    value={newAncType}
                    onChange={(e) => setNewAncType(e.target.value as DemoAnchor['type'])}
                    className="w-full rounded-xl border sc-hairline px-3 py-2 text-xs"
                    style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                  >
                    {Object.values(MEMORY_ANCHOR_TYPES).map((t: any) => (
                      <option key={t.id} value={t.id}>{t.label}</option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    value={newAncText}
                    onChange={(e) => setNewAncText(e.target.value)}
                    placeholder="จดคำสัญญา แผนธุรกิจ คำพูดสำคัญ หรือคำสั่งกำกับ..."
                    className="w-full rounded-xl border sc-hairline p-3 text-xs outline-none"
                    style={{ background: 'var(--sc-input-bg)', color: 'var(--sc-text)' }}
                  />
                  <button type="submit" className="w-full sc-accent-bg py-2.5 rounded-xl text-xs font-semibold cursor-pointer">
                    บันทึกเข้า Memory Vault
                  </button>
                </form>
              )}
            </>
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

          {/* ─── PHASE 2 LIVE APPS (Writing & Scene Suite) ─── */}
          {activePane === 'replyStudio' && (
            <ReplyStudioPreviewPane
              enabled={Boolean(settings.modules.replyStudio?.enabled)}
              onToggle={(v) => toggleModule('replyStudio', v)}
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
              onToggle={(v) => toggleModule('director', v)}
              memories={memories}
              onAddMemory={(anc) => setMemories((prev) => [anc, ...prev])}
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
            />
          )}

          {activePane === 'npcForge' && (
            <NpcForgePreviewPane
              enabled={Boolean(settings.modules.npcForge?.enabled)}
              onToggle={(v) => toggleModule('npcForge', v)}
              memories={memories}
              onAddMemory={(anc) => setMemories((prev) => [anc, ...prev])}
              showToast={showToast}
            />
          )}

          {/* ─── PHASE 3–4 MODULE SCREENS (Master Switches Ready) ─── */}
          {!['home', 'control', 'timeline', 'piggyback', 'roadmap', 'replyStudio', 'director', 'enhance', 'npcForge'].includes(activePane) && (() => {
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
