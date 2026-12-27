/**
 * SillyCore — Module Registry (All 10 Modules)
 * Enforces Zero-Overhead Master Switches and Per-Module AI Execution Modes.
 */

export const MODULE_GROUPS = [
  { id: 'memory', label: 'ความจำและโลก', labelEn: 'Memory & World' },
  { id: 'writing', label: 'ช่วยเขียนและกำกับฉาก', labelEn: 'Writing & Scene' },
  { id: 'tools', label: 'อินเตอร์แอคทีฟและระบบ', labelEn: 'Immersion & System' },
];

export const EXECUTION_MODES = {
  piggyback: {
    id: 'piggyback',
    label: 'คิดรวมในเทิร์น',
    shortLabel: 'Piggyback',
    description: 'แนบ <sillycore_sync> ท้ายคำตอบโมเดลหลักในรอบเดียว แล้วตัดออกอัตโนมัติ (ไม่ยิง API ซ้ำ)',
  },
  lane: {
    id: 'lane',
    label: 'แยกเลนประหยัด',
    shortLabel: 'Separate Lane',
    description: 'รันเบื้องหลังผ่าน Connection Profile โมเดลราคาถูกหรือ Custom API แยกจากแชทหลัก',
  },
  manual: {
    id: 'manual',
    label: 'กดสั่งเอง',
    shortLabel: 'Manual',
    description: 'ทำงานเฉพาะเมื่อผู้ใช้กดปุ่มเรียกใช้งาน ไม่มีงานเบื้องหลังอัตโนมัติ',
  },
  passive: {
    id: 'passive',
    label: 'ฉีดคำสั่งเท่านั้น',
    shortLabel: 'Directive Only',
    description: 'ฉีดแนวทางลง Prompt โดยไม่เรียก API แยก (0 extra requests)',
  },
};

export const MODULES = [
  {
    id: 'timeline',
    name: 'Timeline v3',
    subtitle: 'ความทรงจำ, Anchors & ค้นความจำภาษาไทยฟรี',
    group: 'memory',
    defaultEnabled: true,
    defaultMode: 'piggyback',
    supportedModes: ['piggyback', 'lane', 'manual'],
    supportsPiggyback: true,
    phase: 'Phase 1 (Core) → Phase 4 (Full UI)',
    phaseReady: true,
    piggybackSchemaHint:
      '"timeline": { "summary": "สรุปเหตุการณ์เทิร์นนี้ 1-2 ประโยค", "storyTime": "วัน/เวลาในเรื่องถ้ามี", "location": "สถานที่", "anchors": [{ "type": "promise|quote|plan|change|npc|directive|milestone", "text": "รายละเอียดสำคัญที่ห้ามลืม", "importance": 1 }] }',
  },
  {
    id: 'world',
    name: 'World State',
    subtitle: 'สถานะฉากสด (ชุด/สถานที่/สภาพ) + คลังโลก',
    group: 'memory',
    defaultEnabled: true,
    defaultMode: 'piggyback',
    supportedModes: ['piggyback', 'lane', 'manual'],
    supportsPiggyback: true,
    phase: 'Phase 5.5 (v1.5.0)',
    phaseReady: true,
    piggybackSchemaHint:
      '"world": { "location": "สถานที่ปัจจุบัน", "weather": "อากาศ/บรรยากาศ", "npcPlacements": [{ "who": "ชื่อตัวละคร", "at": "ชื่อสถานที่" }], "droppedItems": [{ "item": "ชื่อสิ่งของที่วางทิ้งไว้", "at": "ชื่อสถานที่", "description": "รายละเอียดสั้น" }], "outfitChanges": [{ "who": "ชื่อ", "outfit": "ชุด" }], "statusChanges": [{ "who": "ชื่อ", "status": "สภาพร่างกาย/ไอเทมในมือ" }] }',
  },
  {
    id: 'relations',
    name: 'Relations',
    subtitle: 'ระดับความสัมพันธ์ 3 แกน, ใยความสัมพันธ์ NPC↔NPC สองฝั่ง & Delta Guard',
    group: 'memory',
    defaultEnabled: true,
    defaultMode: 'piggyback',
    supportedModes: ['piggyback', 'lane', 'manual'],
    supportsPiggyback: true,
    phase: 'Phase 5.5 (v1.5.0)',
    phaseReady: true,
    piggybackSchemaHint:
      '"relations": [{ "npc": "ชื่อตัวละคร", "mood": "อารมณ์ปัจจุบัน", "delta": { "intimacy": 0, "romance": 0, "trust": 0 }, "reason": "เหตุผลสั้นๆ ที่เปลี่ยน", "hiddenThought": "ความในใจถ้ามี" }], "npcLinks": [{ "from": "ชื่อA", "to": "ชื่อB", "type": "ally|friend|family|rival|romance|tension|secret", "label": "ความสัมพันธ์สั้นๆ", "strength": 40, "feelingAB": { "type": "friend", "label": "ความรู้สึก A→B", "note": "" }, "feelingBA": { "type": "tension", "label": "ความรู้สึก B→A", "note": "" } }]',
  },
  {
    id: 'replyStudio',
    name: 'Reply Studio',
    subtitle: 'ช่วยเขียนคำตอบตาม Persona + สำนวนเรา + ข้อความล่าสุดเต็ม 100%',
    group: 'writing',
    defaultEnabled: true,
    defaultMode: 'manual',
    supportedModes: ['manual'],
    supportsPiggyback: false,
    phase: 'Phase 2 (Ready)',
    phaseReady: true,
  },
  {
    id: 'director',
    name: 'Director',
    subtitle: 'กำกับฉาก, ตัดฉาก & Time Skip ซิงก์ปฏิทินกลาง',
    group: 'writing',
    defaultEnabled: false,
    defaultMode: 'manual',
    supportedModes: ['manual'],
    supportsPiggyback: false,
    phase: 'Phase 5.1 (v1.1.0)',
    phaseReady: true,
  },
  {
    id: 'prose',
    name: 'Prose Guard',
    subtitle: 'จับคำซ้ำภาษาไทยในเครื่องฟรี (Auto-Scan 0 API) + ปรับสำนวนย่อหน้า',
    group: 'writing',
    defaultEnabled: true,
    defaultMode: 'passive',
    supportedModes: ['passive', 'lane', 'manual'],
    supportsPiggyback: false,
    phase: 'Phase 5.5 (v1.5.0)',
    phaseReady: true,
  },
  {
    id: 'enhance',
    name: 'Enhance',
    subtitle: 'Preset โทนฉาก 1-Click + ตัวป้องกันแท็ก <think>',
    group: 'writing',
    defaultEnabled: false,
    defaultMode: 'passive',
    supportedModes: ['passive'],
    supportsPiggyback: false,
    phase: 'Phase 2 (Ready)',
    phaseReady: true,
  },
  {
    id: 'phone',
    name: 'Phone Suite',
    subtitle: 'มือถือ 7 แอป (Character-Spy OS: แชท/ธนาคาร/เสิร์ช/ฟีด/ปฏิทิน/บันทึก/ช้อปปิ้ง)',
    group: 'tools',
    defaultEnabled: false,
    defaultMode: 'lane',
    supportedModes: ['lane', 'manual'],
    supportsPiggyback: false,
    phase: 'Phase 4.2 (v1.0.0)',
    phaseReady: true,
  },
  {
    id: 'npcForge',
    name: 'NPC Forge',
    subtitle: 'สร้างตัวละครเสริมแล้วส่งเข้า Lorebook/Relations ในคลิกเดียว',
    group: 'tools',
    defaultEnabled: false,
    defaultMode: 'manual',
    supportedModes: ['manual'],
    supportsPiggyback: false,
    phase: 'Phase 2 (Ready)',
    phaseReady: true,
  },
  {
    id: 'settings',
    name: 'Control Center',
    subtitle: 'ตั้งค่าระบบ, เลน API, Storage, อัปเดต & นำเข้าเซฟเดิม',
    group: 'tools',
    defaultEnabled: true,
    defaultMode: 'passive',
    supportedModes: ['passive'],
    supportsPiggyback: false,
    isSystem: true,
    phase: 'Phase 5.5 (v1.5.0)',
    phaseReady: true,
  },
];

export function getModuleDef(moduleId) {
  return MODULES.find(m => m.id === moduleId) || null;
}

export function buildDefaultModuleStates() {
  const state = {};
  for (const mod of MODULES) {
    state[mod.id] = {
      enabled: mod.defaultEnabled,
      mode: mod.defaultMode,
    };
  }
  return state;
}

export function getActivePiggybackModules(moduleStates = {}) {
  return MODULES.filter(mod => {
    if (!mod.supportsPiggyback) return false;
    const st = moduleStates[mod.id];
    return Boolean(st?.enabled && st?.mode === 'piggyback');
  });
}
