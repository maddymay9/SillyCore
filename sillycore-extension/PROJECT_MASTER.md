# SillyCore — Living Project Master Document

> **เอกสารกลางสำหรับมนุษย์และ AI (Single Source of Truth)**
> ไม่ว่าจะเปิดแชทใหม่เมื่อไหร่ ให้ AI อ่านไฟล์นี้ก่อนเสมอเพื่อเข้าใจบริบท สถาปัตยกรรม ความคืบหน้า และกฎเหล็กของโปรเจกต์ทั้งหมดอย่างตรงกัน

---

## 1. Project Identity & Version Status

| รายการ | รายละเอียด |
| :--- | :--- |
| **ชื่อโปรเจกต์** | SillyCore (Native SillyTavern Third-Party Extension) |
| **เวอร์ชันปัจจุบัน** | `v0.2.0` |
| **อัปเดตล่าสุด** | `2026-12-25` (25 ธันวาคม 2026) |
| **สถานะปัจจุบัน** | **Phase 2 เสร็จสมบูรณ์** — เปิดใช้งานครบ 4 ระบบ Writing & Scene Suite (Reply Studio, Director v2 + Beat Queue, Enhance v2 + CoT Guard, NPC Forge v2 1-Click Publish) + Quick-Bar Mini HUD |
| **เทคโนโลยี** | Vanilla JavaScript (ES Modules, Zero Build Step) + Modular CSS (รองรับติดตั้งผ่าน GitHub URL ใน SillyTavern + `auto_update: true`) |
| **ต้นกำเนิด** | แปลงและยกระดับจาก Tavern Helper Script `SillyCore (CSS PLUS) 14 + Prose update v8` สู่ Native SillyTavern Extension เต็มรูปแบบ |

---

## 2. เป้าหมายและปรัชญาการออกแบบ (Core Architecture Rules)

1. **Zero TavernHelper Dependency:** เรียกใช้ Native API ของ SillyTavern โดยตรง (`SillyTavern.getContext()`, `setExtensionPrompt`, `eventSource`, `ConnectionManagerRequestService`, `scripts/world-info.js`, `getTokenCountAsync`)
2. **Zero-Overhead Master Switches:** ทุกโมดูล (ทั้ง 10 โมดูล) ต้องมีสวิตช์เปิด-ปิดจริง เมื่อปิดต้องหยุดการทำงานทั้งหมดทันที (0 tokens, 0 listeners, 0 API calls)
3. **Cost-Smart Dual-Lane + Single-Pass Piggyback Engine:**
   - **Piggyback Mode (`piggyback`):** รวมคำสั่งโมดูลที่เปิดใช้เป็น `<sillycore_sync>` เดียวท้ายคำตอบโมเดลหลัก → ซ่อนตอน streaming → Parse อัปเดต State → บันทึก Swipe-Safe Snapshot `(chatId, messageId, swipeId)` → ลบแท็กออกจากข้อความไม่ให้กิน Input Token ในเทิร์นถัดไป
   - **Separate Cheap Lane (`lane`):** ใช้ SillyTavern Connection Profile แยกต่างหาก (โมเดลฟรี/ถูก) หรือ Custom API URL/Key โดยไม่รบกวนโมเดลหลักที่เสียเงิน
   - **Manual Mode (`manual`):** ทำงานเฉพาะเมื่อผู้ใช้กดสั่งเอง
4. **Performance-First Split Storage Adapter (สลับโหมดได้ใน Settings):**
   - `indexeddb` *(Default — ลื่นสุด)*: Global settings เล็กๆ ใน `extensionSettings` + ข้อมูลหนักแยกตาม `chatId`/`charId` ใน IndexedDB (`SillyCoreDB`)
   - `hybrid`: IndexedDB เป็น Primary + Sync Metadata เบาๆ ลง `chatMetadata`
   - `server_file`: IndexedDB เป็น Cache + Sync ไฟล์ JSON ต่อแชทผ่าน ST File API เพื่อใช้ข้ามเครื่อง (PC ↔ มือถือ)
5. **Zero-Cost Local Thai Memory Recall:** ใช้ Browser Native `Intl.Segmenter('th', { granularity: 'word' })` + BM25 Scoring + Entity Alias Boosting + Structured Memory Anchors (`promise`, `quote`, `plan`, `change`, `npc`, `directive`, `milestone`) เพื่อให้ค้นหาและดึงความจำเก่า (รวมถึงข้อความที่ถูก `/hide` ไปแล้ว) กลับมาอ้างอิงได้ **โดยไม่เสียค่า API เพิ่ม**
6. **Shared Event Bus:** เชื่อมทุกโมดูลให้คุยกันได้จริง (Unified Story Clock, Time Skip Hook, Relations → Phone Unlock, NPC Forge → Ecosystem Publish)
7. **Security Hygiene:** ห้าม commit API Key หรือข้อมูล RP ส่วนตัวลง GitHub และ Legacy Importer ต้อง strip คีย์และข้อมูลขยะออกก่อนเสมอ
8. **Mandatory In-App Update Notification:** ทุกครั้งที่มีการเพิ่มฟีเจอร์ แก้บั๊ก หรือขึ้น Phase ใหม่ **ต้องอัปเดตทั้ง 3 ที่พร้อมกันเสมอ:**
   - `sillycore-extension/manifest.json` (`version`)
   - `sillycore-extension/src/core/changelog.js` (`APP_VERSION`, `RELEASE_DATE`, `CHANGELOG_ENTRIES`, `ROADMAP_PHASES`)
   - `sillycore-extension/PROJECT_MASTER.md` และ `sillycore-extension/CHANGELOG.md`

---

## 3. โครงสร้าง 10 โมดูล (Module Registry)

| กลุ่ม | ID | ชื่อโมดูล | โหมดที่รองรับ | สถานะ |
| :--- | :--- | :--- | :--- | :--- |
| **Memory & World** | `timeline` | Timeline v3 (Memory Engine) | Piggyback / Lane / Manual | Phase 1 (Search Core Ready) → Full UI Phase 4 |
| **Memory & World** | `world` | World State v3 (Live Scene + KB) | Piggyback / Lane / Manual | Phase 3 |
| **Memory & World** | `relations` | Relations v3 (Delta Guard + Cues) | Piggyback / Lane / Manual | Phase 3 |
| **Writing & Scene** | `replyStudio` | Reply Studio (Wheel v2 — Persona + Voice) | Manual | Phase 2 (Ready) |
| **Writing & Scene** | `director` | Director (Context-Aware + Time Skip Hook) | Manual | Phase 2 (Ready) |
| **Writing & Scene** | `prose` | Prose (Local Thai Heat + Rewriter v2) | Passive / Lane / Manual | Phase 3 |
| **Writing & Scene** | `enhance` | Enhance (Scene Presets + CoT Guard) | Passive | Phase 2 (Ready) |
| **Immersion & Tools** | `phone` | Phone (6 Apps + Unified Clock) | Lane / Manual | Phase 4 |
| **Immersion & Tools** | `npcForge` | NPC Forge (1-Click Ecosystem Publish) | Manual | Phase 2 (Ready) |
| **Immersion & Tools** | `settings` | Control Center & Settings | System | Phase 1 (Ready) |

---

## 4. Roadmap & Interactive Progress Checklist

### Phase 1: Core Foundation, Engine & UI Shell (`v0.1.0` — 2026-12-25)
- [x] สร้างโครงสร้าง GitHub Repo แบบ Vanilla JS ES Modules + `manifest.json` + `assets/logo.svg`
- [x] สร้างเอกสารกลาง `PROJECT_MASTER.md`, `CHANGELOG.md`, `README.md`
- [x] สร้าง `src/core/changelog.js` + ระบบแจ้งเตือนอัปเดตเวอร์ชันในตัว Extension (`whatsNewModal.js`)
- [x] สร้าง `src/core/modulesRegistry.js` — ทะเบียน 10 โมดูลพร้อม Master Switch & Per-Module Mode
- [x] สร้าง `src/core/eventBus.js` — Shared Event Bus เชื่อมการทำงานข้ามโมดูล
- [x] สร้าง `src/core/storage.js` — Storage Adapter 3 โหมด (`indexeddb`, `hybrid`, `server_file`) + Chat Branch Clone + JSON Export/Import
- [x] สร้าง `src/core/apiEngine.js` — Dual-Lane AI Engine (Connection Profiles / Direct API / Native ST Fallback)
- [x] สร้าง `src/core/piggyback.js` — Single-Pass `<sillycore_sync>` Builder, Streaming Stealth Mask, Tolerant JSON Parser, Swipe-Aware Snapshot Manager
- [x] สร้าง `src/core/memorySearch.js` — Zero-Cost Local Thai BM25 Recall Engine (`Intl.Segmenter('th')`) + Structured Anchors + Hidden Archive Search
- [x] สร้าง `src/core/lorebook.js` — Native SillyTavern `world-info.js` Bridge (เลิกพึ่ง TavernHelper)
- [x] สร้าง `src/core/injector.js` — Unified `setExtensionPrompt` Manager + Live Token Breakdown Inspector
- [x] สร้าง `src/core/migration.js` — Legacy Tavern Helper JSON Sanitizer & Safe Importer
- [x] สร้าง Design System & 6 Curated Themes (`style.css`, `styles/tokens.css`, `styles/themes.css`, `styles/layout.css`) + UI Shell (`src/ui/panel.js`) + `index.js`

### Phase 2: Writing & Scene Suite (`v0.2.0` — 2026-12-25)
- [x] **Reply Studio (Wheel v2):** ดึง Persona Description + แยกตัวอย่างสำนวนของ `{{user}}` 3–5 เทิร์น + ส่งข้อความล่าสุดของ AI เต็ม 100% (ไม่ตัด 800 ตัวอักษร) + ตัวเลือกแยกตามเจตนาโดยคงนิสัยเดิม + ช่องไกด์สั้นๆ
- [x] **Director v2:** ดึง Active Plot Threads + Live Scene State + นัดหมายจาก Phone + Time Skip Auto-Hook + Beat Queue
- [x] **Enhance v2:** Scene Mode Presets 1-Click + CoT `<think>` Safety Guard + Auto-Sync กับ Master Switch
- [x] **NPC Forge v2:** One-Click Ecosystem Publish (Lorebook / Relations / World KB / Timeline) + Anti-Duplicate + Quick-Promote
- [x] **Quick-Bar Mini HUD:** แถบปุ่มลัดข้างช่องพิมพ์แชทของ ST (เปิด/ปิดได้)

### Phase 3: Stateful Core Systems (`v0.3.0` — Planned)
- [ ] **Relations v3:** Delta Guard + Event Reason Log + Behavioral Cue Injection + Piggyback Auto-Sync + UI ใหม่
- [ ] **World State v3:** แยก Live Scene State (เปลี่ยนตามฉาก) กับ Persistent World KB (คลังความรู้) + Piggyback Auto-Sync
- [ ] **Prose v2:** Local Thai Heat Detector ฟรี (ไม่ต้องยิง API) + Top-N Hot Phrase Cap ลด Pink Elephant + Rewriter v2 พร้อม Diff View

### Phase 4: Timeline v3 Full UI, Phone 6-App Suite & GitHub Release (`v1.0.0` — Planned)
- [ ] **Timeline v3 Full UI:** Vertical Story Timeline, Turn Log, Arc Rollup, Safe Rolling Hide (`/hide` เฉพาะช่วงที่สรุปแล้ว), Structured Anchors Pinboard, Auto-Recall Token Budget UI
- [ ] **Phone v2 (6 แอป):** เชื่อม Unified Story Clock จาก Timeline + Smart Unread Injection + Cross-Module Sync (Shopping/Bank ↔ World, Hidden Mind ↔ Relations)
- [ ] **Full E2E Testing on SillyTavern:** ทดสอบติดตั้งผ่าน GitHub URL + ทดสอบ Swipe/Branch/Mobile + Migrate เซฟจริงจาก Tavern Helper

---

## 5. แผนผังไฟล์ปัจจุบัน (File Map)

```text
sillycore-extension/
├── manifest.json                 # ST Extension manifest (v0.2.0, auto_update: true)
├── index.js                      # ST Lifecycle entry point & event hooks
├── style.css                     # Root CSS aggregator
├── PROJECT_MASTER.md             # [ไฟล์นี้] เอกสารกลาง & Roadmap สำหรับคนและ AI
├── CHANGELOG.md                  # ประวัติการอัปเดตทุกเวอร์ชัน
├── README.md                     # คู่มือติดตั้งและใช้งาน
├── assets/
│   └── logo.svg                  # โลโก้ SVG (ไม่ต้องพึ่ง external host)
├── styles/
│   ├── tokens.css                # Typography, spacing, radius, motion tokens
│   ├── themes.css                # 8 signature themes + optical dark compensation
│   └── layout.css                # App-Launcher modal, Quick-Bar HUD, option cards
└── src/
    ├── core/
    │   ├── changelog.js          # Version constant, release notes, roadmap sync
    │   ├── modulesRegistry.js    # 10 modules metadata, defaults, grouping
    │   ├── eventBus.js           # Shared cross-module pub/sub event bus
    │   ├── storage.js            # 3-mode Storage Adapter (IndexedDB / Hybrid / Server File)
    │   ├── apiEngine.js          # Dual-Lane AI Engine (Profiles / Direct / Native ST)
    │   ├── piggyback.js          # Single-Pass <sillycore_sync> builder, parser & snapshots
    │   ├── memorySearch.js       # Zero-Cost Thai BM25 + Entity recall engine
    │   ├── lorebook.js           # Native ST world-info.js bridge
    │   ├── injector.js           # Unified prompt injector + token inspector
    │   └── migration.js          # Legacy Tavern Helper JSON sanitizer & importer
    ├── modules/
    │   ├── replyStudio.js        # Phase 2: Persona-locked 4-zone Reply Studio (Wheel v2)
    │   ├── director.js           # Phase 2: Context-Aware Director + Time Skip Hook + Beat Queue
    │   ├── enhance.js            # Phase 2: 5 Scene Presets + CoT <think> Safety Guard
    │   └── npcForge.js           # Phase 2: Anti-Duplicate NPC Forge + 1-Click Ecosystem Publish
    └── ui/
        ├── whatsNewModal.js      # In-extension version notification banner & modal
        ├── quickBar.js           # Phase 2: 1-row Quick-Bar Mini HUD above ST #send_form
        ├── phase2Panes.js        # Phase 2: Modular UI renderers & handlers
        └── panel.js              # Frosted-Glass App-Launcher panel shell
```

---

## 6. คู่มือรับช่วงต่อสำหรับ AI ในแชทใหม่ (AI Handover Protocol)

เมื่อเริ่มงานในแชทใหม่หรือขึ้น Phase ถัดไป ให้ AI ปฏิบัติตาม 5 ข้อนี้เสมอ:
1. อ่าน `sillycore-extension/PROJECT_MASTER.md` และ `sillycore-extension/src/core/changelog.js` ก่อนแก้ไขโค้ด
2. เขียนโค้ดใน `sillycore-extension/` เป็น **Pure Vanilla JavaScript (ES Modules)** เท่านั้น ห้ามใส่ TypeScript/JSX หรือ dependency ที่ต้อง build
3. ทุกโมดูลใหม่ต้องลงทะเบียนผ่าน `modulesRegistry.js`, ฟัง/ส่งเหตุการณ์ผ่าน `eventBus.js`, อ่าน/เขียนข้อมูลผ่าน `storage.js`, และฉีด Prompt ผ่าน `injector.js` (เคารพ Master Switch 100%)
4. ทุกครั้งที่สร้างหรืออัปเดตฟีเจอร์ ให้ **อัปเดตเวอร์ชัน + วันที่ (YYYY-MM-DD) + รายการเปลี่ยนแปลง** ใน `manifest.json`, `src/core/changelog.js`, `CHANGELOG.md`, และติ๊ก `[x]` ใน `PROJECT_MASTER.md` เพื่อให้ตัว Extension แจ้งเตือนผู้ใช้โดยอัตโนมัติ
5. ห้ามเก็บ API Key ตัวอย่างหรือข้อมูลแชทส่วนตัวไว้ในไฟล์ของ repository
