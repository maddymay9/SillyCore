# SillyCore — Changelog (Root Project History)

บันทึกการเปลี่ยนแปลงทั้งหมดของโปรเจค **SillyCore** (ซิงก์ตรงกับ `manifest.json`, `PROJECT_MASTER.md` และ `sillycore-extension/src/core/changelog.js`)

---

## [1.5.1] — 2026-12-27 (Phase 5.5.1: Relationship Web Arrow Direction NPC → {{user}} & Live ST Persona Name)
### แก้ทิศลูกศรผังใยสัมพันธ์และดึงชื่อ Persona จริงจาก SillyTavern
- **Directed `NPC → {{user}}` Strands & Rim-Trimmed Arrowheads (`relations.js`, `Phase3PreviewPanes.tsx`):**
  - กลับทิศทางเส้นเชื่อมความสัมพันธ์ระหว่างตัวละครกับผู้เล่นให้เริ่มจากตัวละคร NPC พุ่งเข้าหาวงกลมศูนย์กลางผู้เล่น (`fromName = NPC`, `toName = {{user}}`) ตรงตามความหมายว่าเป็นความรู้สึกของตัวละครที่มีต่อผู้เล่นทั้งบนแผนผัง SVG และในการ์ดรายละเอียดเส้น
  - เพิ่ม `trimQuadEndToRim()` ตัดปลายเส้นโค้งให้หยุดตรงขอบวงกลมปลายทางพอดี และเปลี่ยนหัวลูกศรเป็น `markerUnits="userSpaceOnUse"` ทรงลูกศรแหลมคมชัด (ขนาดคงที่ทุกความหนาเส้นและไม่จมใต้วงกลม) ใช้ร่วมกันทั้งสาย `NPC → {{user}}` และสายความรู้สึกสองฝั่ง `NPC ↔ NPC`
- **Live SillyTavern `{{user}}` Persona Resolution (`relations.js`, `phase3Panes.js`):**
  - เพิ่ม `resolveActivePlayerLabel()` อ่านชื่อ Persona ปัจจุบันจาก `SillyTavern.getContext().name1` (รองรับ fallback `substituteParams('{{user}}')` และ fallback `'ผู้เล่น'` ในโหมด Preview) แสดงอัตโนมัติบนวงกลมศูนย์กลางและข้อความรายละเอียดในผังใยสัมพันธ์ พร้อมปรับขนาดฟอนต์อัตโนมัติเมื่อชื่อยาวและใส่ `<title>` แสดงชื่อเต็ม

---

## [1.5.0] — 2026-12-27 (Phase 5.5: Gap Closure — Prose 0-API Auto-Scan, World Atlas Room Dropped Items & Strict 1-NPC-1-Room, Pin/Lock Protection, Two-Sided Piggyback & Per-Module Lane Overrides)
### ปิดช่องว่างครบ 6 จุดจากแผนงานจริงทั้งฝั่ง Native Extension และ Workbench 1:1
- **Prose 0-API Auto-Scan in Unified Scheduler (`autoScanScheduler.js`, `prose.js`, `storage.js`, `laneAndScanUi.js`, `phase3Panes.js`, `panel.js`):**
  - เพิ่มงาน **`prose`** (`lane: 'local'`) เข้า `AUTO_SCAN_TASKS` ให้รัน `scanLocalThaiProseHeat()` ในเครื่องฟรี 0 API ตามรอบทุก N ข้อความ พร้อมบันทึก `chatState.prose.hotPhrases`, สวิตช์ **`autoApplyEnabled`** ที่เรียก `applyProseAutoHeatToCoolingPool()` ส่งคำซ้ำ ≥ เกณฑ์เข้า Cooling Pool อัตโนมัติ, แสดงป้าย **`0 API`** และ Inline Auto-Scan Strip ในหน้า Prose Guard
  - แก้บั๊ก status label ของงาน `world` ใน `autoScanScheduler.js` ให้แสดงชื่อห้องล่าสุด + จำนวน NPC ที่จัดวางได้ตรงจริง
- **World Atlas v4 Complete — Room Dropped Items, Strict 1-NPC-1-Room & Multi-Room Scan (`worldState.js`, `piggyback.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`):**
  - เพิ่ม `locationId` บน inventory และฟังก์ชัน `getRoomDroppedItems`, `dropItemInRoom`, `pickUpRoomItem` พร้อมวาดป้ายไอคอนกล่อง + ตัวเลข (`droppedItemCount`) บน Blueprint SVG, แผง **สิ่งของที่วางทิ้งไว้ในห้องนี้** ใน Room Inspector (เก็บเข้ากระเป๋า / วางจากกระเป๋า / วางของใหม่) และฉีดลง `buildLocationAtlasTreeLines` + `buildWorldStateDirective`
  - บังคับกฎ **1 NPC อยู่ได้ 1 ห้องเท่านั้น** ใน `upsertWorldLocation()` (ลบตัวละครออกจากห้องอื่นอัตโนมัติ) และอัปเกรด `scanWorldSeparateLane()` ให้รองรับ `npcPlacements` ข้ามห้อง (เมื่อ `autoPlaceMode !== 'manual'`) และ `droppedItems`
- **Pin / Lock Protection & Two-Sided Piggyback (`relations.js`, `worldState.js`, `piggyback.js`, `modulesRegistry.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`):**
  - เพิ่มธง **`pinned`** บนเส้นความสัมพันธ์ `NPC ↔ NPC` + `toggleNpcLinkPin()` + `{ respectPin: true }` ป้องกัน `analyzeNpcLinksSeparateLane` และ `piggyback.js` เขียนทับ พร้อมปุ่มปักหมุดทั้งในการ์ดรายละเอียดเส้นและรายการด้านล่าง
  - เพิ่ม **`world.lockedNpcPositions`** + `toggleNpcPlacementLock()` + ปุ่มแม่กุญแจล็อคตำแหน่ง NPC ใน Room Inspector ป้องกัน `upsertWorldLocation`, `applyNpcPlacements`, `inferLocalNpcPlacements`, `autoPlaceNpcsSeparateLane` และ `piggyback.js` ย้ายตัวละครที่ถูกล็อค
  - อัปเกรด `piggyback.js` และ `modulesRegistry.js` ให้รองรับความรู้สึกสองฝั่ง `feelingAB` / `feelingBA` ใน `npcLinks` และ `world.droppedItems`
- **Per-Module Lane Override (`apiEngine.js`, `storage.js`, `laneAndScanUi.js`, `src/App.tsx` + ทุกโมดูล AI):**
  - เพิ่ม `LANE_OVERRIDE_MODULES`, `settings.api.laneOverrides` และ `resolveLaneConfig(apiConfig, lane, moduleId)` พร้อม Tag `moduleId` ครบทุกจุดเรียก `runSeparateLaneRequest` (`lorebook`, `director`, `npcForge`, `phone`, `prose`, `replyStudio`, `timeline`, `relations`, `relations_web`, `world`) และเมนูพับเก็บ **"เลือกเลนรายโมดูล (Per-Module Override)"** ในการ์ด Dual SillyCore Lanes
- **Workbench 1:1 Parity & Registry Metadata Sync (`src/App.tsx`, `Phase3PreviewPanes.tsx`, `Phase4PreviewPanes.tsx`, `modulesRegistry.js`):**
  - เพิ่ม Inline Auto-Scan Strip ครบทั้ง Relations, Relationship Web, World Atlas, Prose และ Timeline ใน React Preview Workbench และอัปเดต `phase` metadata ที่ค้างเก่าใน `modulesRegistry.js`

---

## [1.4.0] — 2026-12-26 (Phase 5.4: Termux Performance Fix, Semantic Bond Colors, Two-Sided Relationship Web + AI Scan Scope, API Sync Models/Ping & Live Prompt Inspector)
### ปรับใหญ่ตามฟีดแบ็กการใช้งานจริง 7 ข้อ
- **Performance / Android Termux OOM & Lag Fix (`layout.css`, `relations.js`, `panel.js`, `src/index.css`, `Phase3PreviewPanes.tsx`):**
  - ลบ `backdrop-filter: blur(...)` ซ้อนกัน, hover `drop-shadow(...)`, SVG `<feGaussianBlur>` และแอนิเมชัน CSS วนลูปไม่รู้จบ (`.sc-rw-silk-flow`, `.sc-rw-twinkle`, `.sc-rw-orbit-spin`)
  - เพิ่ม `contain: layout style paint` บน `.sc-modal` และ debounce ช่องค้นหา (`#sc-mem-search` 160ms, `#sc-wkb-search` 220ms, `#sc-tl-mem-search` 220ms)
- **Semantic Bond Colors & Accurate Romance Meter (`relations.js`, `phase3Panes.js`, `layout.css`, `src/index.css`, `Phase3PreviewPanes.tsx`):**
  - ปรับ `computeBondVisualMeta()` ให้คืนค่า `{ aura, color, crest, stateTag, auraLabel, heartPct, isSupporting, isTension, isRomanticActive }` ตามสถานะจริง (ตึงเครียด `#f87171`, เป็นกลาง `#94a3b8`, เพื่อน `#38bdf8`, สนิท `#fbbf24`, แอบชอบ `#fb7185`, คนรัก `#f472b6`)
  - แก้ `romance: 0` ให้แสดง `0%` และใช้ไอคอนตามสถานะ (`alert`/`shield`/`star`/`compass`/`heart`) พร้อมป้าย `"จีบได้"` สีกลางเมื่อยังไม่มีความโรแมนติก
- **Two-Sided NPC↔NPC Feelings, Full Unclipped Notes & Flexible AI Scan Scope (`relations.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`):**
  - เพิ่ม `normalizeDirectionalFeeling()` และเก็บ `feelingAB`/`feelingBA` แบบ Canonical Pair (สลับฝั่งอัตโนมัติเมื่อบันทึกกลับทิศ) พร้อมขยายเพดานข้อความ `note` เป็น `420` ตัวอักษร
  - เพิ่มตัวสลับมุมมอง **`สถานะความสัมพันธ์ (A ↔ B)`** และ **`ความรู้สึกสองฝั่ง (A → B)`** วาดลูกศรโค้งคู่พร้อม SVG `<marker>` หัวลูกศรแยกสีตามความรู้สึกแต่ละฝั่ง (ส่วนเส้นกับผู้เล่นยังเป็นทิศทางเดียว `NPC → ผู้เล่น`)
  - เพิ่ม **`buildScopedChatExcerpt()`** และแถบเลือกขอบเขต AI สแกน (`recent` / `first` / `range` / `all`) ในการ์ดใยสัมพันธ์โดยตรง ให้ `analyzeNpcLinksSeparateLane()` สแกนครั้งเดียวสรุปทั้ง `links` สองฝั่งและ `npcToPlayer` (`maxTokens: 2048`)
  - ยกเลิกการตัดคำด้วย ellipsis และเพิ่ม `.sc-rw-detail-full` เพื่อแสดงคำอธิบายเต็ม + กล่องความรู้สึก `A → B` และ `B → A` ทั้งในการ์ดรายละเอียดใต้ SVG และรายการด้านล่าง
- **Real API Connection Controls (`apiEngine.js`, `laneAndScanUi.js`, `src/App.tsx`):**
  - เพิ่ม `normalizeBaseApiUrl()`, `fetchCustomApiModels({ apiUrl, apiKey })` และ `testLaneConnection({ apiConfig, lane })`
  - เพิ่มปุ่ม **`ทดสอบโปรไฟล์`** (ST Connection Profile), สวิตช์แสดง/ซ่อน API Key + **`Sync Models`** (`GET /models` เติม `<select>` พร้อมช่องพิมพ์มือสำรอง) + **`ทดสอบการเชื่อมต่อ`** พร้อม latency ms (Custom API) และ **`ทดสอบ Native ST`**
- **Interactive Live Prompt Inspector (`injector.js`, `panel.js`, `src/App.tsx`):**
  - เพิ่มระบบ `_muted` Set, `_pushToST()`, `muteSlot()`, `deleteSlot()` และ `getCombinedPromptPreview()` พร้อมปรับ `getTotalTokens()`/`getSnapshot()` ไม่รวมบล็อกที่พักไว้
  - อัปเกรดแท็บ Inspector ให้แสดงยอด Token เปิด/พัก, ปุ่มดูข้อความ Prompt รวมทั้งหมดก่อนส่ง, ปุ่ม **`ปิดรอบนี้`** (ส่งค่าว่างให้ ST ตัดออกจริง), **`ลบ`** และรายการบล็อกที่พักไว้พร้อม **`เปิดคืน`**

---

## [1.3.0] — 2026-12-26 (Phase 5.3: Dual SillyCore Lanes & Unified Auto-Scan Scheduler)
### แยกเลน API สแกน/สร้างสรรค์เต็มรูปแบบ + ระบบตั้งเวลา Auto-Scan ทีละคิวทุก N ข้อความ
- **Dual SillyCore Lanes (`apiEngine.js`, `storage.js`, `laneAndScanUi.js`, `panel.js`, `App.tsx`):**
  - แยกการทำงานออกเป็น **`Scanner Lane`** (งานสแกนเบื้องหลัง / Auto-Scan / JSON Extraction) และ **`Studio Lane`** (งานสร้างสรรค์ที่ผู้เล่นกดเองใน SillyCore) โดยแต่ละเลนเลือก **ST Connection Profile**, **Custom OpenAI-Compatible API** (URL + Key + Model), **Native ST Fallback**, `maxTokens` และ `temperature` ได้อิสระ พร้อมตัวเลือก **`ตาม Scanner`** (`sameAsScanner`) และ Fallback กลับค่า `settings.api` เดิมแบบไร้รอยต่อ
  - Tag ทุกจุดเรียก `runSeparateLaneRequest` ทั้ง 14 จุด: `scanner` (`lorebook.js`, `relations.js` ×3, `worldState.js` ×2, `timeline.js` ×2) และ `studio` (`replyStudio.js`, `director.js`, `npcForge.js`, `prose.js`, `worldState.js` suggest, `phone.js`)
  - ปรับ `exportBundle` / `importBundle` ให้ล้างและคงค่า API Key ครบทั้ง `bgApiKey`, `lanes.scanner.apiKey`, และ `lanes.studio.apiKey`
- **Unified Auto-Scan Scheduler (`autoScanScheduler.js`, `storage.js`, `index.js`, `laneAndScanUi.js`, `phase3Panes.js`, `phase4Panes.js`):**
  - สร้างตัวจัดคิวสแกนอัตโนมัติแบบ Opt-in (ค่าเริ่มต้นปิดทุกงานเพื่อไม่เปลือง Token) ครอบคลุม 4 งาน: `relations`, `relations_web`, `world`, `timeline`
  - ทำงานแบบ **Sequential + Lock ต่อแชท** บน `Scanner Lane` พร้อม debounce หลังจบข้อความผู้ช่วย, ตัวนับข้อความแยกตามแชท (`chatState.autoScanCursor`), ยกเลิก Timer ทันทีเมื่อเปลี่ยนแชท และจัดการกรณีลบ/ย้อนแชทได้อย่างปลอดภัย
  - เพิ่ม **Unified Auto-Scan Scheduler Card** ใน Control Center และ **Inline Auto-Scan Strip** แบบแถวเดียวในหน้า Relations, Relationship Web, World Atlas และ Timeline

---

## [1.2.1] — 2026-12-26 (Phase 5.2.1: Relationship Web Semantic Colors, Anti-Collision Routing, Draggable Nodes, Interactive 7-Type Legend & Phone Registry Cleanup)
### เก็บงาน UX ผังใยสัมพันธ์จากภาพหน้าจอจริง + เตรียมโครงสร้างต่อยอด Phase 5.3 Dual Lanes
- **Semantic Single-Color Silk Threads (`relations.js`, `Phase3PreviewPanes.tsx`):**
  - แก้ปัญหาสีเส้นเพี้ยนจากเดิมที่ผสมสีโหนดหัว-ท้าย (`fromColor → type → toColor`) เปลี่ยนเป็น **1 ประเภท = 1 สีจริง** ด้วย `lightenHex` ไล่เฉดแสงสีเดียวกัน (`base → luminous tint → base`) และปรับสีเส้น Player ↔ NPC ให้ตรงกับ `REL_LINK_TYPES` ทั้ง 7 ประเภท
- **Interactive 7-Type Legend (`phase3Panes.js`, `Phase3PreviewPanes.tsx`, `layout.css`, `src/index.css`):**
  - เปลี่ยนแถบ Legend 4 กลุ่มเดิมให้แสดงครบทั้ง **7 ประเภทจริง** (`รัก`, `พันธมิตร`, `เพื่อน`, `ครอบครัว`, `คู่แข่ง`, `ตึงเครียด`, `ลับ`) พร้อมลายเส้นทึบ/ประตรงสีจริง แตะเพื่อไฮไลต์/กรองเฉพาะประเภทได้ทันที
- **Anti-Collision Arc Routing & Unclipped Labels (`relations.js`):**
  - ดัดทางโค้ง `NPC ↔ NPC` ข้ามฝั่ง (เช่น ซ้าย↔ขวาที่ตัดผ่านกลาง `ผู้เล่น`) ให้อ้อมวงนอกด้านที่โล่งกว่า, ขยับป้ายค่าความสัมพันธ์ `ผู้เล่น↔NPC` มาอยู่ใกล้ศูนย์กลางมากขึ้น (`t = 0.42`) กันชนชื่อใต้เหรียญ และขยายความกว้าง/ความยาวป้าย (`18` ตัวอักษร) ไม่ให้ตัดคำ
- **Draggable Nodes, Persist & Toolbar AI Scan (`relations.js`, `storage.js`, `phase3Panes.js`, `panel.js`, `Phase3PreviewPanes.tsx`):**
  - เพิ่ม `clampRelWebPos`, `chatState.relations.webPositions`, และ **`attachPhase3WebDrag`** ใช้ SVG Pointer Events (`setPointerCapture` + `getScreenCTM().inverse()` รองรับเมาส์และนิ้วมือถือ, แยกแตะ `< 6px` vs ลาก) พร้อมปุ่ม **`รีเซ็ตผัง`** และย้ายปุ่ม **`AI สแกนใย`** ขึ้น Toolbar บนสุด
- **Registry Cleanup (`modulesRegistry.js`):**
  - อัปเดต `phone` ให้ระบุ `มือถือ 7 แอป (Character-Spy OS...)`, `phase: 'Phase 4.2 (v1.0.0)'`, `phaseReady: true` และวาง Roadmap **Phase 5.3 (`v1.3.0`)** แยก **`Scanner Lane`** กับ **`Studio Lane`** + Auto-Scan Scheduler ทุก N ข้อความ

---

## [1.2.0] — 2026-12-26 (Phase 5.2: Relations v4 Interactive SVG Relationship Web & World Atlas v4 Live NPC Tokens + AI Auto-Placement)
### ปิดจ๊อบเฟส 5 ด้วยระบบกราฟภาพเชิงระบบ 2 ตัว (0 API) + ให้ AI จัดวางพิกัด NPC เองได้
- **Relations v4 — Interactive SVG Relationship Web (`relations.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`, `layout.css`, `src/index.css`):**
  - เพิ่มแท็บย่อยใหม่ **`ใยสัมพันธ์` (`web`)** วาดผังเรเดียล SVG ฟรี 0 API Call: Player Hub อยู่กลาง ล้อมรอบด้วยวง Cast และเส้นโค้ง `NPC ↔ NPC` แยกสี/ป้ายตามประเภท (`ally`, `rival`, `secret`, `family`, `crush`, `enemy`, `neutral` ฯลฯ)
  - รองรับตัวกรองหมวดหมู่, **Node & Edge Inspector**, ฟอร์มเพิ่ม/แก้ไข/ลบเส้น **`NPC ↔ NPC`** พร้อมกันเส้นซ้ำแบบ Canonical Pair (`localeCompare('th')`), ฉีดสรุปสายใยสั้นกระชับเข้า Prompt และปุ่ม **AI วิเคราะห์สายใย (Separate Lane)** (`analyzeNpcLinksSeparateLane`)
  - **Luminous Constellation & Braided Silk Upgrade:** เส้นใยแบบไล่เฉดสีจริงระหว่างสองตัวละคร (`linearGradient userSpaceOnUse`), เรืองแสง 3 ชั้น (`feGaussianBlur` Bloom), **ด้ายถักคู่** สำหรับสายรัก, เส้นประกายไหลเอื่อย (เคารพ `prefers-reduced-motion`), ตราจิวเวลกึ่งกลางเส้น (หัวใจ/เพชร/ประกาย/ไข่มุก), พื้นหลัง Astrolabe พร้อมละอองดาว, เหรียญตัวละครมี **วงแหวน Progress %**, ระบบ **Spotlight Focus** หรี่เส้นที่ไม่เกี่ยวข้องเมื่อแตะเลือก และแถบ Legend สัญลักษณ์เส้นใย
- **World Atlas v4 — Live NPC Avatar Tokens on Blueprint Map & Auto-Placement (`worldState.js`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`, `layout.css`, `src/App.tsx`):**
  - ขยายโหนดบนผังสถาปัตยกรรม SVG (`NODE_W=160, NODE_H=74, COL_GAP=44`) เพื่อแสดง **เหรียญอวาตาร์ตัวละคร (Coin Tokens)** พร้อมป้าย `+N` เมื่อมีตัวละครอยู่ร่วมห้องเกินพื้นที่ แตะเพื่อเลือกแล้วเปิด Inspector ย้ายห้องได้ทันที
  - บังคับกฎ **1 NPC อยู่ได้ 1 ห้องเท่านั้น** ใน `moveNpcToLocation` และ `piggyback.js` พร้อมแถบ **Cast ที่ยังไม่ได้จัดวาง** และ **Room Inspector Token Mover**
  - รองรับโหมด **`autoPlaceMode`** (`auto` / `manual`) ควบคู่ตัวจัดวาง 3 ช่องทาง: **Piggyback `world.npcPlacements`**, **ปุ่ม `จัดวางด่วน (0 API)`** (`inferLocalNpcPlacements` จากบริบทข้อความล่าสุด), และ **ปุ่ม `AI จัดวาง NPC`** (`autoPlaceNpcsSeparateLane`)
- **Core Schema & Registry Sync (`modulesRegistry.js`, `storage.js`, `piggyback.js`, `manifest.json`, `changelog.js`):**
  - ขยาย Schema เริ่มต้น (`world.autoPlaceMode`, `relations.links`) และ Piggyback Schema Hint (`world.npcPlacements`, `npcLinks`) พร้อมยืนยัน Zero Demo Data ใน `sillycore-extension/src/`

---

## [1.1.0] — 2026-12-26 (Phase 5.1: Lorebook & Canon Intelligence Suite, Director v3 Tension Meter & Hook Picker, Optional Tactile SFX)
### เปิดเฟส 5.1 ยกระดับการควบคุม Lorebook ระดับโปร + การกำกับจังหวะเรื่อง + เสียงสัมผัส UI
- **Lorebook & Canon Intelligence Suite (`lorebook.js`, `worldState.js`, `relations.js`, `timeline.js`, `panel.js`, `App.tsx`):**
  - **Multi-Lorebook Selective Filter & Priority Tiers:** เลือกโหมดอ่าน Lorebook ได้ระหว่าง `auto` (อ่านทุกเล่มที่เปิด) และ `selective` (เลือกเฉพาะเล่มที่ติ๊ก), ติดดาว **`★ หลัก`** (`priorityBooks`) เพื่อให้เล่มสำคัญได้คะแนน `+500` และถูกคุ้มครองไม่ให้โดนตัดเมื่อ Token เต็ม พร้อมแสดงยอด Token ประมาณการแบบเรียลไทม์
  - **Lorebook Export Diff Preview (`previewLorebookExportDiff`):** แยก `buildWorldLorebookEntries`, `buildRelationsLorebookEntries`, `buildTimelineLorebookEntries` เพื่อเทียบกับรายการเดิมใน ST Lorebook ก่อนบันทึกจริง แยกป้าย `NEW` / `UPDATE` (พร้อมเทียบข้อความเดิม) / `SAME` และให้ติ๊กเลือกรายข้อได้
  - **1-Click Lorebook → Cast & World Atlas Extractor (`extractCanonFromLorebookEntries`, `extractCanonFromActiveLorebooks`):** สกัดตัวละคร (เข้า Relations & Phone Cast) และสถานที่ (เข้า World Atlas พร้อมกันชื่อซ้ำผ่าน `upsertWorldLocation`) ได้ฟรี 0 API Call หรือใช้ AI Separate Lane
- **Director v3 — Story Pacing / Tension Meter & Targeted Hook Picker (`director.js`, `phase2Panes.js`, `Phase2PreviewPanes.tsx`):**
  - เพิ่มมาตรวัดแรงตึงเครียด 5 ระดับ (`calm` ผ่อนคลาย / `rising` ปูเรื่อง / `tense` ตึงเครียด / `climax` ไคลแมกซ์ / `cooldown` คลายอารมณ์) + ปุ่มแนะนำจังหวะถัดไปอัตโนมัติ (`recommendNextPacing`)
  - เพิ่ม **Targeted Hook Picker** ดึงปมค้าง/คำสัญญาจาก Timeline Anchors มาให้ติ๊กเลือกหลายข้อ เพื่อให้ Director โฟกัสเฉพาะปมที่ต้องการในฉากถัดไป
- **Optional Tactile SFX (`sfx.js`, `storage.js`, `panel.js`, `phase2Panes.js`, `App.tsx`, `Phase2PreviewPanes.tsx`):**
  - สร้างเอนจินเสียงสังเคราะห์ Web Audio API ล้วน (`tap`, `toggle`, `success`, `ping`, `unlock` — 0 ไฟล์เสียงภายนอก), **ปิดเป็นค่าเริ่มต้น (`sfx.enabled: false`)**, ปรับความดังและกดทดสอบทีละเสียงได้ใน **Settings → ธีม**

---

## [1.0.0] — 2026-12-26 (Phase 4.3: Final Release — 32K Token Ceilings, Phone Canon Guard, Full 7-Read / 4-Export Lorebook Hub & Quick Select Toggle)
### ปิดจ๊อบครบทุกเฟสสู่ SillyCore v1.0.0 พร้อมใช้งานจริงบน SillyTavern
- **32K Configurable Token Ceilings (`storage.js`, `apiEngine.js`, `panel.js`, `phase2Panes.js`, `phase4Panes.js`, `phonePane.js`, `App.tsx`, `Phase2PreviewPanes.tsx`, `Phase4PreviewPanes.tsx`, `Phase4PhonePreview.tsx`):**
  - ขยายเพดาน **Global Max Output Tokens** สูงสุดถึง **`32,768t`** (ค่าเริ่มต้น `4,096t`, ปุ่มลัด `2K / 4K / 8K / 16K / 32K`) + **Global Context Token Budget** (`1,500 – 32,000t`, ค่าเริ่มต้น `6,000t`) พร้อมปรับ `apiEngine.js` ให้เคารพเพดานที่ผู้ใช้ตั้งแทนการถูกค่าเริ่มต้นโมดูลกดทับ
  - ขยายเพดานรายโมดูลทุกตัว: Director (`512–32,768t`), Phone AI Output Cap (`1,024–32,768t`), Phone Context Budget (`1,500–24,000t`), Phone Roleplay Inject (`150–4,000t`), Timeline Recall Budget (`200–4,000t`), Reply Studio & NPC Forge (`16,384t`)
- **Phone Canon Character & Token Guard (`phone.js`, `phonePane.js`, `Phase4PhonePreview.tsx`):**
  - แก้ต้นเหตุปัญหาต้นฉบับที่ตัวละครทักมาใน Phone ไม่ใช่คนจาก Description หรือ Lorebook: เปลี่ยนจากเดิมที่ตัด Description เหลือ `1,200` ตัวอักษรและไม่ได้เชื่อม Lorebook มาเป็น `collectPhoneCanonContext` ที่จัดสรรงบ Context ตามสัดส่วน (**32% การ์ดตัวละคร Description + Personality + Scenario เต็ม / 28% Active ST Lorebook / 15% Relations Cast & World Atlas / 25% แชทล่าสุด**) ควบคู่กฎ **`PHONE_CANON_GUARD`** บังคับใช้ตัวละคร Canon ก่อนเสมอ
  - แก้บั๊กสำคัญใน `runPhoneJsonAI` (unpack `res.content` + `parseTolerantJSON().data`) และ `timeline.js` (`parseTolerantJSON().data`)
- **Full Ecosystem Native ST Lorebook Bridge — 7 READ / 4 EXPORT (`lorebook.js`, `replyStudio.js`, `director.js`, `npcForge.js`, `worldState.js`, `relations.js`, `timeline.js`, `phone.js`, `panel.js`, `App.tsx`):**
  - **7 ระบบขาอ่าน (READ):** `Phone OS`, `Reply Studio`, `Director`, `NPC Forge`, `World Atlas`, `Relations`, `Timeline` — เปิด/ปิดแยกรายระบบและตั้งงบ Token (`400–12,000t`) ได้ใน **Settings → Lorebook & QA**
  - **4 ระบบขาส่งออก (EXPORT):** `NPC Forge`, `World Atlas`, `Relations`, `Timeline` — เขียนเข้า ST World Info โดยตรงเมื่อรันใน SillyTavern และสร้างไฟล์ ST World Info `.json` ให้ดาวน์โหลดอัตโนมัติเมื่อรันนอก ST
- **Toggleable Quick Select Bar Above Chat Input (`quickBar.js`, `panel.js`, `App.tsx`):**
  - แก้ Handler `quickbar-toggle` ที่เคยหายไปใน `panel.js` และเพิ่มจุดเปิด-ปิดแถบ Quick Select ครบ 4 จุด: ปุ่มบน **หน้า Home**, สวิตช์บนสุดของ **Settings → โมดูล**, สวิตช์ใน **Settings → API/Tokens**, และปุ่ม **`×`** ซ่อนทันทีบนตัวแถบ Quick Select เอง
- **Phase 4.3 Release Health Check QA (`lorebook.js`, `panel.js`, `App.tsx`):**
  - เพิ่ม `runReleaseHealthCheck()` ในแท็บ **`Lorebook & QA`** ตรวจเช็กสุขภาพระบบอัตโนมัติครบ 7 หัวข้อ (Version, Storage, 32K Tokens, Lorebook Matrix, Phone Canon Guard, Quick Select Bar, Active Modules) และอัปเดตเวอร์ชันเป็น **`1.0.0`** ครบทุกไฟล์

---

## [0.5.2] — 2026-12-26 (Phase 4.2.2: Character-Spy Smartphone OS Full Overhaul — 7 Apps + Dark-Luxe Craft)
### ยกเครื่อง Phone กลับสู่ต้นกำเนิด “แอบส่องมือถือตัวละคร” ครบทั้ง 7 แอป + ตั้งค่า + โทน Dark-Luxe เต็มจอ
- **Character-Spy Premise & Multi-Character Picker (`phone.js`, `phonePane.js`, `Phase4PhonePreview.tsx`):**
  - รื้อ Schema ใหม่เป็น `worldMode` (`single`/`rpg`/`manual`) + `characters[]` + `byChar[charId]` เพื่อให้โทรศัพท์เป็น **เครื่องของตัวละคร** ที่ผู้เล่นแอบส่องอยู่เงียบๆ สลับเครื่องส่องได้หลายคน พร้อมระบบล็อกหน้าจอ 3 แบบ (`always` / `axis` เชื่อมค่าความสัมพันธ์ Relations / `roleplay`) และปุ่ม `ซิงค์ Cast (0 API)`
- **Dark-Luxe Home & Visual Craft (`layout.css`, `src/index.css`):**
  - หน้าจอโฮม **SILLY OS HOME** พร้อมออร่าสีประจำตัวละคร, กล่องนาฬิกา Glass Widget + ปุ่มรีเฟรช Batch AI `↻`, อวาตาร์ตัวละคร 74px + สถานะจุดเขียวกะพริบ **`● แอบส่องอยู่เงียบๆ`**, ตารางไอคอน 4x2 ครบ 8 ปุ่ม (`แชท / ธนาคาร / เสิร์ช / ฟีด / ปฏิทิน / บันทึก / ช้อปปิ้ง / ตั้งค่า`) และปุ่ม Home Indicator Bar ด้านล่างกดถอยหลังได้เป็นลำดับชั้น
- **7 Character-Spy Apps + Cross-Links + Batch AI Refresh:**
  - **1. SillyChat:** บับเบิลเขียวขวา = ตัวละคร (เจ้าของเครื่อง), บับเบิลซ้าย = คู่สนทนา (`คุณ`/ครอบครัว/เพื่อน/กลุ่ม), การ์ดฟ้า `system_notification` (เช่น `SillyBank`), และกิมมิค **`HIDDEN MIND DRAFT`** (`📌 ร่างค้าง` ในหน้ารวม + กล่องเส้นประสีทองแตะเปิดดูข้อความที่ตัวละครพิมพ์ค้างไว้แต่ไม่กล้าส่ง!)
  - **2. SillyBank:** บัตร **Platinum Debit** แสงพาดเงาวิบวับ + ชิปทอง EMV + ปุ่มลูกตาปิด/เปิดยอดเงิน (`฿●●●●●●●●`), กล่องสรุปรายรับ/รายจ่ายเดือนนี้ และรายการเดินบัญชีที่เชื่อมอัตโนมัติกับคำสั่งซื้อ Shopping
  - **3. SillySearch:** ประวัติการแอบค้นหาลับของตัวละครตามบริบทโรลเพลย์ล่าสุด + ช่องค้นหาฐานข้อมูลโลก/Timeline ในเครื่องฟรี 0 API
  - **4. SillyFeed:** แยก 2 แท็บชัดเจน — `🌐 ฟีดสาธารณะ` (โพสต์ของตัวละครโทนม่วงพร้อมป้าย `กำลังส่อง` + โพสต์คนรอบตัว + ไลก์/รีโพสต์/คอมเมนต์เปิดอ่านได้) และ `🔒 ระบายความในใจ` (โทนแดงเข้ม `เฉพาะฉันเท่านั้น`)
  - **5. ปฏิทิน (Calendar):** ตาราง 7 คอลัมน์เต็มเดือนที่ **เลื่อนดูย้อนหลังและล่วงหน้าได้** (`calendarMonthsBefore` / `calendarMonthsAfter` ตั้งได้ 0–6 เดือน), วันหยุด/เทศกาลไทยในตัว (`THAI_FIXED_HOLIDAYS` + `LOY_KRATHONG_DATES`), จุดสีหลายรายการต่อวัน, การ์ดนัดหมายแยกสี 7 โทนพร้อมโน้ตส่วนตัว (`📝`) และหน้าตั้ง Anchor Date/Time ซิงก์เข้า `storyClock`
  - **6. บันทึก (Notes):** คืนชีพแอปโน้ตส่วนตัวโทนสีอำพัน การ์ดแตะขยายอ่านได้ ครบหมวด (`นัดหมาย / ความลับส่วนตัว / ข้อสังเกต / ความในใจ / งาน`) พร้อมซิงค์หมวด `นัดหมาย` เข้าปฏิทินอัตโนมัติ
  - **7. SillyShopping Express:** ครบ 3 แท็บมีชีวิตชีวา (`❤️ ถูกใจไว้` พร้อมสรุปมูลค่ารวมและปุ่มสั่งซื้อเลย / `📦 รอจัดส่ง` พร้อมเลข `SLS...TH`, รถบรรทุกขยับ, **แถบ 4 ขั้นตอนสีส้มเรืองแสง + %**, ปุ่มอัปเดตขั้นถัดไป / `✅ สำเร็จแล้ว`) เชื่อมตัดเงินเข้า SillyBank อัตโนมัติ
  - **Batch Refresh (1 API Call) & Roleplay Injection:** รีเฟรชหลายแอพพร้อมกันใน 1 API Call + สวิตช์ `เนื้อหาในมือถือมีผลต่อการโรลเพลย์` (`affectsRoleplay`) ฉีดสรุปกิจกรรมลับเข้า Prompt

---

## [0.5.1] — 2026-12-26 (Phase 4.2.1: Flagship Full-Bleed Smartphone OS UI Overhaul)
### ยกเครื่อง UI มือถือเต็มจอ 100% + Dynamic Island + วิดเจ็ตกระจกฝ้า + ย้ายตั้งค่าเข้าแอปเฉพาะ
- **Full-Bleed Edge-to-Edge Phone Viewport (`panel.js`, `layout.css`, `src/App.tsx`, `src/index.css`):**
  - ซ่อนแถบหัวหน้าต่าง SillyCore (`Phone | v0.5.1 | X`) และแถบแจ้งเตือน `What's New` โดยอัตโนมัติเมื่อเปิดโหมดมือถือ พร้อมถอด Padding รอบนอกออกทั้งหมด เพื่อให้สมาร์ตโฟนขยายเต็มกรอบ 100% ทั้งบนเดสก์ท็อปและมือถือจริง
- **Flagship Smartphone Home OS (`phonePane.js`, `Phase4PhonePreview.tsx`):**
  - **Status Bar + Dynamic Island:** ปุ่มลัด `‹ SC` มุมซ้ายบน, Dynamic Island ตรงกลางแสดงสถานะสดและคิว Smart Unread (แตะเปิดตั้งค่ามือถือได้ทันที), สัญญาณ/Wi-Fi/แบตเตอรี่ด้านขวา
  - **Luminous Mesh Wallpaper & Hero Clock:** วอลเปเปอร์ไล่แสง 3 จุดปรับตาม 8 ธีมอัตโนมัติ นาฬิกาขนาดใหญ่ `52px` + วันที่ + แคปซูลพิกัดปัจจุบันวางลอยบนวอลเปเปอร์โดยตรง (ไม่มีกรอบซ้อน)
  - **Frosted Glass Widgets + 4-Column Glossy Grid + Floating Dock:** วิดเจ็ตกระจกฝ้า 2 ช่อง (`SillyPay` ยอดเงินคงเหลือ และ `นัดถัดไป`) + ตารางไอคอน 4 คอลัมน์เงางาม + Floating Glass Dock 4 แอปหลัก + Home Indicator Bar แตะกลับหน้าโฮมได้จากทุกแอป
  - **Dedicated Settings App (`ตั้งค่ามือถือ`):** ย้ายสวิตช์เปิด-ปิดโมดูล, โหมดการทำงาน, สวิตช์ Smart Unread ทุกรายการ, Token Budget และ Live Injection Preview ออกจากการ์ดด้านบนมาอยู่ในแอปตั้งค่าของมือถือโดยเฉพาะ
- **Native App UI Polish (ครบทั้ง 6 แอป):**
  - **Chat:** แสดงการ์ด **SillyPay E-Slip สีเขียว** อัตโนมัติสำหรับข้อความ `[สลิปโอนเงิน ...]`, ช่องพิมพ์ทรงแคปซูล + ปุ่มส่งวงกลมแบบแชทมือถือแท้
  - **Feed:** เพิ่มแถบ **Story Circles** จากรายชื่อ Cast/Relations ด้านบน + โพสต์คั่นเส้น Hairline เต็มความกว้าง
  - **Shop:** การ์ดสินค้า 2 คอลัมน์พร้อม **Thumbnail ไล่สีและไอคอนประจำหมวดหมู่** + ปุ่ม `สั่งซื้อ → กระเป๋า`
  - **Bank:** บัตร **SillyPay Platinum** พร้อมชิปทอง/Contactless + **ปุ่มลัดวงกลม 4 ปุ่ม** (`โอนเงิน`, `รับเงิน`, `จ่ายเงิน`, `สกุลเงิน`)
  - **Calendar:** แถบวันที่แนวนอน **7 วัน (Week Strip)** + แบนเนอร์แก้ **Unified Story Clock** แบบพับเปิดได้

---

## [0.5.0] — 2026-12-26 (Phase 4.2: Phone v2 — 6-App Interactive Smartphone Suite, Smart Unread Injection & 3-Way Cross-Sync)
### หน้าจอมือถือ 6 แอปสไตล์ SillyCore ที่ปรับโฉมใหม่สวยคมกว่าเดิม + เชื่อมข้อมูลจริงข้ามทุกโมดูล
- **Refined Smartphone OS Shell (`layout.css`, `src/index.css`, `phonePane.js`, `Phase4PhonePreview.tsx`):**
  - คงเอกลักษณ์มือถือ SillyCore ต้นฉบับแล้วยกระดับดีไซน์ให้กลมกลืนครบทั้ง 8 ธีม: **Status Bar** แสดงเวลา/พิกัดในเรื่อง, **Wallpaper Clock Hero** + ยอดเงินคงเหลือ, **6-App Squircle Grid** พร้อมป้ายตัวเลขแจ้งเตือน และ **Dock 7 ช่องด้านล่าง** กดสลับแอปได้ในแตะเดียว พร้อมปุ่มลัด `มือถือ` บน Quick-Bar Mini HUD
- **6 Interactive Apps + 3-Way Cross-Sync (`phone.js`, `storage.js`, `index.js`, `panel.js`, `App.tsx`):**
  - **1. Chat (แชท):** แชท 1v1 และกลุ่ม, ดึงผู้ติดต่อจาก `chatState.castSetup` + Relations + การ์ดตัวละคร ST (0 API), พิมพ์ตอบ, แทรกข้อความลงช่องพิมพ์ ST และให้ **AI ตอบแชทผ่าน Separate Lane** ตามระดับความสัมพันธ์และอารมณ์
  - **2. Search (เบราว์เซอร์ในโลก):** ค้นข้อมูลใน World KB / แผนที่ / ความทรงจำได้ทันที (0 API) + ค้นเว็บในโลกเรื่องนี้ด้วย AI พร้อมปุ่ม **บันทึกเข้า World KB** ในคลิกเดียว
  - **3. Feed (โซเชียลฟีด):** โพสต์พร้อมพิกัดจริงจาก World Atlas, กดถูกใจ ♥, คอมเมนต์ และ **อัปเดตฟีดรอบเมือง (AI)** ตามเหตุการณ์ล่าสุด
  - **4. Shop (ช้อปปิ้งออนไลน์):** หมวดสินค้า + สุ่มสินค้าตามฉาก (AI) + กด **`สั่งซื้อ → กระเป๋า`** ที่หักเงินใน **Bank** + ออกประวัติสั่งซื้อ + **ส่งไอเทมเข้ากระเป๋า World (`world.inventory`) อัตโนมัติ**
  - **5. Bank (ธนาคาร):** การ์ดบัญชีเสมือน (เปลี่ยนสกุลเงิน `฿`/`$`/`¥`/`G`), บันทึกรายรับ/รายจ่าย และ **โอนเงินให้ตัวละคร** พร้อมส่ง `[สลิปโอนเงิน]` เข้าห้องแชทให้อัตโนมัติ
  - **6. Calendar (ปฏิทิน & นาฬิกาเรื่อง):** แก้ไข **Unified Story Clock** ร่วมกับ Timeline/World/Director, เพิ่มนัดหมายที่ **ซิงก์เข้า Timeline v3 Anchors อัตโนมัติ** และดึงคำสัญญา/แผนการจาก Timeline มาขึ้นปฏิทิน (0 API)
- **Smart Unread Injection (`buildPhoneDirective`, `syncPhoneInjection`):**
  - ฉีดเข้า Prompt เฉพาะรายการที่ยังไม่อ่าน/ใกล้ถึงภายใต้เพดาน Token ที่ตั้งได้ (`180–650t`, ค่าเริ่มต้น `320t`) พร้อมปุ่ม **ล้างคิว Unread ทั้งหมด**

---

## [0.4.0] — 2026-12-26 (Phase 4.1: Zero-API Visual World Blueprint Map, Collapsible Tree & Timeline v3 Full UI)
### ผังแผนที่สถาปัตยกรรม 0 API + ย่อขยายห้องย่อยไม่รก + Timeline v3 เต็มระบบ
- **World Atlas v3.7 — Zero-API Visual Spatial Blueprint Map & Collapsible Tree (`worldState.js`, `layout.css`, `phase3Panes.js`, `Phase3PreviewPanes.tsx`):**
  - **Zero-API Architectural Blueprint SVG Map:** มุมมองใหม่ **`แผนที่ภาพ (0 API)`** วาดผังสถานที่แบบ Node-Graph สถาปัตยกรรมอัตโนมัติในเครื่อง (ไม่ยิง AI แม้แต่ 1 ครั้ง) พร้อมกรอบ Zone Compound, เส้นเชื่อม Bezier (ไฮไลต์เส้นทางที่เชื่อมสู่พิกัดปัจจุบัน), ไอคอน SVG ประจำประเภทห้องภาษาไทย/อังกฤษอัตโนมัติ, จุดเรืองแสงพิกัดปัจจุบัน (เคารพ `prefers-reduced-motion`), ปุ่มย่อ/ขยายบนตัวโหนด, แถบซูม (`− / 100% / + / รีเซ็ต`) และ **Node Inspector Bar** กด **`ไปที่นี่`**, **`+ ห้องย่อย`**, **`ย่อ/ขยาย`** หรือ **`ปักหมุด`** ได้ในแตะเดียว
  - **Collapsible Multi-Level Tree:** ระบบย่อ/ขยายโหนดลูก (`▸/▾`) พร้อมตัวเลขจำนวนห้องลูกที่ซ่อนอยู่ + ปุ่ม **`ย่อทั้งหมด`** / **`ขยายทั้งหมด`** เพื่อให้แผนที่ที่มีหลายชั้นและห้องย่อยจำนวนมากอ่านง่ายและไม่ยาวรก
- **Timeline v3 Full UI (`timeline.js`, `index.js`, `phase4Panes.js`, `panel.js`, `Phase4PreviewPanes.tsx`, `App.tsx`):**
  - **4-Tab Timeline Studio (`ไทม์ไลน์` / `ความจำ` / `ซ่อน /hide` / `Recall`):**
    - **Vertical Chronological Spine & Story Clock Hero:** แสดงเส้นเวลาแนวตั้ง, ปฏิทินกลาง (`Story Clock`), และสแกนเหตุการณ์ล่าสุดด้วย AI Separate Lane (`scanDepth 5–40`)
    - **Arc Rollup (Local 0 API + AI Separate Lane):** รวมหลายเทิร์นที่ยังไม่จัดบทเป็น 1 **Story Arc** พร้อมการ์ดพับ/กางรายละเอียด, ปุ่มแตกบทกลับคืน (`Unroll`) อย่างปลอดภัย และส่ง Active Arcs เข้า Prompt อัตโนมัติ
    - **Safe Rolling `/hide` + 1-Click Undo:** คำนวณแผนซ่อนข้อความแชทเก่าตาม `keepRecentCount` แล้ว **Archive ข้อความดิบลง IndexedDB Hidden Archive ก่อน** ตั้งค่า `is_system = true` ใน SillyTavern ทำให้ประหยัด Context แต่ระบบค้นความจำภาษาไทย (BM25 0 API) ยังค้นเจอและดึงกลับมาเตือน AI ได้ตลอด พร้อมประวัติช่วงที่ซ่อนและปุ่ม **`Undo / กู้คืน`** 1 คลิก
    - **Structured Memory Anchor Manager & Token-Budgeted Recall:** เพิ่ม/ค้นหาภาษาไทย (0 API BM25)/กรองตามสถานะ/ปักหมุด (`Pin`)/ปิดปม (`Resolve`)/ปรับระดับความสำคัญ `★1–5` และตรวจสอบข้อความที่ฉีดเข้า Prompt แบบสดๆ ใน Unified Injection Inspector

---

## [0.3.6] — 2026-12-26 (Phase 3.6: Always-On Deep World Atlas + Anti-Duplicate, Otome/VN Bond Folio & Story Cast Mode Scanner)
### ตอบโจทย์การเล่นจริงเชิงลึก + ปรับโฉม Relations เป็น Visual Novel Bond Folio
- **World Atlas v3.6 — Always-On Spatial Memory & Strict Anti-Duplicate (`worldState.js`, `piggyback.js`, `phase3Panes.js`):**
  - **Always-On Location Atlas Injection:** ส่งโครงสร้างผังสถานที่เข้า Prompt ให้ AI เสมอ (เปิดเป็นค่าเริ่มต้น) พร้อมเลือกความละเอียดได้ 3 โหมด (`tree_compact` แผนผัง+รายละเอียดสั้นประหยัด token / `full_descriptions` ละเอียดครบ / `current_and_pinned` เฉพาะจุดปัจจุบัน+ปักหมุด) พร้อมกฎห้ามสร้างสถานที่ซ้ำให้ AI
  - **Unlimited Multi-Level Hierarchy:** รองรับการซ้อนชั้นลึกไม่จำกัด (เช่น `บ้านทาวน์เฮ้าส์ › ชั้น 1 › ห้องนั่งเล่น / ห้องครัว`, `ชั้น 2 › ห้องนอนใหญ่`) พร้อมเส้นเยื้องระดับชั้น ป้ายระดับ (`โซนหลัก` / `ชั้น-ส่วน` / `ห้องย่อย` / `มุมย่อย`) และ Cycle Guard ป้องกันการเลือกแม่ซ้อนวนเป็นวงกลม
  - **Strict Anti-Duplicate Engine:** ฟังก์ชัน `normalizeLocationName` + `upsertWorldLocation` + `deduplicateWorldLocations` กันชื่อซ้ำทั้งฝั่งพิมพ์เอง, AI เสนอจุดเชื่อม, AI สแกนฉาก (รองรับ `path: [...]` หลายชั้น), Piggyback และปุ่ม **`ตรวจรวมที่ซ้ำ`** 1 คลิกที่รวมข้อมูลละเอียดกว่าเข้าโหนดเดิมและย้ายห้องลูกให้อย่างปลอดภัย
- **Relations v3.6 — Visual Novel / Otome Bond Folio & Story Cast Mode Scanner (`relations.js`, `layout.css`, `phase3Panes.js`):**
  - **Visual Novel / Otome Bond Folio UI:** แปลงโฉมหน้าความสัมพันธ์จากแผงควบคุมเป็นสมุดสายใยที่อบอุ่นและมีอารมณ์ร่วม: **Portrait Avatar Ribbon**, **Glowing Bond Hero Card** พร้อม **Custom SVG Heart Fill Crest**, **Inner Monologue Whisper Bubble**, แถบ 3 มิเตอร์กะทัดรัด, **Romantic Mood Aura Cards** และ **Keepsake Milestones** (รองรับครบทั้ง 8 ธีมสีของ SillyCore)
  - **Story Cast Mode Setup & Pre-Scanner:** คืนค่าและอัปเกรดระบบเลือกโหมดตัวละครก่อนเริ่ม (**1v1 ตัวละครเดี่ยว** ดึงจากการ์ด ST ฟรี 0 API / **RPG หลายตัวละคร** / **กำหนดเอง**) + AI Pre-Scanner ค้นตัวละครจากแชท/การ์ดให้ติ๊กเลือก role และยืนยันก่อนเพิ่มลง Roster พร้อมเก็บไว้ใน `chatState.castSetup` เพื่อใช้ร่วมกับระบบ Phone ใน Phase 4
- **Clean ST Separation & 1:1 Interactive Preview (`Phase3PreviewPanes.tsx`, `src/index.css`, `phase2Panes.js`):**
  - ซิงก์ Preview Workbench 1:1 ครบทั้งผังบ้านทาวน์เฮ้าส์ 3 ชั้น (ทดสอบกันชื่อซ้ำได้จริง) และ Otome Bond Folio + Cast Mode Drawer
  - ล้าง Placeholder ตัวอย่างชื่อตัวละครที่หลงเหลือใน extension และยืนยันว่าไม่มีข้อมูล Demo ใดๆ ใน `sillycore-extension/`

---

## [0.3.5] — 2026-12-26 (Phase 3.5: Living Narrative OS — World Atlas, Tactical Bag, Relations Mind & Premium UI)
### ยกระดับระบบเล่นได้จริง (Playable RPG Mechanics) และงานคราฟต์ UI/UX
- **World Atlas & Tactical Bag v3.5 (`worldState.js`, `phase3Panes.js`):**
  - **Hierarchical Scene Atlas:** รองรับแผนที่แบบ **โซนหลัก › ห้องย่อย** (`locations[]` + `parentId` + `present[]` + `pinned`), การ์ด Hero พิกัดปัจจุบัน, ปุ่มแก้ไขบริบทฉากแบบ Inline และเพิ่มห้องย่อยได้ทันที
  - **1-Click Fast Travel & Chat Action:** กด `ไปที่นี่` เพื่อย้ายฉากทันที พร้อมตัวเลือก **ใส่คำบรรยายเดินทางลงช่องพิมพ์** ที่เขียนบทเดินทางเข้า `#send_textarea` ของ SillyTavern อัตโนมัติ
  - **AI Connected Room Explorer:** ปุ่ม `ให้ AI เสนอจุดเชื่อม` คิดห้อง/โซนเชื่อมโยงรอบฉากปัจจุบันแล้วเพิ่มเข้าแผนที่ได้ในคลิกเดียว
  - **Tactical Consumable Bag:** กระเป๋าสิ่งของ (`inventory[]`) แยกเจ้าของด้วย Owner Filter Strip, ปรับจำนวน `- ×N +`, สวมใส่/ถือ (`ถือ`), แทรกเข้าแชท (`ลงช่องพิมพ์`), และ `ใช้ 1 ชิ้น` ที่หักจำนวนจริง + เขียนคำบรรยายการใช้งานลงช่องพิมพ์ทันที พร้อมหมวดสถานะร่างกายและเครื่องแต่งกาย
- **Relations Mind v3.5 (`relations.js`, `piggyback.js`, `index.js`, `phase3Panes.js`):**
  - **Stage Progression Hero & Behavioral Box:** การ์ดแสดงขั้นความสัมพันธ์ปัจจุบัน + แถบเปอร์เซ็นต์สู่ขั้นถัดไป + กล่องคำสั่งพฤติกรรม AI แบบอ่านง่าย
  - **Active Moods Stack + Turn Decay:** อารมณ์ซ้อนทับได้หลายชั้น (`intensity 0..100`, `turnsLeft`, `thought`) ปรับความแรง `-10/+10` ได้ทันที และลดความแรงอัตโนมัติทุกเทิร์นผ่าน `tickAllActiveMoods`
  - **Pinnable Milestones:** หมุดเหตุการณ์สำคัญที่มีเวลา Story Clock ปักหมุดเพื่อส่งเข้าคำสั่ง AI ตลอดเวลา และรองรับการอัปเดตผ่าน Piggyback v3.5
- **Narrative OS Visual Craft & Cross-System Synergy (`layout.css`, `panel.js`, `src/index.css`, `Phase3PreviewPanes.tsx`, `App.tsx`):**
  - เพิ่ม Visual Primitives ใหม่ในสไตล์ SillyCore (Hero Anchor Card, Squircle Icon Frames, Progress Gradients, 42px+ Mobile Touch Targets)
  - เพิ่มแถบ **Cross-System Synergy** บนหน้า Home แสดงการเชื่อมโยงแบบสดของโมดูลที่เปิดใช้งาน พร้อมซิงก์ Interactive Preview Workbench 1:1 เต็มรูปแบบ

---

## [0.3.0] — 2026-12-25 (Phase 3: Stateful Core Systems)
### เพิ่มใหม่และยกระดับเหนือต้นฉบับ
- **Relations v3 (`relations.js`):**
  - คืนค่าระบบ 3 แกนเต็มรูปแบบ (`-2000..2000`: ความสนิทสนม / ความโรแมนติก / ความไว้วางใจ), 8 Relationship Presets, ระดับ Tiers, Role Archetypes (`love_interest` vs `supporting` ล็อคแกนโรแมนติก), 4 สถานะพิเศษ Multi-Axis (`Toxic Tension`, `Guarded Closeness`, `Loyal but Cold`, `Slow Spark`), อารมณ์, ภาษารัก (`×1.5 / ×1.2`) และ Diary Log
  - **ต่อยอดใหม่:** **Delta Guard** คุมเพดานการเปลี่ยนค่าต่อเทิร์น (`±20..±400`) + **Reason Log** ใน Diary + **Compact Behavioral Cue Injection** (ฉีดพฤติกรรมสั้นๆ แทน JSON ดิบ) + อัปเกรด Piggyback v3 ให้รองรับ 3 แกนและ Delta Guard อัตโนมัติ + Separate Lane Analyzer (`scanDepth 3–20`)
- **World State v3 (`worldState.js`):**
  - แยก **Live Scene State** (สถานที่/อากาศ/ชุด/สภาพร่างกายที่เปลี่ยนตามฉาก) ออกจาก **Persistent World KB** (คลังความรู้ 6 หมวด เปิด/ปิดรายข้อได้)
  - **ต่อยอดใหม่:** ค้นหาภาษาไทยในคลังโลกด้วย `Intl.Segmenter`, ซิงก์ Live Scene ผ่าน Piggyback และ Time Skip Hook + Separate Lane AI Scanner (`scanDepth 5–30`)
- **Prose v2 (`prose.js`):**
  - **ต่อยอดใหม่:** **Zero-Cost Local Thai Heat Detector** สแกนคำซ้ำและสำนวนจำเจภาษาไทยในเครื่องด้วย `Intl.Segmenter('th')` (ฟรี 0 API!) + **Anti-Pink-Elephant Top-N Cap** คุมจำนวนคำแบนที่ฉีดต่อเทิร์นพร้อมแนวทางเชิงบวก
  - คืนค่าระบบ 3 ระดับ (Permanent Ban / Cooling Pool นับถอยหลังอัตโนมัติทุกเทิร์น / Whitelist), Export/Import JSON และ **Selective Paragraph Rewriter + Before/After Diff View**
- **UI & Preview 1:1 (`phase3Panes.js`, `Phase3PreviewPanes.tsx`):**
  - เพิ่มหน้าจอ Segmented Sub-Tabs ครบทั้ง 3 ระบบทั้งในตัว SillyTavern Extension และ Preview Workbench พร้อมซิงก์เข้า Unified Injection Inspector แบบสดๆ
- **Root Living Documentation:**
  - สร้างเอกสารกลางระดับโปรเจคที่ชั้น Root (`/PROJECT_MASTER.md` และ `/CHANGELOG.md`) พร้อมตาราง **Upgrades & Innovation Ledger** ครบทั้ง 10 โมดูล

---

## [0.2.1] — 2026-12-25 (Phase 2.1: Full Legacy Parity & Context Depth Upgrades)
- คืนความสามารถทั้งหมดของ **Director** (5 โหมด, บรรยาย Time Skip, 2–8 ตัวเลือก, ความยาว 5 ระดับ, Max Tokens Auto-Budget, 3 POV, ผลครั้งก่อน), **Enhance** (6 Multi-Select Focus Targets, Think Depth ถึง Extreme ~800w, Auto-Clear 1 เทิร์น, อัปโหลด ST Preset `.json`), **Reply Studio** (จำนวน 1–6, Token presets, สไตล์คั่นจุลภาค), และ **NPC Forge** (1–5 ตัว, วิธีโผล่ในฉาก `ai`/`custom`)
- เพิ่ม **Lane-Aware Scan Depth** สำหรับโมดูลที่ใช้ Separate Lane (`Reply Studio 3–20`, `Director 5–100`, `NPC Forge 5–40`)

---

## [0.2.0] — 2026-12-25 (Phase 2: Writing & Scene Suite)
- เปิดใช้งานจริงครบ 4 ระบบช่วยเขียนและกำกับฉาก (**Reply Studio**, **Director v2 + Beat Queue**, **Enhance v2 + CoT Safety Guard**, **NPC Forge v2 + 1-Click Ecosystem Publish**) พร้อม **Quick-Bar Mini HUD** เหนือช่องพิมพ์แชท ST

---

## [0.1.2] — 2026-12-25 (Phase 1.2: Clean App Grid & Segmented Sub-Tabs)
- ปรับหน้า Home เป็น App Launcher สะอาดตาพร้อมป้าย ON/OFF แยกหน้า Settings/Timeline เป็นแท็บย่อยไม่ต้องเลื่อนยาว และซิงก์ Preview 1:1

---

## [0.1.1] — 2026-12-25 (Phase 1.1: Frosted-Glass App Launcher & Mobile Support)
- ยกเครื่อง UI เป็น Frosted-Glass App Launcher พร้อม 8 ธีมสี รองรับจอมือถือ Android Bottom-Sheet และเพิ่มไฟล์สะพานติดตั้งจาก GitHub URL ที่ Root

---

## [0.1.0] — 2026-12-25 (Phase 1: Core Foundation)
- วางโครงสร้าง Native Extension (Vanilla ES Modules), Control Center 10 โมดูล, Storage 3 โหมด, Dual-Lane + Piggyback Engine, Thai BM25 Memory Recall, Native Lorebook Bridge และ Legacy Importer
