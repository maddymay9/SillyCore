/**
 * SillyCore — Version, Release Notes & Living Roadmap Registry
 * Single source of truth for the in-extension "What's New" notifier.
 * Always update this file alongside manifest.json, PROJECT_MASTER.md, and CHANGELOG.md.
 */

export const APP_VERSION = '1.5.1';
export const RELEASE_DATE = '2026-12-27';
export const RELEASE_DATE_TH = '27 ธันวาคม 2026';
export const CURRENT_PHASE = 'Phase 5.5.1 (v1.5.1) — Relationship Web Arrow Direction (NPC → {{user}}) & Live ST Persona Name';

export const CHANGELOG_ENTRIES = [
  {
    version: '1.5.1',
    date: '2026-12-27',
    dateThai: '27 ธ.ค. 2026',
    phase: 'Phase 5.5.1',
    title: 'Phase 5.5.1 — แก้ทิศลูกศรผังใยสัมพันธ์ (NPC → {{user}}) + ดึงชื่อ Persona จริงใน SillyTavern',
    summary:
      'ปรับทิศทางเส้นและหัวลูกศรในผังใยสัมพันธ์ให้ชี้จากตัวละคร NPC พุ่งเข้าหาศูนย์กลางผู้เล่น (NPC → {{user}}) ตรงตามความหมายว่าเป็นความรู้สึกของตัวละครที่มีต่อผู้เล่น พร้อมตัดปลายเส้นให้หัวลูกศรแตะขอบวงกลมพอดีและดึงชื่อ {{user}} จริงจาก SillyTavern Context อัตโนมัติ',
    highlights: [
      {
        category: 'Relationship Web Arrow Direction (NPC → {{user}})',
        text: 'กลับทิศทางเส้นและข้อมูลการ์ดรายละเอียดจากเดิมที่ชี้ ผู้เล่น → NPC ให้เป็น NPC → {{user}} ทุกเส้น พร้อมตัดปลายเส้นโค้ง (trimQuadEndToRim) และใช้หัวลูกศรแบบ userSpaceOnUse ให้ขนาดคมชัดสม่ำเสมอไม่จมใต้วงกลมตัวละครทั้งสาย NPC → {{user}} และสายสองฝั่ง NPC ↔ NPC',
      },
      {
        category: 'Live SillyTavern {{user}} Persona Name',
        text: 'เพิ่มฟังก์ชัน resolveActivePlayerLabel() อ่านชื่อ Persona จริงจาก SillyTavern.getContext().name1 (รองรับ fallback substituteParams("{{user}}")) มาแสดงบนวงกลมศูนย์กลางและข้อความรายละเอียดโดยอัตโนมัติ (ปรับขนาดตัวอักษรอัตโนมัติเมื่อชื่อยาว และแสดงชื่อเต็มบน tooltip)',
      },
    ],
  },
  {
    version: '1.5.0',
    date: '2026-12-27',
    dateThai: '27 ธ.ค. 2026',
    phase: 'Phase 5.5',
    title: 'Phase 5.5 — ปิดช่องว่างครบ 6 จุด: Prose Auto-Scan (0 API), ของวางทิ้งในห้อง + ล็อคตำแหน่ง NPC, ปักหมุดล็อคเส้นสัมพันธ์, Piggyback สองฝั่ง & เลือกเลนรายโมดูล',
    summary:
      'เก็บตกทุกช่องว่างที่ตรวจพบจากการเทียบแผนงานกับโค้ดจริงจนครบ 100% ไร้ช่องโหว่ ทั้งฝั่ง Native SillyTavern Extension และ React Preview Workbench: เชื่อม Prose เข้า Unified Auto-Scan Scheduler แบบ 0 API (พร้อมตัวเลือกส่งเข้า Cooling Pool อัตโนมัติ), เติม World Atlas v4 ให้สมบูรณ์ด้วยสิ่งของวางทิ้งไว้ในห้อง (Room Dropped Items + ป้ายกล่องบน Blueprint SVG), บังคับกฎ 1-NPC-1-ห้อง + ล็อคตำแหน่ง NPC กัน AI ย้าย, เพิ่มปักหมุดล็อคเส้นความสัมพันธ์ NPC↔NPC และรองรับความรู้สึกสองฝั่งใน Piggyback, เพิ่ม Dropdown เลือกเลนรายโมดูล (Per-Module Lane Override), และซิงก์แถบ Inline Auto-Scan ครบทุกหน้าใน Workbench',
    highlights: [
      {
        category: 'Prose Auto-Scan (0 API) in Unified Scheduler',
        text: 'เชื่อมงาน prose เข้า autoScanScheduler.js (ทำงานในเครื่องฟรี 0 API ระบุป้าย 0 API ชัดเจน), รองรับตัวเลือกส่งคำซ้ำ ≥ เกณฑ์เข้า Cooling Pool อัตโนมัติ, บันทึก hotPhrases ต่อแชท และแสดงแถบ Inline Auto-Scan Strip ในหน้า Prose Guard พร้อมแก้ข้อความสถานะ world ใน Scheduler',
      },
      {
        category: 'World Atlas v4 Complete — Room Dropped Items & Strict 1-NPC-1-Room',
        text: 'รองรับสิ่งของที่วางทิ้งไว้ในห้อง (locationId บน inventory + ป้ายไอคอนกล่องพร้อมตัวเลขบน Blueprint SVG + แผงเก็บเข้ากระเป๋า/วางจากกระเป๋า/วางของใหม่ใน Room Inspector + ฉีดเข้า Prompt & รองรับผ่าน Piggyback/AI Scan), บังคับกฎ 1 NPC อยู่ได้ 1 ห้องใน upsertWorldLocation และให้ scanWorldSeparateLane จัดวาง NPC ครบทั้งแผนที่เมื่อเปิด autoPlaceMode',
      },
      {
        category: 'Pin / Lock Protection & Two-Sided Piggyback npcLinks',
        text: 'เพิ่มปุ่มปักหมุดล็อค (pinned) บนเส้นความสัมพันธ์ NPC↔NPC และปุ่มแม่กุญแจล็อคตำแหน่ง NPC (lockedNpcPositions) บน World Room Inspector กันไม่ให้ Auto-Scan/Auto-Place/Piggyback เขียนทับ พร้อมอัปเกรด piggyback.js และ modulesRegistry.js ให้รองรับความรู้สึกสองฝั่ง (feelingAB/feelingBA)',
      },
      {
        category: 'Per-Module Lane Override & Workbench 1:1 Parity',
        text: 'เพิ่มเมนูพับเก็บ "เลือกเลนรายโมดูล (Per-Module Override)" ในการ์ด Dual SillyCore Lanes ให้กำหนดข้ามเลน (Scanner / Studio / Native ST) แยกได้ครบทุกโมดูล, ซิงก์แถบ Inline Auto-Scan Strip ครบทุกหน้าใน React Preview Workbench และอัปเดต Metadata ใน modulesRegistry.js ให้ตรงโค้ดจริงทุกตัว',
      },
    ],
  },
  {
    version: '1.4.0',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 5.4',
    title: 'Phase 5.4 — แก้แล็ก Termux/Android, สีสายใยตรงสถานะจริง, ใยสัมพันธ์สองฝั่ง + ขอบเขต AI สแกน, Sync Models / Ping API & Live Prompt Inspector',
    summary:
      'อัปเดตใหญ่ตามฟีดแบ็กการใช้งานจริงทั้ง 7 ข้อ: ตัดเอฟเฟกต์ blur/SVG filter/แอนิเมชันวนลูปที่ทำให้ Termux บน Android หน่วงหรือเด้ง, ปรับสีและไอคอนการ์ด Bond Hero ให้สะท้อนสถานะความสัมพันธ์จริงแทนสีชมพูเหมาทั้งหมด, เพิ่มขอบเขต AI สแกนใยสัมพันธ์ (ล่าสุด/แรกสุด/ช่วง/ทั้งหมด) พร้อมแสดงความรู้สึกสองฝั่ง A→B กับ B→A แบบลูกศรคู่และข้อความไม่ถูกตัดจบ, เติมปุ่ม Sync Models / ทดสอบโปรไฟล์ / ทดสอบเชื่อมต่อ API จริง, และอัปเกรด Prompt Inspector ให้ดูข้อความรวมพร้อมปิดชั่วคราวหรือลบได้รายบล็อก',
    highlights: [
      {
        category: 'Performance / Android Termux Stability',
        text: 'ลบ backdrop-filter: blur ซ้อนกัน, SVG feGaussianBlur และแอนิเมชัน CSS วนลูปไม่รู้จบ เพิ่ม contain: layout style paint บน Modal และหน่วงเวลา (debounce) ช่องค้นหาใน Memory / World KB / Timeline เพื่อลดอาการกระตุกและกิน RAM บนมือถือ',
      },
      {
        category: 'Semantic Bond Colors & Accurate Romance %',
        text: 'เปลี่ยนสีขอบ/ออร่า/ตราการ์ด Bond Hero ให้ตรงสถานะจริง (ตึงเครียด=แดง, เป็นกลาง=เทา, เพื่อน=ฟ้า, สนิท=ทอง, แอบชอบ=โรส, คนรัก=ชมพู) โดยค่า romance: 0 จะแสดง 0% และไม่ขึ้นหัวใจชมพูหลอกตา',
      },
      {
        category: 'Two-Sided NPC↔NPC Feelings, Unclipped Notes & AI Scan Scope',
        text: 'เพิ่มตัวเลือกขอบเขตการสแกนในหน้าใยสัมพันธ์ (recent / first / range / all), โหมดสลับดู "สถานะ (A↔B)" กับ "ความรู้สึกสองฝั่ง (A→B)" ด้วยลูกศรโค้งคู่พร้อมหัวลูกศร SVG ตามสีแต่ละฝั่ง และแสดงคำอธิบายเต็มรูปแบบไม่ตัด ellipsis ทั้งในการ์ดรายละเอียดและรายการด้านล่าง',
      },
      {
        category: 'Real API Connection Controls (Profile Test, Sync Models & Ping)',
        text: 'เพิ่มปุ่ม "ทดสอบโปรไฟล์" สำหรับ ST Connection Profile, ปุ่มแสดง/ซ่อน Key + "Sync Models" (ดึงรายการจาก GET /models) + "ทดสอบการเชื่อมต่อ" พร้อม latency ms สำหรับ Custom API และปุ่ม "ทดสอบ Native ST"',
      },
      {
        category: 'Interactive Live Prompt Inspector',
        text: 'ดูข้อความ Prompt รวมทั้งหมดก่อนส่งได้จริง พร้อมปุ่ม "ปิดรอบนี้" (ส่งค่าว่างให้ ST ตัดบล็อกนั้นออกจริง), "เปิดคืน" สำหรับบล็อกที่พักไว้ และ "ลบ" รายบล็อกพร้อมสรุปยอด Token ที่เปิด/พักอยู่',
      },
    ],
  },
  {
    version: '1.3.0',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 5.3',
    title: 'Phase 5.3 — Dual SillyCore Lanes (Scanner vs Studio) & Unified Auto-Scan Scheduler ทุก N ข้อความ',
    summary:
      'แยกเลน API ของ SillyCore เป็น 2 เลนอิสระเต็มรูปแบบ — Scanner Lane สำหรับงานสแกนเบื้องหลัง/Auto-Scan/JSON และ Studio Lane สำหรับงานสร้างสรรค์ที่ผู้เล่นกดเองในแผง (เลือก Connection Profile, Custom OpenAI-Compatible API หรือ Native ST ได้แยกกัน) พร้อมตัวตั้งเวลา Unified Auto-Scan Scheduler แบบ Opt-in ทีละคิวทุก N ข้อความและแถบควบคุมสั้นในหน้า Relations / World Atlas / Timeline',
    highlights: [
      {
        category: 'Dual SillyCore Lanes (Scanner Lane & Studio Lane)',
        text: 'รองรับการตั้งค่า Connection Profile, Custom API URL+Key+Model, Max Tokens และ Temperature แยกกันระหว่าง Scanner Lane (Relations, ผังใย NPC, World Atlas, Auto-Place, Timeline, Lorebook Extract) และ Studio Lane (Reply Studio, Director, NPC Forge, Prose Rewriter, Phone, Atlas Suggest) พร้อมตัวเลือก "ตาม Scanner" สำหรับผู้ใช้เลนเดียว',
      },
      {
        category: 'Unified Auto-Scan Scheduler (Opt-in & Sequential)',
        text: 'เพิ่มตัวตั้งเวลาสแกนอัตโนมัติในเครื่องมือกลาง (autoScanScheduler.js) รันทีละคิวผ่าน Scanner Lane หลังจบเทิร์นแบบ debounce โดยค่าเริ่มต้นปิดทุกงานเพื่อไม่เปลือง Token แยกตัวนับข้อความต่อแชท (chatState.autoScanCursor) และกันงานชนกันบนมือถือ',
      },
      {
        category: 'Inline Auto-Scan Strips & Export Safety',
        text: 'วางแถบสลับ Auto / ทุก N แชท / ตัวนับ / ปุ่ม "สแกนเลย" ไว้ใน Relations, Relationship Web, World Atlas และ Timeline พร้อมปรับ exportBundle / importBundle ให้ตัดและรักษา API Key ครบทั้ง 2 เลน',
      },
    ],
  },
  {
    version: '1.2.1',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 5.2.1',
    title: 'Phase 5.2.1 — แก้สีเส้นใยสัมพันธ์ตรงประเภท 100%, ลากจัดตำแหน่งวงกลมได้ + ปุ่มรีเซ็ต, Interactive Legend 7 สี & AI สแกนบน Toolbar',
    summary:
      'เฟสย่อยเก็บงาน UX จากการใช้งานจริงบนหน้าจอ Relationship Web: เลิกผสมสีโหนดลงบนเส้นเพื่อให้ 1 ประเภท = 1 สีจริง, เพิ่มแถบ Legend ครบ 7 ประเภทแบบกดกรองเฉพาะสีได้, ป้องกันเส้นและป้ายชื่อทับกัน, เพิ่มการลากวงกลมตัวละครจัดเรียงเองพร้อมปุ่มรีเซ็ตผัง (บันทึกต่อแชท 0 API), ย้ายปุ่ม AI สแกนใยขึ้นบน Toolbar และแก้สถานะโมดูล Phone ใน Registry ให้เป็นพร้อมใช้งาน',
    highlights: [
      {
        category: 'Semantic Single-Color Silk Threads (1 ประเภท = 1 สีจริง)',
        text: 'เลิกไล่เฉดผสมสีตัวละคร A→B ที่ทำให้สีเส้นเพี้ยน เปลี่ยนเป็นไล่เฉดแสงสีเดียวกัน (base → luminous tint → base) เพื่อให้สีและเส้นทึบ/เส้นประตรงกับประเภทความสัมพันธ์ 100% ทุกเส้น',
      },
      {
        category: 'Interactive 7-Type Legend & Anti-Collision Routing',
        text: 'เพิ่มแถบ Legend ครบทั้ง 7 ประเภทจริง (รัก / พันธมิตร / เพื่อน / ครอบครัว / คู่แข่ง / ตึงเครียด / ลับ) แตะเพื่อเน้นเฉพาะประเภทได้ทันที พร้อมดัดเส้นโค้ง NPC↔NPC ข้ามฝั่งให้อ้อมวงนอกผู้เล่น ขยับป้ายชื่อกันทับชื่อตัวละคร และขยายกรอบไม่ให้ตัดคำ',
      },
      {
        category: 'Draggable NPC Nodes & Toolbar AI Scan',
        text: 'ลากวงกลมตัวละครจัดเรียงบนผัง SVG ได้ทั้งเมาส์และนิ้วมือถือ (Pointer Capture + Safe Clamp + บันทึกพิกัดลง chatState.relations.webPositions ต่อแชท) พร้อมปุ่ม "รีเซ็ตผัง" และย้ายปุ่ม "AI สแกนใย" ขึ้นมาบน Toolbar บนสุด',
      },
      {
        category: 'Registry Cleanup',
        text: 'อัปเดตคำบรรยายและสถานะ Phone Suite ใน modulesRegistry.js ให้ตรงของจริง (มือถือ 7 แอป Character-Spy OS, phaseReady: true)',
      },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 5.2',
    title: 'Phase 5.2 — Relations v4 Relationship Web (SVG 0 API) & World Atlas v4 Live NPC Tokens + AI Auto-Placement',
    summary:
      'ปิดจ๊อบเฟส 5 อย่างสวยงามด้วยกราฟภาพเชิงระบบ 2 ตัวแบบฟรี 0 API Call: ผังสายใยความสัมพันธ์ SVG (Relations v4) ที่มองเห็นทั้งเส้นระหว่างผู้เล่นและเส้นลับ NPC ↔ NPC และเหรียญ Avatar ตัวละครบนผังแผนที่ Blueprint (World Atlas v4) ที่ให้ AI จัดวางพิกัดเองได้ทั้งผ่าน Piggyback และ Separate Lane',
    highlights: [
      {
        category: 'Relations v4 — Interactive SVG Relationship Web (0 API)',
        text: 'แท็บย่อยใหม่ "ใยสัมพันธ์" แสดงผังเรเดียล SVG ฟรี 0 API: ผู้เล่นอยู่ศูนย์กลาง ล้อมรอบด้วยวง Cast และเส้นโค้ง NPC ↔ NPC หลากประเภท (พันธมิตร / คู่แข่ง / ความลับ / ครอบครัว / แอบชอบ / ศัตรู ฯลฯ) พร้อมตัวกรองหมวดหมู่, Node & Edge Inspector แก้ไข/ลบ/เพิ่มเส้นได้ทันที, กันเส้นซ้ำอัตโนมัติ, ฉีดสรุปสายใยสั้นกระชับเข้า Prompt และปุ่ม AI วิเคราะห์สายใยผ่าน Separate Lane',
      },
      {
        category: 'World Atlas v4 — Live NPC Avatar Tokens on Blueprint Map',
        text: 'แสดงเหรียญอวาตาร์ตัวละคร (Coin Tokens + ตัวนับ +N เมื่ออยู่รวมกันหลายคน) บนห้องในผังแผนที่สถาปัตยกรรม SVG แบบสดๆ แตะที่เหรียญเพื่อเปิด Inspector แล้วย้ายข้ามห้องได้ในคลิกเดียว พร้อมกฎเข้มงวด 1 NPC อยู่ได้ 1 ห้องเท่านั้น และแถบรายชื่อ Cast ที่ยังไม่ได้จัดวางพิกัด',
      },
      {
        category: 'World Atlas v4 — AI & Zero-API Auto-Placement',
        text: 'ไม่ต้องเสียเวลาย้ายตัวละครเอง: สลับโหมด Auto/Manual ได้ตลอดเวลา พร้อมอัปเดตพิกัดผ่าน Piggyback (world.npcPlacements), ปุ่ม "จัดวางด่วน (0 API)" ที่เดาห้องจากบริบทแชทในเครื่อง และปุ่ม "AI จัดวาง NPC" ผ่าน Separate Lane',
      },
      {
        category: 'Cross-System Schema & Zero-Demo Extension Separation',
        text: 'เพิ่ม world.autoPlaceMode, world.npcPlacements และ relations.links ใน Piggyback Schema & Default Storage โดยยังคงหลักการ Extension สะอาด 100% (ไม่มีข้อมูล Demo ใน sillycore-extension/) และซิงก์ Workbench 1:1 ครบทุกฟังก์ชัน',
      },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 5.1',
    title: 'Phase 5.1 — Lorebook & Canon Intelligence ยกชุด, Director v3 (Tension Meter + Hook Picker) & Optional Tactile SFX',
    summary:
      'เปิดศักราชเฟส 5.1 ด้วยชุดเครื่องมือ Lorebook ระดับโปรครบทั้ง 3 ชิ้น (คัดกรองรายเล่ม + Priority Tier, Export Diff Preview เทียบก่อนเขียนจริง, และ 1-Click Extractor สกัดตัวละคร/สถานที่เข้า Relations & World Atlas ฟรี 0 API), ยกระดับ Director v3 ด้วยมาตรวัดแรงตึงเครียด 5 ระดับ + ตัวเลือกปมค้างเฉพาะจุด และเพิ่ม Optional Tactile SFX สังเคราะห์ด้วย Web Audio API (ปิดเป็นค่าเริ่มต้น)',
    highlights: [
      {
        category: 'Multi-Lorebook Selective Filter & Priority Tiers',
        text: 'สลับโหมดอ่าน Lorebook ได้ระหว่าง "อ่านทุกเล่มที่เปิด" (Auto) และ "เลือกเฉพาะเล่ม" (Selective) พร้อมติดดาว ★ หลัก (Priority Tier) ให้เล่มสำคัญเพื่อคุ้มครองไม่ให้ถูกตัดเมื่อ Token เต็ม และแสดงยอดประมาณการ Token หลังคัดกรองแบบเรียลไทม์',
      },
      {
        category: 'Lorebook Export Diff Preview',
        text: 'ก่อนส่งออก World Atlas / Relations / Timeline เข้า ST Lorebook ระบบจะเปรียบเทียบกับรายการเดิมและแยกสถานะ ใหม่ (NEW) / อัปเดต (UPDATE พร้อมเทียบข้อความเดิม) / เหมือนเดิม (SAME) ให้ติ๊กเลือกรายการที่จะเขียนได้ทีละข้อ',
      },
      {
        category: '1-Click Lorebook → Cast & World Atlas Extractor',
        text: 'สแกน Lorebook ที่เลือกแล้วแยกตัวละคร (เข้า Relations & Phone Cast) และสถานที่ (เข้า World Atlas พร้อมกันชื่อซ้ำอัตโนมัติ) ได้ทันทีแบบฟรี 0 API Call หรือใช้ AI Separate Lane ให้ช่วยสกัดละเอียดขึ้น',
      },
      {
        category: 'Director v3 — Story Pacing / Tension Meter & Targeted Hook Picker',
        text: 'เพิ่มมาตรวัดแรงตึงเครียดของฉาก 5 ระดับ (ผ่อนคลาย → ปูเรื่อง → ตึงเครียด → ไคลแมกซ์ → คลายอารมณ์) พร้อมปุ่มแนะนำจังหวะอัตโนมัติ และแผงติ๊กเลือกปมค้าง/คำสัญญาจาก Timeline (Targeted Hook Picker) เพื่อสั่ง Director โฟกัสเฉพาะปมที่อยากเล่นในฉากถัดไป',
      },
      {
        category: 'Optional Tactile SFX (Web Audio API)',
        text: 'เสียงสัมผัส UI สังเคราะห์เบาๆ 5 แบบ (Tap / Toggle / Success / Ping / Unlock) ไม่ใช้ไฟล์เสียงภายนอก ปิดเป็นค่าเริ่มต้น (OFF) เปิด-ปิด ปรับความดัง และกดลองฟังทีละเสียงได้ใน Settings → ธีม',
      },
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 4.3 (Final Release)',
    title: 'SillyCore v1.0.0 — ขยายเพดาน Token สูงสุด 32K, แก้ Phone Canon Guard, เชื่อม Lorebook ครบทั้งระบบ (7 อ่าน / 4 ส่งออก), เปิด-ปิด Quick Select & Release QA',
    summary:
      'ปิดจ๊อบเฟส 4.3 สู่เวอร์ชัน 1.0.0 เต็มตัว: ขยายเพดาน Max Tokens ได้ถึง 32,768t ทั้งระบบ, แก้ปัญหา Phone สร้างตัวละครแปลกปลอมด้วยการส่ง Description เต็ม + Active ST Lorebook + Cast พร้อม Strict Canon Guard และตัวคุม Token แยกชัด, เชื่อม Native ST Lorebook ครบ 7 ขาอ่าน + 4 ขาส่งออก, เพิ่มสวิตช์เปิด-ปิดแถบ Quick Select เหนือช่องแชททุกจุด และเพิ่มหน้า Lorebook & QA Self-Check ใน Control Center',
    highlights: [
      {
        category: '32K Token Ceilings (Output & Context Budget)',
        text: 'ขยายเพดาน Global Max Output Tokens สูงสุดถึง 32,768t (ค่าเริ่มต้น 4,096t + ปุ่มลัด 2K/4K/8K/16K/32K) + Context Token Budget (1,500–32,000t) พร้อมปรับเพดานรายโมดูลทุกตัว: Director (ถึง 32,768t), Phone AI Cap (ถึง 32,768t) & Context Budget (ถึง 24,000t) & Inject Cap (ถึง 4,000t), Reply Studio & NPC Forge (ถึง 16,384t) และ Timeline Recall (ถึง 4,000t)',
      },
      {
        category: 'Phone Canon Character & Token Guard',
        text: 'แก้ต้นเหตุที่ตัวละครทักมาใน Phone ไม่ตรง Description/Lorebook: เลิกตัด Description ที่ 1,200 ตัวอักษร เปลี่ยนเป็นตัวจัดสรรงบ Context (32% การ์ดตัวละครเต็ม + 28% Active ST Lorebook + 15% Relations Cast & World Atlas + 25% แชทล่าสุด) พร้อมกฎ Strict Canon Guard บังคับใช้ตัวละครจาก Description/Lorebook/Cast ก่อนเสมอ และแก้บั๊ก JSON Parser ใน Phone AI',
      },
      {
        category: 'Full Ecosystem Lorebook Bridge (7 READ / 4 EXPORT)',
        text: 'เชื่อม Native ST World Info ครบทุกโมดูล — ขาอ่าน 7 ระบบ (Phone, Reply Studio, Director, NPC Forge, World Atlas, Relations, Timeline) พร้อมสวิตช์เปิด-ปิดแยกแต่ละระบบและงบ Token, ขาส่งออก 4 ระบบ (NPC Forge, World Atlas, Relations, Timeline) กด 1 คลิกส่งเข้า ST Lorebook ทันที (หรือดาวน์โหลดเป็นไฟล์ ST World Info JSON อัตโนมัติเมื่อใช้นอก ST)',
      },
      {
        category: 'Toggleable Quick Select Bar & v1.0.0 Release QA',
        text: 'ซ่อมและเพิ่มการเปิด-ปิดแถบ Quick Select เหนือช่องพิมพ์แชทครบ 4 จุด (หน้า Home, Settings → โมดูล, Settings → API/Tokens และปุ่ม × ซ่อนทันทีบนตัวแถบ Quick Select เอง) พร้อมหน้า "Lorebook & QA" ใน Control Center ที่มีตัวตรวจสุขภาพระบบ v1.0.0 อัตโนมัติ',
      },
    ],
  },
  {
    version: '0.5.2',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 4.2.2',
    title: 'ยกเครื่อง Phone ใหม่ทั้งระบบกลับสู่ต้นกำเนิด “แอบส่องมือถือตัวละคร” (7 แอป + สลับเครื่อง + โทน Dark-Luxe ต้นฉบับ)',
    summary:
      'รื้อแนวคิดและงานภาพของ Phone ใหม่ทั้งหมดให้ตรงแก่นต้นฉบับ 100%: โทรศัพท์คือ “เครื่องของตัวละคร” ที่ผู้เล่นแอบส่องอยู่เงียบๆ ครบทั้งระบบเลือกเครื่องหลายตัวละคร/ล็อกหน้าจอ, SILLY OS HOME ออร่าไล่แสง, แชทมี “ร่างข้อความค้าง (Hidden Mind Draft)”, ฟีดสาธารณะ+ระบายลับ “เฉพาะฉันเท่านั้น”, ช้อปปิ้ง 3 แท็บ+แถบติดตามพัสดุ 4 ขั้นตอนเรืองแสง, แอปบันทึกสีอำพัน, บัตร Platinum Debit วิบวับ+ปิดยอดเงิน และปฏิทินเลื่อนดูย้อนหลัง/ล่วงหน้าหลายเดือนพร้อมวันหยุดไทย',
    highlights: [
      {
        category: 'True Character-Spy OS & Multi-Character Picker',
        text: 'รองรับเลือกส่องมือถือของตัวละครหลายเครื่อง พร้อมโหมดโลก 3 แบบ (1-on-1 / RPG AI Scan / Manual), ระบบล็อกหน้าจอ 3 แบบ (Always / ผูกค่าความสัมพันธ์ Relations Axis / ปลดในเนื้อเรื่อง Roleplay), ปุ่มซิงค์ Cast 0 API และหน้าโฮม SILLY OS HOME ที่มีออร่าสีประจำตัวละคร + จุดเขียวกะพริบ “แอบส่องอยู่เงียบๆ”',
      },
      {
        category: 'SillyChat Hidden Mind Draft + SillyFeed Private Venting',
        text: 'ในแชทบับเบิลเขียวขวาคือตัวละคร (เจ้าของเครื่อง) พร้อมระบบแจ้งเตือนสีฟ้า SillyBank และกิมมิคเด็ด “📌 ร่างค้าง / แอบเห็นมีร่างข้อความเขียนค้างไว้ — แตะเพื่อดู!”; ส่วน SillyFeed แยก 2 แท็บชัดเจนระหว่าง ฟีดสาธารณะ (ไฮไลต์โพสต์ตัวละคร + คอมเมนต์) และ 🔒 ระบายความในใจ (“เฉพาะฉันเท่านั้น” โทนแดงเข้ม)',
      },
      {
        category: 'SillyShopping Express 3 Tabs + Amber Notes + Platinum Debit',
        text: 'ช้อปปิ้งมีชีวิตชีวาครบ 3 แท็บ (❤️ ถูกใจไว้ / 📦 รอจัดส่งพร้อมเลข SLS...TH + รถบรรทุกขยับ + แถบ 4 ขั้นตอนสีส้มเรืองแสง / ✅ สำเร็จแล้ว) เชื่อมตัดเงินธนาคารอัตโนมัติ; คืนชีพแอป “บันทึก” สีอำพันแบบแตะขยายอ่านได้พร้อมซิงค์หมวดนัดหมายเข้าปฏิทิน; ธนาคารโชว์บัตร Platinum Debit วิบวับ + ชิปทอง + ปุ่มตาปิดยอดเงิน + กล่องรายรับ/รายจ่ายเดือนนี้',
      },
      {
        category: 'Full Monthly Calendar (Past & Future) + Thai Holidays + Batch Refresh',
        text: 'ปฏิทินตาราง 7 คอลัมน์เต็มเดือนที่เลื่อนดูย้อนหลังและล่วงหน้าได้ (ตั้งค่าได้ 0–6 เดือน) พร้อมวันหยุด/เทศกาลไทยในตัว (รวมวันลอยกระทง), จุดสีหลายนัดต่อวัน, การ์ดรายละเอียดพร้อมโน้ตส่วนตัว, ตั้งวันเวลา Anchor Clock และ Batch Refresh 1 API Call อัปเดตทุกแอพเชื่อมโยงกันในครั้งเดียว',
      },
    ],
  },
  {
    version: '0.5.1',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 4.2.1',
    title: 'ยกเครื่องหน้าจอ Phone v2 เป็นสมาร์ตโฟนเต็มจอ Full-Bleed OS + Dynamic Island & วอลเปเปอร์กระจกฝ้า',
    summary:
      'ถอดกรอบควบคุมด้านบนและแถบหัว SillyCore ออกเมื่อเปิดมือถือ เพื่อให้หน้าจอสมาร์ตโฟนขยายเต็มกรอบ 100% พร้อมวอลเปเปอร์ไล่แสงตาม 8 ธีม, Dynamic Island ด้านบน, วิดเจ็ตธนาคาร/นัดถัดไปแบบ Frosted Glass, ไอคอน 4 คอลัมน์, Floating Dock, E-Slip ในแชท, Story Circles และย้ายการตั้งค่าทั้งหมดเข้าแอป “ตั้งค่ามือถือ” แยกเฉพาะ',
    highlights: [
      {
        category: 'Full-Bleed Edge-to-Edge Smartphone Mode',
        text: 'ซ่อนแถบหัวหน้าต่าง SillyCore และแถบอัปเดตโดยอัตโนมัติเมื่อเข้าโหมดมือถือ เพื่อให้มือถือขยายเต็มพื้นที่ 100% พร้อมปุ่มลัด ‹ SC มุมซ้ายบนและแอป “กลับ SC” ออกจากมือถือได้ทุกเมื่อ',
      },
      {
        category: 'Dynamic Island + Luminous Wallpaper + Glass Widgets',
        text: 'หน้าจอโฮมสไตล์สมาร์ตโฟนเรือธง: Status Bar + Dynamic Island แสดงสถานะ/คิว Unread สด (แตะเพื่อเปิดตั้งค่า), นาฬิกาใหญ่ 52px บนพื้นหลัง Mesh Wallpaper 8 ธีม, วิดเจ็ตกระจกฝ้า SillyPay & นัดถัดไป, ไอคอน 4 คอลัมน์เงางาม และ Floating iOS Dock + Home Indicator Bar ด้านล่าง',
      },
      {
        category: 'Native App Craft & Dedicated Settings App',
        text: 'ย้ายสวิตช์เปิด-ปิด โหมด AI และตั้งค่า Smart Unread ทั้งหมดเข้าแอป “ตั้งค่ามือถือ” แยกสะอาดตา พร้อมอัปเกรดภายใน 6 แอป: การ์ดสลิปโอนเงิน E-Slip สีเขียวในแชท, Story Circles บนโซเชียลฟีด, การ์ดสินค้าแบบมีภาพหมวดหมู่ในช้อปปิ้ง, บัตร Platinum + ปุ่มลัดกลม 4 ปุ่มในธนาคาร และแถบปฏิทิน 7 วัน',
      },
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 4.2',
    title: 'เปิดใช้งาน Phone v2 เต็มระบบ 6 แอปสไตล์สมาร์ตโฟนกระจกฝ้า + Smart Unread Injection & Cross-Sync',
    summary:
      'คืนโฉมหน้าจอมือถือสไตล์ SillyCore ต้นฉบับแล้วยกระดับงานคราฟต์ให้คมและลื่นกว่าเดิมครบทั้ง 6 แอป (แชท / ค้นหา / โซเชียล / ช้อปปิ้ง / ธนาคาร / ปฏิทิน) เชื่อม Unified Story Clock, แชร์รายชื่อตัวละคร castSetup กับ Relations, ซื้อของส่งตรงเข้ากระเป๋า World, นัดหมายซิงก์เข้า Timeline และฉีดเข้า Prompt เฉพาะรายการ Unread ประหยัด Token',
    highlights: [
      {
        category: 'Refined Smartphone OS Shell (8 Themes)',
        text: 'หน้าจอมือถือครบองค์ประกอบ: Status Bar แสดงเวลา/พิกัดในเรื่อง, วอลเปเปอร์นาฬิกา Hero + ยอดเงิน, ตาราง 6 แอป Squircle พร้อมป้ายตัวเลขแจ้งเตือน และ Dock 7 ช่องด้านล่างสลับแอปได้ในแตะเดียว (กลมกลืนครบทั้ง 8 ธีมสี)',
      },
      {
        category: 'Chat + Search + Social Feed (Zero-API + AI)',
        text: 'แชท 1v1/กลุ่มดึงรายชื่อจาก Cast/Relations อัตโนมัติ (0 API) + ให้ AI ตอบแชทตามระดับความสัมพันธ์; เบราว์เซอร์ค้นข้อมูลใน World KB/ความจำทันที (0 API) หรือค้นเว็บในเรื่องด้วย AI แล้วบันทึกเข้า World KB; โซเชียลฟีดกดไลก์/คอมเมนต์/โพสต์พิกัดจริงและอัปเดตฟีดรอบเมืองด้วย AI',
      },
      {
        category: '3-Way Cross-Sync (Shop ↔ Bank ↔ World Bag & Calendar ↔ Timeline)',
        text: 'สั่งซื้อสินค้าในแอปช้อปปิ้งจะหักเงินธนาคาร + ออกสลิป + ส่งของเข้ากระเป๋า World Tactical Bag อัตโนมัติ, โอนเงินให้ตัวละครจะส่งสลิปเข้าห้องแชททันที และปฏิทินซิงก์ 2 ทางกับ Timeline v3 + Unified Story Clock',
      },
      {
        category: 'Smart Unread Injection',
        text: 'ฉีดเข้า Prompt เฉพาะแชทที่ยังไม่อ่าน นัดหมายที่ใกล้ถึง โพสต์/คำสั่งซื้อล่าสุด ภายในเพดาน Token ที่ตั้งได้ (ค่าเริ่มต้น 320t) พร้อมปุ่มล้างคิว Unread ให้เหลือ 0 tokens เมื่อรับรู้แล้ว',
      },
    ],
  },
  {
    version: '0.4.0',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 4.1',
    title: 'ผังแผนที่ภาพ World Blueprint (0 API) + ย่อขยายห้องย่อย และ Timeline v3 เต็มระบบ (Arc Rollup + Safe /hide)',
    summary:
      'ยกระดับแผนที่โลกให้ดูเห็นภาพแบบผังสถาปัตยกรรม SVG ฟรี 0 API พร้อมระบบย่อ/ขยายห้องย่อยลดความรก และเปิดใช้งาน Phase 4.1 Timeline v3 Full UI เต็มรูปแบบ ทั้งเส้นเวลาแนวตั้ง, สรุปบท Arc Rollup, ซ่อนแชทเก่าแบบปลอดภัย (Safe Rolling /hide ไม่เสียความทรงจำ + Undo) และจัดการหมุดความจำครบวงจร',
    highlights: [
      {
        category: 'Zero-API Visual World Blueprint Map',
        text: 'มุมมองใหม่ "แผนที่ภาพ (0 API)" วาดผังสถาปัตยกรรม SVG อัตโนมัติจากข้อมูล World Atlas แบบเรียลไทม์ (ฟรี 0 API Call): กรอบโซนหลัก, เส้นเชื่อม Bezier พร้อมไฮไลต์เส้นทางปัจจุบัน, ไอคอนห้องภาษาไทย/อังกฤษอัตโนมัติ, จุดเรืองแสงพิกัดปัจจุบัน, ปุ่มย่อ/ขยายบนโหนด, ซูม (−/100%/+/รีเซ็ต) และแถบ Node Inspector กดไปที่นี่ / + ห้องย่อย / ปักหมุด ได้ทันที',
      },
      {
        category: 'Collapsible Nested World Tree',
        text: 'เพิ่มปุ่มย่อ/ขยาย (▸/▾) พร้อมตัวเลขจำนวนห้องย่อยที่ซ่อนอยู่บนทุกโหนดที่มีลูก + ปุ่ม "ย่อทั้งหมด" / "ขยายทั้งหมด" เพื่อให้สถานที่ที่มีหลายชั้นและหลายห้องดูสะอาดตาและค้นหาง่าย',
      },
      {
        category: 'Timeline v3 Full UI + Arc Rollup',
        text: 'หน้าต่าง Timeline ใหม่ครบ 4 แท็บ (ไทม์ไลน์ / ความจำ / ซ่อน /hide / Recall): เส้นเวลาแนวตั้งพร้อม Story Clock Hero, รวมหลายเทิร์นเป็น 1 บท Story Arc ได้ทั้งแบบฟรีในเครื่อง (Local 0 API) และ AI แยกเลน (พร้อมปุ่มแตกบทกลับคืนและส่งบทหลักเข้า Prompt)',
      },
      {
        category: 'Safe Rolling /hide + Thai BM25 Archive',
        text: 'ระบบซ่อนข้อความแชทเก่าแบบปลอดภัย: บันทึกข้อความดิบลง IndexedDB Hidden Archive ก่อนซ่อน (is_system) ทำให้ประหยัด Context เยอะมากโดยที่ระบบค้นความจำภาษาไทย (BM25 0 API) ยังดึงรายละเอียดเก่ามาเตือน AI ได้ตลอด พร้อมปุ่ม Undo กู้คืนได้ในคลิกเดียว',
      },
    ],
  },
  {
    version: '0.3.6',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 3.6',
    title: 'แผนที่โลกส่งให้ AI เสมอ + ซ้อนลึกไม่จำกัดกันซ้ำ, Relations สไตล์ Visual Novel & สแกนโหมดตัวละครก่อนเริ่ม',
    summary:
      'ต่อยอด Phase 3.5 ตามฟีดแบ็กตรงจุด: แผนที่สถานที่ World Atlas ฉีดให้ AI จำผังบ้าน/ชั้น/ห้องย่อยได้เสมอพร้อมระบบกันชื่อซ้ำเข้มงวด, แปลงโฉมหน้า Relations เป็น Otome/Visual Novel Bond Folio ที่อบอุ่นและมีอารมณ์ร่วมมากขึ้น และคืนระบบเลือกโหมดโลก (1v1 / RPG / กำหนดเอง) + สแกนตัวละครก่อนเริ่มเก็บความสัมพันธ์ (แชร์ร่วมกับ Phone Phase 4)',
    highlights: [
      {
        category: 'Always-On Deep World Atlas & Anti-Duplicate',
        text: 'ส่งโครงสร้างผังสถานที่ให้ AI เสมอ (เปิดเป็นค่าเริ่มต้น เลือกความละเอียดได้ 3 ระดับ: แผนผังกระชับ / ละเอียดครบ / เฉพาะที่อยู่+ปักหมุด) รองรับชั้นย่อยไม่จำกัดความลึก (เช่น บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องครัว / ชั้น 2 › ห้องนอนใหญ่) พร้อมระบบกันชื่อซ้ำอัตโนมัติทั้งฝั่งพิมพ์เอง, AI เสนอจุดเชื่อม, AI สแกนฉาก, Piggyback และปุ่ม "ตรวจรวมที่ซ้ำ" 1 คลิก',
      },
      {
        category: 'Visual Novel / Otome Bond Folio UI',
        text: 'ยกเครื่องหน้า Relations ให้หลุดจากความรู้สึก "แผงควบคุม" เป็นสมุดสายใยสไตล์ Visual Novel: แถบ Avatar Ribbon, การ์ด Hero พร้อมตราหัวใจ SVG เติมระดับความผูกพัน, กล่องเสียงในใจแบบคำพูดกระซิบ, แถบ 3 มิเตอร์กะทัดรัด, การ์ดอารมณ์ Aura และกล่องของที่ระลึก Milestones (กลมกลืนครบทั้ง 8 ธีม)',
      },
      {
        category: 'Story Cast Mode & Pre-Scan Wizard',
        text: 'คืนค่าและยกระดับระบบเลือกโหมดตัวละครก่อนเริ่ม (1v1 ตัวละครหลัก — ดึงจากการ์ด 0 API / RPG หลายตัวละคร / กำหนดเอง) พร้อม AI Pre-Scanner ค้นหาตัวละครจากบริบทให้ติ๊กเลือก role และยืนยันก่อนเพิ่มเข้าสู่ Roster และแชร์โครงสร้าง castSetup ให้ระบบ Phone ใน Phase 4 อัตโนมัติ',
      },
      {
        category: 'Clean ST Separation',
        text: 'ยืนยันความสะอาดของตัว Extension ใน SillyTavern: ไม่มีข้อมูล Demo ใดๆ หลุดเข้าไปในโฟลเดอร์ extension (ข้อมูลจำลองอยู่ในหน้า Preview Workbench เท่านั้น ทุกแชทจริงใน ST เริ่มต้นสะอาด 100%)',
      },
    ],
  },
  {
    version: '0.3.5',
    date: '2026-12-26',
    dateThai: '26 ธ.ค. 2026',
    phase: 'Phase 3.5',
    title: 'ยกระดับสู่ Living Narrative OS: แผนที่ฉาก + กระเป๋าด่วน + Relations Mind & Premium UI',
    summary:
      'อัปเกรด Phase 3 ทั้งด้านระบบเกมเพลย์และงานคราฟต์ UI/UX ให้เล่นสนุกและโต้ตอบกับแชท SillyTavern ได้จริง (แผนที่ฉากแบบโซนหลัก›ห้องย่อยพร้อม Fast Travel ลงช่องพิมพ์, กระเป๋าสิ่งของกดใช้/ถือได้จริง, Relations ขั้นความสัมพันธ์+อารมณ์ซ้อนหลายชั้นนับถอยหลัง+หมุดเหตุการณ์สำคัญ และแถบ Cross-System Synergy บนหน้า Home)',
    highlights: [
      {
        category: 'World Atlas & Tactical Bag v3.5',
        text: 'แผนที่ฉากแบบลำดับชั้น (โซนหลัก › ห้องย่อย) พร้อมการ์ดพิกัดปัจจุบัน, Fast Travel 1 คลิก + แทรกคำบรรยายเดินทางเข้าช่องพิมพ์ ST อัตโนมัติ, AI เสนอจุดเชื่อมรอบตัว และกระเป๋าสิ่งของ/สถานะร่างกาย/เครื่องแต่งกายที่กด "- ×N +", "ถือ", "ลงช่องพิมพ์" และ "ใช้ 1 ชิ้น" ได้ทันที',
      },
      {
        category: 'Relations Mind v3.5',
        text: 'การ์ดขั้นความสัมพันธ์พร้อมแถบเปอร์เซ็นต์สู่ขั้นถัดไป + กรอบคำสั่งพฤติกรรม AI แบบชัดเจน, ระบบอารมณ์ซ้อนหลายชั้น (Active Moods Stack) ปรับความแรง -10/+10 และลดความแรงอัตโนมัติทุกเทิร์น + หมุดเหตุการณ์สำคัญ (Pinnable Milestones) ที่ส่งเข้า AI และรองรับ Piggyback',
      },
      {
        category: 'Narrative OS Visual Craft',
        text: 'ยกเครื่องดีไซน์ในสไตล์ SillyCore ด้วย Hero Anchor Card, ไอคอนกรอบโค้ง Squircle, แถบ Progress Gradient, แถบเชื่อมโยงข้ามระบบ (Cross-System Synergy) บนหน้า Home และปุ่มสัมผัสมือถือ 42px+ พร้อมซิงก์หน้า Preview 1:1',
      },
    ],
  },
  {
    version: '0.3.0',
    date: '2026-12-25',
    dateThai: '25 ธ.ค. 2026',
    phase: 'Phase 3',
    title: 'เปิดใช้งาน Stateful Core Systems ครบ 3 ระบบ (Relations v3, World State v3, Prose v2)',
    summary:
      'เปิดใช้งานจริงเต็มระบบทั้งความสัมพันธ์ 3 แกนพร้อม Delta Guard, ระบบโลกที่แยกฉากสดออกจากคลังความรู้ถาวร และตัวจับคำซ้ำภาษาไทยฟรีในเครื่องพร้อม Top-N Cap และ Paragraph Rewriter Diff View + ซิงก์เอกสารกลางระดับโปรเจคที่ชั้น Root',
    highlights: [
      {
        category: 'Relations v3 + Delta Guard',
        text: 'ครบ 3 แกน (-2000..2000), 8 Presets, Role ล็อคสายไม่จีบ, 4 สถานะพิเศษ Multi-Axis, ภาษารัก ×1.5/×1.2, Delta Guard คุมเพดานต่อเทิร์น, บันทึกเหตุผลใน Diary, ฉีด Behavioral Cues สั้นกระชับ และรองรับ Piggyback v3 / Separate Lane (scanDepth 3–20)',
      },
      {
        category: 'World State v3 (Live + KB)',
        text: 'แยกสถานะฉากปัจจุบัน (สถานที่/อากาศ/ชุด/สภาพร่างกาย) ออกจากคลังความรู้โลกถาวร (Persistent KB 6 หมวด พร้อมค้นภาษาไทยและสวิตช์เปิด-ปิดรายข้อ) ซิงก์ผ่าน Piggyback และ Separate Lane (scanDepth 5–30)',
      },
      {
        category: 'Prose v2 (Zero-Cost Thai Heat)',
        text: 'สแกนคำซ้ำและสำนวนจำเจภาษาไทยฟรีในเครื่องด้วย Intl.Segmenter (0 API), คุมจำนวนคำแบนที่ฉีดด้วย Anti-Pink-Elephant Top-N Cap, พักคำชั่วคราว Cooling Pool นับถอยหลังอัตโนมัติ, Export/Import JSON และเกลาสำนวนเฉพาะย่อหน้าแบบ Before/After Diff View',
      },
      {
        category: 'Root Living Docs',
        text: 'สร้างเอกสารกลาง /PROJECT_MASTER.md และ /CHANGELOG.md ที่ชั้น Root ของโปรเจค พร้อมตาราง Upgrades & Innovation Ledger ครบทั้ง 10 โมดูล',
      },
    ],
  },
  {
    version: '0.2.1',
    date: '2026-12-25',
    dateThai: '25 ธ.ค. 2026',
    phase: 'Phase 2.1',
    title: 'อัปเกรด Phase 2 ให้ครบเครื่องเหนือกว่าต้นฉบับ + เลือกจำนวนแชทที่สแกนแยกตามโหมดเลน',
    summary:
      'คืนความสามารถทั้งหมดจาก SillyCore ต้นฉบับที่เคยถูกตัดทอนใน v0.2.0 (Director 5 โหมด + ความยาว 5 ระดับ + 3 POV + บรรยาย Time Skip + ผลครั้งก่อน, Enhance Focus Targets + Preset JSON Upload + Auto-Clear, Reply Studio จำนวน/Token/สไตล์เอง, NPC Forge ฉากเปิดตัว) พร้อมระบบเลือกจำนวนแชทย้อนหลัง (scanDepth) สำหรับ Separate Lane',
    highlights: [
      {
        category: 'Director v2.1 Full Power',
        text: 'ครบ 5 โหมด (แบ่งตามเหตุการณ์ / ทั่วไป / สั่งเหตุการณ์ / ต่อยอดปมค้าง / ระบุเอง), สวิตช์บรรยาย Time Skip แบบนิยาย, เลือกอ่านแชทย้อนหลัง 5–100 ข้อความ, จำนวน 2–8 ตัวเลือก, ความยาว 5 ระดับ (สั้น–มหากาพย์/กำหนดเอง), Max Tokens Auto-Budget, 3 POV (user/char/พระเจ้า), เรียกดูผลครั้งก่อน และส่งเข้าช่องพิมพ์หรือฉีดคำสั่ง+อัปเดตปฏิทินได้ทั้งคู่',
      },
      {
        category: 'Lane-Aware Scan Depth',
        text: 'เพิ่มตัวเลือก "อ่านแชทย้อนหลัง" เฉพาะโมดูลที่ใช้ Separate Lane (Reply Studio 3–20, Director 5–100, NPC Forge 5–40) เพื่อประหยัด Token และไม่สแกนลึกเกินจำเป็น',
      },
      {
        category: 'Enhance v2.1 Complete',
        text: 'คืนค่า Multi-Select Focus Targets ครบ 6 ด้าน, Think Depth 4 ระดับ (ถึง Extreme ~800 คำ), สวิตช์ Auto-Clear หลัง 1 เทิร์น (ทำงานจริงใน ST Lifecycle) และอัปโหลด SillyTavern Preset (.json) เปิด-ปิดรายโมดูลได้ ควบคู่ Scene Presets และ CoT Safety Guard',
      },
      {
        category: 'Reply Studio & NPC Forge v2.1',
        text: 'Reply Studio เลือกจำนวน 1–6 ตัวเลือก + Token (~50/~150/~300/~400+) + สไตล์คั่นจุลภาคได้โดยยังล็อค Persona และส่งข้อความล่าสุดเต็ม 100%; NPC Forge เลือก 1–5 ตัว + วิธีโผล่มาในฉาก (AI/ระบุเอง) + ปุ่มส่งฉากเปิดตัวเข้าแชททันที',
      },
    ],
  },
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
    version: 'v0.3.6',
    title: 'Phase 3, 3.5 & 3.6: Living Narrative OS (Deep World Atlas, Otome Bond Folio, Cast Scanner, Prose v2)',
    status: 'done',
    updatedAt: '2026-12-26',
    tasks: [
      { id: 'p3-relations', label: 'Relations v3.6: Otome/VN Bond Folio + 3 แกน + Delta Guard + Active Moods + Milestones + Story Cast Mode (1v1/RPG/กำหนดเอง) & Pre-Scanner', done: true },
      { id: 'p3-world', label: 'World Atlas & Bag v3.6: Always-On Location Atlas 3 โหมด + ผังซ้อนลึกไม่จำกัด + Anti-Duplicate Engine + Fast Travel + Tactical Bag + KB', done: true },
      { id: 'p3-prose', label: 'Prose v2: Local Thai Heat Detector ฟรี + Freshness Hero + Top-N Cap + Cooling Pool + Rewriter Diff View', done: true },
      { id: 'p3-ui-synergy', label: 'Narrative OS UI Craft: Hero Cards, VN Bond Folio, 42px+ Mobile Touch, Clean ST Separation & Home Synergy Bar', done: true },
    ],
  },
  {
    id: 'phase-4',
    version: 'v0.4.0 → v1.0.0',
    title: 'Phase 4: World Blueprint Map, Timeline v3 Full UI, Phone Character-Spy OS & v1.0.0 Final Release',
    status: 'done',
    updatedAt: '2026-12-26',
    tasks: [
      { id: 'p4-world-map', label: 'World Atlas v3.7: ผังแผนที่ภาพ SVG (0 API) + ย่อขยายห้องย่อย (Collapsible Tree + Collapse/Expand All)', done: true },
      { id: 'p4-timeline', label: 'Timeline v3 Full UI: Vertical Timeline Spine + Local/AI Arc Rollup + Safe Rolling /hide (Archive + Undo) + Anchor Manager', done: true },
      { id: 'p4-phone', label: 'Phone v2.2 (Character-Spy OS 7 แอป + Canon Guard + 32K Token Controls): แชท/ธนาคาร/เสิร์ช/ฟีด/ปฏิทิน/บันทึก/ช้อปปิ้ง', done: true },
      { id: 'p4-release', label: 'Phase 4.3 Final Release (v1.0.0): 32K Token Ceilings, Full Lorebook Matrix (7 อ่าน/4 ส่งออก), Toggle Quick Select & Release QA Self-Check', done: true },
    ],
  },
  {
    id: 'phase-5',
    version: 'v1.1.0 → v1.4.0',
    title: 'Phase 5: Canon Intelligence, Director v3, Tactile SFX, Living Graphs, Dual Lanes & Feedback Overhaul',
    status: 'done',
    updatedAt: '2026-12-26',
    tasks: [
      { id: 'p5-lb-filter', label: 'Phase 5.1: Multi-Lorebook Selective Filter & Priority Tiers (★ หลัก คุ้มครองไม่ให้โดนตัด Token)', done: true },
      { id: 'p5-lb-diff', label: 'Phase 5.1: Lorebook Export Diff Preview (เทียบ NEW / UPDATE / SAME ก่อนบันทึกจริง)', done: true },
      { id: 'p5-lb-extract', label: 'Phase 5.1: 1-Click Lorebook → Cast & World Atlas Extractor (0 API + AI Separate Lane)', done: true },
      { id: 'p5-director-v3', label: 'Phase 5.1: Director v3 — Story Pacing / Tension Meter 5 ระดับ + Targeted Hook Picker จาก Timeline', done: true },
      { id: 'p5-sfx', label: 'Phase 5.1: Optional Tactile SFX (Web Audio API · ปิดเป็นค่าเริ่มต้น + ปรับความดัง + ทดสอบเสียง)', done: true },
      { id: 'p5-rel-web', label: 'Phase 5.2 (v1.2.0): Relations v4 — Visual Relationship Web (ผังสายใย SVG ฟรี 0 API + ความสัมพันธ์ NPC↔NPC)', done: true },
      { id: 'p5-world-tokens', label: 'Phase 5.2 (v1.2.0): World Atlas v4 — Live NPC Tokens on Blueprint Map + AI Auto-Placement (Piggyback & Separate Lane)', done: true },
      { id: 'p5-rel-web-ux', label: 'Phase 5.2.1 (v1.2.1): Relationship Web สีตรงประเภท 100%, Interactive 7-Type Legend, แก้เส้น/ป้ายชนกัน, ลากวงกลม+รีเซ็ตผัง & ปุ่ม AI บน Toolbar + แก้ Phone Registry', done: true },
      { id: 'p5-lanes-autoscan', label: 'Phase 5.3 (v1.3.0): แยก Scanner Lane vs Studio Lane (เลือก Connection Profile / API Backend ได้อิสระ) + Unified Auto-Scan Scheduler ทุก N ข้อความ', done: true },
      { id: 'p5-feedback-v14', label: 'Phase 5.4 (v1.4.0): แก้แล็ก Termux/Android, สีสายใยตรงสถานะจริง (romance 0 = 0%), ความรู้สึกสองฝั่ง A→B/B→A + AI Scan Scope, Sync Models/Ping API & Live Prompt Inspector', done: true },
    ],
  },
  {
    id: 'phase-5-5',
    version: 'v1.5.0',
    title: 'Phase 5.5 (เสร็จแล้ว — v1.5.0): ปิดช่องว่างครบ 6 จุดจากแผนที่เคยคุย/อนุมัติ',
    status: 'done',
    updatedAt: '2026-12-27',
    tasks: [
      { id: 'p55-prose-autoscan', label: 'Prose Auto-Scan (0 API): เชื่อมเข้า Unified Auto-Scan Scheduler + autoApply เข้า Cooling Pool + Inline Strip', done: true },
      { id: 'p55-dropped', label: 'World Atlas v4 Complete: Room Dropped Items (SVG Badge + Room Inspector + Prompt) + บังคับ 1-NPC-1-ห้อง + Multi-Room Scan', done: true },
      { id: 'p55-pin', label: 'Pin/Lock & Two-Sided Piggyback: ปักหมุดล็อคเส้นสัมพันธ์ + แม่กุญแจล็อคตำแหน่ง NPC + Piggyback feelingAB/feelingBA', done: true },
      { id: 'p55-lane-override', label: 'Dual Lanes: Dropdown Override เลือกเลนรายโมดูล (ตามค่าเริ่มต้น / Scanner / Studio / Native ST) ครบทุกจุดเรียก AI', done: true },
      { id: 'p55-wb-strip', label: 'Workbench 1:1 Parity & Registry Sync: ซิงก์ Inline Auto-Scan Strip ครบทุกหน้า + อัปเดต modulesRegistry.js', done: true },
    ],
  },
  {
    id: 'phase-5-5-1',
    version: 'v1.5.1',
    title: 'Phase 5.5.1 (เสร็จแล้ว — v1.5.1): แก้ทิศลูกศรใยสัมพันธ์ (NPC → {{user}}) + ดึงชื่อ Persona จริงจาก ST',
    status: 'done',
    updatedAt: '2026-12-27',
    tasks: [
      { id: 'p551-arrow', label: 'กลับทิศเส้นและหัวลูกศร NPC → {{user}} + ตัดปลายเส้นแตะขอบวงกลม (userSpaceOnUse) ทั้ง Extension & Workbench', done: true },
      { id: 'p551-user-name', label: 'ดึงชื่อ Persona จริง ({{user}} / ctx.name1) มาแสดงแทนคำว่า "ผู้เล่น" อัตโนมัติใน SillyTavern', done: true },
    ],
  },
  {
    id: 'phase-6',
    version: 'Proposal',
    title: 'Phase 6 (รออนุมัติขอบเขต): Cross-Module Synergy & Backlog (ดูตัวเลือกครบใน ROADMAP.md)',
    status: 'planned',
    updatedAt: '2026-12-27',
    tasks: [
      { id: 'p6-jump', label: 'Cross-Module Jump Actions (Web → Atlas → Phone)', done: false },
      { id: 'p6-spotlight-persist', label: 'Visual Spotlight Filter & จำมุมมอง/ตัวกรองผังใยสัมพันธ์ต่อแชท', done: false },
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
