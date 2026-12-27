# SillyCore — Living Roadmap & Decision Memory (Single Source of Truth)

> **เอกสารความจำถาวรเรื่องแผนงานและการตัดสินใจ (Permanent Roadmap & Decision Ledger)**
> - **หน้าที่ของไฟล์นี้:** จดจำอย่างแม่นยำว่าอะไร **อนุมัติแล้ว & ทำเสร็จแล้ว**, อะไร **อนุมัติแล้วแต่ยังมีส่วนย่อยตกหล่น**, และอะไรเป็น **ไอเดียที่เสนอไว้แต่ยังไม่ได้ตกลงเลือก (Backlog / รอตัดสินใจ)** เพื่อไม่ให้หลงเฟส ทำซ้ำ หรือลืมข้อตกลงเดิม
> - **กฎเหล็ก:** ทุกครั้งที่ผู้ใช้ตัดสินใจ `เอา / ไม่เอา / เลื่อน / เปลี่ยนเฟส` หรือปิดเฟสใหม่ ต้องอัปเดตไฟล์นี้ **คู่กับ** `/PROJECT_MASTER.md`, `/CHANGELOG.md`, `/manifest.json`, `/sillycore-extension/src/core/changelog.js` และคัดลอกซิงก์เข้า `/sillycore-extension/` เสมอ
> - **อัปเดตล่าสุด:** `2026-12-27` (ตรงกับโค้ดเวอร์ชัน **`v1.5.1` — Phase 5.5.1 Complete**)

---

## 1. สถานะปัจจุบัน & กฎกันสับสน

| รายการ | สถานะ |
| --- | --- |
| **เวอร์ชันโค้ดปัจจุบัน** | `v1.5.1` (Phase 5.5.1 Complete) |
| **เฟสที่เสร็จครบแล้ว** | Phase 1 → 2 / 2.1 → 3 / 3.5 / 3.6 → 4 / 4.2 / 4.3 (`v1.0.0`) → 5.1 (`v1.1.0`) → 5.2 (`v1.2.0`) → 5.2.1 (`v1.2.1`) → 5.3 (`v1.3.0`) → 5.4 (`v1.4.0`) → 5.5 (`v1.5.0`) → **5.5.1 (`v1.5.1`)** |
| **จุดที่ต้องระวัง** | **ห้าม**นำไอเดียในหมวด "ยังไม่ยืนยัน / Backlog" ไปอ้างว่าเป็นเฟสที่ตกลงแล้ว จนกว่าผู้ใช้จะกดเลือกอนุมัติชัดเจน |

---

## 2. รายการที่ **อนุมัติ & ทำเสร็จแล้ว** (Verified Done)

- [x] **Phase 4.3 (`v1.0.0`)** — ขยายเพดาน Token สูงสุด 32K, แก้ Phone Canon Guard (32% Desc / 28% Lorebook / 15% Cast+World / 25% Chat), เชื่อม Native ST Lorebook 7 ขาอ่าน / 4 ขาส่งออก, เปิด/ปิด Quick Select 4 จุด, `runReleaseHealthCheck` QA 7/7
- [x] **Phase 5.1 (`v1.1.0`)** — *"เอา: สาย Lorebook & Canon Intelligence ทุกข้อ, Director v3, Optional Tactile SFX"*
  - Multi-Lorebook Selective Filter & Priority Tiers (`★ หลัก` / `☆ ปกติ`)
  - Lorebook Export Diff Preview (`NEW` / `UPDATE` / `SAME`)
  - 1-Click Lorebook → Cast & World Atlas Extractor (0 API + AI Separate Lane)
  - Director v3 — Story Pacing / Tension Meter 5 ระดับ + Targeted Hook Picker
  - Optional Tactile SFX (Web Audio API 5 เสียง · ปิดเป็นค่าเริ่มต้น)
- [x] **Phase 5.2 (`v1.2.0`)** — *"เอา: Relations v4 Relationship Web, World Atlas v4 Live NPC Tokens + AI Auto-Placement"*
  - Relations v4 — ผังสายใยความสัมพันธ์ SVG (0 API) + `NPC ↔ NPC` + Piggyback `npcLinks` + AI Analyzer
  - World Atlas v4 — Live NPC Coin Tokens บนผัง Blueprint SVG (กฎ 1-NPC-1-ห้อง + Overflow `+N` + Unplaced Cast Strip + Piggyback/Local/AI Auto-Placement)
- [x] **Phase 5.2.1 (`v1.2.1`)** — *"ทำชุด A + เก็บตก"*
  - สีเส้น 1 ประเภท = 1 สีจริง, Interactive 7-Type Legend, Anti-Collision Routing
  - ลากจัดตำแหน่งวงกลม NPC ได้ (`chatState.relations.webPositions`) + ปุ่ม `รีเซ็ตผัง` + ย้ายปุ่ม `AI สแกนใย` ขึ้น Toolbar
  - แก้ `phone.phaseReady = true` ใน `modulesRegistry.js`
- [x] **Phase 5.3 (`v1.3.0`)** — *"ทำ 5.3 เลย"*
  - Dual SillyCore Lanes (`Scanner Lane` vs `Studio Lane` — เลือก Connection Profile / Custom API / Native ST ได้อิสระ)
  - Unified Auto-Scan Scheduler (Opt-in, Sequential, ทุก N ข้อความ, `autoScanCursor` แยกต่อแชท) + Inline Auto-Scan Strip ใน Extension
- [x] **Phase 5.4 (`v1.4.0`)** — *ฟีดแบ็ก 7 ข้อจากการใช้งานจริง*
  - แก้แล็ก/OOM Termux (ตัด `backdrop-filter: blur`, `feGaussianBlur`, infinite CSS animations, เพิ่ม `contain` และ debounce ค้นหา)
  - สีการ์ด Bond Hero ตรงสถานะจริง (`romance: 0` = `0%`, ไม่เหมาสีชมพู)
  - ความรู้สึกสองฝั่ง `NPC ↔ NPC` (`feelingAB` / `feelingBA` ลูกศรโค้งคู่พร้อมหัวลูกศร)
  - ขอบเขต AI สแกนใยสัมพันธ์ (`recent` / `first` / `range` / `all`) ในหน้าใยสัมพันธ์โดยตรง
  - คำอธิบายเต็มไม่ตัด ellipsis ทั้งการ์ดรายละเอียดและรายการด้านล่าง
  - API จริงครบ: `ทดสอบโปรไฟล์`, show/hide API Key, `Sync Models` (`GET /models`), `ทดสอบการเชื่อมต่อ` พร้อม latency ms, `ทดสอบ Native ST`
  - Live Prompt Inspector: ดูข้อความรวมก่อนส่ง + `ปิดรอบนี้` / `เปิดคืน` / `ลบ` รายบล็อก
- [x] **Phase 5.5 (`v1.5.0`)** — *"ทำ Phase 5.5 เลย คราวนี้เก็บงานให้ครบจริง ไร้ช่องโหว่"*
  - **Prose Auto-Scan (0 API) ใน Unified Auto-Scan Scheduler:** เชื่อม `prose` เข้า `autoScanScheduler.js` (ป้าย `0 API`), เพิ่ม `applyProseAutoHeatToCoolingPool`, บันทึก `chatState.prose.hotPhrases`, สวิตช์ `autoApplyEnabled` + Inline Auto-Scan Strip ใน Prose Guard และแก้ status label ของงาน `world`
  - **World Atlas v4 Complete — Room Dropped Items + Strict 1-NPC-1-Room + Multi-Room Scan:** เพิ่ม `locationId` บน inventory, ป้ายไอคอนกล่องพร้อมตัวเลขบน Blueprint SVG, แผง `สิ่งของที่วางทิ้งไว้ในห้องนี้` (เก็บเข้ากระเป๋า / วางจากกระเป๋า / วางของใหม่) ใน Room Inspector, ฉีดของในห้องเข้า Prompt, บังคับ 1-NPC-1-ห้องใน `upsertWorldLocation`, และให้ `scanWorldSeparateLane` จัดวาง `npcPlacements` + `droppedItems` ครบทั้งแผนที่
  - **Pin / Lock Protection & Two-Sided Piggyback `npcLinks`:** เพิ่มปักหมุดล็อคเส้นความสัมพันธ์ (`pinned` + `toggleNpcLinkPin` + `respectPin: true`) และแม่กุญแจล็อคตำแหน่ง NPC (`lockedNpcPositions` + `toggleNpcPlacementLock`), ป้องกัน Auto-Scan / Auto-Place / Piggyback เขียนทับ และอัปเกรด `piggyback.js` + `modulesRegistry.js` รองรับ `feelingAB` / `feelingBA` + `world.droppedItems`
  - **Per-Module Lane Override (`settings.api.laneOverrides`):** เพิ่ม `LANE_OVERRIDE_MODULES` + `resolveLaneConfig(apiConfig, lane, moduleId)`, Tag `moduleId` ครบทุก call site AI, และเพิ่มเมนูพับเก็บเลือกเลนรายโมดูลในการ์ด Dual SillyCore Lanes
  - **Workbench 1:1 Parity & Registry Metadata Sync:** ซิงก์ Inline Auto-Scan Strip ครบทั้ง Relations, Relationship Web, World Atlas, Prose และ Timeline ใน React Preview Workbench และอัปเดต `phase` metadata ใน `modulesRegistry.js` ให้ตรงโค้ดจริงทั้งหมด
- [x] **Phase 5.5.1 (`v1.5.1`)** — *แก้ทิศลูกศรผังใยสัมพันธ์ (NPC → `{{user}}`) + ดึงชื่อ Persona จริงใน SillyTavern*
  - กลับทิศทางเส้นและหัวลูกศรจาก `ผู้เล่น → NPC` ให้เป็น **`NPC → {{user}}`** พร้อมตัดปลายเส้นโค้ง (`trimQuadEndToRim`) และใช้หัวลูกศร `userSpaceOnUse` แตะขอบวงกลมพอดีทั้งใน Extension และ Preview Workbench
  - เพิ่ม `resolveActivePlayerLabel()` ดึงชื่อ `{{user}}` จริงจาก `SillyTavern.getContext().name1` (รองรับ fallback `substituteParams('{{user}}')`) มาแสดงบนวงกลมศูนย์กลางและการ์ดรายละเอียดโดยอัตโนมัติ

---

## 3. รายการตรวจสอบฝั่งเครื่องจริง (Manual Device Verification — นอก Sandbox)

ไม่มีช่องว่างด้านโค้ดค้างจาก Phase 1–5.5 แล้ว เหลือเฉพาะรายการทดสอบบนอุปกรณ์จริงของผู้ใช้:
- [ ] **Live SillyTavern & Termux Verification Pass** — ทดสอบจริงใน ST Desktop + Android/Termux (`world-info.js`, `Sync Models`/Ping กับ API จริง, นำเข้าเซฟ Tavern Helper เก่า, เช็กความลื่นบนมือถือหลัง `v1.4.0`–`v1.5.0`)

---

## 4. ไอเดีย **ยังไม่ยืนยัน (Backlog — รอผู้ใช้เลือกว่าจะเอาเข้าเฟสไหน)**

> ผู้ใช้ **ยังไม่ได้อนุมัติ** รายการในหมวดนี้ทั้งหมด — เก็บไว้กันลืมเท่านั้น ห้ามลงมือทำจนกว่าจะถูกสั่งเลือกเข้าเฟส

### 4.1 จากรอบระดมไอเดียก่อน Phase 5 (ที่ไม่ได้ติ๊กเลือกตอนพิมพ์ `"เอา:"`)
- [ ] **Phone OS v2.5 — Per-Character Wallpaper / Aura & Lockscreen Puzzle 4 หลัก** *(ปัจจุบันมีระบบ `unlockMode`/`isUnlocked` พื้นฐานแล้ว แต่ยังไม่มี Wallpaper รายคน และ Puzzle รหัส 4 หลักจากคำใบ้ในเรื่อง)*
- [ ] **Phone OS v2.5 — Diegetic Phone Ping Banner** (แบนเนอร์เด้ง 2 วินาทีเมื่อมีแชท/โพสต์/พัสดุอัปเดต)
- [ ] **Playstyle Profile Switcher (1-Click)** — สลับชุดตั้งค่า Lite / Romance / Full RPG + เซฟโปรไฟล์เอง
- [ ] **Quest & Mystery Clue Board** — กระดานภารกิจหลัก/รองและเบาะแสผูกกับ World Atlas + Director
- [ ] **Wardrobe & Outfit Presets** — ตู้เสื้อผ้าเซฟชุด `{{char}}`/`{{user}}` กดเปลี่ยน 1 คลิก
- [ ] **Story Recap & Novel Exporter** — การ์ด `Previously On...` + ส่งออก HTML/Markdown
- [ ] **Customizable Quick Select Bar** — ติ๊กเลือกเองว่าจะโชว์ปุ่มไหนบ้างบนแถบเหนือช่องพิมพ์แชท
- [ ] **Global Omni-Search (0 API)** — ช่องค้นหาเดียวบนหน้า Home ค้นข้าม Timeline / World / Phone / Relations / Lorebook
- [ ] **In-Chat Quick Highlight Menu** — ปุ่มลัดบนข้อความแชท ST เกลาสำนวน (Prose) หรือปักหมุด Timeline ทันที

### 4.2 จากข้อเสนอท้ายเทิร์นก่อนๆ (Recommended Next Steps ที่เคยเสนอไว้)
- [ ] **Cross-Module Jump Actions (`Web → Atlas → Phone`)** *(เคยลงหัวข้อ Proposal ใน `PROJECT_MASTER.md` แล้ว)*
- [ ] **Visual Spotlight Filter & Filter Persistence บนผังใยสัมพันธ์** — จำมุมมอง (`status`/`feelings`) และตัวกรองต่อแชท *(พื้นฐาน Spotlight มีแล้วตั้งแต่ `v1.2.0` เหลือส่วนจำค่าและตัวกรองขั้นสูง)*
- [ ] **Dynamic Event Triggers (Cross-System)** — เมื่อ NPC ที่มีเส้น `secret`/`rival` อยู่ห้องเดียวกันบน Blueprint ให้แจ้งเตือน/เสนอ Hook เข้า Director
- [ ] **Interactive Pan & Drag NPC Token on Blueprint Map** — ลากเหรียญตัวละครข้ามห้องบนแผนที่ World Atlas โดยตรง
- [ ] **Portrait Avatar Images in Relationship Web Nodes** — ดึงรูปโปรไฟล์จริงจาก ST มาแสดงแทนตัวอักษรย่อ
- [ ] **Exportable Visual Story Recap Card (SVG/PNG)** — การ์ดภาพสรุปสายใย/เรื่องราว
- [ ] **Timeline Auto-Arc Rollup Suggestion** — เตือน/เสนอปุ่มย่อ Story Arc เมื่อเหตุการณ์สะสมครบจำนวน
- [ ] **Session Token / Scan Usage Mini-Meter** — ตัวนับรอบสแกนที่ยิงจริงในเซสชัน
- [ ] **Prompt Inspector Diff & Token Warning Bar** — แถบเตือนสีเมื่อ Prompt รวมใกล้เต็มงบ + ไฮไลต์บล็อกกิน Token สูงสุด

---

## 5. แผนเฟสถัดไปที่เสนอ (รออนุมัติขอบเขตจากผู้ใช้)

1. **Phase 6 — Cross-Module Synergy & UX (Proposal ตาม `PROJECT_MASTER.md`)**
   - Cross-Module Jump Actions (`Web → Atlas → Phone`)
   - Visual Spotlight Filter & จำค่ามุมมอง/ตัวกรองผังใยสัมพันธ์ต่อแชท
   - *(เลือกเพิ่มได้จากหมวด 4 เช่น Playstyle Profiles / Dynamic Event Triggers / Phone v2.5 / Wardrobe Presets / Global Omni-Search)*

---

## 6. ประวัติการตรวจเอกสารไม่ตรงกัน (Doc Sync Audit Log)

- `2026-12-27 (v1.5.0)`: ปิด **Phase 5.5 (`v1.5.0`)** ครบทุกช่องว่างด้านโค้ด (Prose 0-API Auto-Scan, World Atlas Room Dropped Items + Strict 1-NPC-1-Room + Multi-Room Scan, Pin/Lock Protection + Two-Sided Piggyback, Per-Module Lane Override, Workbench 1:1 Inline Strips, `modulesRegistry.js` metadata sync) และซิงก์ `/ROADMAP.md`, `/PROJECT_MASTER.md`, `/CHANGELOG.md`, `/manifest.json`, `/sillycore-extension/src/core/changelog.js` พร้อม Mirror ใน `/sillycore-extension/` ตรงกัน 100%
- `2026-12-27`: สร้าง `/ROADMAP.md` และ `/sillycore-extension/ROADMAP.md` เป็นความจำกลางถาวร พร้อมแก้จุดที่เคยไม่ตรงกัน:
  - เพิ่ม **`Phase 5.4 (v1.4.0)`** เข้า `ROADMAP_PHASES` ใน `sillycore-extension/src/core/changelog.js` (เดิมตกหล่นอยู่ที่ `v1.3.0`)
  - แก้ File Map ใน `PROJECT_MASTER.md` จาก `manifest.json (v1.3.0)` → `(v1.4.0)` และ `relations (v4.1)` → `(v4.2)` รวมถึง `apiEngine`/`injector` → `v1.4`
  - เพิ่ม `/ROADMAP.md` เข้า AI Continuity Protocol ใน `PROJECT_MASTER.md`
