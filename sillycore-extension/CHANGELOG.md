# Changelog — SillyCore Extension

บันทึกการอัปเดตและประวัติเวอร์ชันทั้งหมดของ SillyCore Native SillyTavern Extension (ซิงก์ตรงกับตัวแจ้งเตือนใน Extension `src/core/changelog.js`)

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
