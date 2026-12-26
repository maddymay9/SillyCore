# SillyCore — Native SillyTavern Extension

SillyCore คือ Native Third-Party Extension สำหรับ SillyTavern ที่พัฒนาต่อยอดจาก Tavern Helper Script โดยแยกโครงสร้างเป็น **Vanilla JS ES Modules** (ไม่ต้อง build) เพื่อความลื่นไหล เสถียร และรองรับการติดตั้ง/อัปเดตอัตโนมัติผ่าน GitHub

## วิธีติดตั้งใน SillyTavern
1. เปิด SillyTavern ไปที่เมนู **Extensions → Install extension**
2. วางลิงก์ GitHub Repository ของโฟลเดอร์ `sillycore-extension`
3. กด **Install** แล้วรีโหลดหน้าเว็บ SillyTavern
4. กดปุ่ม **SillyCore** ที่แถบเครื่องมือหรือเมนู Extensions เพื่อเปิดศูนย์ควบคุม

## จุดเด่นหลัก
- **Zero-Overhead Master Switches:** เปิด/ปิดได้จริงครบทั้ง 10 โมดูล
- **Dual-Lane + Single-Pass Piggyback:** เลือกให้แต่ละโมดูลคิดรวมในเทิร์นเดียว (ลด request ซ้ำซ้อน) หรือแยกไปใช้ Connection Profile โมเดลราคาถูก
- **Zero-Cost Thai Memory Recall:** ค้นหาความทรงจำสำคัญและข้อความที่ถูก `/hide` ไปแล้วด้วยตัวตัดคำภาษาไทยในเบราว์เซอร์ (`Intl.Segmenter`) + BM25 โดยไม่เสียค่า API เพิ่ม
- **Switchable Storage Adapter:** ค่าเริ่มต้นใช้ IndexedDB เพื่อลดอาการ ST หน่วง/แลค และสลับเป็น Hybrid หรือ Server File Sync ได้ใน Settings
- **In-App What's New:** แจ้งเตือนเวอร์ชันและรายละเอียดอัปเดตทุกครั้งที่มีเวอร์ชันใหม่

ดูรายละเอียดสถาปัตยกรรมและแผนพัฒนาทั้งหมดได้ที่ [`PROJECT_MASTER.md`](./PROJECT_MASTER.md)
