# Changelog — SillyCore Extension

บันทึกการอัปเดตและประวัติเวอร์ชันทั้งหมดของ SillyCore Native SillyTavern Extension (ซิงก์ตรงกับตัวแจ้งเตือนใน Extension `src/core/changelog.js`)

---

## [v0.2.0] — 2026-12-25 (Phase 2: Writing & Scene Suite + Quick-Bar Mini HUD)

### Added
- **Reply Studio (Wheel v2):** เอนจิน 4-Zone Persona-Locked ดึง Persona Description + แยกตัวอย่างสำนวนผู้เล่น 3–5 เทิร์น + ส่งข้อความล่าสุดของ AI เต็ม 100% (เลิกตัด 800 ตัวอักษร) พร้อมสร้าง 4 ตัวเลือกที่คงคาร์เดิม 100%, รองรับ Quick Guide และปุ่มใส่ช่องพิมพ์/ส่งทันที (`#send_textarea`)
- **Director v2 + Beat Queue:** ดึงปมเรื่อง/คำสัญญาที่ค้างใน Timeline และ Live Scene มาคิดตัวเลือก, ระบบ **Time Skip Auto-Hook** อัปเดตปฏิทินกลาง + บันทึก Timeline + ส่งอีเวนต์ `director:timeskip` และ **Beat Queue** วางคิวเหตุการณ์ล่วงหน้านับถอยหลังเทิร์นอัตโนมัติ
- **Enhance v2 + CoT Safety Guard:** 5 โหมดฉาก 1-Click (`Slow Burn`, `High Drama`, `Mystery`, `Action`, `Slice of Life`) พร้อมสวิตช์ **CoT `<think>` Safety Guard** ป้องกันแท็ก `<think_guide>` หลุดบนโมเดลทั่วไป และซิงก์กับ Master Switch อัตโนมัติ
- **NPC Forge v2 (1-Click Ecosystem Publish):** ป้องกันชื่อซ้ำจากตัวละครเดิมอัตโนมัติ, แท็บ **Quick-Promote** ดึงตัวประกอบจาก Timeline มาขยายประวัติ และกดส่งเข้า `Relations + World KB + Timeline + Native Lorebook` พร้อมกันในปุ่มเดียว
- **Quick-Bar Mini HUD:** แถบปุ่มลัด 1 แถวเหนือช่องพิมพ์แชทของ ST (`SC / Reply / Director / Enhance / NPC / Timeline`) เปิด-ปิดได้ใน Settings → Storage/API

---

## [v0.1.2] — 2026-12-25 (Phase 1.2: Clean App-Launcher Home & Segmented Sub-Tabs)

### Improved
- **Clean Smartphone-Style Home:** เหลือเฉพาะตารางไอคอนแอปพร้อมป้าย `ON/OFF` บนมุมไอคอน (ซ่อนสวิตช์ด่วนเป็นปุ่มเปิด-ปิดได้)
- **Segmented Sub-Tabs:** แยกหน้า Settings และ Timeline เป็นแท็บย่อย ไม่ต้องเลื่อนไถหน้าจอยาวๆ
- **1:1 Preview Parity:** ซิงก์หน้า Preview ให้แสดงผลแบบหน้าต่างกระจกฝ้าเหมือนใน SillyTavern 100% พร้อมปุ่มสลับขนาดจอมือถือ/ปกติ

---

## [v0.1.1] — 2026-12-25 (Phase 1.1: Frosted-Glass App Launcher & Mobile UI Overhaul)

### Changed & Improved
- **App Launcher UI:** เปลี่ยน UI Extension จากแถบข้างเป็นหน้าต่างกระจกฝ้า App Icon Grid (3 คอลัมน์บนมือถือ / 4 คอลัมน์บนเดสก์ท็อป) ให้ความรู้สึกคุ้นเคยและพรีเมียมกว่าสคริปต์ต้นฉบับ
- **Mobile-First Android Layout:** ปรับเป็น Bottom-Sheet (`92dvh`), หัวข้อแถวเดียว `54px`, แถบแจ้งเตือนเวอร์ชันบาง 1 บรรทัด และ iOS-style Toggle Switches (`44x24px`)
- **8 Signature Themes:** รองรับครบ 8 ธีม (`slate`, `sapphire`, `gold`, `emerald`, `midnight`, `pastel`, `lavender`, `mint`) พร้อมตัวเลือกสีใน Settings
- **Root Install Bridge:** เพิ่ม `manifest.json`, `index.js`, `style.css` ที่ root ของ Repository + ปรับ `lorebook.js` ให้รองรับการติดตั้งตรงจาก GitHub URL

---

## [v0.1.0] — 2026-12-25 (Phase 1: Core Foundation & UI Shell)

### Added
- **Native Extension Architecture:** โครงสร้าง GitHub Repo แบบ Vanilla JS ES Modules (Zero Build Step) พร้อม `manifest.json` (`auto_update: true`) และโลโก้ SVG ในตัว
- **Living Documentation:** เอกสารกลาง `PROJECT_MASTER.md` พร้อม Roadmap Checklist และคู่มือรับช่วงต่อสำหรับ AI/นักพัฒนา
- **In-Extension Update Notifier:** แถบแจ้งเตือนเวอร์ชันใหม่และหน้าต่าง *What's New* ที่จำเวอร์ชันล่าสุดที่ผู้ใช้อ่านแล้ว (`lastSeenVersion`)
- **Module Control Center:** สวิตช์เปิด-ปิดจริงครบทั้ง 10 โมดูล (Zero Overhead เมื่อปิด) พร้อมเลือกโหมดการทำงานแยกต่อโมดูล (`Piggyback` / `Separate Lane` / `Manual`)
- **Dual-Lane AI Engine:** รองรับ SillyTavern Connection Profiles แบบแยกเลน (ไม่รบกวนโมเดลหลักที่เสียเงิน), Custom API URL/Key และ Native ST Fallback
- **Single-Pass Piggyback Engine:** สร้างบล็อก `<sillycore_sync>` อัตโนมัติเฉพาะโมดูลที่เปิด, ซ่อนแท็กระหว่าง streaming, แกะ JSON พร้อมตัวซ่อม, เก็บ Swipe-Safe Snapshot `(chatId, messageId, swipeId)` และลบแท็กออกจากข้อความแชท
- **Zero-Cost Thai Memory Recall Engine:** ค้นหาความทรงจำและข้อความเก่าที่ `/hide` ไปแล้วด้วย `Intl.Segmenter('th')` + BM25 + Structured Anchors (`promise`, `quote`, `plan`, `change`, `npc`, `directive`, `milestone`) โดยไม่เสียค่า API เพิ่ม
- **3-Mode Storage Adapter:** เลือกสลับได้ระหว่าง `IndexedDB` (Default — ลื่นสุด), `Hybrid` และ `ST Server File Sync` พร้อมฟีเจอร์คัดลอกความจำเมื่อแตก Branch Chat
- **Native World Info Bridge:** เชื่อม `world-info.js` ของ SillyTavern โดยตรง ไม่ต้องพึ่ง Tavern Helper
- **Unified Injection Inspector:** ดู Prompt จริงที่ฉีดเข้า ST พร้อมตัวนับ Token แยกตามโมดูล
- **Legacy Tavern Helper Importer:** นำเข้าไฟล์ JSON จาก Tavern Helper เดิมพร้อมระบบล้าง API Key ที่หลุดติดมาและกรองข้อมูลขยะอัตโนมัติ
- **Modern Multi-Theme UI Shell:** ดีไซน์ใหม่ 6 ธีม, รองรับมือถือ, Lazy Render เฉพาะแท็บที่เปิด
