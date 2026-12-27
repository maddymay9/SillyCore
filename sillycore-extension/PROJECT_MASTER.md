# SillyCore — Project Master Living Document (Root Source of Truth)

> **เอกสารกลางหลักประจำโปรเจค (Root Living Document)**
> เอกสารนี้วางอยู่ที่ชั้นนอกสุดของโปรเจค (`/PROJECT_MASTER.md`) เพื่อให้ทั้งผู้พัฒนาและ AI ในแชทใหม่สามารถเปิดอ่านแล้วเข้าใจภาพรวม สถาปัตยกรรม ไอเดียต่อยอดทั้งหมด และสถานะงานปัจจุบันได้ทันทีโดยไม่ตกหล่น
> *(ซิงก์อัตโนมัติคู่กับ `/CHANGELOG.md`, `/manifest.json`, `/sillycore-extension/PROJECT_MASTER.md` และ `/sillycore-extension/src/core/changelog.js` ทุกครั้งที่อัปเดต)*

---

## 1. ข้อมูลเวอร์ชันและสถานะปัจจุบัน (Version & Status)

| รายการ | ค่าปัจจุบัน |
| --- | --- |
| **ชื่อโปรเจค** | **SillyCore** (Native SillyTavern Third-Party Extension + 1:1 Preview Workbench) |
| **เวอร์ชันปัจจุบัน** | `v1.5.1` (Phase 5.5.1 Complete) |
| **อัปเดตล่าสุด** | `2026-12-27` (27 ธันวาคม 2026) |
| **เฟสปัจจุบัน** | **Phase 5.5.1 Complete (`v1.5.1`) — Relationship Web Arrow Direction (NPC → `{{user}}`) & Live ST Persona Name** |
| **เฟสถัดไป (Next)** | **ดูรายละเอียดยืนยันแล้ว vs รอตัดสินใจได้ที่ `/ROADMAP.md` (Phase 6 Proposal: Cross-Module Jump Actions `Web → Atlas → Phone`, Visual Spotlight Filter Persistence + Backlog ที่รอผู้ใช้เลือก)** |
| **GitHub Repository** | `https://github.com/maddymay9/SillyCore` |
| **เทคโนโลยี Extension** | Pure Vanilla JavaScript (ES Modules, Zero Build Step, **Zero Demo Data**) + Native SillyTavern Context & `world-info.js` |
| **Preview Workbench** | React + Vite + Tailwind CSS (`src/App.tsx`) จำลองหน้าต่าง Frosted-Glass App Launcher + Interactive Narrative OS เหมือนใน ST 100% |

---

## 2. เป้าหมายและหลักสถาปัตยกรรม (Core Principles)

1. **Zero-Regression Mandate (ห้ามถดถอยจากต้นฉบับ):** ทุกโมดูลต้องรักษาความสามารถทั้งหมดจากสคริปต์เดิม (`SillyCore (CSS PLUS) 14 + Prose update v8`) ครบถ้วน **และ** ต่อยอดให้เหนือกว่าเดิม
2. **Zero-Overhead Master Switches:** เปิด/ปิดโมดูลได้จริงทั้ง 10 โมดูล — เมื่อปิด = 0 tokens, 0 background calls, 0 listeners
3. **Dual-Lane Cost Architecture + Single-Pass Piggyback:**
   - **Piggyback Mode (`<sillycore_sync>`):** รวมการอัปเดต Timeline / World / Relations ในคำตอบโมเดลหลักรอบเดียว (ไม่ยิง API ซ้ำ) แล้วตัดแท็กออกอัตโนมัติ + เก็บ Swipe-Aware Snapshot
   - **Separate Cheap Lane:** แยกเลนไปใช้ ST Connection Profile โมเดลประหยัด หรือ Custom API พร้อม **Lane-Aware Scan Depth** (เลือกจำนวนข้อความล่าสุดที่อ่านได้แยกตามโมดูล)
4. **Zero-Cost Local Thai Intelligence:** ใช้ `Intl.Segmenter('th')` + BM25 ในเครื่อง (ฟรี 0 API) ทั้งใน **Timeline Memory Recall** และ **Prose Thai Heat Detector**
5. **Performance-First Storage:** รองรับ 3 โหมด (`indexeddb` ค่าเริ่มต้นลื่นที่สุด, `hybrid`, `st_file`) + Branch Chat Memory Clone + Legacy Tavern Helper Importer (ล้าง API Key อัตโนมัติ)
6. **Frosted-Glass App-Launcher UX (Desktop + Android Mobile):** หน้า Home เป็นตารางไอคอนแอปแบบมือถือพร้อมป้าย `ON/OFF`, 8 Signature Themes, แท็บย่อยแบบ Segmented Sub-Tabs (ไม่ต้องเลื่อนยาว) และ Quick-Bar Mini HUD เหนือช่องพิมพ์แชท ST

---

## 3. บัญชีต่อยอดเหนือต้นฉบับครบทั้ง 10 โมดูล (Upgrades & Innovation Ledger)

| โมดูล | ความสามารถต้นฉบับที่รักษาไว้ 100% | นวัตกรรมที่ต่อยอดเพิ่ม (v2 / v3 Upgrades) | สถานะ |
| --- | --- | --- | --- |
| **1. Control Center** | 8 ธีมสี, API settings, Backup/Import | Master Switches 10 โมดูล, **Dual SillyCore Lanes (`Scanner Lane` + `Studio Lane` + Per-Module Lane Override + Sync Models / ทดสอบโปรไฟล์ / ทดสอบเชื่อมต่อพร้อม latency ms)**, **Unified Auto-Scan Scheduler 5 งานรวม Prose 0 API (Opt-in, Sequential)**, **Interactive Live Prompt Inspector (ดู Prompt รวม + ปิดรอบนี้/เปิดคืน/ลบรายบล็อก)**, **Global 32K Token Ceiling (32,768t)**, **Lorebook & Canon Intelligence**, **Optional Tactile SFX**, สวิตช์ Quick Select 4 จุด, Storage 3 โหมด, Termux Performance Polish, QA Self-Check | `[x]` Ready (v1.5.0) |
| **2. Reply Studio (Wheel v2)** | จำนวน 1–6 ตัวเลือก, Token presets (`~50/~150/~300/~400+`), สไตล์คั่นจุลภาค, มุมมอง 1st/3rd, ใส่ช่องพิมพ์/ส่งทันที | **4-Zone Persona-Lock**, ส่งข้อความ AI ล่าสุด **เต็ม 100%**, **เชื่อมอ่าน Active ST Lorebook (รองรับ Selective & Priority)**, เพดาน Output สูงสุด `16,384t`, ดึงตัวอย่างสำนวนผู้เล่น 3–5 เทิร์น, Lane-Aware `scanDepth` (`3–20`) | `[x]` Ready (v1.1.0) |
| **3. Director v3** | 5 โหมด (`event`/`general`/`inject`/`plot_push`/`custom`), สวิตช์บรรยาย Time Skip, 2–8 ตัวเลือก, ความยาว 5 ระดับ+กำหนดเอง, Max Tokens Auto-Budget, 3 POV (`user`/`char`/`god`), ดูผลครั้งก่อน | **Story Pacing / Tension Meter 5 ระดับ** (`calm/rising/tense/climax/cooldown` + ปุ่มแนะนำจังหวะอัตโนมัติ), **Targeted Hook Picker** (ติ๊กเลือกปมค้าง/คำสัญญาจาก Timeline เฉพาะจุด), เชื่อมอ่าน Active ST Lorebook + Live Scene, เพดาน Output **`32,768t`**, Time Skip Auto-Hook, Beat Queue, `scanDepth` (`5–100`) | `[x]` Ready (v1.1.0) |
| **4. Enhance v2.1** | Multi-Select Focus Targets 6 ด้าน, Think Depth 4 ระดับ (ถึง Extreme ~800w), สวิตช์ Auto-Clear หลัง 1 เทิร์น, อัปโหลด ST Preset `.json` เปิด/ปิดรายโมดูล | **1-Click Scene Mode Presets** (Slow Burn / High Drama / Mystery / Action / Slice of Life) + **CoT `<think>` Safety Guard** ป้องกันแท็กหลุดบนโมเดลทั่วไป | `[x]` Ready (v1.0.0) |
| **5. NPC Forge v2.1** | สร้าง 1–5 ตัว, ใช้บริบท CharDesc/Scenario/Lorebook, วิธีโผล่ในฉาก (`ai`/`custom`) + ส่งฉากเปิดตัวเข้าช่องพิมพ์ | **อ่าน Active ST Lorebook + กันชื่อซ้ำจาก Lorebook & Roster**, **Quick-Promote** ตัวประกอบจาก Timeline, **1-Click Ecosystem Publish (ส่งออก ST Lorebook + Relations + World KB + Timeline)**, เพดาน Output `16,384t`, `scanDepth` (`5–40`) | `[x]` Ready (v1.0.0) |
| **6. Relations v4.3.1** | โหมดโลกก่อนเริ่ม (`1v1` / `RPG` / `กำหนดเอง`) + สแกนตัวละครก่อนเริ่ม, Roster หลายตัว, 3 แกน (`-2000..2000`), 8 Presets, Role Lock, 4 สถานะพิเศษ Multi-Axis, อารมณ์, ภาษารัก (`×1.5/×1.2`), Diary | **Semantic Bond Hero Colors** (`romance: 0` = `0%`), **Two-Sided NPC↔NPC Relationship Web (SVG 0 API, ไร้ `feGaussianBlur`)** ทิศลูกศร **`NPC → {{user}}`** ดึงชื่อ Persona จริงจาก ST (`ctx.name1`) + สลับดู `สถานะ (A↔B)` / `ความรู้สึกสองฝั่ง (A→B)` ลูกศรโค้งคู่แตะขอบวงกลม, **Pin/Lock ปักหมุดกัน Auto-Scan & Piggyback ทับ**, **Two-Sided Piggyback `npcLinks`**, **AI Scan Scope** (`recent`/`first`/`range`/`all`), คำอธิบายเต็มไม่ตัด ellipsis, Interactive 7-Type Legend, Draggable Nodes + `รีเซ็ตผัง`, Lorebook Read/Export | `[x]` Ready (v1.5.1) |
| **7. World Atlas & Bag v4.1** | 6 หมวด (`location`, `wardrobe`, `health`, `item`, `environment`, `other`), เปิด/ปิดรายการ, สแกนจากแชท | **Live NPC Avatar Tokens + Room Dropped Items on Blueprint SVG Map** (ป้ายกล่องพร้อมจำนวนในห้อง + เก็บ/วางใน Room Inspector + ฉีด Prompt), **Strict 1-NPC-1-Room + NPC Position Lock** (แม่กุญแจกัน AI ย้าย), **Auto/Manual Placement Mode** (`world.autoPlaceMode`, Multi-Room `scanWorldSeparateLane`, Piggyback `world.npcPlacements`/`droppedItems`, Zero-API Local Placer & AI Auto-Placer), Collapsible Tree, Always-On Atlas, Anti-Duplicate, Tactical Bag, Lorebook Read/Export | `[x]` Ready (v1.5.0) |
| **8. Prose v2.1** | Auto-Scan, แบนถาวร / Cooling Pool นับถอยหลัง / Whitelist, Export/Import JSON, Paragraph Rewriter | **Unified 0-API Auto-Scan Scheduler + Auto-Apply เข้า Cooling Pool**, **Zero-Cost Local Thai Heat Detector** (`Intl.Segmenter('th')`), **Freshness Hero Card**, **Anti-Pink-Elephant Top-N Cap**, **Before/After Diff View** ก่อนแทนที่ย่อหน้าในแชท ST | `[x]` Ready (v1.5.0) |
| **9. Timeline v3** | สรุปเหตุการณ์, บันทึกความจำสำคัญ, ค้นหาความจำเก่า, แยกข้อมูลแชท | **Vertical Chronological Timeline Spine** + Story Clock Hero, **Local (0 API) & AI Separate-Lane Arc Rollup** (อ่าน Lorebook + ปรับ Recall Budget ได้ถึง `4,000t` + **ส่งออก Story Arcs & หมุดสำคัญเข้า ST Lorebook 1 คลิก**), **Safe Rolling `/hide`** (Archive ลง IndexedDB + 1-Click Undo), **Structured Anchor Manager** | `[x]` Ready (v1.0.0) |
| **10. Phone OS v2.2 (Character-Spy)** | แอบส่องมือถือตัวละคร 7 แอป (แชท/ธนาคาร/เสิร์ช/ฟีด/ปฏิทิน/บันทึก/ช้อปปิ้ง) + สลับหลายเครื่อง + ล็อกหน้าจอ | **Strict Canon Guard + Context Token Budgeter** (ส่ง Description/Personality/Scenario เต็ม 32% + Active ST Lorebook 28% + Relations Cast & World 15% + แชทล่าสุด 25% — แก้ปัญหาตัวละครแปลกปลอมทักมา), **AI Output Cap สูงสุด `32,768t`**, **Context Budget `1,500–24,000t`**, **Roleplay Inject Cap `150–4,000t`**, Hidden Mind Draft, Private Venting, 4-Stage Shopping Express, Amber Notes, Platinum Debit & Past/Future Thai Calendar | `[x]` Ready (v1.0.0) |

---

## 3.5 ตารางการเชื่อมต่อ Native ST Lorebook & เพดาน Token (`v1.0.0`)

### การเชื่อมต่อ Lorebook ครบทุกโมดูล (7 ระบบขาอ่าน / 4 ระบบขาส่งออก)
- **ขาอ่าน (READ — 7 ระบบ):** `Phone OS`, `Reply Studio`, `Director`, `NPC Forge`, `World Atlas`, `Relations`, `Timeline` (เปิด/ปิดแยกแต่ละระบบและกำหนด `readTokenBudget` ได้ใน **Settings → Lorebook & QA**)
- **ขาส่งออก (EXPORT — 4 ระบบ):** `NPC Forge` (ปุ่ม Publish), `World Atlas` (ผังสถานที่ + KB), `Relations` (โปรไฟล์/สายใยตัวละคร), `Timeline` (Story Arcs + หมุดสำคัญ) — เขียนเข้า ST World Info โดยตรงเมื่อรันใน SillyTavern และดาวน์โหลดไฟล์ ST World Info `.json` อัตโนมัติเมื่อรันใน Workbench

### เพดาน Tokens ที่กำหนดได้ (Token Ceilings)
- **Global Output Ceiling (`api.maxTokens`):** `512 – 32,768t` (ค่าเริ่มต้น `4,096t`, ปุ่มลัด `2K / 4K / 8K / 16K / 32K`)
- **Global Context Token Budget (`api.contextTokenBudget`):** `1,500 – 32,000t` (ค่าเริ่มต้น `6,000t`)
- **Per-Module Ceilings:** Director `512–32,768t` · Phone AI Cap `1,024–32,768t` · Phone Context Budget `1,500–24,000t` · Phone Roleplay Inject `150–4,000t` · Timeline Recall Inject `200–4,000t` · Reply Studio & NPC Forge `16,384t` · Lorebook Read Budget `400–12,000t`

---

## 4. Roadmap & Interactive Progress Checklist

### Phase 1: Core Foundation, Engine & Frosted-Glass UI Shell (`v0.1.0` – `v0.1.2`) — **DONE (2026-12-25)**
- [x] โครงสร้าง Repo (Pure Vanilla ES Modules) + Root GitHub Install Bridge (`/manifest.json`, `/index.js`, `/style.css`)
- [x] เอกสารกลาง `PROJECT_MASTER.md` + `CHANGELOG.md` + ระบบแจ้งเตือน What's New ในตัว Extension
- [x] Module Control Center + สวิตช์เปิด-ปิดจริงครบ 10 โมดูล (Zero Overhead)
- [x] Storage Adapter 3 โหมด (`indexeddb` / `hybrid` / `st_file`) + Branch Clone
- [x] Dual-Lane AI Engine (ST Connection Profiles / Custom API / Native ST) + Single-Pass Piggyback (`<sillycore_sync>`) + Swipe Snapshots
- [x] Zero-Cost Local Thai Memory Recall (`Intl.Segmenter` + BM25 + Structured Anchors + Hidden Archive)
- [x] Native World Info Bridge + Unified Injection Inspector + Legacy Tavern Helper Importer (Key Sanitizer)
- [x] Frosted-Glass Smartphone App-Launcher UI + 8 Signature Themes + Mobile Bottom-Sheet + 1:1 Preview Workbench

### Phase 2 & 2.1: Writing & Scene Suite + Full Legacy Parity (`v0.2.0` – `v0.2.1`) — **DONE (2026-12-25)**
- [x] Reply Studio v2.1: 4-Zone Persona-Lock + ข้อความล่าสุดเต็ม 100% + จำนวน 1–6 / Token / สไตล์คั่นจุลภาค + `scanDepth 3–20`
- [x] Director v2.1: 5 โหมด + บรรยาย Time Skip + 2–8 ตัวเลือก + ความยาว 5 ระดับ + 3 POV + ผลครั้งก่อน + Time Skip Auto-Hook + Beat Queue + `scanDepth 5–100`
- [x] Enhance v2.1: 6 Scene Presets + 6 Multi-Select Focus Targets + 4 Think Depths + CoT `<think>` Safety Guard + Auto-Clear 1 เทิร์น + อัปโหลด ST Preset `.json`
- [x] NPC Forge v2.1: สร้าง 1–5 ตัว + วิธีโผล่ในฉาก (`ai`/`custom`) + Anti-Duplicate + Quick-Promote + 1-Click Ecosystem Publish + `scanDepth 5–40`
- [x] Quick-Bar Mini HUD เหนือช่องพิมพ์แชท ST

### Phase 3, 3.5 & 3.6: Living Narrative OS (`v0.3.0` – `v0.3.6`) — **DONE (2026-12-26)**
- [x] **Relations Otome/VN Bond Folio & Cast Scanner v3.6** (`src/modules/relations.js`, `phase3Panes.js`): ครบ 3 แกน `-2000..2000`, 8 Presets, 4 สถานะพิเศษ, Role Lock, ภาษารัก `×1.5/×1.2`, Delta Guard, Active Moods Stack + Auto-Decay, Keepsake Milestones, **โฉม Visual Novel Bond Folio** (Avatar Ribbon, Portrait Medallion + SVG Heart Crest, Inner Whisper Bubble, Romantic Aura Cards) และ **Story Cast Mode Setup** (`1v1 เดี่ยว 0-API` / `RPG หลายตัว` / `กำหนดเอง` + AI Pre-Scanner Checklist เก็บใน `chatState.castSetup` แชร์ไป Phase 4)
- [x] **Deep Always-On World Atlas & Anti-Duplicate v3.6** (`src/modules/worldState.js`, `piggyback.js`, `phase3Panes.js`): **Always-On Location Atlas Injection** (ค่าเริ่มต้นเปิด, เลือกได้ 3 โหมด: `tree_compact` / `full_descriptions` / `current_and_pinned`), **ผังสถานที่ซ้อนลึกไม่จำกัด** (โซนหลัก › ชั้น/ส่วน › ห้องย่อย › มุมย่อย + Cycle Guard), **Strict Anti-Duplicate Engine** (`upsertWorldLocation`, `deduplicateWorldLocations`, Piggyback & AI Scanner path-array dedup), Fast Travel ลง `#send_textarea`, AI Connected Room Explorer, Tactical Bag & Persistent World KB
- [x] **Prose v2** (`src/modules/prose.js`): Zero-Cost Local Thai Heat Detector (`Intl.Segmenter` + คลังคำซ้ำไทย), Freshness Hero + Heat Bars, Anti-Pink-Elephant Top-N Cap, 3-Tier (Permanent / Cooling Pool + Auto-Tick / Whitelist), Export/Import JSON, Paragraph Rewriter + Before/After Diff View
- [x] **Narrative OS Visual Craft, Clean ST Separation & 1:1 Preview** (`layout.css`, `panel.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`, `src/index.css`): ซิงก์ Preview Workbench 1:1 เต็มรูปแบบ พร้อมยืนยันการแยกข้อมูล Demo ไว้เฉพาะ `/src/` (ไม่มี Demo data ปะปนใน `/sillycore-extension/`)
- [x] Root Living Documentation (`/PROJECT_MASTER.md`, `/CHANGELOG.md`) ซิงก์ครบทุกจุด

### Phase 4: World Blueprint Map, Timeline v3 Full UI, Phone Character-Spy OS & v1.0.0 Final Release (`v0.4.0` → `v1.0.0`) — **DONE (2026-12-26)**
- [x] **World Atlas v3.7 — Zero-API Visual Blueprint Map & Collapsible Tree (`worldState.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`):** มุมมองผังสถาปัตยกรรม SVG ฟรี 0 API (โซนหลัก + เส้นเชื่อม Bezier + ไอคอนห้องภาษาไทย/อังกฤษ + จุดเรืองแสงพิกัดปัจจุบัน + ซูม + Node Inspector) และระบบย่อ/ขยายห้องย่อยพร้อมตัวนับจำนวนลูก + ปุ่ม `ย่อทั้งหมด`/`ขยายทั้งหมด`
- [x] **Timeline v3 Full UI (`timeline.js`, `phase4Panes.js`, `Phase4PreviewPanes.tsx`, `index.js`):** ครบ 4 แท็บ (`ไทม์ไลน์` / `ความจำ` / `ซ่อน /hide` / `Recall`) — Vertical Chronological Spine + Story Clock Hero, Local (0 API) & AI Separate-Lane Arc Rollup (พร้อม Unroll กลับคืน), Safe Rolling `/hide` (Archive ข้อความดิบลง IndexedDB ก่อนซ่อน + 1-Click Undo), Anchor Manager (Pin / Resolve / ★ / BM25 0-API Search) และ Token-Budgeted Recall Directive
- [x] **Phase 4.2 — Phone v2 (6-App Interactive Smartphone Suite) (`phone.js`, `phonePane.js`, `Phase4PhonePreview.tsx`, `index.js`, `quickBar.js`):** Chat / Search / Social Feed / Shopping / Banking / Calendar เชื่อม Unified Story Clock + ดึงรายชื่อจาก `chatState.castSetup` & Relations (0 API) + Smart Unread Injection + 3-Way Cross-Sync (ช้อป→หัก Bank+เข้า World Bag, โอน→สลิปแชท, เสิร์ช→World KB, ปฏิทิน↔Timeline)
- [x] **Phase 4.3 — Final Release QA (`v1.0.0`):** ขยายเพดาน Token สูงสุด 32K, แก้ Phone Canon Guard, เชื่อม Native ST Lorebook ครบ 7 ขาอ่าน / 4 ขาส่งออก, สวิตช์เปิด-ปิดแถบ Quick Select 4 จุด และตัวตรวจ Release Health Check QA อัตโนมัติ

### Phase 5: Canon Intelligence, Director v3, Tactile SFX, Living Visual Graphs, Dual Lanes, Feedback Overhaul & Gap Closure (`v1.1.0` → `v1.5.1`) — **DONE (2026-12-27)**
- [x] **Phase 5.1 — Lorebook & Canon Intelligence Suite (`lorebook.js`, `panel.js`, `App.tsx`):** Multi-Lorebook Selective Filter (`auto`/`selective`) + `★ หลัก` Priority Tiers, Lorebook Export Diff Preview (`NEW` / `UPDATE` / `SAME` พร้อมติ๊กเลือกรายข้อ), และ 1-Click Lorebook → Cast & World Atlas Extractor (0 API + AI Separate Lane)
- [x] **Phase 5.1 — Director v3 (`director.js`, `phase2Panes.js`, `Phase2PreviewPanes.tsx`):** มาตรวัดแรงตึงเครียด 5 ระดับ (Story Pacing / Tension Meter + Auto-Pacing Recommender) + Targeted Hook Picker ติ๊กเลือกปมค้างจาก Timeline ส่งเข้า Prompt Director เฉพาะจุด
- [x] **Phase 5.1 — Optional Tactile SFX (`sfx.js`, `storage.js`, `panel.js`, `App.tsx`):** เสียงสัมผัส UI สังเคราะห์ด้วย Web Audio API 5 แบบ (ปิดเป็นค่าเริ่มต้น OFF + ปรับความดัง + ทดสอบเสียงใน Settings → ธีม)
- [x] **Phase 5.2 (`v1.2.0`) — Relations v4 Relationship Web (`relations.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`, `piggyback.js`):** ผังสายใยความสัมพันธ์ SVG สวยงามฟรี 0 API แสดงตัวผู้เล่น + Cast รอบวง + เส้นความสัมพันธ์ `NPC ↔ NPC` + ตัวกรองหมวดหมู่ + Node/Edge Inspector + Deduplicated CRUD + Piggyback `npcLinks` & AI Link Analyzer
- [x] **Phase 5.2 (`v1.2.0`) — World Atlas v4 Live NPC Tokens on Blueprint Map + AI Auto-Placement (`worldState.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`, `piggyback.js`):** แสดงเหรียญ Avatar ของตัวละครบนห้องในแผนที่ Blueprint (กฎ 1-NPC-1-ห้อง + Overflow `+N` + Unplaced Cast Strip) พร้อมระบบจัดวางอัตโนมัติทั้ง Zero-API Local Co-Occurrence, Piggyback `world.npcPlacements` และ Separate-Lane AI (สลับ `auto`/`manual` ได้)
- [x] **Phase 5.2.1 (`v1.2.1`) — Relationship Web Usability, Semantic Colors, Draggable Nodes & Registry Cleanup (`relations.js`, `phase3Panes.js`, `panel.js`, `storage.js`, `modulesRegistry.js`, `Phase3PreviewPanes.tsx`):** สีเส้น 1 ประเภท = 1 สีจริง, Interactive 7-Type Legend, แก้เส้นและป้ายชื่อชนกัน, ลากวงกลมจัดตำแหน่งเองได้ (บันทึก `chatState.relations.webPositions` + ปุ่ม `รีเซ็ตผัง`), ย้ายปุ่ม `AI สแกนใย` ขึ้น Toolbar และอัปเดต `phone.phaseReady = true`
- [x] **Phase 5.3 (`v1.3.0`) — Dual SillyCore Lanes & Unified Auto-Scan Scheduler (`apiEngine.js`, `autoScanScheduler.js`, `storage.js`, `laneAndScanUi.js`, `index.js`, `panel.js`, `phase3Panes.js`, `phase4Panes.js`, `App.tsx`):** แยก **`Scanner Lane`** (Connection Profile / Custom API / Native ST) ออกจาก **`Studio Lane`** (เลือก `ตาม Scanner` หรือตั้งอิสระได้) พร้อม Tag ทุก call site ทั้ง 14 จุด, เพิ่มตัวตั้งเวลา **Auto-Scan Scheduler** ทีละคิวแบบ Opt-in ทุก N ข้อความ (ตัวนับต่อแชท `chatState.autoScanCursor`) และแถบ Auto-Scan สั้นในหน้า Relations / Relationship Web / World Atlas / Timeline
- [x] **Phase 5.4 (`v1.4.0`) — Feedback Overhaul & Termux Performance Fix (`layout.css`, `relations.js`, `injector.js`, `apiEngine.js`, `laneAndScanUi.js`, `phase3Panes.js`, `panel.js`, `src/index.css`, `Phase3PreviewPanes.tsx`, `src/App.tsx`):** แก้หน่วง/OOM บน Termux (ตัด `backdrop-filter: blur`, `feGaussianBlur`, infinite CSS animations, เพิ่ม `contain` และ debounce ค้นหา), ปรับสีการ์ด Bond Hero ให้ตรงสถานะจริง (`romance: 0` = `0%`), เพิ่มความรู้สึกสองฝั่ง `NPC ↔ NPC` (`feelingAB`/`feelingBA`) พร้อมลูกศรโค้งคู่, ขอบเขต AI สแกน (`recent`/`first`/`range`/`all`), แสดงคำอธิบายเต็มไม่ตัดคำ, เพิ่มปุ่ม **`ทดสอบโปรไฟล์`** / **`Sync Models`** / **`ทดสอบการเชื่อมต่อ`** พร้อม latency ms และอัปเกรด **Live Prompt Inspector** ให้ดูข้อความรวม + `ปิดรอบนี้` / `เปิดคืน` / `ลบ` รายบล็อกได้จริง
- [x] **Phase 5.5 (`v1.5.0`) — Zero-Loophole Gap Closure (`storage.js`, `apiEngine.js`, `autoScanScheduler.js`, `modulesRegistry.js`, `piggyback.js`, `prose.js`, `relations.js`, `worldState.js`, `laneAndScanUi.js`, `phase3Panes.js`, `panel.js`, `src/App.tsx`, `Phase3PreviewPanes.tsx`, `Phase4PreviewPanes.tsx`):** เชื่อม **Prose 0-API Auto-Scan** เข้า Scheduler พร้อม `autoApplyEnabled`, เติม **World Atlas Room Dropped Items** (SVG crate badge + Room Inspector + Prompt + Piggyback/AI Scan) + บังคับ **1-NPC-1-ห้อง** & **Multi-Room `npcPlacements`**, เพิ่ม **Pin/Lock** กันทับทั้งเส้นความสัมพันธ์ (`pinned`) และตำแหน่ง NPC (`lockedNpcPositions`), อัปเกรด **Piggyback `npcLinks` สองฝั่ง**, เพิ่ม **Per-Module Lane Override** Dropdown ใน Dual Lanes, ซิงก์ **Inline Auto-Scan Strip** ครบทุกหน้าใน Workbench และอัปเดต Metadata ใน `modulesRegistry.js`
- [x] **Phase 5.5.1 (`v1.5.1`) — Relationship Web Arrow Direction (`NPC → {{user}}`) & Live ST Persona Name (`relations.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`):** กลับทิศทางเส้นและหัวลูกศรให้ชี้จาก NPC เข้าหาศูนย์กลางผู้เล่น (`NPC → {{user}}`) พร้อมตัดปลายเส้นโค้งแตะขอบวงกลมพอดี (`trimQuadEndToRim` + `markerUnits="userSpaceOnUse"`) และเพิ่ม `resolveActivePlayerLabel()` ดึงชื่อ Persona จริง (`ctx.name1` / `{{user}}`) ใน SillyTavern โดยอัตโนมัติ

---

## 5. แผนผังไฟล์สำคัญ (Repository File Map)

```text
/                                        # Repository Root (GitHub Installable)
├── PROJECT_MASTER.md                    # เอกสารกลางหลักประจำโปรเจค (ไฟล์นี้)
├── ROADMAP.md                           # ความจำถาวรแผนงาน/ข้อตกลง (Done vs Confirmed Gaps vs Backlog)
├── CHANGELOG.md                         # ประวัติการอัปเดตระดับโปรเจค
├── manifest.json                        # Root SillyTavern Extension Manifest (v1.5.1)
├── index.js / style.css                 # Root Bridge โหลดเข้า sillycore-extension/
├── sillycore-extension/                 # Native SillyTavern Extension (Pure Vanilla ES Modules, Zero Demo Data)
│   ├── manifest.json / index.js / style.css
│   ├── PROJECT_MASTER.md / ROADMAP.md / CHANGELOG.md # Mirror Docs ภายในโฟลเดอร์ Extension
│   └── src/
│       ├── core/                        # changelog, modulesRegistry, storage, apiEngine (v1.5 Dual Lanes + Per-Module Override + Sync/Ping),
│       │                                # autoScanScheduler (v1.5 + Prose 0 API), piggyback (v1.5 2-sided + droppedItems), memorySearch, injector (v1.4 Live Inspector), lorebook, sfx, migration, eventBus
│       ├── modules/                     # replyStudio, director (v3), enhance, npcForge,
│       │                                # relations (v4.3 + Pin Lock), worldState (v4.1 + Dropped Items & NPC Lock), prose (v2.1), timeline (v3), phone (v2.2)
│       └── ui/                          # panel, laneAndScanUi (v1.5), quickBar, whatsNewModal, phase2Panes, phase3Panes, phase4Panes, phonePane
└── src/                                 # AI Studio 1:1 Frosted-Glass Preview Workbench (React + Vite, Demo Data Only)
    ├── App.tsx
    └── workbench/                       # demoData, WhatsNewDialog, Phase2PreviewPanes, Phase3PreviewPanes, Phase4PreviewPanes, Phase4PhonePreview
```

---

## 6. ข้อตกลงการอัปเดตเอกสาร (AI Continuity Protocol)

ทุกครั้งที่มีการเพิ่มฟีเจอร์ ตัดสินใจแผนงานใหม่ จบเฟส หรือแก้บั๊กสำคัญ ต้องอัปเดตไฟล์ชุดนี้ให้ตรงกันเสมอ:
1. `/ROADMAP.md` และ `/sillycore-extension/ROADMAP.md` (ตัวจดจำข้อตกลงถาวร: Done / Confirmed Gaps / Backlog / เฟสถัดไป)
2. `/PROJECT_MASTER.md` และ `/sillycore-extension/PROJECT_MASTER.md` (อัปเดตเวอร์ชัน วันที่ ตารางต่อยอด และติ๊ก `[x]` ใน Roadmap)
3. `/CHANGELOG.md` และ `/sillycore-extension/CHANGELOG.md`
4. `/manifest.json` และ `/sillycore-extension/manifest.json`
5. `/sillycore-extension/src/core/changelog.js` (เพื่อให้แถบ What's New & Roadmap ใน SillyTavern แสดงข้อมูลตรงกับเอกสารเสมอ)
