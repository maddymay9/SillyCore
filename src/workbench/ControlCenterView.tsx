import { useState } from 'react';
import { Download, ShieldAlert, Check, Upload, RefreshCw } from 'lucide-react';
import {
  MODULES,
  MODULE_GROUPS,
  EXECUTION_MODES,
} from '../../sillycore-extension/src/core/modulesRegistry.js';
import { STORAGE_MODES, storage } from '../../sillycore-extension/src/core/storage.js';
import { inspectLegacyTavernHelperJson } from '../../sillycore-extension/src/core/migration.js';
import { SAMPLE_LEGACY_TH_EXPORT, THEME_OPTIONS } from './demoData';

interface InjectionSlot {
  moduleId: string;
  slotKey: string;
  label: string;
  text: string;
  tokens: number;
  depth: number;
}

interface ControlCenterViewProps {
  settings: any;
  injectionSnapshot: { items: InjectionSlot[]; totalTokens: number };
  onToggleModule: (moduleId: string, enabled: boolean) => void;
  onChangeMode: (moduleId: string, mode: string) => void;
  onChangeStorageMode: (mode: string) => void;
  onChangeTheme: (theme: string) => void;
  onChangeLaneMode: (laneMode: string) => void;
  onResetSeenVersion: () => void;
  onNotify: (msg: string) => void;
}

export function ControlCenterView({
  settings,
  injectionSnapshot,
  onToggleModule,
  onChangeMode,
  onChangeStorageMode,
  onChangeTheme,
  onChangeLaneMode,
  onResetSeenVersion,
  onNotify,
}: ControlCenterViewProps) {
  const [legacyReport, setLegacyReport] = useState<any>(null);

  const handleInspectSampleLegacy = () => {
    const report = inspectLegacyTavernHelperJson(SAMPLE_LEGACY_TH_EXPORT);
    setLegacyReport(report);
    onNotify('ตรวจสอบไฟล์ Tavern Helper ตัวอย่างเสร็จสิ้น — พบคีย์ที่หลุดและสคริปต์ซ้อนที่ต้องล้าง');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const report = inspectLegacyTavernHelperJson(parsed);
      setLegacyReport(report);
      onNotify(`สแกนไฟล์ ${file.name} สำเร็จ พร้อมนำเข้าอย่างปลอดภัย`);
    } catch (err: any) {
      onNotify(`ไม่สามารถอ่านไฟล์ JSON ได้: ${err?.message || 'รูปแบบไม่ถูกต้อง'}`);
    }
  };

  const handleExportClean = async () => {
    const bundle = await storage.exportBundle('workbench_demo_chat', { includeApiKey: false });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sillycore-backup-v${bundle.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('ส่งออกไฟล์สำรองข้อมูลแบบปลอดภัย (ไม่ติด API Key) แล้ว');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            ศูนย์ควบคุม 10 โมดูล (Module Control Center)
          </h2>
          <p className="text-sm sc-text-muted mt-1">
            เปิด-ปิดการทำงานได้จริงทุกตัว (ปิด = 0 tokens / 0 listeners) พร้อมแยกโหมดการทำงานต่อโมดูลและสลับระบบเก็บข้อมูล
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetSeenVersion}
            className="sc-surface-alt px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            ทดสอบแถบแจ้งเตือนเวอร์ชัน
          </button>
          <button
            type="button"
            onClick={handleExportClean}
            className="sc-accent-bg px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export เซฟปลอดภัย
          </button>
        </div>
      </div>

      {/* Master Switches Grouped */}
      <div className="sc-surface rounded-xl overflow-hidden">
        {MODULE_GROUPS.map((group, gIdx) => {
          const mods = MODULES.filter((m) => m.group === group.id && !m.isSystem);
          if (!mods.length) return null;
          return (
            <div key={group.id} className={gIdx > 0 ? 'border-t sc-hairline' : ''}>
              <div className="px-5 py-2.5 sc-surface-alt text-xs font-semibold sc-text-muted">
                {group.label} · {group.labelEn}
              </div>
              <div className="divide-y sc-hairline">
                {mods.map((mod) => {
                  const st = settings.modules[mod.id] || { enabled: false, mode: mod.defaultMode };
                  return (
                    <div
                      key={mod.id}
                      className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-opacity ${
                        st.enabled ? 'opacity-100' : 'opacity-60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                          <span className="font-semibold">{mod.name}</span>
                          <span className="text-xs sc-text-muted">· {mod.phase}</span>
                        </div>
                        <p className="text-xs sc-text-muted mt-0.5">{mod.subtitle}</p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <select
                          aria-label={`โหมดของ ${mod.name}`}
                          disabled={!st.enabled}
                          value={st.mode}
                          onChange={(e) => onChangeMode(mod.id, e.target.value)}
                          className="sc-surface-alt rounded-lg px-2.5 py-1.5 text-xs font-medium disabled:opacity-50"
                        >
                          {mod.supportedModes.map((modeId: string) => (
                            <option key={modeId} value={modeId}>
                              {(EXECUTION_MODES as any)[modeId].label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={st.enabled}
                          onClick={() => onToggleModule(mod.id, !st.enabled)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold min-w-[64px] text-center transition-colors cursor-pointer ${
                            st.enabled ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                          }`}
                        >
                          {st.enabled ? 'เปิดอยู่' : 'ปิด'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Storage Adapter + Dual-Lane + Theme Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="sc-surface rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold">ระบบเก็บข้อมูล (Switchable Storage Adapter)</h3>
            <p className="text-xs sc-text-muted mt-0.5">
              เลือกโหมดที่เหมาะกับเครื่องคุณเพื่อลดอาการ ST หน่วง/แลค
            </p>
          </div>

          <div className="space-y-2">
            {Object.values(STORAGE_MODES).map((mode: any) => {
              const active = settings.storageMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onChangeStorageMode(mode.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    active ? 'sc-surface-alt' : 'border-transparent hover:opacity-95'
                  }`}
                  style={{ borderColor: active ? 'var(--sc-accent)' : 'var(--sc-border)' }}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>{mode.label}</span>
                    {active && <span className="sc-accent-text">กำลังใช้งาน</span>}
                  </div>
                  <p className="text-xs sc-text-muted mt-1 leading-relaxed">{mode.description}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="sc-surface rounded-xl p-5 space-y-5">
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold">แยกเลน API พื้นหลัง (Separate Cheap Lane)</h3>
            <p className="text-xs sc-text-muted">
              ใช้สำหรับโมดูลที่เลือกโหมด "แยกเลนประหยัด" เพื่อไม่รบกวนโมเดลหลักที่เสียเงิน
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'profile', label: 'ST Connection Profile' },
                { id: 'custom', label: 'Custom API URL' },
                { id: 'native', label: 'Native ST Fallback' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeLaneMode(opt.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium text-center cursor-pointer ${
                    settings.api.laneMode === opt.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t sc-hairline space-y-2.5">
            <h3 className="text-sm font-semibold">ธีมหน้าต่าง (8 Signature Themes)</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTheme(t.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer ${
                    settings.theme === t.id ? 'sc-accent-bg' : 'sc-surface-alt sc-text-muted'
                  }`}
                >
                  <div>{t.label}</div>
                  <div className="text-[11px] opacity-75">{t.mode}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Unified Injection Inspector */}
      <div className="sc-surface rounded-xl p-5 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold">Unified Injection Inspector (ตรวจ Prompt & Token จริง)</h3>
            <p className="text-xs sc-text-muted mt-0.5">
              แสดงข้อความจริงทุกชิ้นที่ SillyCore กำลังฉีดเข้า ST ในเทิร์นถัดไป — ลองปิดสวิตช์โมดูลด้านบนเพื่อดู Token ลดลงทันที
            </p>
          </div>
          <span className="text-sm font-semibold font-mono-tabular sc-accent-text">
            รวม {injectionSnapshot.totalTokens} tokens
          </span>
        </div>

        {injectionSnapshot.items.length === 0 ? (
          <div className="text-xs sc-text-muted py-4">
            ไม่มีโมดูลที่ฉีด Prompt ในขณะนี้ (0 tokens)
          </div>
        ) : (
          <div className="divide-y sc-hairline">
            {injectionSnapshot.items.map((item) => (
              <div key={item.moduleId} className="py-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">
                    {item.label}{' '}
                    <span className="font-normal font-mono-tabular sc-text-muted">· depth {item.depth}</span>
                  </span>
                  <span className="font-mono-tabular font-medium">{item.tokens} tokens</span>
                </div>
                <pre className="sc-surface-alt rounded-lg p-3 text-xs font-mono-tabular whitespace-pre-wrap sc-text-muted overflow-x-auto max-h-40">
                  {item.text}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Legacy Tavern Helper Importer & Security Sanitizer */}
      <div className="sc-surface rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold">นำเข้าเซฟเก่าจาก Tavern Helper (พร้อมล้างคีย์ & ข้อมูลขยะ)</h3>
            <p className="text-xs sc-text-muted mt-0.5">
              สแกนไฟล์ JSON เก่าเพื่อตรวจจับ API Key ที่หลุดติดมาและลบสคริปต์เก่าที่ซ้อนอยู่ใน data.cfg ก่อนนำเข้า
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleInspectSampleLegacy}
              className="sc-surface-alt px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              ทดสอบกับไฟล์ตัวอย่าง
            </button>
            <label className="sc-accent-bg px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              เลือกไฟล์ JSON เดิม
              <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
        </div>

        {legacyReport && (
          <div className="sc-surface-alt rounded-lg p-4 space-y-3 text-xs">
            <div className="font-semibold">ผลการตรวจสอบ: {legacyReport.sourceName}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-tabular">
              <div>Timeline Chars: <strong>{legacyReport.summary.timelineChars}</strong></div>
              <div>Relations: <strong>{legacyReport.summary.relEntries}</strong></div>
              <div>World Entries: <strong>{legacyReport.summary.worldEntries}</strong></div>
              <div>Prose Banned: <strong>{legacyReport.summary.proseBanned}</strong></div>
            </div>
            {legacyReport.secretsFound.length > 0 && (
              <div className="flex items-start gap-2" style={{ color: 'var(--sc-warn)' }}>
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  พบ API Key ติดมา {legacyReport.secretsFound.length} จุด ({legacyReport.secretsFound.map((s: any) => s.masked).join(', ')}) — ระบบจะไม่นำเข้าคีย์นี้โดยอัตโนมัติ
                </span>
              </div>
            )}
            {legacyReport.bloatKeys.length > 0 && (
              <div className="flex items-start gap-2" style={{ color: 'var(--sc-ok)' }}>
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  ตรวจพบและเตรียมล้างข้อมูลซ้อน: {legacyReport.bloatKeys.map((b: any) => b.reason).join(' · ')}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
