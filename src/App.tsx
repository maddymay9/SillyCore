import { useEffect, useState } from 'react';
import {
  Sliders,
  Brain,
  Zap,
  BookOpen,
  Bell,
  Menu,
  X,
} from 'lucide-react';
import {
  APP_VERSION,
  RELEASE_DATE_TH,
  hasUnseenUpdate,
  getLatestRelease,
} from '../sillycore-extension/src/core/changelog.js';
import { MODULES, EXECUTION_MODES } from '../sillycore-extension/src/core/modulesRegistry.js';
import { storage } from '../sillycore-extension/src/core/storage.js';
import { injector } from '../sillycore-extension/src/core/injector.js';
import { buildPiggybackDirective } from '../sillycore-extension/src/core/piggyback.js';
import { buildAutoRecallContext } from '../sillycore-extension/src/core/memorySearch.js';
import { INITIAL_DEMO_MEMORIES, type DemoAnchor } from './workbench/demoData';
import { ControlCenterView } from './workbench/ControlCenterView';
import { PiggybackView } from './workbench/PiggybackView';
import { MemoryVaultView } from './workbench/MemoryVaultView';
import { RoadmapDocsView } from './workbench/RoadmapDocsView';
import { WhatsNewDialog } from './workbench/WhatsNewDialog';

type TabId = 'control' | 'memory' | 'piggyback' | 'roadmap';

const NAV_TABS: { id: TabId; label: string; icon: typeof Sliders }[] = [
  { id: 'control', label: 'Control Center', icon: Sliders },
  { id: 'memory', label: 'Thai Memory Recall', icon: Brain },
  { id: 'piggyback', label: 'Piggyback Sync', icon: Zap },
  { id: 'roadmap', label: 'Master Doc & Roadmap', icon: BookOpen },
];

export default function App() {
  const [settings, setSettings] = useState(() => storage.loadGlobalSettings());
  const [activeTab, setActiveTab] = useState<TabId>('control');
  const [memories, setMemories] = useState<DemoAnchor[]>(INITIAL_DEMO_MEMORIES);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [injectionSnapshot, setInjectionSnapshot] = useState(() => injector.getSnapshot());

  // Keep real SillyCore injector synced with Master Switches + Piggyback + Auto-Recall
  useEffect(() => {
    const pb = buildPiggybackDirective(settings.modules, settings.piggyback);
    injector.setModulePrompt('piggyback_sync', pb.text, {
      enabled: pb.modules.length > 0,
      depth: 1,
      label: `Piggyback Sync (${pb.modules.join(', ')})`,
    });

    if (settings.modules.timeline?.enabled) {
      const recall = buildAutoRecallContext('สัญญา วันเกิด ธุรกิจ คาเฟ่', memories, {
        tokenBudget: settings.memory?.recallTokenBudget || 480,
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

    if (settings.modules.prose?.enabled) {
      injector.setModulePrompt(
        'prose',
        '[Prose Variety Guide — Top Hot Phrases]\nหลีกเลี่ยงการใช้คำซ้ำ: "ขบกรามแน่น", "ลมหายใจอุ่นร้อน" — เน้นการบรรยายผ่านสายตาและสภาพแวดล้อมแทน',
        { enabled: true, depth: 2, label: 'Prose Guard (Top-N Cap)' }
      );
    } else {
      injector.clearModulePrompt('prose');
    }

    setInjectionSnapshot(injector.getSnapshot());
  }, [settings.modules, settings.piggyback, settings.memory, memories]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 3600);
  };

  const handleToggleModule = (moduleId: string, enabled: boolean) => {
    const nextModules = {
      ...settings.modules,
      [moduleId]: { ...settings.modules[moduleId], enabled },
    };
    const next = storage.saveGlobalSettings({ modules: nextModules });
    setSettings({ ...next });
    showToast(`${enabled ? 'เปิด' : 'ปิด'}โมดูล ${moduleId} แล้ว${!enabled ? ' (0 tokens)' : ''}`);
  };

  const handleChangeMode = (moduleId: string, mode: string) => {
    const nextModules = {
      ...settings.modules,
      [moduleId]: { ...settings.modules[moduleId], mode },
    };
    const next = storage.saveGlobalSettings({ modules: nextModules });
    setSettings({ ...next });
    showToast(`เปลี่ยนโหมด ${moduleId} เป็น ${(EXECUTION_MODES as any)[mode]?.label || mode}`);
  };

  const handleChangeStorageMode = (mode: string) => {
    storage.setStorageMode(mode);
    setSettings({ ...storage.getGlobalSettings() });
    showToast(`สลับโหมดจัดเก็บข้อมูลเป็น ${mode} แล้ว`);
  };

  const handleChangeTheme = (theme: string) => {
    const next = storage.saveGlobalSettings({ theme });
    setSettings({ ...next });
  };

  const handleChangeLaneMode = (laneMode: string) => {
    const next = storage.saveGlobalSettings({
      api: { ...settings.api, laneMode },
    });
    setSettings({ ...next });
    showToast(`ตั้งค่า Separate Lane เป็น ${laneMode}`);
  };

  const handleAcknowledgeVersion = () => {
    const next = storage.markVersionSeen(APP_VERSION);
    setSettings({ ...next });
    setWhatsNewOpen(false);
    showToast(`บันทึกว่าอ่านอัปเดต v${APP_VERSION} แล้ว`);
  };

  const handleResetSeenVersion = () => {
    const next = storage.saveGlobalSettings({ lastSeenVersion: '' });
    setSettings({ ...next });
    showToast('รีเซ็ตสถานะแจ้งเตือนเวอร์ชันแล้ว — แถบอัปเดตแสดงด้านบน');
  };

  const handleTogglePin = (id: string) => {
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, pinned: !m.pinned } : m)));
  };

  const handleToggleStatus = (id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: m.status === 'open' ? 'resolved' : 'open' } : m))
    );
  };

  const handleAddMemory = (anchor: Omit<DemoAnchor, 'id'>) => {
    const created: DemoAnchor = {
      ...anchor,
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    setMemories((prev) => [created, ...prev]);
    showToast('บันทึกความทรงจำใหม่เข้า Memory Vault แล้ว');
  };

  const handleRecallToInjector = (text: string, label: string) => {
    injector.setModulePrompt('timeline_recall', text, { enabled: Boolean(text), depth: 2, label });
    setInjectionSnapshot(injector.getSnapshot());
  };

  const unseenUpdate = hasUnseenUpdate(settings.lastSeenVersion);
  const latestRelease = getLatestRelease();
  const enabledCount = MODULES.filter((m) => !m.isSystem && settings.modules[m.id]?.enabled).length;

  return (
    <div
      data-sc-theme={settings.theme}
      className="min-h-screen flex flex-col"
      style={{ background: 'var(--sc-bg)', color: 'var(--sc-text)' }}
    >
      {/* Top Bar Contract: 3 clean zones (Brand — 4 single-line nav links — 1 primary action) */}
      <header className="sticky top-0 z-30 border-b sc-hairline" style={{ background: 'var(--sc-surface)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-1.5 rounded-md sc-text-muted cursor-pointer"
              aria-label="เปิดเมนู"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('control');
              }}
              className="text-base font-bold tracking-tight whitespace-nowrap shrink-0"
            >
              SillyCore
            </a>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {NAV_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active ? 'sc-accent-text' : 'sc-text-muted border-transparent hover:opacity-100'
                  }`}
                  style={{ borderBottomColor: active ? 'var(--sc-accent)' : 'transparent' }}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setWhatsNewOpen(true)}
              className="sc-accent-bg px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              อัปเดต v{APP_VERSION}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t sc-hairline px-4 py-2 flex flex-wrap gap-2">
            {NAV_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  activeTab === tab.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* In-Extension Unseen Version Update Banner */}
      {unseenUpdate && (
        <div className="border-b sc-hairline sc-surface-alt">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <strong className="font-semibold">อัปเดตใหม่ v{APP_VERSION}</strong>
              <span className="sc-text-muted">
                {' '}· {RELEASE_DATE_TH} · {latestRelease.title}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setWhatsNewOpen(true)}
                className="sc-accent-bg px-3 py-1.5 rounded-md font-semibold whitespace-nowrap cursor-pointer"
              >
                ดูรายละเอียดอัปเดต
              </button>
              <button
                type="button"
                onClick={handleAcknowledgeVersion}
                className="sc-surface px-3 py-1.5 rounded-md sc-text-muted whitespace-nowrap cursor-pointer"
              >
                รับทราบแล้ว
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Workspace Layout (Sidebar + Content Canvas) */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 items-start">
        {/* Extension Sidebar */}
        <aside className="sc-surface rounded-xl p-4 space-y-5 lg:sticky lg:top-20">
          <div className="space-y-1">
            <div className="text-xs font-semibold sc-text-muted">สถานะ Extension ปัจจุบัน</div>
            <div className="text-xs leading-relaxed">
              เปิดใช้งาน <strong className="font-mono-tabular">{enabledCount}/9</strong> โมดูล
              <span className="mx-1.5 sc-text-muted" aria-hidden="true">·</span>
              ฉีด <strong className="font-mono-tabular">{injectionSnapshot.totalTokens}t</strong>
            </div>
            <div className="text-xs sc-text-muted font-mono-tabular">
              Storage: {settings.storageMode} · v{APP_VERSION}
            </div>
          </div>

          <div className="border-t sc-hairline pt-4 space-y-1">
            <div className="text-xs font-semibold sc-text-muted px-2 pb-1">เครื่องมือ Phase 1</div>
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm transition-colors text-left cursor-pointer ${
                    active ? 'sc-surface-alt sc-accent-text font-semibold' : 'sc-text-muted hover:opacity-100'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="border-t sc-hairline pt-4 space-y-2">
            <div className="text-xs font-semibold sc-text-muted px-2">สถานะ 9 โมดูล</div>
            <div className="space-y-1 px-2">
              {MODULES.filter((m) => !m.isSystem).map((m) => {
                const st = settings.modules[m.id];
                return (
                  <div
                    key={m.id}
                    className={`flex items-center justify-between text-xs py-0.5 ${
                      st?.enabled ? '' : 'opacity-45'
                    }`}
                  >
                    <span className="truncate">{m.name}</span>
                    <span className="font-mono-tabular sc-text-muted shrink-0">
                      {st?.enabled ? (EXECUTION_MODES as any)[st.mode]?.shortLabel : 'ปิด'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Active Tab Viewport */}
        <main className="min-w-0">
          {activeTab === 'control' && (
            <ControlCenterView
              settings={settings}
              injectionSnapshot={injectionSnapshot}
              onToggleModule={handleToggleModule}
              onChangeMode={handleChangeMode}
              onChangeStorageMode={handleChangeStorageMode}
              onChangeTheme={handleChangeTheme}
              onChangeLaneMode={handleChangeLaneMode}
              onResetSeenVersion={handleResetSeenVersion}
              onNotify={showToast}
            />
          )}

          {activeTab === 'memory' && (
            <MemoryVaultView
              memories={memories}
              onTogglePin={handleTogglePin}
              onToggleStatus={handleToggleStatus}
              onAddMemory={handleAddMemory}
              onRecallToInjector={handleRecallToInjector}
            />
          )}

          {activeTab === 'piggyback' && (
            <PiggybackView
              moduleStates={settings.modules}
              onParsedAnchor={handleAddMemory}
              onSyncApplied={showToast}
            />
          )}

          {activeTab === 'roadmap' && (
            <RoadmapDocsView onOpenWhatsNew={() => setWhatsNewOpen(true)} />
          )}
        </main>
      </div>

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-40 sc-surface px-4 py-3 rounded-lg shadow-xl text-xs font-medium max-w-sm"
        >
          {toastMsg}
        </div>
      )}

      {/* What's New Changelog Modal */}
      <WhatsNewDialog open={whatsNewOpen} onAcknowledge={handleAcknowledgeVersion} />
    </div>
  );
}
