/**
 * SillyCore — Version, Release Notes & Living Roadmap Registry
 * Single source of truth for the in-extension "What's New" notifier.
 * Always update this file alongside manifest.json, PROJECT_MASTER.md, and CHANGELOG.md.
 */

export const APP_VERSION = '0.2.0';
export const RELEASE_DATE = '2026-12-25';
export const RELEASE_DATE_TH = '25 ธันวาคม 2026';
export const CURRENT_PHASE = 'Phase 2 — Writing & Scene Suite';

export const CHANGELOG_ENTRIES = [
  {
    version: '0.2.0',
    date: '2026-12-25',
    dateThai: '25 ธ.ค. 2026',
    phase: 'Phase 2',
    title: 'เปิดใช้งานชุด Writing & Scene Suite เต็มระบบ + Quick-Bar Mini HUD',
    summary:
      'เปิดใช้งานจริงครบ 4 ระบบช่วยเขียนและคุมฉาก (Reply Studio, Director v2, Enhance v2, NPC Forge v2) พร้อมแถบปุ่มลัด Quick-Bar เหนือช่องพิมพ์แชทของ SillyTavern',
    highlights: [
      {
        category: 'Reply Studio (Wheel v2)',
        text: 'ส่งข้อความล่าสุดของ AI แบบเต็ม 100% (เลิกตัด 800 ตัวอักษร) + ดึง Persona และตัวอย่างสำนวนการเขียนของคุณ 3–5 เทิร์นแยกโซน คงนิสัยเดิม 100% ทุกตัวเลือก พร้อมปุ่มใส่ช่องพิมพ์/ส่งทันที',
      },
      {
        category: 'Director v2 + Beat Queue',
        text: 'ดึงปมเรื่อง/คำสัญญาที่ค้างใน Timeline และสถานะฉากล่าสุดมาคิดตัวเลือก มี Time Skip Auto-Hook อัปเดตปฏิทินกลางอัตโนมัติ และคิวเหตุการณ์ล่วงหน้า (Beat Queue) นับถอยหลังเทิร์น',
      },
      {
        category: 'Enhance v2 + CoT Guard',
        text: 'เลือกโทนฉาก 1-Click ครบ 5 สไตล์ (Slow Burn, High Drama, Mystery, Action, Slice of Life) พร้อมสวิตช์ CoT <think> Safety Guard ป้องกันแท็ก <think_guide> หลุดบนโมเดลทั่วไป',
      },
      {
        category: 'NPC Forge v2 (1-Click Publish)',
        text: 'กันชื่อซ้ำจากตัวละครเดิมอัตโนมัติ, ดึงตัวประกอบจาก Timeline มา Quick-Promote และกดส่งเข้า Relations + World KB + Timeline + Native Lorebook ในปุ่มเดียว',
      },
      {
        category: 'Quick-Bar Mini HUD',
        text: 'เพิ่มแถบปุ่มลัด 1 แถวเหนือช่องพิมพ์แชท ST (SC / Reply / Director / Enhance / NPC / Timeline) เปิด-ปิดได้ใน Settings → Storage/API',
      },
    ],
  },
  {
    version: '0.1.2',
    date: '2026-12-25',
    dateThai: '25 ธ.ค. 2026',
    phase: 'Phase 1.2',
    title: 'Home App Grid สะอาดตาแบบหน้าจอมือถือ + แยกแท็บย่อยไม่ต้องเลื่อนยาว',
    summary:
      'ปรับหน้าหลักให้เหลือเฉพาะตารางไอคอนแอป + ป้าย ON/OFF บนมุมไอคอน (ซ่อนสวิตช์ด่วนเป็นปุ่มกดเปิด) แยก Settings และ Timeline เป็นแท็บย่อยไม่ต้องไถยาว พร้อมซิงก์หน้า Preview ให้เหมือนใน SillyTavern 100%',
    highlights: [
      {
        category: 'Clean App Home',
        text: 'หน้า Home เหมือนหน้าจอมือถือจริง มีป้าย ON/OFF ชัดเจนบนมุมไอคอนแต่ละระบบ และแถบสรุปด้านล่างแบบกะทัดรัด',
      },
      {
        category: 'Zero Long Scroll',
        text: 'แยกหน้า Settings เป็นแท็บย่อย (โมดูล / ธีม 8 สี / Storage & API / Inspector / นำเข้าเซฟ) และ Timeline เป็นแท็บย่อย (ค้นความจำ / Auto-Recall / เพิ่มความจำ)',
      },
      {
        category: '1:1 Preview Sync',
        text: 'หน้า Preview แสดงหน้าต่างกระจกฝ้าเหมือนใน SillyTavern ทุกประการ พร้อมปุ่มสลับดูขนาดจอมือถือ / หน้าต่างปกติ',
      },
    ],
  },
  {
    version: '0.1.1',
    date: '2026-12-25',
    dateThai: '25 ธ.ค. 2026',
    phase: 'Phase 1.1',
    title: 'ยกเครื่อง UI เป็น Frosted-Glass App Launcher สไตล์ต้นฉบับ + รองรับจอมือถือเต็มรูปแบบ',
    summary:
      'เปลี่ยนหน้าต่าง Extension จากแถบข้างที่บีบจอมือถือมาเป็นหน้าต่างกระจกฝ้า App Launcher Grid (3 คอลัมน์บนมือถือ / 4 คอลัมน์บนคอม) พร้อม 8 ธีมต้นฉบับและสวิตช์เปิด-ปิดแบบ iOS',
    highlights: [
      {
        category: 'App Launcher Home',
        text: 'หน้าหลักแบบตารางไอคอนแอป (Timeline, Reply Studio, NPC Forge, Relations, World, Phone, Enhance, Prose, Director, Piggyback, Roadmap, Settings) พร้อมแถบเปิด-ปิดโมดูลด่วนด้านล่าง',
      },
      {
        category: 'Mobile Ergonomics',
        text: 'แก้หน้าจอมือถือ Android ให้แสดงผลแบบ Bottom-Sheet เต็มตา (92dvh), หัวข้อแถวเดียว 54px และแถบแจ้งเตือนอัปเดตแบบบางเฉียบ 1 บรรทัดไม่กินพื้นที่จอ',
      },
      {
        category: '8 Signature Themes',
        text: 'คืนค่าครบ 8 ธีมสไตล์ SillyCore (Slate, Sapphire, Gold, Emerald, Midnight, Pastel, Lavender, Mint) พร้อมปุ่มแตะเลือกสีใน Settings',
      },
      {
        category: 'Root GitHub Install',
        text: 'เพิ่มไฟล์สะพาน manifest.json / index.js / style.css ที่ชั้นนอกสุดของ Repo เพื่อให้ SillyTavern ติดตั้งจาก GitHub URL ได้ทันที',
      },
    ],
  },
  {
    version: '0.1.0',
    date: '2026-12-25',
    dateThai: '25 ธ.ค. 2026',
    phase: 'Phase 1',
    title: 'วางโครงสร้าง Native Extension, Dual-Lane/Piggyback & ระบบค้นความจำภาษาไทย',
    summary:
      'แปลงจาก Tavern Helper Script สู่ SillyTavern Third-Party Extension แท้ (Vanilla ES Modules) พร้อมศูนย์ควบคุม 10 โมดูล, ระบบแจ้งเตือนอัปเดตในตัว และเอนจินลดอาการหน่วงของ ST',
    highlights: [
      {
        category: 'Control Center',
        text: 'เพิ่ม Master Switch เปิด-ปิดจริงครบทั้ง 10 โมดูล (ปิด = 0 tokens / 0 listeners) พร้อมเลือกโหมด Piggyback, แยกเลน หรือ Manual แยกต่อโมดูล',
      },
      {
        category: 'AI Cost Engine',
        text: 'สร้างระบบ Dual-Lane (แยก Connection Profile โมเดลถูก) + Single-Pass Piggyback (<sillycore_sync>) พร้อมซ่อนตอน streaming และ Swipe-Safe Snapshot',
      },
      {
        category: 'Thai Memory Recall',
        text: 'สร้างเอนจินค้นความจำภาษาไทยแบบไม่เสียค่า API (Intl.Segmenter + BM25 + Anchors) ค้นข้อความที่ถูก /hide ไปแล้วกลับมาอ้างอิงได้',
      },
      {
        category: 'Performance Storage',
        text: 'สร้าง Storage Adapter สลับได้ 3 โหมด (IndexedDB ค่าเริ่มต้นลื่นสุด, Hybrid, ST Server File Sync) + คัดลอกความจำเวลาแตก Branch Chat',
      },
      {
        category: 'Native Bridges & Migration',
        text: 'เชื่อม Native world-info.js ของ ST โดยตรง, สร้าง Injection Inspector นับ Token จริง และตัวนำเข้าเซฟเก่า Tavern Helper ที่ล้าง API Key หลุดให้อัตโนมัติ',
      },
      {
        category: 'Docs & Updater',
        text: 'สร้างเอกสารกลาง PROJECT_MASTER.md พร้อมตัวแจ้งเตือนอัปเดตเวอร์ชันในตัว Extension เพื่อให้รู้เสมอว่าเวอร์ชันนี้ทำอะไรไปแล้วบ้าง',
      },
    ],
  },
];

export const ROADMAP_PHASES = [
  {
    id: 'phase-1',
    version: 'v0.1.0',
    title: 'Phase 1: Core Foundation, Engine & UI Shell',
    status: 'done',
    updatedAt: '2026-12-25',
    tasks: [
      { id: 'p1-repo', label: 'โครงสร้าง GitHub Repo (Vanilla ES Modules) + manifest.json + โลโก้ SVG', done: true },
      { id: 'p1-docs', label: 'เอกสารกลาง PROJECT_MASTER.md + CHANGELOG.md + ระบบแจ้งเตือน What\'s New ในตัว', done: true },
      { id: 'p1-registry', label: 'Module Control Center + สวิตช์เปิด-ปิดจริงครบ 10 โมดูล (Zero Overhead)', done: true },
      { id: 'p1-storage', label: 'Storage Adapter 3 โหมด (IndexedDB / Hybrid / ST Server File) + Branch Clone', done: true },
      { id: 'p1-api', label: 'Dual-Lane AI Engine (Connection Profiles / Direct API / Native ST) + Piggyback Sync', done: true },
      { id: 'p1-memory', label: 'Zero-Cost Local Thai Memory Recall (Intl.Segmenter + BM25 + Structured Anchors)', done: true },
      { id: 'p1-native', label: 'Native World Info Bridge + Unified Injection Inspector + Legacy Importer', done: true },
      { id: 'p1-ui', label: 'Design System 6 ธีม + UI Shell รองรับคอม/มือถือ + Lazy Render', done: true },
    ],
  },
  {
    id: 'phase-2',
    version: 'v0.2.0',
    title: 'Phase 2: Writing & Scene Suite',
    status: 'done',
    updatedAt: '2026-12-25',
    tasks: [
      { id: 'p2-reply', label: 'Reply Studio (Wheel v2): ดึง Persona + สำนวนผู้เล่น + ส่งข้อความล่าสุดเต็ม 100%', done: true },
      { id: 'p2-director', label: 'Director v2: เชื่อมปมเรื่อง/นัดหมาย + Time Skip Auto-Hook + Beat Queue', done: true },
      { id: 'p2-enhance', label: 'Enhance v2: Scene Mode Presets 1-Click + CoT <think> Safety Guard', done: true },
      { id: 'p2-npc', label: 'NPC Forge v2: One-Click Ecosystem Publish (Lorebook / Relations / World / Phone)', done: true },
      { id: 'p2-hud', label: 'Quick-Bar Mini HUD ข้างช่องพิมพ์แชทของ ST', done: true },
    ],
  },
  {
    id: 'phase-3',
    version: 'v0.3.0',
    title: 'Phase 3: Stateful Core Systems',
    status: 'planned',
    updatedAt: null,
    tasks: [
      { id: 'p3-relations', label: 'Relations v3: Delta Guard + Reason Log + Behavioral Cues + Piggyback Sync', done: false },
      { id: 'p3-world', label: 'World State v3: แยก Live Scene State กับ Persistent World KB + Piggyback Sync', done: false },
      { id: 'p3-prose', label: 'Prose v2: Local Thai Heat Detector ฟรี + Top-N Cap + Rewriter Diff View', done: false },
    ],
  },
  {
    id: 'phase-4',
    version: 'v1.0.0',
    title: 'Phase 4: Timeline v3 Full UI, Phone 6-App Suite & Release',
    status: 'planned',
    updatedAt: null,
    tasks: [
      { id: 'p4-timeline', label: 'Timeline v3 Full UI: Vertical Timeline + Arc Rollup + Safe Rolling Hide (/hide)', done: false },
      { id: 'p4-phone', label: 'Phone v2 (6 แอป): Unified Story Clock + Smart Unread Injection + Cross-Sync', done: false },
      { id: 'p4-release', label: 'ทดสอบติดตั้งจริงผ่าน GitHub URL บน ST (Desktop + Mobile) & Migrate เซฟเดิม', done: false },
    ],
  },
];

/**
 * Compare semantic versions (a > b => 1, a === b => 0, a < b => -1)
 */
export function compareVersions(a = '0.0.0', b = '0.0.0') {
  const pa = String(a).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const na = pa[i] || 0;
    const nb = pb[i] || 0;
    if (na > nb) return 1;
    if (na < nb) return -1;
  }
  return 0;
}

export function hasUnseenUpdate(lastSeenVersion) {
  if (!lastSeenVersion) return true;
  return compareVersions(APP_VERSION, lastSeenVersion) > 0;
}

export function getLatestRelease() {
  return CHANGELOG_ENTRIES[0];
}

export function getRoadmapStats() {
  let total = 0;
  let completed = 0;
  for (const phase of ROADMAP_PHASES) {
    for (const task of phase.tasks) {
      total += 1;
      if (task.done) completed += 1;
    }
  }
  return {
    total,
    completed,
    percent: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}
