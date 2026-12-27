/**
 * SillyCore — Character-Spy Phone OS Engine (v0.5.2)
 *
 * Core Premise:
 *   Phone is the CHARACTER'S smartphone that the player secretly peeks into ("แอบส่องอยู่เงียบๆ").
 *   Supports Multi-Character Picker, 3 World Modes (single / rpg / manual),
 *   3 Lock Modes (always / axis linked to Relations / roleplay), and 7 Character-Spy Apps + Settings:
 *     1. Chat     (SillyChat — me:true is the character, Hidden Mind Draft, system_notification, Room Discovery)
 *     2. Bank     (SillyBank — Platinum Debit, balance privacy mask, monthly income/expense, Shopping/Chat cross-link)
 *     3. Search   (SillySearch — Character's secret search history + 0-API local World KB search)
 *     4. Feed     (SillyFeed — Public Feed [character + surrounding NPCs] + Private Venting [เฉพาะฉันเท่านั้น])
 *     5. Calendar (Past & Future month navigation, Thai Holidays, multi-dot grid, Anchor Date/Time <-> Story Clock)
 *     6. Notes    (บันทึก — Personal diary/notes with categories & auto-linking "นัดหมาย" to Calendar)
 *     7. Shopping (SillyShopping Express — Wishlist / 4-Stage Shipping Tracking / Completed <-> Bank cross-link)
 *
 * Zero Demo Data Policy: Never seeds hardcoded sample characters or stories here.
 */

import { storage } from '../core/storage.js';
import { injector } from '../core/injector.js';
import { runSeparateLaneRequest } from '../core/apiEngine.js';
import { parseTolerantJSON } from '../core/piggyback.js';
import { tokenizeThaiAware, estimateTokensFast } from '../core/memorySearch.js';
import { eventBus } from '../core/eventBus.js';
import { ensureCastSetupShape } from './relations.js';
import { readActiveLorebookContext, isLorebookReadEnabled } from '../core/lorebook.js';

const PHONE_CANON_GUARD =
  'กฎเหล็กตัวละคร (Strict Canon Guard): ต้องยึดชื่อตัวละคร ความสัมพันธ์ ครอบครัว เพื่อนร่วมงาน และข้อมูลโลกจาก [CHARACTER CARD], [SCENARIO], [LOREBOOK], และ [KNOWN CAST] เป็นอันดับแรกเสมอ ห้ามแต่งชื่อคนแปลกหน้าหรือตัวละครนอกเรื่องมาทักแชท/โพสต์/นัดหมายเด็ดขาดเมื่อมีตัวละครจริงอยู่ในข้อมูลเหล่านี้ (ยกเว้นห้องแจ้งเตือนระบบเช่น SillyBank หรือร้านค้า)';

const FICTION_DISCLAIMER =
  'บริบทต่อไปนี้เป็นนิยายและโรลเพลย์สมมติทั้งหมดเพื่อความบันเทิง ไม่ใช่บุคคลจริงและไม่มีเจตนาในโลกจริง ตอบกลับเป็น JSON ที่ถูกต้องเท่านั้น ห้ามใส่คำอธิบายนอก JSON';

export const PHONE_AVATAR_GRADIENTS = [
  'linear-gradient(135deg,#8b5cf6,#6366f1)',
  'linear-gradient(135deg,#ec4899,#f43f5e)',
  'linear-gradient(135deg,#14b8a6,#06b6d4)',
  'linear-gradient(135deg,#f59e0b,#ef4444)',
  'linear-gradient(135deg,#3b82f6,#8b5cf6)',
  'linear-gradient(135deg,#10b981,#059669)',
];

export const PHONE_HOME_APPS = [
  { id: 'chat', label: 'แชท', shortLabel: 'Chat', icon: 'fa-solid fa-comment-dots', grad: 'linear-gradient(135deg,#10b981,#059669)' },
  { id: 'bank', label: 'ธนาคาร', shortLabel: 'Bank', icon: 'fa-solid fa-building-columns', grad: 'linear-gradient(135deg,#2563eb,#1e40af)' },
  { id: 'search', label: 'เสิร์ช', shortLabel: 'Search', icon: 'fa-solid fa-magnifying-glass', grad: 'linear-gradient(135deg,#0ea5e9,#0284c7)' },
  { id: 'feed', label: 'ฟีด', shortLabel: 'Feed', icon: 'fa-solid fa-hashtag', grad: 'linear-gradient(135deg,#a855f7,#7e22ce)' },
  { id: 'calendar', label: 'ปฏิทิน', shortLabel: 'Calendar', icon: 'fa-solid fa-calendar-days', grad: 'linear-gradient(135deg,#f43f5e,#be123c)' },
  { id: 'notes', label: 'บันทึก', shortLabel: 'Notes', icon: 'fa-solid fa-note-sticky', grad: 'linear-gradient(135deg,#f59e0b,#d97706)' },
  { id: 'shopping', label: 'ช้อปปิ้ง', shortLabel: 'Shop', icon: 'fa-solid fa-bag-shopping', grad: 'linear-gradient(135deg,#f97316,#ea580c)' },
  { id: 'settings', label: 'ตั้งค่า', shortLabel: 'Settings', icon: 'fa-solid fa-gear', grad: 'linear-gradient(135deg,#64748b,#334155)' },
];

export const SHOP_STAGES = [
  { key: 'confirmed', label: 'ยืนยันคำสั่งซื้อแล้ว', short: 'ยืนยัน', pct: 22 },
  { key: 'packing', label: 'ผู้ขายกำลังแพ็คสินค้า', short: 'แพ็คของ', pct: 48 },
  { key: 'transit', label: 'อยู่ระหว่างขนส่ง', short: 'ขนส่ง', pct: 74 },
  { key: 'out', label: 'กำลังนำจ่ายพัสดุ', short: 'นำจ่าย', pct: 92 },
];

export const NOTE_CATEGORIES = [
  { id: 'นัดหมาย', label: 'นัดหมาย', icon: 'fa-solid fa-calendar-check' },
  { id: 'ความลับส่วนตัว', label: 'ความลับส่วนตัว', icon: 'fa-solid fa-user-secret' },
  { id: 'ข้อสังเกต', label: 'ข้อสังเกต', icon: 'fa-solid fa-eye' },
  { id: 'ความในใจ', label: 'ความในใจ', icon: 'fa-solid fa-heart-crack' },
  { id: 'งาน', label: 'งาน', icon: 'fa-solid fa-briefcase' },
  { id: 'ทั่วไป', label: 'ทั่วไป', icon: 'fa-solid fa-feather' },
];

export const CALENDAR_COLORS = [
  { id: 'violet', label: 'ม่วง (หลัก)', hex: '#a78bfa' },
  { id: 'red', label: 'แดง (สำคัญ/วันหยุด)', hex: '#fb7185' },
  { id: 'amber', label: 'ทอง (นัดหมาย)', hex: '#fbbf24' },
  { id: 'green', label: 'เขียว (ส่วนตัว)', hex: '#34d399' },
  { id: 'blue', label: 'ฟ้า (งาน/เรียน)', hex: '#38bdf8' },
  { id: 'pink', label: 'ชมพู (พิเศษ)', hex: '#f472b6' },
  { id: 'slate', label: 'เทา (ทั่วไป)', hex: '#94a3b8' },
];

export const CURRENCY_PRESETS = [
  { symbol: '฿', label: 'บาท (฿)' },
  { symbol: '$', label: 'ดอลลาร์ ($)' },
  { symbol: '¥', label: 'เยน (¥)' },
  { symbol: 'G', label: 'เหรียญทอง (G)' },
];

// ── Thai Calendar & Holidays Engine ──────────────────────────────────────────

export const THAI_MONTH_NAMES = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

export const THAI_MONTH_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

export const THAI_WEEKDAY_SHORT = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export const THAI_FIXED_HOLIDAYS = [
  { month: 1, day: 1, title: 'วันขึ้นปีใหม่', color: 'red' },
  { month: 2, day: 14, title: 'วันวาเลนไทน์', color: 'pink' },
  { month: 4, day: 6, title: 'วันจักรี', color: 'red' },
  { month: 4, day: 13, title: 'วันสงกรานต์', color: 'blue' },
  { month: 4, day: 14, title: 'วันครอบครัว (สงกรานต์)', color: 'blue' },
  { month: 4, day: 15, title: 'วันเถลิงศก (สงกรานต์)', color: 'blue' },
  { month: 5, day: 1, title: 'วันแรงงานแห่งชาติ', color: 'amber' },
  { month: 5, day: 4, title: 'วันฉัตรมงคล', color: 'red' },
  { month: 6, day: 3, title: 'วันเฉลิมพระชนมพรรษาฯ', color: 'red' },
  { month: 7, day: 28, title: 'วันเฉลิมพระชนมพรรษา ร.10', color: 'red' },
  { month: 8, day: 12, title: 'วันแม่แห่งชาติ', color: 'blue' },
  { month: 10, day: 13, title: 'วันนวมินทรมหาราช', color: 'amber' },
  { month: 10, day: 23, title: 'วันปิยมหาราช', color: 'red' },
  { month: 10, day: 31, title: 'วันฮาโลวีน', color: 'violet' },
  { month: 12, day: 5, title: 'วันพ่อแห่งชาติ', color: 'amber' },
  { month: 12, day: 10, title: 'วันรัฐธรรมนูญ', color: 'red' },
  { month: 12, day: 25, title: 'วันคริสต์มาส', color: 'green' },
  { month: 12, day: 31, title: 'วันสิ้นปี', color: 'red' },
];

export const LOY_KRATHONG_DATES = {
  2024: { month: 11, day: 15 },
  2025: { month: 11, day: 5 },
  2026: { month: 11, day: 24 },
  2027: { month: 11, day: 13 },
  2028: { month: 11, day: 2 },
  2029: { month: 11, day: 21 },
  2030: { month: 11, day: 10 },
};

export function pad2(n) {
  return String(Math.max(0, Number(n) || 0)).padStart(2, '0');
}

export function formatMoney(amount, currency = '฿') {
  const num = Number(amount) || 0;
  const formatted = Math.abs(num).toLocaleString('en-US');
  const sign = num < 0 ? '-' : '';
  return currency === 'G' ? `${sign}${formatted} G` : `${sign}${currency}${formatted}`;
}

export function phoneAvatarGradientFor(name = '') {
  const str = String(name || 'X');
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return PHONE_AVATAR_GRADIENTS[h % PHONE_AVATAR_GRADIENTS.length];
}

export function getInitialChar(name = '') {
  const clean = String(name || '?').trim();
  return clean ? clean.charAt(0).toUpperCase() : '?';
}

export function parsePhoneDate(str) {
  const fallback = () => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
  };
  if (!str || typeof str !== 'string') return fallback();
  const s = str.trim();

  // ISO YYYY-MM-DD
  const iso = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    let y = Number(iso[1]);
    if (y > 2400) y -= 543;
    const m = Math.max(1, Math.min(12, Number(iso[2])));
    const d = Math.max(1, Math.min(31, Number(iso[3])));
    return { year: y, month: m, day: d };
  }

  // DD/MM/YYYY
  const slash = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slash) {
    let y = Number(slash[3]);
    if (y > 2400) y -= 543;
    const m = Math.max(1, Math.min(12, Number(slash[2])));
    const d = Math.max(1, Math.min(31, Number(slash[1])));
    return { year: y, month: m, day: d };
  }

  // Thai format e.g. "14 พ.ย. 2569" or "14 พฤศจิกายน 2026"
  for (let idx = 0; idx < 12; idx += 1) {
    const full = THAI_MONTH_NAMES[idx];
    const sh = THAI_MONTH_SHORT[idx];
    if (s.includes(full) || s.includes(sh)) {
      const dayMatch = s.match(/(\d{1,2})/);
      const yearMatch = s.match(/(\d{4})/);
      let y = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();
      if (y > 2400) y -= 543;
      const d = dayMatch ? Math.max(1, Math.min(31, Number(dayMatch[1]))) : 1;
      return { year: y, month: idx + 1, day: d };
    }
  }
  return fallback();
}

export function toIsoDate({ year, month, day }) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function formatThaiDateLabel(isoOrObj, { includeYear = true } = {}) {
  const parsed = typeof isoOrObj === 'string' ? parsePhoneDate(isoOrObj) : isoOrObj;
  if (!parsed) return '';
  const mName = THAI_MONTH_SHORT[(parsed.month || 1) - 1] || '';
  const beYear = (parsed.year || 2026) + 543;
  return includeYear ? `${parsed.day} ${mName} ${beYear}` : `${parsed.day} ${mName}`;
}

export function getThaiHolidaysForMonth(month, year) {
  const list = [];
  for (const h of THAI_FIXED_HOLIDAYS) {
    if (h.month === month) {
      list.push({
        id: `hol_${year}_${pad2(month)}_${pad2(h.day)}`,
        date: `${year}-${pad2(month)}-${pad2(h.day)}`,
        time: 'ตลอดวัน',
        title: h.title,
        color: h.color || 'red',
        category: 'วันหยุด/เทศกาล',
        note: 'วันสำคัญตามปฏิทินไทย',
        isHoliday: true,
      });
    }
  }
  const lk = LOY_KRATHONG_DATES[year];
  if (lk && lk.month === month) {
    list.push({
      id: `hol_lk_${year}`,
      date: `${year}-${pad2(lk.month)}-${pad2(lk.day)}`,
      time: 'ค่ำ',
      title: 'วันลอยกระทง',
      color: 'amber',
      category: 'เทศกาล',
      note: 'คืนวันเพ็ญเดือนสิบสอง',
      isHoliday: true,
    });
  }
  return list;
}

export function shiftMonth(year, month, delta) {
  const total = year * 12 + (month - 1) + delta;
  const nextYear = Math.floor(total / 12);
  const nextMonth = ((total % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

export function getCalendarMonthRange(curDateStr, monthsBefore = 2, monthsAfter = 2) {
  const cur = parsePhoneDate(curDateStr);
  const before = Math.max(0, Math.min(6, Number(monthsBefore) ?? 2));
  const after = Math.max(0, Math.min(6, Number(monthsAfter) ?? 2));
  const minM = shiftMonth(cur.year, cur.month, -before);
  const maxM = shiftMonth(cur.year, cur.month, after);
  const months = [];
  for (let d = -before; d <= after; d += 1) {
    months.push(shiftMonth(cur.year, cur.month, d));
  }
  return { cur, min: minM, max: maxM, months };
}

export function isMonthInRange(year, month, range) {
  const val = year * 12 + (month - 1);
  const minV = range.min.year * 12 + (range.min.month - 1);
  const maxV = range.max.year * 12 + (range.max.month - 1);
  return val >= minV && val <= maxV;
}

export function getShipStageIndex(stageText = '') {
  const s = String(stageText || '').toLowerCase();
  if (s.includes('นำจ่าย') || s.includes('out') || s.includes('ส่งถึงหน้าบ้าน') || s.includes('กำลังจัดส่งถึง')) return 3;
  if (s.includes('ขนส่ง') || s.includes('transit') || s.includes('ศูนย์คัดแยก') || s.includes('ระหว่างทาง')) return 2;
  if (s.includes('แพ็ค') || s.includes('pack') || s.includes('เตรียมพัสดุ')) return 1;
  return 0;
}

export function generateTrackingCode() {
  const digits = String(Math.floor(100000000 + Math.random() * 899999999));
  return `SLS${digits}TH`;
}

// ── Schema Normalization (Backward Compatible) ───────────────────────────────

export function createEmptyCharPhoneData(charName = '') {
  const now = new Date();
  const isoToday = toIsoDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() });
  return {
    guessedTime: '20:30',
    guessedDate: formatThaiDateLabel(isoToday, { includeYear: false }),
    anchorDate: isoToday,
    anchorTime: '20:30',
    lastRefreshedAt: 0,
    rooms: [],
    searchHistory: [],
    feed: {
      publicPosts: [],
      privatePosts: [],
    },
    shopping: {
      wishlist: [],
      shipping: [],
      completed: [],
    },
    notes: [],
    bank: {
      balance: 0,
      holderName: charName || '',
      accountNo: 'xxx-x-x0000-x',
      bankName: 'SillyBank',
      currency: '฿',
      monthlyIncome: 0,
      monthlyExpense: 0,
      transactions: [],
      linkedShippingIds: [],
      linkedNotificationKeys: [],
    },
    calendar: {
      events: [],
      linkedNoteIds: [],
    },
  };
}

export function ensureCharPhoneData(raw = {}, charName = '') {
  const base = createEmptyCharPhoneData(charName);
  const c = raw && typeof raw === 'object' ? raw : {};
  const feedRaw = c.feed && typeof c.feed === 'object' ? c.feed : {};
  const shopRaw = c.shopping && typeof c.shopping === 'object' ? c.shopping : {};
  const bankRaw = c.bank && typeof c.bank === 'object' ? c.bank : {};
  const calRaw = c.calendar && typeof c.calendar === 'object' ? c.calendar : {};

  return {
    guessedTime: String(c.guessedTime || c.anchorTime || base.guessedTime),
    guessedDate: String(c.guessedDate || base.guessedDate),
    anchorDate: String(c.anchorDate || base.anchorDate),
    anchorTime: String(c.anchorTime || c.guessedTime || base.anchorTime),
    lastRefreshedAt: Number(c.lastRefreshedAt) || 0,
    rooms: Array.isArray(c.rooms) ? c.rooms : [],
    searchHistory: Array.isArray(c.searchHistory) ? c.searchHistory : [],
    feed: {
      publicPosts: Array.isArray(feedRaw.publicPosts) ? feedRaw.publicPosts : [],
      privatePosts: Array.isArray(feedRaw.privatePosts) ? feedRaw.privatePosts : [],
    },
    shopping: {
      wishlist: Array.isArray(shopRaw.wishlist) ? shopRaw.wishlist : [],
      shipping: Array.isArray(shopRaw.shipping) ? shopRaw.shipping : [],
      completed: Array.isArray(shopRaw.completed) ? shopRaw.completed : [],
    },
    notes: Array.isArray(c.notes) ? c.notes : [],
    bank: {
      balance: typeof bankRaw.balance === 'number' ? bankRaw.balance : base.bank.balance,
      holderName: String(bankRaw.holderName || charName || base.bank.holderName),
      accountNo: String(bankRaw.accountNo || base.bank.accountNo),
      bankName: String(bankRaw.bankName || base.bank.bankName),
      currency: String(bankRaw.currency || base.bank.currency),
      monthlyIncome: Number(bankRaw.monthlyIncome) || 0,
      monthlyExpense: Number(bankRaw.monthlyExpense) || 0,
      transactions: Array.isArray(bankRaw.transactions) ? bankRaw.transactions : [],
      linkedShippingIds: Array.isArray(bankRaw.linkedShippingIds) ? bankRaw.linkedShippingIds : [],
      linkedNotificationKeys: Array.isArray(bankRaw.linkedNotificationKeys) ? bankRaw.linkedNotificationKeys : [],
    },
    calendar: {
      events: Array.isArray(calRaw.events) ? calRaw.events : [],
      linkedNoteIds: Array.isArray(calRaw.linkedNoteIds) ? calRaw.linkedNoteIds : [],
    },
  };
}

export function ensurePhoneShape(raw = {}) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const characters = Array.isArray(p.characters)
    ? p.characters
        .filter((ch) => ch && typeof ch === 'object' && ch.name)
        .map((ch) => ({
          id: String(ch.id || `pchar_${Date.now()}`),
          name: String(ch.name).trim(),
          roleNote: String(ch.roleNote || ''),
          unlockMode: ['always', 'axis', 'roleplay'].includes(ch.unlockMode) ? ch.unlockMode : 'always',
          unlockCondition: ch.unlockCondition && typeof ch.unlockCondition === 'object' ? ch.unlockCondition : null,
          isUnlocked: ch.isUnlocked !== false,
          manual: Boolean(ch.manual),
          createdAt: Number(ch.createdAt) || Date.now(),
        }))
    : [];

  const byCharRaw = p.byChar && typeof p.byChar === 'object' ? p.byChar : {};
  /** @type {Record<string, any>} */
  const byChar = {};
  for (const ch of characters) {
    byChar[ch.id] = ensureCharPhoneData(byCharRaw[ch.id], ch.name);
  }
  for (const [k, v] of Object.entries(byCharRaw)) {
    if (!byChar[k]) byChar[k] = ensureCharPhoneData(v);
  }

  let activeCharId = String(p.activeCharId || '');
  if (activeCharId && !characters.some((c) => c.id === activeCharId)) {
    activeCharId = characters[0]?.id || '';
  }

  const cfg = p.config && typeof p.config === 'object' ? p.config : {};
  return {
    worldMode: ['single', 'rpg', 'manual'].includes(p.worldMode) ? p.worldMode : null,
    activeCharId,
    affectsRoleplay: p.affectsRoleplay !== false,
    characters,
    byChar,
    config: {
      calendarMonthsBefore: Number.isFinite(Number(cfg.calendarMonthsBefore))
        ? Math.max(0, Math.min(6, Number(cfg.calendarMonthsBefore)))
        : 2,
      calendarMonthsAfter: Number.isFinite(Number(cfg.calendarMonthsAfter))
        ? Math.max(0, Math.min(6, Number(cfg.calendarMonthsAfter)))
        : 2,
      maxRoomsPerChar: Number(cfg.maxRoomsPerChar) || 5,
      maxSearchEntries: Number(cfg.maxSearchEntries) || 12,
      maxFeedPosts: Number(cfg.maxFeedPosts) || 8,
      maxShoppingItems: Number(cfg.maxShoppingItems) || 8,
      maxNotesItems: Number(cfg.maxNotesItems) || 8,
      maxBankTx: Number(cfg.maxBankTx) || 12,
      tokenBudget: Math.max(150, Math.min(4000, Number(cfg.tokenBudget) || 320)),
      aiMaxTokens: Math.max(1024, Math.min(32768, Number(cfg.aiMaxTokens) || 4096)),
      contextTokenBudget: Math.max(1500, Math.min(24000, Number(cfg.contextTokenBudget) || 6000)),
      scanDepth: Math.max(4, Math.min(60, Number(cfg.scanDepth) || 25)),
      useDesc: cfg.useDesc !== false,
      useLorebook: cfg.useLorebook !== false,
    },
  };
}

export function getActivePhoneChar(phoneRaw) {
  const phone = ensurePhoneShape(phoneRaw);
  const char = phone.characters.find((c) => c.id === phone.activeCharId) || phone.characters[0] || null;
  if (!char) return { phone, char: null, charData: null };
  const charData = ensureCharPhoneData(phone.byChar[char.id], char.name);
  phone.byChar[char.id] = charData;
  return { phone, char, charData };
}

export function getCharPhoneStats(charDataRaw) {
  const c = ensureCharPhoneData(charDataRaw);
  const draftCount = c.rooms.filter((r) => String(r.draft || '').trim()).length;
  const unreadChats = c.rooms.reduce((sum, r) => sum + (Number(r.unread) || 0), 0);
  const shippingCount = c.shopping.shipping.length;
  const privatePostsCount = c.feed.privatePosts.length;
  const notesCount = c.notes.length;
  const upcomingEventsCount = c.calendar.events.length;
  return {
    roomsCount: c.rooms.length,
    draftCount,
    unreadChats,
    shippingCount,
    wishlistCount: c.shopping.wishlist.length,
    completedCount: c.shopping.completed.length,
    privatePostsCount,
    publicPostsCount: c.feed.publicPosts.length,
    notesCount,
    searchCount: c.searchHistory.length,
    upcomingEventsCount,
  };
}

// ── Character Picker, World Mode & Lock Logic ────────────────────────────────

export function getPhoneCharUnlockStatus(char, relationsNpcs = []) {
  if (!char) return { unlocked: false, reason: 'ไม่พบตัวละคร' };
  if (char.unlockMode === 'always' || char.isUnlocked) {
    return { unlocked: true, reason: 'ปลดล็อกแล้ว' };
  }
  if (char.unlockMode === 'roleplay') {
    return {
      unlocked: Boolean(char.isUnlocked),
      reason: 'ล็อกอยู่ — ต้องได้รับอนุญาตหรือแอบรู้รหัสผ่านในเนื้อเรื่อง (หรือแตะปลดล็อกเอง)',
    };
  }
  if (char.unlockMode === 'axis' && char.unlockCondition) {
    const cond = char.unlockCondition;
    const targetName = String(char.name || '').trim().toLowerCase();
    const npc = (Array.isArray(relationsNpcs) ? relationsNpcs : []).find(
      (n) => String(n.name || '').trim().toLowerCase() === targetName
    );
    const axisKey = cond.axisId || 'trust';
    const currentVal = Number(npc?.axes?.[axisKey] ?? npc?.stats?.[axisKey] ?? 0);
    const threshold = Number(cond.value ?? 50);
    const op = cond.operator || '>=';
    const passed =
      op === '>=' ? currentVal >= threshold :
      op === '>' ? currentVal > threshold :
      op === '<=' ? currentVal <= threshold :
      currentVal < threshold;
    return {
      unlocked: passed,
      reason: passed
        ? `ผ่านเงื่อนไข ${axisKey} (${currentVal} ${op} ${threshold})`
        : `ต้องมีค่า ${axisKey} ${op} ${threshold} (ปัจจุบัน ${currentVal})`,
      currentVal,
      threshold,
    };
  }
  return { unlocked: true, reason: 'เปิดใช้งานอยู่' };
}

export function setPhoneWorldMode(phoneRaw, worldMode) {
  const phone = ensurePhoneShape(phoneRaw);
  phone.worldMode = ['single', 'rpg', 'manual'].includes(worldMode) ? worldMode : 'single';
  return phone;
}

export function addPhoneChar(phoneRaw, { name = '', roleNote = '', unlockMode = 'always', unlockCondition = null, manual = true } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cleanName = String(name || '').trim();
  if (!cleanName) return { phone, added: null };

  const existing = phone.characters.find((c) => c.name.toLowerCase() === cleanName.toLowerCase());
  if (existing) {
    phone.activeCharId = existing.id;
    return { phone, added: existing, duplicate: true };
  }

  const id = `pchar_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    id,
    name: cleanName,
    roleNote: String(roleNote || '').trim(),
    unlockMode: ['always', 'axis', 'roleplay'].includes(unlockMode) ? unlockMode : 'always',
    unlockCondition: unlockCondition || null,
    isUnlocked: unlockMode === 'always',
    manual: Boolean(manual),
    createdAt: Date.now(),
  };
  phone.characters.push(entry);
  phone.byChar[id] = createEmptyCharPhoneData(cleanName);
  if (!phone.activeCharId) phone.activeCharId = id;
  if (!phone.worldMode) phone.worldMode = phone.characters.length > 1 ? 'rpg' : 'single';
  return { phone, added: entry, duplicate: false };
}

export function removePhoneChar(phoneRaw, charId) {
  const phone = ensurePhoneShape(phoneRaw);
  phone.characters = phone.characters.filter((c) => c.id !== charId);
  delete phone.byChar[charId];
  if (phone.activeCharId === charId) {
    phone.activeCharId = phone.characters[0]?.id || '';
  }
  return phone;
}

export function renamePhoneChar(phoneRaw, charId, nextName, nextRoleNote) {
  const phone = ensurePhoneShape(phoneRaw);
  const target = phone.characters.find((c) => c.id === charId);
  if (!target) return phone;
  const clean = String(nextName || '').trim();
  if (clean) {
    target.name = clean;
    if (phone.byChar[charId]?.bank) {
      phone.byChar[charId].bank.holderName = clean;
    }
  }
  if (typeof nextRoleNote === 'string') {
    target.roleNote = nextRoleNote.trim();
  }
  return phone;
}

export function updatePhoneCharUnlock(phoneRaw, charId, { unlockMode, unlockCondition, isUnlocked } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const target = phone.characters.find((c) => c.id === charId);
  if (!target) return phone;
  if (['always', 'axis', 'roleplay'].includes(unlockMode)) target.unlockMode = unlockMode;
  if (unlockCondition !== undefined) target.unlockCondition = unlockCondition;
  if (typeof isUnlocked === 'boolean') target.isUnlocked = isUnlocked;
  if (target.unlockMode === 'always') target.isUnlocked = true;
  return phone;
}

export function togglePhoneCharManualUnlock(phoneRaw, charId) {
  const phone = ensurePhoneShape(phoneRaw);
  const target = phone.characters.find((c) => c.id === charId);
  if (!target) return phone;
  target.isUnlocked = !target.isUnlocked;
  return phone;
}

export function clearAllPhoneDataForChar(phoneRaw, charId) {
  const phone = ensurePhoneShape(phoneRaw);
  const target = phone.characters.find((c) => c.id === charId);
  if (!target) return phone;
  phone.byChar[charId] = createEmptyCharPhoneData(target.name);
  return phone;
}

export function syncPhoneCharsFromCast(phoneRaw, relationsRaw = [], castSetupRaw = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cast = ensureCastSetupShape(castSetupRaw);
  const existingNames = new Set(phone.characters.map((c) => c.name.toLowerCase()));
  let addedCount = 0;

  const tryAdd = (name, roleNote) => {
    const clean = String(name || '').trim();
    if (!clean || existingNames.has(clean.toLowerCase())) return;
    existingNames.add(clean.toLowerCase());
    const id = `pchar_sync_${Date.now()}_${addedCount}`;
    phone.characters.push({
      id,
      name: clean,
      roleNote: roleNote || '',
      unlockMode: 'always',
      unlockCondition: null,
      isUnlocked: true,
      manual: false,
      createdAt: Date.now(),
    });
    phone.byChar[id] = createEmptyCharPhoneData(clean);
    addedCount += 1;
  };

  for (const name of cast.mainChars || []) {
    tryAdd(name, 'ตัวละครหลัก (Cast)');
  }
  for (const npc of Array.isArray(relationsRaw) ? relationsRaw : []) {
    if (npc?.name) {
      tryAdd(npc.name, npc.relationship || npc.role || 'ตัวละครจาก Relations');
    }
  }
  if (!phone.activeCharId && phone.characters.length) {
    phone.activeCharId = phone.characters[0].id;
  }
  if (!phone.worldMode && phone.characters.length) {
    phone.worldMode = phone.characters.length > 1 ? 'rpg' : 'single';
  }
  return { phone, addedCount };
}

// ── App 1: SillyChat (Character-POV) ─────────────────────────────────────────

export function addPhoneRoom(phoneRaw, charId, { name = '', type = 'dm', relation = '', members = [] } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const cleanName = String(name || '').trim();
  if (!cleanName) return { phone, room: null };

  const room = {
    id: `room_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: cleanName,
    type: ['dm', 'group', 'system'].includes(type) ? type : 'dm',
    relation: String(relation || (type === 'system' ? 'ระบบแจ้งเตือนอัตโนมัติ' : '')).trim(),
    members: Array.isArray(members) ? members : [],
    unread: 0,
    draft: '',
    messages: [],
    updatedAt: Date.now(),
  };
  cData.rooms.unshift(room);
  phone.byChar[charId] = cData;
  return { phone, room };
}

export function removePhoneRoom(phoneRaw, charId, roomId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  cData.rooms = cData.rooms.filter((r) => r.id !== roomId);
  phone.byChar[charId] = cData;
  return phone;
}

export function markPhoneRoomRead(phoneRaw, charId, roomId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const room = cData.rooms.find((r) => r.id === roomId);
  if (room) room.unread = 0;
  phone.byChar[charId] = cData;
  return phone;
}

export function appendPhoneChatMessage(
  phoneRaw,
  charId,
  roomId,
  { sender = '', text = '', me = false, kind = 'chat', time = '' } = {}
) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const room = cData.rooms.find((r) => r.id === roomId);
  const cleanText = String(text || '').trim();
  if (!room || !cleanText) return phone;

  const msg = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    sender: String(sender || (me ? 'เจ้าของเครื่อง' : room.name)),
    text: cleanText,
    me: Boolean(me),
    kind: kind === 'system_notification' ? 'system_notification' : 'chat',
    time: String(time || cData.guessedTime || '20:30'),
    ts: Date.now(),
  };
  room.messages = [...(room.messages || []), msg].slice(-40);
  room.updatedAt = Date.now();
  phone.byChar[charId] = cData;
  return phone;
}

export function setPhoneRoomDraft(phoneRaw, charId, roomId, draftText = '') {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const room = cData.rooms.find((r) => r.id === roomId);
  if (room) room.draft = String(draftText || '').trim();
  phone.byChar[charId] = cData;
  return phone;
}

// ── App 2: SillySearch (Character's Secret Searches + Local World Search) ────

export function addPhoneSearchEntry(phoneRaw, charId, { query = '', category = 'ทั่วไป', snippet = '', time = '' } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const q = String(query || '').trim();
  if (!q) return phone;

  cData.searchHistory.unshift({
    id: `srch_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    query: q,
    category: String(category || 'ทั่วไป'),
    snippet: String(snippet || ''),
    time: String(time || cData.guessedTime || '20:30'),
  });
  cData.searchHistory = cData.searchHistory.slice(0, phone.config.maxSearchEntries || 12);
  phone.byChar[charId] = cData;
  return phone;
}

export function searchInWorldLocal(query, { worldState = {}, timeline = {}, hiddenArchive = /** @type {any[]} */ ([]) } = {}) {
  const tokens = tokenizeThaiAware(query);
  if (!tokens.length) return [];
  const hits = [];

  const scoreText = (text = '') => {
    const hay = String(text || '').toLowerCase();
    let score = 0;
    for (const tk of tokens) {
      if (hay.includes(tk)) score += 2;
    }
    return score;
  };

  for (const loc of worldState?.locations || []) {
    const sc = scoreText(`${loc.name} ${loc.description || ''} ${(loc.subRooms || []).map((r) => r.name).join(' ')}`);
    if (sc > 0) {
      hits.push({
        source: 'สถานที่ในโลก',
        title: loc.name,
        snippet: loc.description || 'ข้อมูลสถานที่จาก World State',
        score: sc,
      });
    }
  }
  for (const anc of timeline?.anchors || []) {
    const sc = scoreText(`${anc.text} ${(anc.tags || []).join(' ')}`);
    if (sc > 0) {
      hits.push({
        source: 'Timeline',
        title: anc.storyDate || 'บันทึกเหตุการณ์',
        snippet: anc.text,
        score: sc,
      });
    }
  }
  for (const arc of Array.isArray(hiddenArchive) ? hiddenArchive : []) {
    const sc = scoreText(`${arc.title || ''} ${arc.summary || ''}`);
    if (sc > 0) {
      hits.push({
        source: 'Archive',
        title: arc.title || 'เหตุการณ์เก่า',
        snippet: arc.summary || '',
        score: sc,
      });
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 6);
}

// ── App 3: SillyFeed (Public + Private Venting) ──────────────────────────────

export function addPhoneFeedPost(
  phoneRaw,
  charId,
  { scope = 'public', author = '', handle = '', text = '', time = '', likes = 0, reposts = 0, isCharPost = true, comments = [] } = {}
) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const cleanText = String(text || '').trim();
  if (!cleanText) return phone;

  const entry = {
    id: `post_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    author: String(author || 'เจ้าของเครื่อง'),
    handle: String(handle || (isCharPost ? '@owner' : '@user')),
    text: cleanText,
    time: String(time || cData.guessedTime || 'เมื่อสักครู่'),
    likes: Number(likes) || 0,
    reposts: Number(reposts) || 0,
    liked: false,
    reposted: false,
    isCharPost: Boolean(isCharPost),
    comments: Array.isArray(comments) ? comments : [],
  };

  if (scope === 'private') {
    cData.feed.privatePosts.unshift(entry);
    cData.feed.privatePosts = cData.feed.privatePosts.slice(0, phone.config.maxFeedPosts || 8);
  } else {
    cData.feed.publicPosts.unshift(entry);
    cData.feed.publicPosts = cData.feed.publicPosts.slice(0, phone.config.maxFeedPosts || 8);
  }
  phone.byChar[charId] = cData;
  return phone;
}

export function togglePhoneFeedLike(phoneRaw, charId, postId, scope = 'public') {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const list = scope === 'private' ? cData.feed.privatePosts : cData.feed.publicPosts;
  const post = list.find((p) => p.id === postId);
  if (post) {
    post.liked = !post.liked;
    post.likes = Math.max(0, (Number(post.likes) || 0) + (post.liked ? 1 : -1));
  }
  phone.byChar[charId] = cData;
  return phone;
}

export function togglePhoneFeedRepost(phoneRaw, charId, postId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const post = cData.feed.publicPosts.find((p) => p.id === postId);
  if (post) {
    post.reposted = !post.reposted;
    post.reposts = Math.max(0, (Number(post.reposts) || 0) + (post.reposted ? 1 : -1));
  }
  phone.byChar[charId] = cData;
  return phone;
}

// ── App 4: SillyShopping Express (Wishlist / Shipping 4-Stage / Completed) ───

export function addWishlistItem(phoneRaw, charId, { name = '', price = 0, shop = 'SillyMall', rating = '4.9', note = '' } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const cleanName = String(name || '').trim();
  if (!cleanName) return phone;

  cData.shopping.wishlist.unshift({
    id: `wish_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name: cleanName,
    price: Math.max(0, Number(price) || 0),
    shop: String(shop || 'SillyMall'),
    rating: String(rating || '4.9'),
    note: String(note || ''),
  });
  cData.shopping.wishlist = cData.shopping.wishlist.slice(0, phone.config.maxShoppingItems || 8);
  phone.byChar[charId] = cData;
  return phone;
}

export function orderWishlistToShipping(phoneRaw, charId, wishId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const idx = cData.shopping.wishlist.findIndex((w) => w.id === wishId);
  if (idx < 0) return { phone, ordered: null };

  const [item] = cData.shopping.wishlist.splice(idx, 1);
  const shipId = `ship_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const order = {
    id: shipId,
    name: item.name,
    price: Number(item.price) || 0,
    shop: item.shop || 'SillyMall',
    trackingNo: generateTrackingCode(),
    stage: SHOP_STAGES[0].label,
    detail: 'ร้านค้ารับคำสั่งซื้อและกำลังเตรียมจัดส่ง',
    eta: 'ภายใน 2 วัน',
    orderedAt: `${cData.guessedDate} ${cData.guessedTime}`.trim(),
  };
  cData.shopping.shipping.unshift(order);

  // Auto cross-link to SillyBank
  if (order.price > 0) {
    cData.bank.balance = Math.max(0, (Number(cData.bank.balance) || 0) - order.price);
    cData.bank.monthlyExpense = (Number(cData.bank.monthlyExpense) || 0) + order.price;
    cData.bank.transactions.unshift({
      id: `tx_shop_${Date.now()}`,
      type: 'out',
      title: `SillyShopping · ${order.name}`,
      amount: order.price,
      time: `${cData.guessedDate} ${cData.guessedTime}`.trim(),
      note: `เลขพัสดุ ${order.trackingNo}`,
      source: 'shopping',
    });
    cData.bank.transactions = cData.bank.transactions.slice(0, phone.config.maxBankTx || 12);
    if (!cData.bank.linkedShippingIds.includes(shipId)) {
      cData.bank.linkedShippingIds.push(shipId);
    }
  }

  phone.byChar[charId] = cData;
  return { phone, ordered: order };
}

export function advanceShippingItem(phoneRaw, charId, shipId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const idx = cData.shopping.shipping.findIndex((s) => s.id === shipId);
  if (idx < 0) return { phone, completed: false };

  const item = cData.shopping.shipping[idx];
  const curStageIdx = getShipStageIndex(item.stage);
  if (curStageIdx < SHOP_STAGES.length - 1) {
    const next = SHOP_STAGES[curStageIdx + 1];
    item.stage = next.label;
    item.detail =
      curStageIdx + 1 === 1 ? 'ร้านค้าแพ็คสินค้าลงกล่องเรียบร้อย รอขนส่งเข้ารับ' :
      curStageIdx + 1 === 2 ? 'พัสดุถึงศูนย์คัดแยกปลายทางแล้ว' :
      'พนักงานขนส่งกำลังนำจ่ายพัสดุถึงที่อยู่ผู้รับ';
    item.eta = curStageIdx + 1 === 3 ? 'วันนี้' : 'พรุ่งนี้';
    phone.byChar[charId] = cData;
    return { phone, completed: false, item };
  }

  // Final stage -> Move to Completed
  cData.shopping.shipping.splice(idx, 1);
  const doneItem = {
    id: `done_${Date.now()}`,
    name: item.name,
    price: item.price,
    shop: item.shop,
    trackingNo: item.trackingNo,
    deliveredAt: `${cData.guessedDate} ${cData.guessedTime}`.trim(),
    review: 'ได้รับพัสดุครบถ้วนแล้ว',
  };
  cData.shopping.completed.unshift(doneItem);
  cData.shopping.completed = cData.shopping.completed.slice(0, phone.config.maxShoppingItems || 8);
  phone.byChar[charId] = cData;
  return { phone, completed: true, item: doneItem };
}

// ── App 5: Notes (บันทึก — Warm Amber Personal Diary) ────────────────────────

export function addPhoneNote(phoneRaw, charId, { title = '', body = '', category = 'ความในใจ', updatedTime = '' } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return { phone, note: null };

  const note = {
    id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title: cleanTitle,
    body: String(body || '').trim(),
    category: String(category || 'ทั่วไป'),
    updatedTime: String(updatedTime || `${cData.guessedDate} ${cData.guessedTime}`.trim()),
  };
  cData.notes.unshift(note);
  cData.notes = cData.notes.slice(0, phone.config.maxNotesItems || 8);

  // Auto-link appointment notes ("นัดหมาย") into Calendar
  if (note.category.includes('นัดหมาย') && !cData.calendar.linkedNoteIds.includes(note.id)) {
    cData.calendar.events.unshift({
      id: `evt_note_${Date.now()}`,
      date: cData.anchorDate || toIsoDate(parsePhoneDate('')),
      time: cData.guessedTime || '18:00',
      title: note.title,
      color: 'amber',
      category: 'นัดหมาย (จากบันทึก)',
      note: note.body || 'ซิงค์อัตโนมัติจากแอพบันทึก',
    });
    cData.calendar.linkedNoteIds.push(note.id);
  }

  phone.byChar[charId] = cData;
  return { phone, note };
}

export function deletePhoneNote(phoneRaw, charId, noteId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  cData.notes = cData.notes.filter((n) => n.id !== noteId);
  phone.byChar[charId] = cData;
  return phone;
}

// ── App 6: SillyBank (Platinum Debit + Cashflow + Cross-Link) ────────────────

export function addPhoneBankTransaction(phoneRaw, charId, { type = 'out', title = '', amount = 0, note = '', time = '' } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const amt = Math.abs(Number(amount) || 0);
  if (!amt || !String(title || '').trim()) return phone;

  const isOut = type === 'out';
  cData.bank.balance = isOut
    ? Math.max(0, (Number(cData.bank.balance) || 0) - amt)
    : (Number(cData.bank.balance) || 0) + amt;

  if (isOut) cData.bank.monthlyExpense = (Number(cData.bank.monthlyExpense) || 0) + amt;
  else cData.bank.monthlyIncome = (Number(cData.bank.monthlyIncome) || 0) + amt;

  cData.bank.transactions.unshift({
    id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    type: isOut ? 'out' : 'in',
    title: String(title).trim(),
    amount: amt,
    time: String(time || `${cData.guessedDate} ${cData.guessedTime}`.trim()),
    note: String(note || '').trim(),
  });
  cData.bank.transactions = cData.bank.transactions.slice(0, phone.config.maxBankTx || 12);
  phone.byChar[charId] = cData;
  return phone;
}

export function syncBankFromShoppingAndChat(phoneRaw, charId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  let synced = 0;

  // Cross-link any unlinked shipping orders into Bank transactions
  for (const ord of cData.shopping.shipping || []) {
    if (!ord?.id || cData.bank.linkedShippingIds.includes(ord.id)) continue;
    const price = Number(ord.price) || 0;
    if (price > 0) {
      cData.bank.transactions.unshift({
        id: `tx_link_${ord.id}`,
        type: 'out',
        title: `SillyShopping · ${ord.name}`,
        amount: price,
        time: ord.orderedAt || cData.guessedDate,
        note: `เลขพัสดุ ${ord.trackingNo || '-'}`,
        source: 'shopping',
      });
      cData.bank.monthlyExpense = (Number(cData.bank.monthlyExpense) || 0) + price;
      cData.bank.linkedShippingIds.push(ord.id);
      synced += 1;
    }
  }
  cData.bank.transactions = cData.bank.transactions.slice(0, phone.config.maxBankTx || 12);
  phone.byChar[charId] = cData;
  return { phone, synced };
}

// ── App 7: Calendar & Anchor Date/Time ───────────────────────────────────────

export function addPhoneCalendarEvent(
  phoneRaw,
  charId,
  { date = '', time = '18:00', title = '', color = 'violet', category = 'นัดหมาย', note = '' } = {}
) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) return { phone, event: null };

  const parsed = parsePhoneDate(date || cData.anchorDate);
  const evt = {
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    date: toIsoDate(parsed),
    time: String(time || '18:00').trim(),
    title: cleanTitle,
    color: CALENDAR_COLORS.some((c) => c.id === color) ? color : 'violet',
    category: String(category || 'นัดหมาย').trim(),
    note: String(note || '').trim(),
  };
  cData.calendar.events.unshift(evt);
  phone.byChar[charId] = cData;
  return { phone, event: evt };
}

export function deletePhoneCalendarEvent(phoneRaw, charId, eventId) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  cData.calendar.events = cData.calendar.events.filter((e) => e.id !== eventId);
  phone.byChar[charId] = cData;
  return phone;
}

export function setPhoneAnchorDateTime(phoneRaw, charId, { anchorDate, anchorTime } = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  const cData = ensureCharPhoneData(phone.byChar[charId]);
  if (anchorDate) {
    const parsed = parsePhoneDate(anchorDate);
    cData.anchorDate = toIsoDate(parsed);
    cData.guessedDate = formatThaiDateLabel(parsed, { includeYear: false });
  }
  if (anchorTime) {
    cData.anchorTime = String(anchorTime).trim();
    cData.guessedTime = cData.anchorTime;
  }
  phone.byChar[charId] = cData;
  return phone;
}

// ── Roleplay Injection Builder (Affects Roleplay Toggle) ─────────────────────

export function buildPhoneDirective(phoneRaw, storyClock = {}) {
  const phone = ensurePhoneShape(phoneRaw);
  if (!phone.affectsRoleplay) {
    return { text: '', tokens: 0, activeName: '', itemCount: 0 };
  }
  const { char, charData } = getActivePhoneChar(phone);
  if (!char || !charData) return { text: '', tokens: 0, activeName: '', itemCount: 0 };

  const lines = [];
  const clockText = [charData.guessedDate || storyClock?.date, charData.guessedTime || storyClock?.time]
    .filter(Boolean)
    .join(' ');
  lines.push(`[Phone Activity — ${char.name}${clockText ? ` · ${clockText}` : ''}]`);

  // Recent room drafts / unread chats
  const drafts = charData.rooms.filter((r) => String(r.draft || '').trim()).slice(0, 2);
  for (const r of drafts) {
    lines.push(`• ร่างข้อความค้างถึง "${r.name}" (ยังไม่กล้าส่ง): "${String(r.draft).slice(0, 80)}"`);
  }

  // Latest secret searches
  const topSearch = charData.searchHistory[0];
  if (topSearch) {
    lines.push(`• ค้นหาลับล่าสุด: "${topSearch.query}"`);
  }

  // Latest private venting post
  const privPost = charData.feed.privatePosts[0];
  if (privPost) {
    lines.push(`• ระบายส่วนตัว (เฉพาะฉัน): "${String(privPost.text).slice(0, 85)}"`);
  }

  // Shipping parcels
  if (charData.shopping.shipping.length) {
    const sh = charData.shopping.shipping[0];
    lines.push(`• พัสดุรอจัดส่ง: ${sh.name} (${sh.stage})`);
  }

  // Latest note
  if (charData.notes[0]) {
    lines.push(`• บันทึกล่าสุด [${charData.notes[0].category}]: ${charData.notes[0].title}`);
  }

  // Upcoming calendar event
  const todayIso = charData.anchorDate || toIsoDate(parsePhoneDate(''));
  const nextEvt = charData.calendar.events.find((e) => e.date >= todayIso) || charData.calendar.events[0];
  if (nextEvt) {
    lines.push(`• ปฏิทิน: ${formatThaiDateLabel(nextEvt.date, { includeYear: false })} ${nextEvt.time} — ${nextEvt.title}`);
  }

  if (lines.length <= 1) return { text: '', tokens: 0, activeName: char.name, itemCount: 0 };

  let text = lines.join('\n');
  const budget = Math.max(120, Number(phone.config.tokenBudget) || 320);
  while (estimateTokensFast(text) > budget && lines.length > 2) {
    lines.pop();
    text = lines.join('\n');
  }
  return {
    text,
    tokens: estimateTokensFast(text),
    activeName: char.name,
    itemCount: Math.max(0, lines.length - 1),
  };
}

export async function syncPhoneInjection(chatId, { enabled } = {}) {
  const settings = storage.getGlobalSettings();
  const isEnabled = typeof enabled === 'boolean' ? enabled : Boolean(settings.modules?.phone?.enabled);
  if (!isEnabled) {
    injector.clearModulePrompt('phone');
    return { active: false, tokens: 0 };
  }
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const built = buildPhoneDirective(phone, chatState.storyClock);
  if (!built.text) {
    injector.clearModulePrompt('phone');
    return { active: false, tokens: 0 };
  }
  injector.setModulePrompt('phone', built.text, { depth: 3 });
  return { active: true, tokens: built.tokens, text: built.text };
}

// ── ST Canon Context Collector (Full Desc + Scenario + Lorebook + Cast + Token Guard) ──

function trimToTokenLimit(str = '', maxTokens = 1000) {
  const clean = String(str || '').trim();
  if (!clean) return '';
  if (estimateTokensFast(clean) <= maxTokens) return clean;
  const maxChars = Math.max(240, Math.floor(maxTokens * 2.4));
  return `${clean.slice(0, maxChars)}\n…(ตัดให้พอดีงบ ${maxTokens}t)`;
}

async function collectPhoneCanonContext(chatState, phone, { scanDepthOverride } = {}) {
  const settings = storage.getGlobalSettings();
  const cfg = phone?.config || {};
  const depth = Math.max(4, Math.min(60, Number(scanDepthOverride || cfg.scanDepth) || 25));
  const totalBudget = Math.max(
    1500,
    Math.min(24000, Number(cfg.contextTokenBudget || settings.api?.contextTokenBudget) || 6000)
  );

  // Allocate token budget cleanly: 32% Card/Scenario, 28% Lorebook, 15% Known Cast & World, 25% Recent Chat
  const cardBudget = Math.floor(totalBudget * 0.32);
  const loreBudget = Math.floor(totalBudget * 0.28);
  const castWorldBudget = Math.floor(totalBudget * 0.15);
  const chatBudget = Math.floor(totalBudget * 0.25);

  let userName = 'คุณ';
  let charName = '';
  let rawDesc = '';
  let rawPersonality = '';
  let rawScenario = '';
  let rawChatText = '(ยังไม่มีข้อความแชท)';

  try {
    const ctx = typeof window !== 'undefined' ? window.SillyTavern?.getContext?.() : null;
    if (ctx) {
      userName = ctx.name1 || 'คุณ';
      charName = ctx.name2 || '';
      const chat = Array.isArray(ctx.chat) ? ctx.chat : [];
      const slice = chat.filter((m) => m && !m.is_system).slice(-depth);
      const mapped = slice
        .map((m) => `${m.is_user ? userName : (m.name || charName || 'NPC')}: ${String(m.mes || '').slice(0, 520)}`)
        .join('\n');
      if (mapped.trim()) rawChatText = mapped;

      if (cfg.useDesc !== false) {
        const ch = ctx.characters?.[ctx.characterId];
        rawDesc = String(ch?.description || ch?.data?.description || '').trim();
        rawPersonality = String(ch?.personality || ch?.data?.personality || '').trim();
        rawScenario = String(ch?.scenario || ch?.data?.scenario || '').trim();
      }
    }
  } catch {
    // Running in standalone workbench sandbox
  }

  const cardCombined = [
    rawDesc ? `Description:\n${rawDesc}` : '',
    rawPersonality ? `Personality:\n${rawPersonality}` : '',
    rawScenario ? `Scenario:\n${rawScenario}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  const charCardText = trimToTokenLimit(cardCombined, cardBudget);

  // Active SillyTavern Lorebook reading (when enabled in Phone config AND global Lorebook matrix)
  const useLorebook = cfg.useLorebook !== false && isLorebookReadEnabled(settings, 'phone');
  const loreRes = useLorebook
    ? await readActiveLorebookContext({
        chatText: `${rawDesc}\n${rawScenario}\n${rawChatText}`,
        charName,
        maxTokens: Math.min(loreBudget, Number(settings.lorebook?.readTokenBudget) || loreBudget),
        includeConstant: true,
        includeAllFallback: true,
        enabled: true,
        extraWorldNames: settings.lorebook?.targetWorldName ? [settings.lorebook.targetWorldName] : [],
      })
    : { text: '', tokens: 0, entryCount: 0, booksUsed: [] };

  // Known Cast from Relations + Phone characters
  const castLines = [];
  const seenNames = new Set();
  for (const [npcName, prof] of Object.entries(chatState?.relations?.npcs || {})) {
    const clean = String(npcName || '').trim();
    if (!clean || seenNames.has(clean.toLowerCase())) continue;
    seenNames.add(clean.toLowerCase());
    const roleLabel = prof?.role === 'supporting' ? 'ตัวละครสมทบ/คนรอบตัว' : 'ตัวละครหลัก/คนสำคัญ';
    castLines.push(`- ${clean} (${roleLabel}${prof?.mood ? `, อารมณ์: ${prof.mood}` : ''})`);
  }
  for (const ch of phone?.characters || []) {
    const clean = String(ch?.name || '').trim();
    if (!clean || seenNames.has(clean.toLowerCase())) continue;
    seenNames.add(clean.toLowerCase());
    castLines.push(`- ${clean}${ch.roleNote ? ` (${ch.roleNote})` : ''}`);
  }

  // Known World Atlas locations
  const locLines = (chatState?.world?.locations || [])
    .slice(0, 12)
    .map((l) => `- ${l.name}${l.description ? `: ${String(l.description).slice(0, 80)}` : ''}`);

  const castWorldCombined = [
    castLines.length ? `[KNOWN CAST — ตัวละครที่มีอยู่จริงในเนื้อเรื่อง]\n${castLines.join('\n')}` : '',
    locLines.length ? `[WORLD LOCATIONS — สถานที่จริงในเรื่อง]\n${locLines.join('\n')}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
  const castWorldText = trimToTokenLimit(castWorldCombined, castWorldBudget);
  const chatText = trimToTokenLimit(rawChatText, chatBudget);

  const canonPacket = [
    `[ผู้เล่น]: ${userName}${charName ? ` · [ตัวละครหลักของการ์ด]: ${charName}` : ''}`,
    charCardText ? `[CHARACTER CARD & SCENARIO]\n${charCardText}` : '',
    loreRes.text
      ? `[ACTIVE LOREBOOK (${loreRes.entryCount} รายการจาก: ${loreRes.booksUsed.join(', ')})]\n${loreRes.text}`
      : '',
    castWorldText,
    `[RECENT ROLEPLAY CHAT (${depth} ข้อความล่าสุด)]\n${chatText}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return {
    userName,
    charName,
    chatText,
    charDesc: charCardText,
    lorebookText: loreRes.text,
    canonPacket,
    stats: {
      estimatedTokens: estimateTokensFast(canonPacket),
      budgetTokens: totalBudget,
      lorebookEntries: loreRes.entryCount,
      lorebookBooks: loreRes.booksUsed,
    },
  };
}

async function runPhoneJsonAI({ phone, systemPrompt, userPrompt, minTokens = 1400, temperature = 0.65 }) {
  const settings = storage.getGlobalSettings();
  const phoneMax = Math.max(1024, Math.min(32768, Number(phone?.config?.aiMaxTokens) || 4096));
  const globalMax = Math.max(512, Math.min(32768, Number(settings.api?.maxTokens) || 4096));
  const effectiveMax = Math.max(minTokens, phoneMax, globalMax);

  const res = await runSeparateLaneRequest({
    systemPrompt: `${FICTION_DISCLAIMER}\n\n${PHONE_CANON_GUARD}\n\n${systemPrompt}`,
    userPrompt,
    apiConfig: settings.api,
    lane: 'studio',
    moduleId: 'phone',
    maxTokens: effectiveMax,
    temperature,
  });
  const rawContent = typeof res === 'string' ? res : String(res?.content || '');
  const parsed = parseTolerantJSON(rawContent);
  if (!parsed?.ok || !parsed.data) {
    throw new Error(`AI ส่งผลลัพธ์กลับมาไม่ใช่ JSON ที่ถูกต้อง (${parsed?.error || 'ลองเพิ่มเพดาน Max Tokens'})`);
  }
  return parsed.data;
}

// ── AI Separate-Lane Runners (All Original Character-Spy Prompts + Canon Guard) ──

export async function scanPhoneMainCharactersAI(chatId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt:
      'คุณคือระบบวิเคราะห์รายชื่อตัวละครหลักและคนสำคัญที่มีโทรศัพท์มือถือในเรื่อง (ไม่รวมผู้เล่น) โดยดึงจาก Character Card, Scenario, Lorebook, Known Cast และบทสนทนาจริงเท่านั้น ตอบกลับเป็น JSON: {"characters":[{"name":"ชื่อตัวละคร","roleNote":"บทบาทสั้นๆ"}] }',
    userPrompt: ctx.canonPacket,
    minTokens: 1200,
    temperature: 0.3,
  });

  const list = Array.isArray(parsed.characters) ? parsed.characters : [];
  let addedCount = 0;
  let nextPhone = phone;
  for (const item of list) {
    if (!item?.name) continue;
    const res = addPhoneChar(nextPhone, { name: item.name, roleNote: item.roleNote || '', manual: false });
    nextPhone = res.phone;
    if (!res.duplicate) addedCount += 1;
  }
  chatState.phone = nextPhone;
  await storage.saveChatState(chatId, chatState);
  eventBus.emit('phone:updated', { chatId, action: 'scan_chars', addedCount });
  return { phone: nextPhone, addedCount, stats: ctx.stats };
}

export async function discoverPhoneRoomsAI(chatId, charId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละครที่เลือก');
  const cData = ensureCharPhoneData(phone.byChar[charId], char.name);
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const existingList = cData.rooms.map((r) => `${r.id}: ${r.name} (${r.type})`).join('\n') || '(ยังไม่มีห้องแชท)';
  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `คุณคือระบบออกแบบรายชื่อห้องแชทในมือถือของ "${char.name}" (เจ้าของเครื่อง)
สร้างห้องแชทที่สมจริง 3-5 ห้อง โดยต้องดึงชื่อผู้ติดต่อจาก [CHARACTER CARD & SCENARIO], [ACTIVE LOREBOOK], [KNOWN CAST], และผู้เล่น "${ctx.userName}" เป็นอันดับแรก! (เช่น ห้องคุยกับ "${ctx.userName}", คนในครอบครัว/เพื่อนสนิท/เพื่อนร่วมงานที่มีชื่อระบุใน Description หรือ Lorebook, แชทกลุ่มที่มีตัวละครจริง, หรือระบบแจ้งเตือน "SillyBank")
ห้ามสุ่มตั้งชื่อคนแปลกหน้าเองถ้ามีตัวละครจริงอยู่ใน Description หรือ Lorebook แล้ว!
ตอบเป็น JSON: {"rooms":[{"name":"ชื่อห้อง","type":"dm|group|system","relation":"ความสัมพันธ์","swap_room_id":""}]}`,
    userPrompt: `ห้องแชทที่มีอยู่แล้ว:\n${existingList}\n\n${ctx.canonPacket}`,
    minTokens: 1400,
    temperature: 0.45,
  });

  const maxRooms = phone.config.maxRoomsPerChar || 5;
  for (const item of Array.isArray(parsed.rooms) ? parsed.rooms : []) {
    if (!item?.name) continue;
    if (cData.rooms.some((r) => r.name.toLowerCase() === String(item.name).trim().toLowerCase())) continue;
    if (item.swap_room_id) {
      cData.rooms = cData.rooms.filter((r) => r.id !== item.swap_room_id);
    }
    if (cData.rooms.length >= maxRooms) break;
    cData.rooms.push({
      id: `room_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: String(item.name).trim(),
      type: ['dm', 'group', 'system'].includes(item.type) ? item.type : 'dm',
      relation: String(item.relation || ''),
      members: [],
      unread: 1,
      draft: '',
      messages: [],
      updatedAt: Date.now(),
    });
  }
  phone.byChar[charId] = cData;
  chatState.phone = phone;
  await storage.saveChatState(chatId, chatState);
  return { phone, rooms: cData.rooms, stats: ctx.stats };
}

export async function generatePhoneChatAI(chatId, charId, roomId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  const cData = ensureCharPhoneData(phone.byChar[charId], char?.name);
  const room = cData.rooms.find((r) => r.id === roomId);
  if (!char || !room) throw new Error('ไม่พบห้องแชท');

  const ctx = await collectPhoneCanonContext(chatState, phone);
  const prevMsgs = (room.messages || []).slice(-10).map((m) => `${m.me ? char.name : m.sender}: ${m.text}`).join('\n') || '(เริ่มแชทใหม่)';

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `คุณกำลังจำลองห้องแชท "${room.name}" (${room.type}${room.relation ? ` · ความสัมพันธ์: ${room.relation}` : ''}) บนมือถือของ "${char.name}"
กฎสำคัญ:
- me: true คือ "${char.name}" (เจ้าของมือถือ)
- me: false คือคู่สนทนา (${room.name} หรือสมาชิกในกลุ่ม — ถ้าเป็นแชทกลุ่มต้องใช้ชื่อตัวละครจริงจาก Description/Lorebook/Known Cast เท่านั้น)
- ถ้าเป็นห้อง system (เช่น SillyBank) ให้ใส่ kind: "system_notification" และ me: false
- สามารถสร้าง "draft" (ข้อความที่ "${char.name}" พิมพ์ค้างไว้ในช่องพิมพ์แต่ยังไม่กล้าส่ง — Hidden Mind Draft) ได้ถ้ามีอารมณ์ค้างคา!
ตอบกลับเป็น JSON: {"messages":[{"sender":"ชื่อ","text":"ข้อความ","me":true,"kind":"chat","time":"20:35"}],"draft":"ข้อความร่างค้างหรือค่าว่าง"}`,
    userPrompt: `เจ้าของเครื่อง: ${char.name}\nประวัติในห้องนี้:\n${prevMsgs}\n\n${ctx.canonPacket}`,
    minTokens: 1600,
    temperature: 0.65,
  });

  for (const m of Array.isArray(parsed.messages) ? parsed.messages : []) {
    if (!m?.text) continue;
    room.messages.push({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      sender: String(m.sender || (m.me ? char.name : room.name)),
      text: String(m.text),
      me: Boolean(m.me),
      kind: m.kind === 'system_notification' || room.type === 'system' ? 'system_notification' : 'chat',
      time: String(m.time || cData.guessedTime || '20:30'),
      ts: Date.now(),
    });
  }
  room.messages = room.messages.slice(-40);
  if (typeof parsed.draft === 'string') {
    room.draft = parsed.draft.trim();
  }
  room.updatedAt = Date.now();
  phone.byChar[charId] = cData;
  chatState.phone = phone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  return { phone, room, stats: ctx.stats };
}

export async function generatePhoneSearchAI(chatId, charId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละคร');
  const cData = ensureCharPhoneData(phone.byChar[charId], char.name);
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `สร้างประวัติการแอบค้นหาบน SillySearch ของ "${char.name}" 3-4 รายการ ที่สะท้อนความสงสัย ความกังวล หรือแผนการลับจากเหตุการณ์ล่าสุด และสอดคล้องกับโลกใน Character Card / Lorebook
ตอบเป็น JSON: {"entries":[{"query":"คำค้นหา","category":"ความสัมพันธ์|ชีวิตประจำวัน|สุขภาพ|ซื้อของ|ความลับ|ข่าว","snippet":"ผลลัพธ์สั้นๆ 1 บรรทัด","time":"20:15"}]}`,
    userPrompt: `ตัวละครเจ้าของเครื่อง: ${char.name}\n\n${ctx.canonPacket}`,
    minTokens: 1200,
  });

  for (const e of Array.isArray(parsed.entries) ? parsed.entries : []) {
    if (!e?.query) continue;
    cData.searchHistory.unshift({
      id: `srch_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      query: String(e.query),
      category: String(e.category || 'ทั่วไป'),
      snippet: String(e.snippet || ''),
      time: String(e.time || cData.guessedTime),
    });
  }
  cData.searchHistory = cData.searchHistory.slice(0, phone.config.maxSearchEntries || 12);
  phone.byChar[charId] = cData;
  chatState.phone = phone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  return { phone, entries: cData.searchHistory, stats: ctx.stats };
}

export async function generatePhoneFeedAI(chatId, charId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละคร');
  const cData = ensureCharPhoneData(phone.byChar[charId], char.name);
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `สร้างฟีดโซเชียล SillyFeed บนมือถือของ "${char.name}" แบ่งเป็น 2 ส่วน:
1. public_posts (2-3 โพสต์: มีทั้งโพสต์ของ "${char.name}" เอง isCharPost:true และโพสต์/คอมเมนต์ของตัวละครจริงจาก Description, Lorebook, หรือ Known Cast isCharPost:false)
2. private_posts (1-2 โพสต์: แอคหลุม/ตั้งค่า "เฉพาะฉันเท่านั้น" ระบายความในใจที่ดิบและจริงใจที่สุดของ "${char.name}")
ตอบเป็น JSON: {"public_posts":[{"author":"ชื่อ","handle":"@id","isCharPost":true,"text":"ข้อความ","time":"20 นาทีที่แล้ว","likes":18,"reposts":2,"comments":[{"author":"ชื่อ","text":"เมนต์"}]}],"private_posts":[{"text":"ความในใจลับๆ","time":"เมื่อสักครู่"}]}`,
    userPrompt: `เจ้าของเครื่อง: ${char.name}\n\n${ctx.canonPacket}`,
    minTokens: 1800,
  });

  for (const p of Array.isArray(parsed.public_posts) ? parsed.public_posts : []) {
    if (!p?.text) continue;
    cData.feed.publicPosts.unshift({
      id: `pub_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      author: String(p.author || char.name),
      handle: String(p.handle || '@user'),
      isCharPost: Boolean(p.isCharPost),
      text: String(p.text),
      time: String(p.time || 'เมื่อสักครู่'),
      likes: Number(p.likes) || 0,
      reposts: Number(p.reposts) || 0,
      liked: false,
      reposted: false,
      comments: Array.isArray(p.comments) ? p.comments : [],
    });
  }
  for (const p of Array.isArray(parsed.private_posts) ? parsed.private_posts : []) {
    if (!p?.text) continue;
    cData.feed.privatePosts.unshift({
      id: `priv_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      author: char.name,
      handle: 'เฉพาะฉันเท่านั้น',
      isCharPost: true,
      text: String(p.text),
      time: String(p.time || 'เมื่อสักครู่'),
      likes: 0,
      reposts: 0,
      liked: false,
      reposted: false,
      comments: [],
    });
  }
  cData.feed.publicPosts = cData.feed.publicPosts.slice(0, phone.config.maxFeedPosts || 8);
  cData.feed.privatePosts = cData.feed.privatePosts.slice(0, phone.config.maxFeedPosts || 8);
  phone.byChar[charId] = cData;
  chatState.phone = phone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  return { phone, feed: cData.feed, stats: ctx.stats };
}

export async function generatePhoneShoppingAI(chatId, charId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(phoneRawOr(chatState.phone));
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละคร');
  const cData = ensureCharPhoneData(phone.byChar[charId], char.name);
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `สร้างรายการในแอพ SillyShopping Express ของ "${char.name}" ให้มีชีวิตชีวาและเชื่อมกับเรื่องราว/รสนิยมตาม Character Card และ Lorebook
ตอบเป็น JSON: {"new_wishlist":[{"name":"ชื่อสินค้า","price":590,"shop":"ชื่อร้าน","rating":"4.9","note":"เหตุผลที่กดถูกใจ"}],"new_shipping":[{"name":"ชื่อสินค้า","price":1290,"shop":"ชื่อร้าน","stage":"อยู่ระหว่างขนส่ง","detail":"พัสดุถึงศูนย์คัดแยกแล้ว","eta":"พรุ่งนี้"}],"advance_existing":true}`,
    userPrompt: `เจ้าของเครื่อง: ${char.name}\n\n${ctx.canonPacket}`,
    minTokens: 1400,
  });

  if (parsed.advance_existing && cData.shopping.shipping.length) {
    const first = cData.shopping.shipping[0];
    advanceShippingItem(phone, charId, first.id);
  }
  for (const w of Array.isArray(parsed.new_wishlist) ? parsed.new_wishlist : []) {
    if (!w?.name) continue;
    cData.shopping.wishlist.unshift({
      id: `wish_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: String(w.name),
      price: Number(w.price) || 0,
      shop: String(w.shop || 'SillyMall'),
      rating: String(w.rating || '4.9'),
      note: String(w.note || ''),
    });
  }
  for (const s of Array.isArray(parsed.new_shipping) ? parsed.new_shipping : []) {
    if (!s?.name) continue;
    cData.shopping.shipping.unshift({
      id: `ship_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: String(s.name),
      price: Number(s.price) || 0,
      shop: String(s.shop || 'SillyMall'),
      trackingNo: generateTrackingCode(),
      stage: String(s.stage || SHOP_STAGES[1].label),
      detail: String(s.detail || 'ร้านค้ากำลังดำเนินการจัดส่ง'),
      eta: String(s.eta || 'ภายใน 2 วัน'),
      orderedAt: `${cData.guessedDate} ${cData.guessedTime}`.trim(),
    });
  }
  phone.byChar[charId] = cData;
  const { phone: linkedPhone } = syncBankFromShoppingAndChat(phone, charId);
  chatState.phone = linkedPhone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  return { phone: linkedPhone, shopping: linkedPhone.byChar[charId].shopping, stats: ctx.stats };
}

function phoneRawOr(val) {
  return val || {};
}

export async function generatePhoneNotesAI(chatId, charId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละคร');
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `สร้างโน้ตส่วนตัวในแอพ "บันทึก" ของ "${char.name}" 2-3 บันทึก (เช่น ความในใจ ข้อสังเกตเกี่ยวกับผู้เล่น ความลับส่วนตัว หรือนัดหมาย) โดยอิงตัวละครและรายละเอียดจริงจาก Description และ Lorebook
ตอบเป็น JSON: {"new_notes":[{"title":"หัวข้อสั้นๆ","body":"เนื้อหาที่ตัวละครแอบจดไว้","category":"นัดหมาย|ความลับส่วนตัว|ข้อสังเกต|ความในใจ|งาน"}]}`,
    userPrompt: `เจ้าของเครื่อง: ${char.name}\n\n${ctx.canonPacket}`,
    minTokens: 1400,
  });

  let nextPhone = phone;
  for (const n of Array.isArray(parsed.new_notes) ? parsed.new_notes : []) {
    if (!n?.title) continue;
    nextPhone = addPhoneNote(nextPhone, charId, n).phone;
  }
  chatState.phone = nextPhone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  return { phone: nextPhone, notes: nextPhone.byChar[charId].notes, stats: ctx.stats };
}

export async function generatePhoneBankAI(chatId, charId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละคร');
  const cData = ensureCharPhoneData(phone.byChar[charId], char.name);
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `อัปเดตข้อมูลการเงิน SillyBank ของ "${char.name}" ให้สมจริงกับฐานะ อาชีพ และเหตุการณ์ล่าสุดตาม Character Card และ Lorebook
ตอบเป็น JSON: {"balance":45800,"monthlyIncome":38000,"monthlyExpense":14200,"accountNo":"xxx-x-x8412-x","transactions":[{"type":"in|out","title":"รายการ","amount":350,"time":"วันนี้ 18:40","note":"หมายเหตุ"}]}`,
    userPrompt: `เจ้าของเครื่อง: ${char.name}\nยอดเดิม: ${cData.bank.balance}\n\n${ctx.canonPacket}`,
    minTokens: 1400,
  });

  if (typeof parsed.balance === 'number') cData.bank.balance = parsed.balance;
  if (typeof parsed.monthlyIncome === 'number') cData.bank.monthlyIncome = parsed.monthlyIncome;
  if (typeof parsed.monthlyExpense === 'number') cData.bank.monthlyExpense = parsed.monthlyExpense;
  if (parsed.accountNo) cData.bank.accountNo = String(parsed.accountNo);
  for (const tx of Array.isArray(parsed.transactions) ? parsed.transactions : []) {
    if (!tx?.title) continue;
    cData.bank.transactions.unshift({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: tx.type === 'in' ? 'in' : 'out',
      title: String(tx.title),
      amount: Math.abs(Number(tx.amount) || 0),
      time: String(tx.time || cData.guessedTime),
      note: String(tx.note || ''),
    });
  }
  cData.bank.transactions = cData.bank.transactions.slice(0, phone.config.maxBankTx || 12);
  phone.byChar[charId] = cData;
  const { phone: linkedPhone } = syncBankFromShoppingAndChat(phone, charId);
  chatState.phone = linkedPhone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  return { phone: linkedPhone, bank: linkedPhone.byChar[charId].bank, stats: ctx.stats };
}

export async function generatePhoneCalendarAI(chatId, charId) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละคร');
  const cData = ensureCharPhoneData(phone.byChar[charId], char.name);
  const ctx = await collectPhoneCanonContext(chatState, phone);

  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `สร้างรายการปฏิทินของ "${char.name}" ทั้งวันที่ผ่านมาแล้วและนัดหมายในอนาคต อิงจากวันที่ปัจจุบันในเรื่อง (${cData.anchorDate}) และตัวละคร/สถานที่จริงจาก Description และ Lorebook
ตอบเป็น JSON: {"events":[{"date":"YYYY-MM-DD","time":"18:30","title":"ชื่อนัดหมาย","color":"violet|red|amber|green|blue|pink|slate","category":"นัดหมาย|งาน|ส่วนตัว","note":"โน้ตสั้นๆ"}]}`,
    userPrompt: `วันปัจจุบันในเรื่อง: ${cData.anchorDate} ${cData.anchorTime}\n\n${ctx.canonPacket}`,
    minTokens: 1400,
  });

  let nextPhone = phone;
  for (const ev of Array.isArray(parsed.events) ? parsed.events : []) {
    if (!ev?.title) continue;
    nextPhone = addPhoneCalendarEvent(nextPhone, charId, ev).phone;
  }
  chatState.phone = nextPhone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  return { phone: nextPhone, calendar: nextPhone.byChar[charId].calendar, stats: ctx.stats };
}

/**
 * Single-call Batch Refresh across selected apps + Anchor time update
 * (1 API call for non-chat apps, keeping Shopping->Bank and Notes->Calendar consistent!)
 */
export async function refreshPhoneBatchAI(chatId, charId, { apps = ['search', 'feed', 'shopping', 'notes', 'bank', 'calendar'], scanDepth } = {}) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const char = phone.characters.find((c) => c.id === charId);
  if (!char) throw new Error('ไม่พบตัวละคร');
  const cData = ensureCharPhoneData(phone.byChar[charId], char.name);
  const ctx = await collectPhoneCanonContext(chatState, phone, { scanDepthOverride: scanDepth });

  const selectedApps = Array.isArray(apps) && apps.length ? apps : ['search', 'feed', 'shopping', 'notes', 'bank', 'calendar'];
  const parsed = await runPhoneJsonAI({
    phone,
    systemPrompt: `คุณคือระบบ Batch Refresh มือถือของตัวละคร "${char.name}" (เจ้าของเครื่อง) จากเหตุการณ์โรลเพลย์ล่าสุด
อัปเดตเฉพาะแอพที่เลือก: ${selectedApps.join(', ')} ใน JSON ก้อนเดียวให้ข้อมูลเชื่อมโยงกัน (เช่น ของที่สั่งใน shopping ตรงกับรายการตัดเงินใน bank, นัดหมายใน notes ตรงกับ calendar, ชื่อตัวละครใน feed/notes/calendar ตรงกับ Description/Lorebook/Known Cast เท่านั้น)
ตอบเป็น JSON:
{
  "guessedTime": "HH:MM",
  "anchorDate": "YYYY-MM-DD",
  "search": [{"query":"","category":"","snippet":"","time":""}],
  "feed": {"public_posts":[{"author":"","handle":"","isCharPost":true,"text":"","time":"","likes":12,"reposts":1,"comments":[]}],"private_posts":[{"text":"","time":""}]},
  "shopping": {"new_wishlist":[{"name":"","price":0,"shop":"","rating":"4.9","note":""}],"new_shipping":[{"name":"","price":0,"shop":"","stage":"อยู่ระหว่างขนส่ง","detail":"","eta":""}]},
  "notes": [{"title":"","body":"","category":"ความในใจ"}],
  "bank": {"balance":null,"monthlyIncome":null,"monthlyExpense":null,"transactions":[{"type":"out","title":"","amount":0,"time":"","note":""}]},
  "calendar": [{"date":"YYYY-MM-DD","time":"18:00","title":"","color":"violet","category":"นัดหมาย","note":""}]
}`,
    userPrompt: `เจ้าของเครื่อง: ${char.name}\nวันเวลาอ้างอิงเดิม: ${cData.anchorDate} ${cData.anchorTime}\n\n${ctx.canonPacket}`,
    minTokens: 2800,
    temperature: 0.65,
  });

  let nextPhone = phone;
  if (parsed.anchorDate || parsed.guessedTime) {
    nextPhone = setPhoneAnchorDateTime(nextPhone, charId, {
      anchorDate: parsed.anchorDate || cData.anchorDate,
      anchorTime: parsed.guessedTime || cData.anchorTime,
    });
    if (chatState.storyClock) {
      if (parsed.guessedTime) chatState.storyClock.time = parsed.guessedTime;
      if (parsed.anchorDate) chatState.storyClock.date = formatThaiDateLabel(parsed.anchorDate, { includeYear: false });
    }
  }

  const targetData = nextPhone.byChar[charId];
  if (selectedApps.includes('search') && Array.isArray(parsed.search)) {
    for (const s of parsed.search) nextPhone = addPhoneSearchEntry(nextPhone, charId, s);
  }
  if (selectedApps.includes('feed') && parsed.feed) {
    for (const p of parsed.feed.public_posts || []) nextPhone = addPhoneFeedPost(nextPhone, charId, { ...p, scope: 'public' });
    for (const p of parsed.feed.private_posts || []) nextPhone = addPhoneFeedPost(nextPhone, charId, { ...p, scope: 'private', isCharPost: true });
  }
  if (selectedApps.includes('shopping') && parsed.shopping) {
    for (const w of parsed.shopping.new_wishlist || []) nextPhone = addWishlistItem(nextPhone, charId, w);
    for (const sh of parsed.shopping.new_shipping || []) {
      if (!sh?.name) continue;
      nextPhone.byChar[charId].shopping.shipping.unshift({
        id: `ship_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: String(sh.name),
        price: Number(sh.price) || 0,
        shop: String(sh.shop || 'SillyMall'),
        trackingNo: generateTrackingCode(),
        stage: String(sh.stage || SHOP_STAGES[1].label),
        detail: String(sh.detail || 'ร้านค้ากำลังจัดส่ง'),
        eta: String(sh.eta || 'ภายใน 2 วัน'),
        orderedAt: `${targetData.guessedDate} ${targetData.guessedTime}`.trim(),
      });
    }
  }
  if (selectedApps.includes('notes') && Array.isArray(parsed.notes)) {
    for (const n of parsed.notes) nextPhone = addPhoneNote(nextPhone, charId, n).phone;
  }
  if (selectedApps.includes('bank') && parsed.bank) {
    const b = nextPhone.byChar[charId].bank;
    if (typeof parsed.bank.balance === 'number') b.balance = parsed.bank.balance;
    if (typeof parsed.bank.monthlyIncome === 'number') b.monthlyIncome = parsed.bank.monthlyIncome;
    if (typeof parsed.bank.monthlyExpense === 'number') b.monthlyExpense = parsed.bank.monthlyExpense;
    for (const tx of parsed.bank.transactions || []) {
      if (!tx?.title) continue;
      b.transactions.unshift({
        id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        type: tx.type === 'in' ? 'in' : 'out',
        title: String(tx.title),
        amount: Math.abs(Number(tx.amount) || 0),
        time: String(tx.time || targetData.guessedTime),
        note: String(tx.note || ''),
      });
    }
    b.transactions = b.transactions.slice(0, nextPhone.config.maxBankTx || 12);
  }
  if (selectedApps.includes('calendar') && Array.isArray(parsed.calendar)) {
    for (const ev of parsed.calendar) nextPhone = addPhoneCalendarEvent(nextPhone, charId, ev).phone;
  }

  nextPhone = syncBankFromShoppingAndChat(nextPhone, charId).phone;
  nextPhone.byChar[charId].lastRefreshedAt = Date.now();
  chatState.phone = nextPhone;
  await storage.saveChatState(chatId, chatState);
  await syncPhoneInjection(chatId);
  eventBus.emit('phone:updated', { chatId, charId, action: 'batch_refresh' });
  return { phone: nextPhone, stats: ctx.stats };
}
