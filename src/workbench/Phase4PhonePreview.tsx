import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Briefcase,
  Building2,
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Feather,
  Globe,
  Hash,
  Heart,
  HeartCrack,
  KeyRound,
  Lock,
  MessageCircle,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  Repeat2,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  StickyNote,
  Trash2,
  Truck,
  Unlock,
  User,
  UserCheck,
  Users,
  Wifi,
  BatteryMedium,
  X,
  Zap,
} from 'lucide-react';
import { EXECUTION_MODES } from '../../sillycore-extension/src/core/modulesRegistry.js';
import {
  PHONE_HOME_APPS,
  SHOP_STAGES,
  NOTE_CATEGORIES,
  CALENDAR_COLORS,
  THAI_MONTH_NAMES,
  THAI_WEEKDAY_SHORT,
  ensurePhoneShape,
  getActivePhoneChar,
  getCharPhoneStats,
  getPhoneCharUnlockStatus,
  phoneAvatarGradientFor,
  getInitialChar,
  formatMoney,
  pad2,
  parsePhoneDate,
  toIsoDate,
  formatThaiDateLabel,
  getThaiHolidaysForMonth,
  getCalendarMonthRange,
  shiftMonth,
  isMonthInRange,
  getShipStageIndex,
  setPhoneWorldMode,
  addPhoneChar,
  removePhoneChar,
  updatePhoneCharUnlock,
  togglePhoneCharManualUnlock,
  clearAllPhoneDataForChar,
  syncPhoneCharsFromCast,
  addPhoneRoom,
  removePhoneRoom,
  markPhoneRoomRead,
  appendPhoneChatMessage,
  addPhoneSearchEntry,
  searchInWorldLocal,
  addPhoneFeedPost,
  togglePhoneFeedLike,
  togglePhoneFeedRepost,
  addWishlistItem,
  orderWishlistToShipping,
  advanceShippingItem,
  addPhoneNote,
  deletePhoneNote,
  addPhoneBankTransaction,
  addPhoneCalendarEvent,
  deletePhoneCalendarEvent,
  setPhoneAnchorDateTime,
  buildPhoneDirective,
  generateTrackingCode,
} from '../../sillycore-extension/src/modules/phone.js';

const CAL_HEX_MAP: Record<string, string> = Object.fromEntries(
  CALENDAR_COLORS.map((c: any) => [c.id, c.hex])
);

/**
 * Rich Character-Spy Demo State (Lives STRICTLY in Workbench Preview — Zero Demo Data in sillycore-extension/)
 */
export function createInitialDemoPhoneState() {
  return ensurePhoneShape({
    worldMode: 'rpg',
    activeCharId: 'pchar_kirin',
    affectsRoleplay: true,
    characters: [
      {
        id: 'pchar_kirin',
        name: 'คิริน',
        roleNote: 'เพื่อนสนิทข้างห้อง · แอบซ่อนความรู้สึก',
        unlockMode: 'always',
        unlockCondition: null,
        isUnlocked: true,
        manual: false,
        createdAt: Date.now() - 86400000,
      },
      {
        id: 'pchar_rinda',
        name: 'รินดา',
        roleNote: 'รุ่นพี่ทีมออกแบบ · ล็อกรหัสผ่านไว้',
        unlockMode: 'roleplay',
        unlockCondition: null,
        isUnlocked: false,
        manual: false,
        createdAt: Date.now() - 43200000,
      },
    ],
    byChar: {
      pchar_kirin: {
        guessedTime: '20:30',
        guessedDate: '14 พ.ย.',
        anchorDate: '2026-11-14',
        anchorTime: '20:30',
        lastRefreshedAt: Date.now() - 600000,
        rooms: [
          {
            id: 'room_user',
            name: 'คุณ',
            type: 'dm',
            relation: 'คนที่คิดถึงตลอดเวลา',
            unread: 1,
            draft: 'จริงๆ เมื่อกี้ที่ทำเป็นไม่สนใจ... แค่ไม่อยากให้รู้ว่าใจเต้นแรงแค่ไหนตอนเธอเดินเข้ามาใกล้',
            messages: [
              { id: 'm1', sender: 'คุณ', text: 'ถึงบ้านหรือยัง ฝนเหมือนจะตกนะ', me: false, kind: 'chat', time: '19:42' },
              { id: 'm2', sender: 'คิริน', text: 'ถึงแล้ว ไม่ต้องห่วงหรอก', me: true, kind: 'chat', time: '19:44' },
              { id: 'm3', sender: 'คุณ', text: 'ตอบสั้นจัง โกรธอะไรหรือเปล่าเนี่ย', me: false, kind: 'chat', time: '19:46' },
              { id: 'm4', sender: 'คิริน', text: 'เปล่า แค่กำลังเก็บของอยู่ เดี๋ยวค่อยคุยนะ', me: true, kind: 'chat', time: '19:50' },
            ],
          },
          {
            id: 'room_group',
            name: 'แก๊งสตูดิโอ (3)',
            type: 'group',
            relation: 'เพื่อนร่วมงานตัวแสบ',
            unread: 2,
            draft: '',
            messages: [
              { id: 'g1', sender: 'ธาม', text: 'ไอ้คิริน เมื่อเย็นมองใครจนกาแฟหกใส่โต๊ะวะ 5555', me: false, kind: 'chat', time: '18:20' },
              { id: 'g2', sender: 'รินดา', text: 'อย่าแซวน้อง เดี๋ยวพรุ่งนี้มันไม่ยอมเลี้ยงเค้ก', me: false, kind: 'chat', time: '18:22' },
              { id: 'g3', sender: 'คิริน', text: 'เงียบไปเลยพวกมึง กูแค่ปัดแก้วพลาดเฉยๆ', me: true, kind: 'chat', time: '18:25' },
            ],
          },
          {
            id: 'room_mom',
            name: 'แม่',
            type: 'dm',
            relation: 'ครอบครัว',
            unread: 0,
            draft: 'สิ้นเดือนนี้ว่าจะพาเพื่อนคนพิเศษไปกินข้าวที่บ้านด้วยครับ',
            messages: [
              { id: 'mm1', sender: 'แม่', text: 'คิริน กินข้าวเย็นหรือยังลูก อย่าทำงานดึกนักนะ', me: false, kind: 'chat', time: '19:10' },
              { id: 'mm2', sender: 'คิริน', text: 'กินแล้วครับแม่ เดี๋ยวเสาร์หน้าแวะเข้าไปหาครับ', me: true, kind: 'chat', time: '19:15' },
            ],
          },
          {
            id: 'room_bank',
            name: 'SillyBank',
            type: 'system',
            relation: 'ระบบแจ้งเตือนธุรกรรม',
            unread: 0,
            draft: '',
            messages: [
              {
                id: 'bk1',
                sender: 'SillyBank Alert',
                text: 'ชำระเงินสำเร็จ ฿1,290.00 ให้ SillyShopping Express (โคมไฟดวงจันทร์ตั้งโต๊ะ) คงเหลือ ฿68,450.00',
                me: false,
                kind: 'system_notification',
                time: '14:15',
              },
              {
                id: 'bk2',
                sender: 'SillyBank Alert',
                text: 'เงินโอนเข้าบัญชี +฿14,000.00 จาก Studio Design Freelance',
                me: false,
                kind: 'system_notification',
                time: 'เมื่อวาน 17:02',
              },
            ],
          },
        ],
        searchHistory: [
          {
            id: 's1',
            query: 'ของขวัญที่ดูเหมือนซื้อฝากเฉยๆ แต่จริงๆ ตั้งใจมาก',
            category: 'ความสัมพันธ์',
            snippet: 'รวม 10 ไอเดียของขวัญโทนอบอุ่น เช่น ผ้าพันคอแคชเมียร์ หรือโคมไฟตั้งโต๊ะแสงนวล...',
            time: '20:14',
          },
          {
            id: 's2',
            query: 'ร้านราเมงซุปโชยุเงียบๆ เปิดถึงเที่ยงคืนใกล้ย่านนี้',
            category: 'ชีวิตประจำวัน',
            snippet: 'Kuro Ramen Bar — เปิด 17:00-00:30 น. บรรยากาศเคาน์เตอร์ไม้ เหมาะมานั่งคุยสองคน',
            time: '19:55',
          },
          {
            id: 's3',
            query: 'ทำยังไงไม่ให้เผลอทำหน้านิ่งเวลาเขิน',
            category: 'ความลับ',
            snippet: 'จิตวิทยาความรัก: คนที่มักตีหน้านิ่งเวลาเขินเกิดจากกลไกป้องกันตัวไม่ให้อีกฝ่ายจับได้...',
            time: '18:40',
          },
          {
            id: 's4',
            query: 'พยากรณ์อากาศพรุ่งนี้ ฝนตกไหม',
            category: 'ข่าว',
            snippet: 'มีโอกาสฝนตกช่วงเย็น 70% อุณหภูมิลดลงเล็กน้อย ควรพกร่มและเสื้อคลุม',
            time: '17:30',
          },
        ],
        feed: {
          publicPosts: [
            {
              id: 'fp1',
              author: 'คิริน',
              handle: '@kirin.k',
              isCharPost: true,
              text: 'ฝนทำท่าจะตกอีกแล้ว อากาศเย็นๆ แบบนี้กาแฟอุ่นๆ สักแก้วคงดีขึ้นเยอะ',
              time: '28 นาทีที่แล้ว',
              likes: 34,
              reposts: 2,
              liked: false,
              reposted: false,
              comments: [
                { author: 'ธาม', text: 'กาแฟอุ่นๆ หรือคนชงอุ่นๆ วะเพื่อน' },
                { author: 'คิริน', text: 'ไปปั่นงานต่อเลยไป' },
              ],
            },
            {
              id: 'fp2',
              author: 'รินดา',
              handle: '@rinda.studio',
              isCharPost: false,
              text: 'เพิ่งปิดโปรเจกต์ใหญ่เสร็จ!! คืนนี้ใครไม่ไปฉลองด้วยถือว่าทรยศทีม 🍜✨',
              time: '1 ชม.ที่แล้ว',
              likes: 61,
              reposts: 5,
              liked: true,
              reposted: false,
              comments: [
                { author: 'คิริน', text: 'ขอผ่านรอบนี้นะพี่ มีธุระสำคัญกว่า' },
                { author: 'รินดา', text: 'แหม ธุระแถวห้องข้างๆ ล่ะสิ 👀' },
              ],
            },
          ],
          privatePosts: [
            {
              id: 'pr1',
              author: 'คิริน',
              handle: 'เฉพาะฉันเท่านั้น',
              isCharPost: true,
              text: 'หงุดหงิดตัวเองชะมัด ทำไมต้องตอบแชทสั้นๆ เหมือนคนเย็นชาตอนที่จริงๆ แทบอยากเดินไปเคาะประตูห้องแล้วถามว่าเหนื่อยไหมวะ...',
              time: '12 นาทีที่แล้ว',
              likes: 0,
              reposts: 0,
              liked: false,
              reposted: false,
              comments: [],
            },
            {
              id: 'pr2',
              author: 'คิริน',
              handle: 'เฉพาะฉันเท่านั้น',
              isCharPost: true,
              text: 'พรุ่งนี้ฝนน่าจะตก จะแอบพกร่มคันใหญ่กับเสื้อคลุมสำรองไปเผื่อ ทำเนียนว่าหยิบติดกระเป๋ามาเกินเหมือนเดิม',
              time: '2 ชม.ที่แล้ว',
              likes: 0,
              reposts: 0,
              liked: false,
              reposted: false,
              comments: [],
            },
          ],
        },
        shopping: {
          wishlist: [
            {
              id: 'w1',
              name: 'ผ้าพันคอแคชเมียร์สีครีมอุ่น (Unisex)',
              price: 890,
              shop: 'Nordic Cozy Studio',
              rating: '4.9',
              note: 'สีนี้น่าจะเข้ากับเธอตอนหน้าหนาวมากแน่ๆ',
            },
            {
              id: 'w2',
              name: 'เครื่องชงกาแฟดริปแก้วใสพร้อมตัวกรองทองเหลือง',
              price: 1450,
              shop: 'SlowBar Official',
              rating: '5.0',
              note: 'ไว้ชงให้ตอนเช้าวันหยุด',
            },
            {
              id: 'w3',
              name: 'พวงกุญแจแมวดำตัวจิ๋ว (คู่ 2 ชิ้น)',
              price: 260,
              shop: 'Momo Craft',
              rating: '4.8',
              note: 'ไม่รู้จะกล้าให้หรือเปล่า เก็บไว้ก่อนแล้วกัน',
            },
          ],
          shipping: [
            {
              id: 'sh1',
              name: 'โคมไฟดวงจันทร์ตั้งโต๊ะ แสง Warm White 3 ระดับ',
              price: 1290,
              shop: 'Lumina Home TH',
              trackingNo: 'SLS849201744TH',
              stage: 'อยู่ระหว่างขนส่ง',
              detail: 'พัสดุถึงศูนย์คัดแยกบางนาแล้ว',
              eta: 'พรุ่งนี้ก่อน 18:00',
              orderedAt: '13 พ.ย. 14:15',
            },
            {
              id: 'sh2',
              name: 'ชาคาโมมายล์ออร์แกนิกช่วยหลับสบาย (30 ซอง)',
              price: 420,
              shop: 'Herb & Calm',
              trackingNo: 'SLS552190381TH',
              stage: 'ผู้ขายกำลังแพ็คสินค้า',
              detail: 'ร้านค้าจัดเตรียมพัสดุพร้อมเขียนการ์ดเรียบร้อย',
              eta: '16 พ.ย.',
              orderedAt: '14 พ.ย. 11:05',
            },
          ],
          completed: [
            {
              id: 'd1',
              name: 'ร่มพับกันลมคันใหญ่พิเศษ สีกรมท่า',
              price: 550,
              shop: 'RainShield Official',
              trackingNo: 'SLS318904112TH',
              deliveredAt: '09 พ.ย. 15:40',
              review: 'กางได้สองคนสบายๆ ไม่เปียกไหล่',
            },
            {
              id: 'd2',
              name: 'สมุดสเก็ตช์ปกหนังสีน้ำตาลเข้ม',
              price: 380,
              shop: 'PaperCraft Club',
              trackingNo: 'SLS201948872TH',
              deliveredAt: '02 พ.ย. 13:10',
              review: 'กระดาษหนาดี',
            },
          ],
        },
        notes: [
          {
            id: 'n1',
            title: 'สิ่งที่เธอชอบ (ห้ามลืมเด็ดขาด)',
            category: 'ข้อสังเกต',
            updatedTime: '14 พ.ย. 19:30',
            body: '1. ลาเต้เย็นหวานน้อย ไม่ใส่ไซรัปคาราเมล\n2. ไม่ชอบเสียงฟ้าร้อง เวลาฝนตกหนักจะเงียบลงทันที\n3. ชอบกินเค้กช็อกโกแลตดาร์ก 70% เวลางานเครียด\n4. มักลืมพกร่มแทบทุกครั้ง ต้องคอยเตรียมเผื่อไว้เสมอ',
          },
          {
            id: 'n2',
            title: 'แผนคืนวันลอยกระทง 24 พ.ย.',
            category: 'ความลับส่วนตัว',
            updatedTime: '13 พ.ย. 23:10',
            body: 'จองโต๊ะริมน้ำที่ร้านเงียบๆ ไว้แล้ว แต่ยังไม่กล้าชวนตรงๆ เดี๋ยวรอดูจังหวะหลังเลิกงานสัปดาห์หน้า ถ้าเธอว่างจะลองชวนไปเดินเล่นด้วยกันดู',
          },
          {
            id: 'n3',
            title: 'ชวนไปกินราเมงร้านลับท้ายซอย',
            category: 'นัดหมาย',
            updatedTime: '14 พ.ย. 20:05',
            body: 'ร้าน Kuro Ramen Bar เปิดถึงเที่ยงคืน วันอาทิตย์นี้ถ้าฝนไม่ตกหนักจะลองชวนดู',
          },
        ],
        bank: {
          balance: 68450,
          holderName: 'KIRIN',
          accountNo: 'xxx-x-x8412-x',
          bankName: 'SillyBank',
          currency: '฿',
          monthlyIncome: 52000,
          monthlyExpense: 16840,
          linkedShippingIds: ['sh1'],
          linkedNotificationKeys: [],
          transactions: [
            { id: 't1', type: 'out', title: 'SillyShopping · โคมไฟดวงจันทร์ตั้งโต๊ะ', amount: 1290, time: 'วันนี้ 14:15', note: 'SLS849201744TH' },
            { id: 't2', type: 'out', title: 'SlowBar Cafe · ลาเต้เย็น 2 แก้ว', amount: 190, time: 'วันนี้ 09:20', note: 'ซื้อเผื่ออีกแก้ว' },
            { id: 't3', type: 'in', title: 'Studio Design Freelance', amount: 14000, time: 'เมื่อวาน 17:02', note: 'ค่าออกแบบ UI' },
            { id: 't4', type: 'out', title: 'Herb & Calm · ชาคาโมมายล์ออร์แกนิก', amount: 420, time: 'เมื่อวาน 11:05', note: 'SLS552190381TH' },
          ],
        },
        calendar: {
          linkedNoteIds: ['n3'],
          events: [
            // Past Month (October 2026) — proves browsing backwards works!
            {
              id: 'ev_past_1',
              date: '2026-10-18',
              time: '19:00',
              title: 'คืนแรกที่ฝนตกหนักแล้วเดินกลับด้วยกัน',
              color: 'pink',
              category: 'ความทรงจำ',
              note: 'วันนั้นแบ่งร่มกันกาง กลับห้องมาเสื้อเปียกไปครึ่งตัวแต่ดันยิ้มไม่หยุด',
            },
            {
              id: 'ev_past_2',
              date: '2026-10-27',
              time: '14:00',
              title: 'ส่งแบบร่างโปรเจกต์รอบแรก',
              color: 'blue',
              category: 'งาน',
              note: 'ผ่านฉลุย ลูกค้าชมเยอะมาก',
            },
            // Current Month (November 2026)
            {
              id: 'ev_cur_1',
              date: '2026-11-14',
              time: '20:30',
              title: 'วันนี้ — เช็กพัสดุโคมไฟ & คิดเรื่องชวนกินราเมง',
              color: 'amber',
              category: 'นัดหมาย',
              note: 'อย่าเผลอทำหน้านิ่งใส่เธออีกล่ะ',
            },
            {
              id: 'ev_cur_2',
              date: '2026-11-15',
              time: '19:30',
              title: 'ชวนไปกินราเมงร้านลับท้ายซอย',
              color: 'violet',
              category: 'นัดหมาย',
              note: 'Kuro Ramen Bar ซุปโชยุ',
            },
            {
              id: 'ev_cur_3',
              date: '2026-11-24',
              time: '19:00',
              title: 'จองโต๊ะริมน้ำคืนวันลอยกระทง (แผนลับ)',
              color: 'pink',
              category: 'พิเศษ',
              note: 'ถ้าเธอยอมไปด้วย จะให้ของขวัญคืนนั้นเลย',
            },
            // Future Month (December 2026) — proves browsing forwards works!
            {
              id: 'ev_fut_1',
              date: '2026-12-06',
              time: '12:00',
              title: 'พากลับไปทานข้าวที่บ้านกับแม่',
              color: 'green',
              category: 'ส่วนตัว',
              note: 'หวังว่าจะชวนเธอไปด้วยได้ทัน',
            },
            {
              id: 'ev_fut_2',
              date: '2026-12-24',
              time: '20:00',
              title: 'คืนคริสต์มาสอีฟ — ดินเนอร์ดาดฟ้า',
              color: 'red',
              category: 'พิเศษ',
              note: 'เล็งไว้ล่วงหน้า เผื่อคิวเต็ม',
            },
          ],
        },
      },
      pchar_rinda: {
        guessedTime: '20:30',
        guessedDate: '14 พ.ย.',
        anchorDate: '2026-11-14',
        anchorTime: '20:30',
        rooms: [
          {
            id: 'r_room_1',
            name: 'ธาม',
            type: 'dm',
            relation: 'เพื่อนร่วมทีมจอมป่วน',
            unread: 1,
            draft: 'พนันกันไหมว่าภายในสิ้นเดือนนี้เจ้าคิรินมันจะยอมสารภาพรัก',
            messages: [
              { id: 'rm1', sender: 'รินดา', text: 'ดูออกตั้งแต่วันแรกแล้วว่าคิรินมันแอบชอบเขา', me: true, kind: 'chat', time: '18:30' },
              { id: 'rm2', sender: 'ธาม', text: 'จริงพี่ หน้านิ่งแต่หูแดงทุกที 555', me: false, kind: 'chat', time: '18:32' },
            ],
          },
        ],
        searchHistory: [
          { id: 'rs1', query: 'ร้านอิซากายะบรรยากาศดีสำหรับเลี้ยงปิดโปรเจกต์', category: 'ชีวิตประจำวัน', snippet: 'Hana Izakaya เปิดถึงตี 1 มีห้องส่วนตัว', time: '17:50' },
        ],
        feed: {
          publicPosts: [
            { id: 'rf1', author: 'รินดา', handle: '@rinda.studio', isCharPost: true, text: 'ปิดโปรเจกต์แล้วโว้ยยย ขอหลับยาว 14 ชั่วโมง!', time: '1 ชม.ที่แล้ว', likes: 48, reposts: 3, liked: false, reposted: false, comments: [] },
          ],
          privatePosts: [
            { id: 'rpr1', author: 'รินดา', handle: 'เฉพาะฉันเท่านั้น', isCharPost: true, text: 'เห็นน้องมันแอบมองเขาเงียบๆ แล้วอยากช่วยดันหลังให้สุดตัวจริงๆ', time: '40 นาทีที่แล้ว', likes: 0, reposts: 0, liked: false, reposted: false, comments: [] },
          ],
        },
        shopping: {
          wishlist: [{ id: 'rw1', name: 'น้ำหอมกลิ่นวานิลลาไม้ซีดาร์ 50ml', price: 2450, shop: 'Maison Scent', rating: '4.9', note: 'รางวัลปิดโปรเจกต์ให้ตัวเอง' }],
          shipping: [],
          completed: [],
        },
        notes: [
          { id: 'rn1', title: 'แผนจับคู่คิริน', category: 'ความลับส่วนตัว', updatedTime: '14 พ.ย. 18:45', body: 'แกล้งฝากเอกสารไว้ให้ทั้งสองคนไปส่งพร้อมกันวันจันทร์หน้า' },
        ],
        bank: {
          balance: 142800,
          holderName: 'RINDA',
          accountNo: 'xxx-x-x3910-x',
          bankName: 'SillyBank',
          currency: '฿',
          monthlyIncome: 78000,
          monthlyExpense: 24500,
          linkedShippingIds: [],
          linkedNotificationKeys: [],
          transactions: [{ id: 'rt1', type: 'in', title: 'โบนัสปิดโปรเจกต์ Q4', amount: 25000, time: 'วันนี้ 16:00', note: 'Studio Bonus' }],
        },
        calendar: {
          linkedNoteIds: [],
          events: [{ id: 'rev1', date: '2026-11-16', time: '10:00', title: 'ประชุมเริ่มโปรเจกต์ใหม่', color: 'blue', category: 'งาน', note: '' }],
        },
      },
    },
    config: {
      calendarMonthsBefore: 2,
      calendarMonthsAfter: 2,
      maxRoomsPerChar: 5,
      maxSearchEntries: 12,
      maxFeedPosts: 8,
      maxShoppingItems: 8,
      maxNotesItems: 8,
      maxBankTx: 12,
      tokenBudget: 320,
      scanDepth: 25,
      useDesc: true,
      useLorebook: true,
    },
  });
}

interface PhonePreviewProps {
  enabled: boolean;
  mode: string;
  phoneData: any;
  storyClock: any;
  worldData: any;
  timelineData: any;
  hiddenArchive: any[];
  relationsData: any;
  onToggle: (v: boolean) => void;
  onChangeMode: (m: string) => void;
  onUpdatePhone: (next: any) => void;
  onUpdateStoryClock: (next: any) => void;
  onUpdateWorld: (next: any) => void;
  onUpdateTimeline: (next: any) => void;
  onInsertToChat: (text: string) => void;
  onExitPhone: () => void;
  showToast: (msg: string) => void;
}

type PhoneScreen =
  | 'worldtype'
  | 'picker'
  | 'home'
  | 'refreshconfig'
  | 'chatlist'
  | 'addroom'
  | 'conversation'
  | 'bank'
  | 'search'
  | 'feed'
  | 'calendar'
  | 'notes'
  | 'shopping'
  | 'settings';

export function PhonePreviewPane({
  enabled,
  mode,
  phoneData,
  storyClock,
  worldData,
  timelineData,
  hiddenArchive,
  relationsData,
  onToggle,
  onChangeMode,
  onUpdatePhone,
  onUpdateStoryClock,
  onExitPhone,
  showToast,
}: PhonePreviewProps) {
  const phone = useMemo(() => ensurePhoneShape(phoneData), [phoneData]);
  const { char, charData } = useMemo(() => getActivePhoneChar(phone), [phone]);
  const relationsNpcs = useMemo(
    () => (Array.isArray(relationsData) ? relationsData : Object.values(relationsData || {})),
    [relationsData]
  );

  const initialAnchor = parsePhoneDate(charData?.anchorDate || '2026-11-14');
  const [screen, setScreen] = useState<PhoneScreen>(char ? 'home' : 'picker');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(charData?.rooms?.[0]?.id || null);
  const [draftRevealed, setDraftRevealed] = useState<Record<string, boolean>>({});
  const [msgText, setMsgText] = useState('');
  const [msgAs, setMsgAs] = useState<'char' | 'other'>('char');

  // Picker add char
  const [showAddChar, setShowAddChar] = useState(false);
  const [newCharName, setNewCharName] = useState('');
  const [newCharRole, setNewCharRole] = useState('');
  const [newCharUnlock, setNewCharUnlock] = useState<'always' | 'axis' | 'roleplay'>('always');

  // Add room
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomType, setNewRoomType] = useState<'dm' | 'group' | 'system'>('dm');
  const [newRoomRel, setNewRoomRel] = useState('');

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [localHits, setLocalHits] = useState<any[]>([]);

  // Feed
  const [feedTab, setFeedTab] = useState<'public' | 'private'>('public');
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [showAddPost, setShowAddPost] = useState(false);
  const [newPostText, setNewPostText] = useState('');

  // Bank
  const [hideBalance, setHideBalance] = useState(false);
  const [showAddTx, setShowAddTx] = useState(false);
  const [txType, setTxType] = useState<'out' | 'in'>('out');
  const [txTitle, setTxTitle] = useState('');
  const [txAmount, setTxAmount] = useState('');

  // Shopping
  const [shopTab, setShopTab] = useState<'wishlist' | 'shipping' | 'completed'>('shipping');
  const [showAddWish, setShowAddWish] = useState(false);
  const [wishName, setWishName] = useState('');
  const [wishPrice, setWishPrice] = useState('');
  const [wishShop, setWishShop] = useState('');
  const [wishNote, setWishNote] = useState('');

  // Notes
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});
  const [showAddNote, setShowAddNote] = useState(false);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCat, setNoteCat] = useState('ความในใจ');
  const [noteBody, setNoteBody] = useState('');

  // Calendar
  const [calYear, setCalYear] = useState(initialAnchor.year);
  const [calMonth, setCalMonth] = useState(initialAnchor.month);
  const [calSelectedIso, setCalSelectedIso] = useState(toIsoDate(initialAnchor));
  const [showAnchorForm, setShowAnchorForm] = useState(false);
  const [anchorDateDraft, setAnchorDateDraft] = useState(charData?.anchorDate || '2026-11-14');
  const [anchorTimeDraft, setAnchorTimeDraft] = useState(charData?.anchorTime || '20:30');
  const [showAddCalEvent, setShowAddCalEvent] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evTime, setEvTime] = useState('18:30');
  const [evColor, setEvColor] = useState('violet');
  const [evNote, setEvNote] = useState('');

  // Batch refresh
  const [refreshDepth, setRefreshDepth] = useState(25);
  const [refreshApps, setRefreshApps] = useState<string[]>(['search', 'feed', 'shopping', 'notes', 'bank', 'calendar']);
  const [busyLabel, setBusyLabel] = useState('');

  const clockTime = charData?.guessedTime || storyClock?.time || '20:30';
  const stats = useMemo(() => (charData ? getCharPhoneStats(charData) : null), [charData]);
  const directive = useMemo(() => buildPhoneDirective(phone, storyClock), [phone, storyClock]);

  const jumpToCalendar = () => {
    if (charData) {
      const p = parsePhoneDate(charData.anchorDate);
      setCalYear(p.year);
      setCalMonth(p.month);
      setCalSelectedIso(toIsoDate(p));
      setAnchorDateDraft(charData.anchorDate);
      setAnchorTimeDraft(charData.anchorTime || '20:30');
    }
    setScreen('calendar');
  };

  const handleHomeBar = () => {
    if (screen === 'conversation' || screen === 'addroom') setScreen('chatlist');
    else if (['chatlist', 'bank', 'search', 'feed', 'calendar', 'notes', 'shopping', 'settings', 'refreshconfig'].includes(screen)) {
      setScreen(char ? 'home' : 'picker');
    } else if (screen === 'home') {
      setScreen('picker');
    } else {
      setScreen(char ? 'home' : 'worldtype');
    }
  };

  // Interactive Workbench AI Simulation Helpers (gives real tactile feel in Preview)
  const runSimulatedAI = (label: string, fn: () => void) => {
    setBusyLabel(label);
    window.setTimeout(() => {
      fn();
      setBusyLabel('');
    }, 360);
  };

  const renderAppIcon = (id: string) => {
    switch (id) {
      case 'chat': return <MessageCircle className="w-6 h-6" />;
      case 'bank': return <Building2 className="w-6 h-6" />;
      case 'search': return <Search className="w-6 h-6" />;
      case 'feed': return <Hash className="w-6 h-6" />;
      case 'calendar': return <CalendarIcon className="w-6 h-6" />;
      case 'notes': return <StickyNote className="w-6 h-6" />;
      case 'shopping': return <ShoppingBag className="w-6 h-6" />;
      default: return <Settings className="w-6 h-6" />;
    }
  };

  const renderNoteCatIcon = (cat: string) => {
    if (cat.includes('นัดหมาย')) return <CalendarIcon className="w-3.5 h-3.5" />;
    if (cat.includes('ความลับ')) return <Lock className="w-3.5 h-3.5" />;
    if (cat.includes('ข้อสังเกต')) return <Eye className="w-3.5 h-3.5" />;
    if (cat.includes('ความในใจ')) return <HeartCrack className="w-3.5 h-3.5" />;
    if (cat.includes('งาน')) return <Briefcase className="w-3.5 h-3.5" />;
    return <Feather className="w-3.5 h-3.5" />;
  };

  const renderTopbar = (title: string, backTo: PhoneScreen, right?: React.ReactNode) => (
    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/10 bg-[#10101a]/90 backdrop-blur-md shrink-0">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setScreen(backTo)}
          className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 flex items-center justify-center text-slate-100 hover:bg-white/12 transition-colors shrink-0 cursor-pointer"
          aria-label="ย้อนกลับ"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="text-[14px] font-extrabold text-slate-100 truncate">{title}</div>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">{right}</div>
    </div>
  );

  const activeRoom = charData?.rooms?.find((r: any) => r.id === activeRoomId) || charData?.rooms?.[0] || null;

  return (
    <div
      className={`relative flex flex-col flex-1 min-h-0 h-full overflow-hidden ${
        screen === 'home' ? 'sc-ph-os-wallpaper' : 'sc-ph-os-dark'
      }`}
    >
      {/* Dynamic Character Aura Glow on Home */}
      {screen === 'home' && char && (
        <div
          className="absolute inset-x-0 top-0 h-60 pointer-events-none opacity-35 blur-3xl z-0"
          style={{ background: phoneAvatarGradientFor(char.name) }}
        />
      )}

      {/* ═══ TOP SMARTPHONE STATUS BAR ═══ */}
      <div className="relative z-10 grid grid-cols-3 items-center gap-1.5 px-3.5 pt-2.5 pb-2 text-[11.5px] font-bold text-slate-200 font-mono-tabular shrink-0">
        <div className="flex items-center">
          <button
            type="button"
            onClick={onExitPhone}
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border border-white/15 bg-white/8 backdrop-blur-md text-slate-100 text-[11px] font-semibold cursor-pointer hover:bg-white/14"
            title="กลับหน้าหลัก SillyCore"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>SC</span>
          </button>
        </div>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => setScreen(screen === 'picker' ? 'settings' : 'picker')}
            className="inline-flex items-center gap-1.5 h-[26px] px-3 rounded-full bg-black/85 border border-white/15 text-slate-100 text-[10.5px] font-semibold shadow-lg cursor-pointer max-w-[185px] truncate"
            title="แตะเพื่อสลับเครื่องตัวละคร"
          >
            <span className="w-[7px] h-[7px] rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] sc-ph-spy-pulse shrink-0" />
            <span className="truncate">{char ? `ส่อง · ${char.name}` : 'SillyPhone'}</span>
          </button>
        </div>
        <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-300">
          <span>{clockTime}</span>
          <Wifi className="w-3.5 h-3.5" />
          <BatteryMedium className="w-4 h-4" />
        </div>
      </div>

      {/* Busy Status Banner */}
      {busyLabel && (
        <div className="relative z-10 mx-3.5 mb-1.5 px-3 py-2 rounded-xl bg-violet-500/20 border border-violet-400/35 text-violet-100 text-[11.5px] flex items-center gap-2 shrink-0">
          <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
          <span>{busyLabel}</span>
        </div>
      )}

      {/* ═══ SCREEN 1: WORLD MODE SELECTOR ═══ */}
      {screen === 'worldtype' && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar('เริ่มต้น SillyPhone OS', 'picker')}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
            <div className="rounded-2xl p-4 text-center border border-violet-400/30 bg-gradient-to-b from-violet-500/20 to-slate-900/60 space-y-1.5">
              <div className="text-[15px] font-extrabold text-white">เลือกโหมดโลกสำหรับแอบส่องมือถือตัวละคร</div>
              <p className="text-[12px] text-slate-300 leading-relaxed">
                มือถือนี้คือ <strong className="text-violet-200">เครื่องของตัวละคร</strong> ที่คุณแอบส่องอยู่เงียบๆ เลือกรูปแบบการค้นหารายชื่อตัวละครในเรื่อง
              </p>
            </div>

            {[
              { id: 'single', title: '1-on-1 ตัวละครเดี่ยว', desc: 'เหมาะกับแชทตัวละครหลัก 1 คน ดึงชื่อจาก Cast/Card ได้ทันที', grad: 'linear-gradient(135deg,#8b5cf6,#6366f1)', icon: <User className="w-5 h-5" /> },
              { id: 'rpg', title: 'RPG / หลายตัวละคร (AI Scan)', desc: 'ให้ AI สแกนตัวละครทั้งหมดที่มีมือถือ และสลับเครื่องส่องได้อิสระ', grad: 'linear-gradient(135deg,#ec4899,#f43f5e)', icon: <Users className="w-5 h-5" /> },
              { id: 'manual', title: 'Open World / เพิ่มเอง', desc: 'กำหนดชื่อตัวละครและเงื่อนไขการล็อกหน้าจอได้ด้วยตัวเอง', grad: 'linear-gradient(135deg,#14b8a6,#0ea5e9)', icon: <Compass className="w-5 h-5" /> },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onUpdatePhone(setPhoneWorldMode(phone, m.id));
                  setScreen('picker');
                  showToast(`เปลี่ยนโหมดโลกเป็น ${m.title}`);
                }}
                className="w-full text-left rounded-2xl p-3.5 border border-white/10 bg-white/5 hover:bg-white/8 transition-colors flex items-center gap-3 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shrink-0" style={{ background: m.grad }}>
                  {m.icon}
                </div>
                <div className="min-w-0">
                  <div className="text-[13.5px] font-extrabold text-white">{m.title}</div>
                  <div className="text-[11.5px] text-slate-400">{m.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ═══ SCREEN 2: MULTI-CHARACTER PHONE PICKER ═══ */}
      {screen === 'picker' && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(
            'เลือกมือถือที่จะแอบส่อง',
            char ? 'home' : 'worldtype',
            <>
              <button
                type="button"
                onClick={() => setScreen('worldtype')}
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 flex items-center justify-center text-slate-200 cursor-pointer"
                title="เปลี่ยนโหมดโลก"
              >
                <Globe className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setScreen('settings')}
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 flex items-center justify-center text-slate-200 cursor-pointer"
                title="ตั้งค่า Phone"
              >
                <Settings className="w-4 h-4" />
              </button>
            </>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  const res = syncPhoneCharsFromCast(phone, relationsNpcs, {});
                  onUpdatePhone(res.phone);
                  showToast(res.addedCount > 0 ? `ซิงค์เพิ่ม ${res.addedCount} ตัวละคร (0 API)` : 'ซิงค์ Cast ครบแล้ว (0 API)');
                }}
                className="py-2.5 px-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-200 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" /> ซิงค์ Cast
              </button>
              <button
                type="button"
                onClick={() =>
                  runSimulatedAI('AI กำลังสแกนหาตัวละครที่มีมือถือในเรื่อง...', () => {
                    const res = addPhoneChar(phone, { name: 'ธาม', roleNote: 'เพื่อนสนิทในสตูดิโอ · AI Scan', unlockMode: 'always', manual: false });
                    onUpdatePhone(res.phone);
                    showToast(res.duplicate ? 'พบเครื่องของ ธาม อยู่แล้ว' : 'AI สแกนพบมือถือของ ธาม เพิ่มเข้ามาแล้ว!');
                  })
                }
                className="py-2.5 px-2 rounded-xl border border-violet-400/35 bg-violet-500/18 text-violet-200 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" /> สแกน AI
              </button>
              <button
                type="button"
                onClick={() => setShowAddChar((v) => !v)}
                className="py-2.5 px-2 rounded-xl border border-white/15 bg-white/6 text-slate-100 text-[11.5px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> เพิ่มเอง
              </button>
            </div>

            {showAddChar && (
              <div className="rounded-2xl p-3 border border-violet-400/40 bg-white/5 space-y-2">
                <div className="text-xs font-bold text-violet-200">เพิ่มมือถือตัวละครใหม่</div>
                <input
                  value={newCharName}
                  onChange={(e) => setNewCharName(e.target.value)}
                  placeholder="ชื่อตัวละคร (เจ้าของเครื่อง)"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  value={newCharRole}
                  onChange={(e) => setNewCharRole(e.target.value)}
                  placeholder="บทบาทสั้นๆ (ไม่บังคับ)"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none"
                />
                <select
                  value={newCharUnlock}
                  onChange={(e) => setNewCharUnlock(e.target.value as any)}
                  className="w-full rounded-xl border border-white/15 bg-[#12121e] px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="always">เปิดส่องได้ตลอด (Always)</option>
                  <option value="axis">ล็อกตามค่าความสัมพันธ์ Relations (Axis)</option>
                  <option value="roleplay">ล็อกไว้ก่อน — ปลดในเนื้อเรื่อง (Roleplay)</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!newCharName.trim()) return;
                    const res = addPhoneChar(phone, { name: newCharName, roleNote: newCharRole, unlockMode: newCharUnlock, manual: true });
                    onUpdatePhone(res.phone);
                    setNewCharName('');
                    setNewCharRole('');
                    setShowAddChar(false);
                    if (newCharUnlock === 'always') setScreen('home');
                    showToast(`เพิ่มเครื่องของ ${res.added?.name} แล้ว`);
                  }}
                  className="w-full py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
                >
                  สร้างเครื่องนี้
                </button>
              </div>
            )}

            <div className="space-y-2.5">
              {phone.characters.map((c: any) => {
                const lock = getPhoneCharUnlockStatus(c, relationsNpcs);
                const cStats = getCharPhoneStats(phone.byChar[c.id]);
                const grad = phoneAvatarGradientFor(c.name);
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      if (!lock.unlocked) {
                        showToast(`เครื่องของ ${c.name} ล็อกอยู่ — กดปุ่มกุญแจเพื่อปลดล็อก`);
                        return;
                      }
                      onUpdatePhone({ ...phone, activeCharId: c.id });
                      const firstRoom = phone.byChar[c.id]?.rooms?.[0]?.id || null;
                      setActiveRoomId(firstRoom);
                      setScreen('home');
                    }}
                    className={`rounded-2xl p-3.5 border flex items-center gap-3 cursor-pointer transition-all ${
                      lock.unlocked
                        ? 'border-white/12 bg-gradient-to-br from-white/8 to-white/[0.02] hover:border-violet-400/45'
                        : 'border-dashed border-rose-400/45 bg-rose-950/20 opacity-85'
                    }`}
                  >
                    <div
                      className="relative w-12 h-12 rounded-full flex items-center justify-center text-lg font-extrabold text-white shrink-0 shadow-lg"
                      style={{ background: grad }}
                    >
                      {getInitialChar(c.name)}
                      {!lock.unlocked && (
                        <span className="absolute inset-0 rounded-full bg-black/60 flex items-center justify-center">
                          <Lock className="w-4 h-4 text-rose-300" />
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[14px] font-extrabold text-white truncate">{c.name}</span>
                        {c.id === phone.activeCharId && (
                          <span className="text-[10.5px] font-bold text-emerald-300">· กำลังเลือก</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {lock.unlocked
                          ? c.roleNote || `${cStats.roomsCount} แชท · ${cStats.notesCount} บันทึก · ${cStats.shippingCount} พัสดุ`
                          : lock.reason}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {!lock.unlocked && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdatePhone(togglePhoneCharManualUnlock(phone, c.id));
                            showToast(`ปลดล็อกเครื่องของ ${c.name} แล้ว!`);
                          }}
                          className="w-8 h-8 rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-200 flex items-center justify-center cursor-pointer"
                          title="ปลดล็อกเครื่องนี้"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                      )}
                      {phone.characters.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdatePhone(removePhoneChar(phone, c.id));
                            showToast(`ลบเครื่องของ ${c.name} แล้ว`);
                          }}
                          className="w-8 h-8 rounded-xl border border-white/10 bg-white/5 text-rose-300 flex items-center justify-center cursor-pointer"
                          title="ลบเครื่องนี้"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══ SCREEN 3: HOME SCREEN (SILLY OS HOME — Aura + Clock + Avatar + 8 Icons) ═══ */}
      {screen === 'home' && char && charData && stats && (
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 pt-2 pb-4 flex flex-col gap-4">
          {/* Centered Time Widget */}
          <div className="relative rounded-[22px] px-4 py-3.5 sc-ph-time-widget-glass text-center">
            <button
              type="button"
              onClick={() => setScreen('refreshconfig')}
              className="absolute top-3 right-3 w-8 h-8 rounded-xl border border-violet-400/40 bg-violet-500/20 text-violet-200 flex items-center justify-center cursor-pointer hover:bg-violet-500/30"
              title="รีเฟรชข้อมูลในมือถือ (Batch AI)"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <div className="text-[10px] tracking-[0.16em] text-violet-300 font-extrabold">SILLY OS HOME</div>
            <div className="text-[46px] font-extrabold leading-[1.06] tracking-tight text-white font-mono-tabular drop-shadow-[0_6px_22px_rgba(139,92,246,0.45)]">
              {charData.guessedTime || '20:30'}
            </div>
            <button
              type="button"
              onClick={jumpToCalendar}
              className="mt-0.5 text-[12px] font-semibold text-slate-300 hover:text-white cursor-pointer"
            >
              {charData.guessedDate || formatThaiDateLabel(charData.anchorDate, { includeYear: false })} · แตะดูปฏิทิน
            </button>
          </div>

          {/* Character Spy Avatar & Status */}
          <div className="flex flex-col items-center gap-1.5 py-0.5">
            <div
              className="w-[74px] h-[74px] rounded-full flex items-center justify-center text-[28px] font-extrabold text-white border-[2.5px] border-white/30 shadow-[0_12px_30px_rgba(0,0,0,0.48),0_0_0_6px_rgba(255,255,255,0.05)]"
              style={{ background: phoneAvatarGradientFor(char.name) }}
            >
              {getInitialChar(char.name)}
            </div>
            <div className="text-[18px] font-extrabold text-white tracking-tight">{char.name}</div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <span className="w-[7px] h-[7px] rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)] sc-ph-spy-pulse" />
              <span>แอบส่องอยู่เงียบๆ</span>
              <span className="text-slate-500">·</span>
              <button
                type="button"
                onClick={() => setScreen('picker')}
                className="text-violet-300 hover:text-violet-200 font-bold cursor-pointer"
              >
                สลับเครื่อง
              </button>
            </div>
          </div>

          {/* 4x2 Native App Icon Grid (7 Spy Apps + Settings) */}
          <div className="grid grid-cols-4 gap-x-2 gap-y-4 pt-1">
            {PHONE_HOME_APPS.map((app: any) => {
              let badgeVal = 0;
              let badgeAmber = false;
              if (app.id === 'chat') {
                if (stats.draftCount > 0) {
                  badgeVal = stats.draftCount;
                  badgeAmber = true;
                } else {
                  badgeVal = stats.unreadChats;
                }
              } else if (app.id === 'shopping') badgeVal = stats.shippingCount;
              else if (app.id === 'notes') {
                badgeVal = stats.notesCount;
                badgeAmber = true;
              } else if (app.id === 'calendar') badgeVal = stats.upcomingEventsCount;

              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    if (app.id === 'calendar') jumpToCalendar();
                    else if (app.id === 'chat') setScreen('chatlist');
                    else setScreen(app.id as PhoneScreen);
                  }}
                  className="flex flex-col items-center gap-1.5 active:scale-90 transition-transform cursor-pointer"
                >
                  <div
                    className="relative w-14 h-14 rounded-[17px] flex items-center justify-center text-white shadow-[inset_0_1px_1.5px_rgba(255,255,255,0.38),0_10px_22px_rgba(0,0,0,0.4)]"
                    style={{ background: app.grad }}
                  >
                    {renderAppIcon(app.id)}
                    {badgeVal > 0 && (
                      <span
                        className={`absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full text-[10px] font-extrabold font-mono-tabular flex items-center justify-center shadow-md ${
                          badgeAmber ? 'bg-amber-400 text-slate-950' : 'bg-rose-500 text-white'
                        }`}
                      >
                        {badgeVal}
                      </span>
                    )}
                  </div>
                  <span className="text-[11.5px] font-semibold text-slate-200">{app.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ SCREEN 4: BATCH REFRESH CONFIG (1 API Call) ═══ */}
      {screen === 'refreshconfig' && char && charData && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(`รีเฟรชมือถือของ ${char.name}`, 'home')}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            <div className="rounded-2xl p-3.5 border border-white/10 bg-white/5 space-y-2">
              <div className="text-[13px] font-extrabold text-white">Batch Refresh (1 API Call เชื่อมโยงทุกแอพ)</div>
              <p className="text-[11.5px] text-slate-400 leading-relaxed">
                อัปเดตทุกแอพที่เลือกในครั้งเดียว พร้อมเชื่อม Shopping → Bank และ Notes → Calendar ให้ตรงกันอัตโนมัติ
              </p>
              <label className="block text-[11px] font-semibold text-slate-300 pt-1">จำนวนแชทล่าสุดที่ให้ AI อ่าน</label>
              <select
                value={refreshDepth}
                onChange={(e) => setRefreshDepth(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-[#12121e] px-3 py-2 text-xs text-white outline-none"
              >
                <option value={12}>12 ข้อความล่าสุด (ประหยัด)</option>
                <option value={25}>25 ข้อความล่าสุด (แนะนำ)</option>
                <option value={40}>40 ข้อความล่าสุด (ละเอียด)</option>
              </select>
            </div>

            <div className="rounded-2xl p-3.5 border border-white/10 bg-white/5 space-y-1.5">
              <div className="text-xs font-bold text-slate-200 mb-1">เลือกแอพที่จะอัปเดต</div>
              {[
                { id: 'search', label: 'เสิร์ช (SillySearch)' },
                { id: 'feed', label: 'ฟีด (สาธารณะ + ระบายความในใจ)' },
                { id: 'shopping', label: 'ช้อปปิ้ง (4 ขั้นตอนพัสดุ)' },
                { id: 'notes', label: 'บันทึกส่วนตัว (Notes)' },
                { id: 'bank', label: 'ธนาคาร (SillyBank)' },
                { id: 'calendar', label: 'ปฏิทิน (นัดหมายย้อนหลัง/อนาคต)' },
              ].map((o) => {
                const checked = refreshApps.includes(o.id);
                return (
                  <label key={o.id} className="flex items-center gap-2.5 py-1.5 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setRefreshApps((prev) =>
                          prev.includes(o.id) ? prev.filter((x) => x !== o.id) : [...prev, o.id]
                        )
                      }
                    />
                    <span>{o.label}</span>
                  </label>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() =>
                runSimulatedAI(`กำลัง Batch Refresh ${refreshApps.length} แอพ (1 API Call)...`, () => {
                  let next = phone;
                  const bumpedTime = '20:45';
                  next = setPhoneAnchorDateTime(next, char.id, { anchorTime: bumpedTime });
                  onUpdateStoryClock({ ...storyClock, time: bumpedTime });
                  if (refreshApps.includes('search')) {
                    next = addPhoneSearchEntry(next, char.id, {
                      query: 'วิธีชวนคนที่แอบชอบไปเดินเล่นคืนฝนตกแบบไม่ดูเขิน',
                      category: 'ความสัมพันธ์',
                      snippet: 'ลองชวนด้วยเหตุผลธรรมดาๆ อย่างแวะซื้อของหรือกินราเมงร้อนๆ ด้วยกัน',
                      time: bumpedTime,
                    });
                  }
                  if (refreshApps.includes('feed')) {
                    next = addPhoneFeedPost(next, char.id, {
                      scope: 'private',
                      author: char.name,
                      handle: 'เฉพาะฉันเท่านั้น',
                      text: 'เพิ่งแอบดูพยากรณ์อากาศอีกรอบ คืนนี้ฝนน่าจะหยุดตอนสามทุ่ม... จะลองทักไปชวนดีไหมนะ',
                      time: 'เมื่อสักครู่',
                      isCharPost: true,
                    });
                  }
                  if (refreshApps.includes('notes')) {
                    next = addPhoneNote(next, char.id, {
                      title: 'อย่าลืมหยิบผ้าพันคอสำรองไปด้วย',
                      category: 'ความในใจ',
                      body: 'ลมเริ่มแรงขึ้นแล้ว ถ้าเธอหนาวขึ้นมาจะได้ส่งให้ทัน',
                      updatedTime: `14 พ.ย. ${bumpedTime}`,
                    }).phone;
                  }
                  onUpdatePhone(next);
                  setScreen('home');
                  showToast(`Batch Refresh สำเร็จ (${refreshApps.length} แอพ · อัปเดตเวลา ${bumpedTime})`);
                })
              }
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer"
            >
              <Zap className="w-4 h-4" /> เริ่มรีเฟรชข้อมูลมือถือเดี๋ยวนี้ (1 API Call)
            </button>
          </div>
        </div>
      )}

      {/* ═══ SCREEN 5: CHAT LIST (SillyChat) ═══ */}
      {screen === 'chatlist' && char && charData && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(
            `SillyChat · ${char.name}`,
            'home',
            <>
              <button
                type="button"
                onClick={() =>
                  runSimulatedAI('กำลังค้นหาห้องแชทใหม่ในเครื่อง...', () => {
                    const res = addPhoneRoom(phone, char.id, {
                      name: 'ร้านเค้ก Midnight Oven',
                      type: 'dm',
                      relation: 'ร้านขนมที่แอบสั่งจอง',
                    });
                    onUpdatePhone(res.phone);
                    showToast('ค้นพบห้องแชทใหม่: ร้านเค้ก Midnight Oven');
                  })
                }
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-violet-300 flex items-center justify-center cursor-pointer"
                title="ค้นหาห้องแชทด้วย AI"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setScreen('addroom')}
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-slate-100 flex items-center justify-center cursor-pointer"
                title="เพิ่มห้องแชท"
              >
                <Plus className="w-4 h-4" />
              </button>
            </>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
            {charData.rooms.map((r: any) => {
              const lastMsg = r.messages?.[r.messages.length - 1];
              const hasDraft = Boolean(String(r.draft || '').trim());
              const grad = r.type === 'system' ? 'linear-gradient(135deg,#2563eb,#0ea5e9)' : phoneAvatarGradientFor(r.name);
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onUpdatePhone(markPhoneRoomRead(phone, char.id, r.id));
                    setActiveRoomId(r.id);
                    setScreen('conversation');
                  }}
                  className="w-full text-left rounded-2xl p-3 border border-white/10 bg-white/[0.045] hover:bg-white/[0.08] transition-colors flex items-center gap-3 cursor-pointer"
                >
                  <div
                    className="w-11 h-11 rounded-full flex items-center justify-center text-white font-extrabold shrink-0"
                    style={{ background: grad }}
                  >
                    {r.type === 'system' ? (
                      <Bell className="w-4 h-4" />
                    ) : r.type === 'group' ? (
                      <Users className="w-4 h-4" />
                    ) : (
                      getInitialChar(r.name)
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-extrabold text-white truncate">{r.name}</span>
                      <span className="text-[10.5px] text-slate-400 font-mono-tabular shrink-0">{lastMsg?.time || ''}</span>
                    </div>
                    <div className={`text-[11.5px] truncate mt-0.5 ${hasDraft ? 'text-amber-300 font-semibold' : 'text-slate-400'}`}>
                      {hasDraft
                        ? '📌 ร่างค้าง: ยังพิมพ์ค้างไว้ไม่ได้ส่ง...'
                        : lastMsg
                          ? `${lastMsg.me ? `${char.name}: ` : ''}${lastMsg.text}`
                          : r.relation || 'แตะเพื่อส่องแชท'}
                    </div>
                  </div>
                  {r.unread > 0 && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10.5px] font-extrabold font-mono-tabular flex items-center justify-center shrink-0">
                      {r.unread}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ SCREEN 5B: ADD ROOM ═══ */}
      {screen === 'addroom' && char && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar('เพิ่มห้องแชทใหม่', 'chatlist')}
          <div className="p-3.5 space-y-2.5">
            <div className="rounded-2xl p-3.5 border border-white/10 bg-white/5 space-y-2.5">
              <input
                value={newRoomName}
                onChange={(e) => setNewRoomName(e.target.value)}
                placeholder="ชื่อห้อง / คู่สนทนา"
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none"
              />
              <select
                value={newRoomType}
                onChange={(e) => setNewRoomType(e.target.value as any)}
                className="w-full rounded-xl border border-white/15 bg-[#12121e] px-3 py-2 text-xs text-white outline-none"
              >
                <option value="dm">แชทเดี่ยว (DM)</option>
                <option value="group">แชทกลุ่ม (Group)</option>
                <option value="system">แจ้งเตือนระบบ (System)</option>
              </select>
              <input
                value={newRoomRel}
                onChange={(e) => setNewRoomRel(e.target.value)}
                placeholder="ความสัมพันธ์สั้นๆ"
                className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newRoomName.trim()) return;
                  const res = addPhoneRoom(phone, char.id, { name: newRoomName, type: newRoomType, relation: newRoomRel });
                  onUpdatePhone(res.phone);
                  setActiveRoomId(res.room?.id || null);
                  setNewRoomName('');
                  setNewRoomRel('');
                  setScreen('conversation');
                }}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
              >
                สร้างห้องแชท
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ SCREEN 6: CONVERSATION (Character-POV + Hidden Mind Draft!) ═══ */}
      {screen === 'conversation' && char && activeRoom && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(
            activeRoom.name,
            'chatlist',
            <>
              <button
                type="button"
                onClick={() =>
                  runSimulatedAI('กำลังจำลองข้อความใหม่จากบริบทล่าสุด...', () => {
                    const next = appendPhoneChatMessage(phone, char.id, activeRoom.id, {
                      sender: activeRoom.type === 'system' ? activeRoom.name : char.name,
                      text:
                        activeRoom.type === 'system'
                          ? 'แจ้งเตือนพัสดุ: โคมไฟดวงจันทร์ตั้งโต๊ะ กำลังเคลื่อนย้ายไปยังศูนย์กระจายสินค้าปลายทาง'
                          : 'นี่... คืนนี้ถ้าว่าง ลงมาหน้าตึกแป๊บหนึ่งได้ไหม มีอะไรจะให้',
                      me: activeRoom.type !== 'system',
                      kind: activeRoom.type === 'system' ? 'system_notification' : 'chat',
                    });
                    onUpdatePhone(next);
                    showToast('AI สร้างข้อความจำลองเพิ่มแล้ว');
                  })
                }
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-emerald-300 flex items-center justify-center cursor-pointer"
                title="สร้างข้อความด้วย AI"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdatePhone(removePhoneRoom(phone, char.id, activeRoom.id));
                  setActiveRoomId(null);
                  setScreen('chatlist');
                }}
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-rose-300 flex items-center justify-center cursor-pointer"
                title="ลบห้องแชท"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          {/* Spy Encryption Strip */}
          <div className="px-3 py-1.5 bg-emerald-500/10 border-b border-white/6 text-[10.5px] text-emerald-300 font-semibold flex items-center justify-center gap-1.5 shrink-0">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>เข้ารหัสแชทสปายสมบูรณ์ · สีเขียวขวาคือ {char.name}</span>
          </div>

          {/* Chat Bubbles */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 flex flex-col gap-2.5">
            {(activeRoom.messages || []).map((m: any) => {
              if (m.kind === 'system_notification' || activeRoom.type === 'system') {
                return (
                  <div
                    key={m.id}
                    className="self-center max-w-[92%] rounded-2xl px-3.5 py-2.5 bg-gradient-to-br from-blue-600/25 to-sky-500/15 border border-sky-400/35 text-sky-100 text-xs text-center leading-relaxed"
                  >
                    <div className="text-[10.5px] font-extrabold text-sky-300 mb-1 flex items-center justify-center gap-1">
                      <Bell className="w-3 h-3" /> {m.sender || activeRoom.name} · {m.time}
                    </div>
                    <div>{m.text}</div>
                  </div>
                );
              }
              const isChar = Boolean(m.me);
              return (
                <div key={m.id} className={`flex flex-col max-w-[82%] gap-0.5 ${isChar ? 'self-end items-end' : 'self-start items-start'}`}>
                  <span className="text-[10px] text-slate-400 px-1">{isChar ? `${char.name} (เจ้าของเครื่อง)` : m.sender}</span>
                  <div
                    className={`px-3.5 py-2 rounded-[18px] text-[13px] leading-relaxed break-words ${
                      isChar
                        ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 text-white rounded-br-[5px] shadow-[0_4px_14px_rgba(16,185,129,0.28)]'
                        : 'bg-white/8 text-slate-100 border border-white/10 rounded-bl-[5px]'
                    }`}
                  >
                    {m.text}
                  </div>
                  <span className="text-[9.5px] text-slate-500 px-1 font-mono-tabular">{m.time}</span>
                </div>
              );
            })}
          </div>

          {/* HIDDEN MIND DRAFT Gimmick! */}
          {Boolean(String(activeRoom.draft || '').trim()) && (
            <button
              type="button"
              onClick={() => setDraftRevealed((prev) => ({ ...prev, [activeRoom.id]: !prev[activeRoom.id] }))}
              className="mx-3 mb-2 rounded-2xl p-2.5 sc-ph-draft-dashed text-left cursor-pointer shrink-0"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-extrabold text-amber-300">
                <span className="flex items-center gap-1.5">
                  <Unlock className="w-3.5 h-3.5 shrink-0" />
                  {draftRevealed[activeRoom.id]
                    ? `ร่างข้อความที่ ${char.name} พิมพ์ค้างไว้แต่ไม่กล้าส่ง`
                    : 'แอบเห็นมีร่างข้อความเขียนค้างไว้ — แตะเพื่อดู!'}
                </span>
                {draftRevealed[activeRoom.id] ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
              {draftRevealed[activeRoom.id] && (
                <div className="mt-1.5 text-[12.5px] text-amber-100 italic leading-relaxed">"{activeRoom.draft}"</div>
              )}
            </button>
          )}

          {/* Simulated Composer */}
          <div className="flex items-center gap-2 px-3 py-2.5 border-t border-white/10 bg-[#0f0f18]/95 shrink-0">
            <select
              value={msgAs}
              onChange={(e) => setMsgAs(e.target.value as 'char' | 'other')}
              className="rounded-xl border border-white/15 bg-[#181826] px-2 py-1.5 text-[11px] text-slate-200 outline-none max-w-[90px]"
            >
              <option value="char">{char.name}</option>
              <option value="other">{activeRoom.name}</option>
            </select>
            <input
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && msgText.trim()) {
                  onUpdatePhone(
                    appendPhoneChatMessage(phone, char.id, activeRoom.id, {
                      sender: msgAs === 'char' ? char.name : activeRoom.name,
                      text: msgText,
                      me: msgAs === 'char',
                    })
                  );
                  setMsgText('');
                }
              }}
              placeholder="เพิ่มข้อความจำลอง..."
              className="flex-1 rounded-full border border-white/15 bg-white/6 px-3.5 py-2 text-xs text-white outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (!msgText.trim()) return;
                onUpdatePhone(
                  appendPhoneChatMessage(phone, char.id, activeRoom.id, {
                    sender: msgAs === 'char' ? char.name : activeRoom.name,
                    text: msgText,
                    me: msgAs === 'char',
                  })
                );
                setMsgText('');
              }}
              className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white flex items-center justify-center shrink-0 cursor-pointer"
              aria-label="ส่งข้อความ"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ═══ SCREEN 7: SILLYBANK (Platinum Debit Shimmer + Eye Toggle + Cashflow) ═══ */}
      {screen === 'bank' && char && charData && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(
            `${charData.bank.bankName || 'SillyBank'} · ${char.name}`,
            'home',
            <>
              <button
                type="button"
                onClick={() =>
                  runSimulatedAI('กำลังซิงค์รายการเดินบัญชีล่าสุด...', () => {
                    const next = addPhoneBankTransaction(phone, char.id, {
                      type: 'out',
                      title: 'Kuro Ramen Bar · จองคิวพิเศษ',
                      amount: 300,
                      note: 'มัดจำโต๊ะสองที่',
                    });
                    onUpdatePhone(next);
                    showToast('อัปเดตรายการเดินบัญชี SillyBank แล้ว');
                  })
                }
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-sky-300 flex items-center justify-center cursor-pointer"
                title="อัปเดตบัญชีด้วย AI"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowAddTx((v) => !v)}
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-slate-100 flex items-center justify-center cursor-pointer"
                title="เพิ่มรายการ"
              >
                <Plus className="w-4 h-4" />
              </button>
            </>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            {/* Platinum Debit Metallic Card */}
            <div className="rounded-[20px] p-4.5 sc-ph-platinum-card-preview flex flex-col gap-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] tracking-[0.18em] font-extrabold text-sky-300">PLATINUM DEBIT</div>
                  <div className="text-[13px] font-extrabold text-white">{charData.bank.bankName || 'SillyBank'}</div>
                </div>
                <div className="w-9 h-[26px] rounded-md sc-ph-emv-chip-preview" />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-300">ยอดเงินคงเหลือ</span>
                  <button
                    type="button"
                    onClick={() => setHideBalance((v) => !v)}
                    className="w-7 h-7 rounded-lg bg-white/10 border border-white/15 text-slate-100 flex items-center justify-center cursor-pointer"
                    title="ซ่อน/แสดงยอดเงิน"
                  >
                    {hideBalance ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                <div className="text-[28px] font-extrabold text-white font-mono-tabular tracking-tight mt-0.5">
                  {hideBalance
                    ? `${charData.bank.currency || '฿'}●●●●●●●●`
                    : formatMoney(charData.bank.balance, charData.bank.currency)}
                </div>
              </div>

              <div className="flex items-end justify-between">
                <div>
                  <div className="text-[9.5px] tracking-widest text-slate-400">CARD HOLDER</div>
                  <div className="text-[12.5px] font-extrabold tracking-wider uppercase text-white">
                    {charData.bank.holderName || char.name}
                  </div>
                </div>
                <div className="text-[11.5px] text-slate-300 font-mono-tabular">{charData.bank.accountNo}</div>
              </div>
            </div>

            {/* 2-Column Income & Expense Summary */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl p-3 border border-emerald-400/28 bg-gradient-to-br from-emerald-500/16 to-emerald-950/20">
                <div className="text-[10.5px] text-emerald-200">รายรับเดือนนี้</div>
                <div className="text-[15px] font-extrabold text-emerald-400 font-mono-tabular mt-0.5">
                  {hideBalance ? '••••' : `+${formatMoney(charData.bank.monthlyIncome, charData.bank.currency)}`}
                </div>
              </div>
              <div className="rounded-2xl p-3 border border-rose-400/28 bg-gradient-to-br from-rose-500/16 to-rose-950/20">
                <div className="text-[10.5px] text-rose-200">รายจ่ายเดือนนี้</div>
                <div className="text-[15px] font-extrabold text-rose-400 font-mono-tabular mt-0.5">
                  {hideBalance ? '••••' : `-${formatMoney(charData.bank.monthlyExpense, charData.bank.currency)}`}
                </div>
              </div>
            </div>

            {showAddTx && (
              <div className="rounded-2xl p-3 border border-sky-400/40 bg-white/5 space-y-2">
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as 'out' | 'in')}
                  className="w-full rounded-xl border border-white/15 bg-[#12121e] px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="out">รายจ่าย / โอนออก</option>
                  <option value="in">รายรับ / โอนเข้า</option>
                </select>
                <input
                  value={txTitle}
                  onChange={(e) => setTxTitle(e.target.value)}
                  placeholder="ชื่อรายการ"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none"
                />
                <input
                  type="number"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="จำนวนเงิน"
                  className="w-full rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!txTitle.trim() || !Number(txAmount)) return;
                    onUpdatePhone(addPhoneBankTransaction(phone, char.id, { type: txType, title: txTitle, amount: Number(txAmount) }));
                    setTxTitle('');
                    setTxAmount('');
                    setShowAddTx(false);
                    showToast('บันทึกรายการเดินบัญชีแล้ว');
                  }}
                  className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                >
                  บันทึก
                </button>
              </div>
            )}

            <div className="text-[11.5px] font-bold text-slate-400 pt-0.5">รายการเคลื่อนไหวล่าสุด</div>
            <div className="space-y-2">
              {charData.bank.transactions.map((t: any) => {
                const isIn = t.type === 'in';
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl px-3 py-2.5 border border-white/8 bg-white/[0.045] flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          isIn ? 'bg-emerald-500/18 text-emerald-400' : 'bg-rose-500/18 text-rose-400'
                        }`}
                      >
                        {isIn ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-bold text-slate-100 truncate">{t.title}</div>
                        <div className="text-[10.5px] text-slate-400 truncate">
                          {t.time}
                          {t.note ? ` · ${t.note}` : ''}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`text-[13px] font-extrabold font-mono-tabular shrink-0 ${
                        isIn ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isIn ? '+' : '-'}
                      {formatMoney(t.amount, charData.bank.currency)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══ SCREEN 8: SILLYSEARCH (Character's Secret Searches + 0-API Local World Search) ═══ */}
      {screen === 'search' && char && charData && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(
            `SillySearch · ${char.name}`,
            'home',
            <button
              type="button"
              onClick={() =>
                runSimulatedAI('กำลังส่องประวัติการค้นหาลับล่าสุด...', () => {
                  const next = addPhoneSearchEntry(phone, char.id, {
                    query: 'เพลงฟังตอนขับรถกลางคืนกับคนที่แอบชอบ',
                    category: 'ความลับ',
                    snippet: 'เพลย์ลิสต์ Midnight Drive Lo-Fi & City Pop ฟังเพลินไม่อึดอัด...',
                  });
                  onUpdatePhone(next);
                  showToast('ส่องพบประวัติค้นหาใหม่ 1 รายการ');
                })
              }
              className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-sky-300 flex items-center justify-center cursor-pointer"
              title="ส่องประวัติค้นหาใหม่ (AI)"
            >
              <Sparkles className="w-4 h-4" />
            </button>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
            <div className="flex gap-2">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    const hits = searchInWorldLocal(searchQuery, {
                      worldState: worldData,
                      timeline: timelineData,
                      hiddenArchive,
                    });
                    setLocalHits(hits);
                    onUpdatePhone(
                      addPhoneSearchEntry(phone, char.id, {
                        query: searchQuery,
                        category: 'ค้นหาเอง',
                        snippet: hits[0]?.snippet || 'ค้นหาในเครื่อง',
                      })
                    );
                  }
                }}
                placeholder="ค้นหาในฐานข้อมูลโลก (0 API) หรือบันทึกคำค้น..."
                className="flex-1 rounded-xl border border-white/15 bg-white/6 px-3 py-2 text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!searchQuery.trim()) return;
                  const hits = searchInWorldLocal(searchQuery, {
                    worldState: worldData,
                    timeline: timelineData,
                    hiddenArchive,
                  });
                  setLocalHits(hits);
                  onUpdatePhone(
                    addPhoneSearchEntry(phone, char.id, {
                      query: searchQuery,
                      category: 'ค้นหาเอง',
                      snippet: hits[0]?.snippet || 'ค้นหาในเครื่อง',
                    })
                  );
                }}
                className="px-3.5 rounded-xl bg-sky-600 text-white flex items-center justify-center cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>

            {localHits.length > 0 && (
              <div className="rounded-2xl p-3 border border-sky-400/35 bg-sky-500/10 space-y-2">
                <div className="text-[11px] font-extrabold text-sky-300">ผลค้นหาจาก World/Timeline (0 API)</div>
                {localHits.map((h, i) => (
                  <div key={i} className="pt-1.5 border-t border-white/10">
                    <div className="text-xs font-bold text-white">
                      {h.title} <span className="text-[10px] text-slate-400">· {h.source}</span>
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">{h.snippet}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="text-[11.5px] font-bold text-slate-400 pt-0.5">ประวัติการแอบค้นหาของ {char.name}</div>
            {charData.searchHistory.map((s: any) => (
              <div key={s.id} className="rounded-2xl p-3 border border-white/8 bg-white/[0.045] flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-sky-500/18 text-sky-400 flex items-center justify-center shrink-0">
                  <Search className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold text-sky-400">{s.category}</span>
                    <span className="text-[10px] text-slate-500 font-mono-tabular">{s.time}</span>
                  </div>
                  <div className="text-[13px] font-bold text-white mt-0.5">"{s.query}"</div>
                  {s.snippet && <div className="text-[11.5px] text-slate-400 mt-1 leading-relaxed">{s.snippet}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ═══ SCREEN 9: SILLYFEED (Public Violet + Private Venting Crimson) ═══ */}
      {screen === 'feed' && char && charData && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(
            `SillyFeed · ${char.name}`,
            'home',
            <>
              <button
                type="button"
                onClick={() =>
                  runSimulatedAI('กำลังส่องโพสต์ใหม่ใน SillyFeed...', () => {
                    const next = addPhoneFeedPost(phone, char.id, {
                      scope: feedTab,
                      author: char.name,
                      handle: feedTab === 'private' ? 'เฉพาะฉันเท่านั้น' : `@${char.name}`,
                      isCharPost: true,
                      text:
                        feedTab === 'private'
                          ? 'เปิดหน้าแชทค้างไว้ตั้งสิบนาทีแล้วพิมพ์ลบๆ อยู่สามรอบ โคตรไม่เป็นตัวเองเลยจริงๆ'
                          : 'เพลงคืนนี้เพราะเป็นพิเศษแฮะ หรือเพราะฝนกำลังจะตกกันนะ',
                      time: 'เมื่อสักครู่',
                      likes: feedTab === 'private' ? 0 : 14,
                    });
                    onUpdatePhone(next);
                    showToast('อัปเดตโพสต์ใหม่ใน SillyFeed แล้ว');
                  })
                }
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-violet-300 flex items-center justify-center cursor-pointer"
                title="สร้างโพสต์ด้วย AI"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowAddPost((v) => !v)}
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-slate-100 flex items-center justify-center cursor-pointer"
                title="เพิ่มโพสต์"
              >
                <Plus className="w-4 h-4" />
              </button>
            </>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            {/* Segmented 2-Tab Bar */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white/5 border border-white/10">
              <button
                type="button"
                onClick={() => setFeedTab('public')}
                className={`py-2 px-2 rounded-xl text-[11.5px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  feedTab === 'public' ? 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md' : 'text-slate-400'
                }`}
              >
                <Globe className="w-3.5 h-3.5" /> ฟีดสาธารณะ ({charData.feed.publicPosts.length})
              </button>
              <button
                type="button"
                onClick={() => setFeedTab('private')}
                className={`py-2 px-2 rounded-xl text-[11.5px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                  feedTab === 'private' ? 'bg-gradient-to-r from-rose-600 to-pink-700 text-white shadow-md' : 'text-slate-400'
                }`}
              >
                <Lock className="w-3.5 h-3.5" /> ระบายความในใจ ({charData.feed.privatePosts.length})
              </button>
            </div>

            {showAddPost && (
              <div className="rounded-2xl p-3 border border-white/15 bg-white/5 space-y-2">
                <textarea
                  rows={2}
                  value={newPostText}
                  onChange={(e) => setNewPostText(e.target.value)}
                  placeholder={feedTab === 'private' ? 'เขียนโพสต์ระบายลับ (เฉพาะฉันเท่านั้น)...' : 'เขียนโพสต์สาธารณะ...'}
                  className="w-full rounded-xl border border-white/15 bg-black/35 p-2.5 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPostText.trim()) return;
                    onUpdatePhone(
                      addPhoneFeedPost(phone, char.id, {
                        scope: feedTab,
                        author: char.name,
                        handle: feedTab === 'private' ? 'เฉพาะฉันเท่านั้น' : `@${char.name}`,
                        text: newPostText,
                        isCharPost: true,
                      })
                    );
                    setNewPostText('');
                    setShowAddPost(false);
                  }}
                  className="w-full py-2 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer"
                >
                  โพสต์เลย
                </button>
              </div>
            )}

            {(feedTab === 'private' ? charData.feed.privatePosts : charData.feed.publicPosts).map((p: any) => {
              const isPriv = feedTab === 'private';
              const commentsOpen = Boolean(expandedComments[p.id]);
              return (
                <div
                  key={p.id}
                  className={`rounded-2xl p-3.5 space-y-2.5 ${
                    isPriv ? 'sc-ph-feed-private' : p.isCharPost ? 'sc-ph-feed-char' : 'border border-white/10 bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold text-white shrink-0"
                      style={{
                        background: isPriv ? 'linear-gradient(135deg,#e11d48,#881337)' : phoneAvatarGradientFor(p.author),
                      }}
                    >
                      {isPriv ? <Lock className="w-3.5 h-3.5" /> : getInitialChar(p.author)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[13px] font-extrabold text-white flex items-center gap-1.5">
                        <span>{p.author}</span>
                        {isPriv && <span className="text-[10px] font-bold text-rose-300">· เฉพาะฉันเท่านั้น</span>}
                        {!isPriv && p.isCharPost && <span className="text-[10px] font-bold text-violet-300">· กำลังส่อง</span>}
                      </div>
                      <div className="text-[10.5px] text-slate-400">
                        {p.handle} · {p.time}
                      </div>
                    </div>
                  </div>
                  <p className="text-[13px] leading-relaxed text-slate-100 whitespace-pre-wrap">{p.text}</p>
                  {!isPriv && (
                    <>
                      <div className="flex items-center gap-4 pt-2 border-t border-white/8 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => onUpdatePhone(togglePhoneFeedLike(phone, char.id, p.id, 'public'))}
                          className={`inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-125 ${
                            p.liked ? 'text-rose-400' : 'text-slate-400 hover:text-rose-300'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${p.liked ? 'fill-rose-400' : ''}`} /> {p.likes}
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdatePhone(togglePhoneFeedRepost(phone, char.id, p.id))}
                          className={`inline-flex items-center gap-1.5 cursor-pointer ${
                            p.reposted ? 'text-emerald-400' : 'text-slate-400 hover:text-emerald-300'
                          }`}
                        >
                          <Repeat2 className="w-3.5 h-3.5" /> {p.reposts}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExpandedComments((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
                          className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> {(p.comments || []).length}
                        </button>
                      </div>
                      {commentsOpen && (p.comments || []).length > 0 && (
                        <div className="rounded-xl p-2.5 bg-black/30 space-y-1.5">
                          {p.comments.map((cm: any, idx: number) => (
                            <div key={idx} className="text-[11.5px] leading-snug">
                              <span className={`font-extrabold ${cm.author === char.name ? 'text-violet-300' : 'text-slate-200'}`}>
                                {cm.author}:{' '}
                              </span>
                              <span className="text-slate-300">{cm.text}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ SCREEN 10: CALENDAR (Past & Future Months + Thai Holidays + Anchor Time) ═══ */}
      {screen === 'calendar' && char && charData && (() => {
        const anchorIso = charData.anchorDate || '2026-11-14';
        const range = getCalendarMonthRange(anchorIso, phone.config.calendarMonthsBefore, phone.config.calendarMonthsAfter);
        const prevM = shiftMonth(calYear, calMonth, -1);
        const nextM = shiftMonth(calYear, calMonth, 1);
        const canPrev = isMonthInRange(prevM.year, prevM.month, range);
        const canNext = isMonthInRange(nextM.year, nextM.month, range);

        const holidays = getThaiHolidaysForMonth(calMonth, calYear);
        const monthPrefix = `${calYear}-${pad2(calMonth)}-`;
        const charMonthEvents = (charData.calendar.events || []).filter((e: any) => String(e.date || '').startsWith(monthPrefix));
        const allMonthEvents = [...charMonthEvents, ...holidays];

        const byDay: Record<string, any[]> = {};
        for (const ev of allMonthEvents) {
          if (!byDay[ev.date]) byDay[ev.date] = [];
          byDay[ev.date].push(ev);
        }

        const firstWeekday = new Date(calYear, calMonth - 1, 1).getDay();
        const daysInMonth = new Date(calYear, calMonth, 0).getDate();
        const selectedEvents = byDay[calSelectedIso] || [];

        return (
          <div className="relative z-10 flex flex-col flex-1 min-h-0">
            {renderTopbar(
              `ปฏิทิน · ${char.name}`,
              'home',
              <>
                <button
                  type="button"
                  onClick={() =>
                    runSimulatedAI('กำลังอัปเดตนัดหมายในปฏิทิน...', () => {
                      const res = addPhoneCalendarEvent(phone, char.id, {
                        date: calSelectedIso,
                        time: '19:00',
                        title: 'แวะร้านเค้กก่อนกลับห้อง',
                        color: 'pink',
                        category: 'ส่วนตัว',
                        note: 'ซื้อเค้กดาร์กช็อกโกแลต 70% เผื่อเธอ',
                      });
                      onUpdatePhone(res.phone);
                      showToast('AI เพิ่มนัดหมายลงวันที่เลือกแล้ว');
                    })
                  }
                  className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-rose-300 flex items-center justify-center cursor-pointer"
                  title="สร้างนัดหมายด้วย AI"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAnchorForm((v) => !v)}
                  className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-amber-300 flex items-center justify-center cursor-pointer"
                  title="ตั้งวัน/เวลาอ้างอิงในเรื่อง"
                >
                  <Clock className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddCalEvent((v) => !v)}
                  className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-slate-100 flex items-center justify-center cursor-pointer"
                  title="เพิ่มนัดหมาย"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
              {showAnchorForm && (
                <div className="rounded-2xl p-3 border border-amber-400/45 bg-amber-500/10 space-y-2">
                  <div className="text-xs font-extrabold text-amber-200">ตั้งวันและเวลาปัจจุบันในเรื่อง (Anchor Clock)</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={anchorDateDraft}
                      onChange={(e) => setAnchorDateDraft(e.target.value)}
                      className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-white outline-none"
                    />
                    <input
                      type="time"
                      value={anchorTimeDraft}
                      onChange={(e) => setAnchorTimeDraft(e.target.value)}
                      className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = setPhoneAnchorDateTime(phone, char.id, { anchorDate: anchorDateDraft, anchorTime: anchorTimeDraft });
                      onUpdatePhone(next);
                      onUpdateStoryClock({
                        ...storyClock,
                        date: formatThaiDateLabel(anchorDateDraft, { includeYear: false }),
                        time: anchorTimeDraft,
                      });
                      const p = parsePhoneDate(anchorDateDraft);
                      setCalYear(p.year);
                      setCalMonth(p.month);
                      setCalSelectedIso(toIsoDate(p));
                      setShowAnchorForm(false);
                      showToast('อัปเดตวันและเวลาอ้างอิงในเรื่องแล้ว');
                    }}
                    className="w-full py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    บันทึกวันเวลาอ้างอิง
                  </button>
                </div>
              )}

              {showAddCalEvent && (
                <div className="rounded-2xl p-3 border border-violet-400/45 bg-violet-500/10 space-y-2">
                  <div className="text-xs font-extrabold text-violet-200">
                    เพิ่มนัดหมายวันที่ {formatThaiDateLabel(calSelectedIso)}
                  </div>
                  <input
                    value={evTitle}
                    onChange={(e) => setEvTitle(e.target.value)}
                    placeholder="ชื่อนัดหมาย"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={evTime}
                      onChange={(e) => setEvTime(e.target.value)}
                      placeholder="เวลา เช่น 18:30"
                      className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                    />
                    <select
                      value={evColor}
                      onChange={(e) => setEvColor(e.target.value)}
                      className="rounded-xl border border-white/15 bg-[#12121e] px-2.5 py-2 text-xs text-white outline-none"
                    >
                      {CALENDAR_COLORS.map((c: any) => (
                        <option key={c.id} value={c.id}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                  <input
                    value={evNote}
                    onChange={(e) => setEvNote(e.target.value)}
                    placeholder="โน้ตส่วนตัวสั้นๆ"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!evTitle.trim()) return;
                      const res = addPhoneCalendarEvent(phone, char.id, {
                        date: calSelectedIso,
                        time: evTime,
                        title: evTitle,
                        color: evColor,
                        note: evNote,
                      });
                      onUpdatePhone(res.phone);
                      setEvTitle('');
                      setEvNote('');
                      setShowAddCalEvent(false);
                      showToast('บันทึกนัดหมายลงปฏิทินแล้ว');
                    }}
                    className="w-full py-2 rounded-xl bg-violet-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    บันทึกนัดหมาย
                  </button>
                </div>
              )}

              {/* Full Monthly Grid Card */}
              <div className="rounded-2xl p-3 border border-white/10 bg-white/[0.045]">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <button
                    type="button"
                    disabled={!canPrev}
                    onClick={() => {
                      setCalYear(prevM.year);
                      setCalMonth(prevM.month);
                      setCalSelectedIso(`${prevM.year}-${pad2(prevM.month)}-01`);
                    }}
                    className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer"
                    title="ดูเดือนก่อนหน้า"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="text-center">
                    <div className="text-[14px] font-extrabold text-white">
                      {THAI_MONTH_NAMES[calMonth - 1]} {calYear + 543}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      ย้อนดูได้ {phone.config.calendarMonthsBefore} เดือน · ล่วงหน้า {phone.config.calendarMonthsAfter} เดือน
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canNext}
                    onClick={() => {
                      setCalYear(nextM.year);
                      setCalMonth(nextM.month);
                      setCalSelectedIso(`${nextM.year}-${pad2(nextM.month)}-01`);
                    }}
                    className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 flex items-center justify-center text-white disabled:opacity-30 cursor-pointer"
                    title="ดูเดือนถัดไป"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 mb-1">
                  {THAI_WEEKDAY_SHORT.map((w: string, i: number) => (
                    <div
                      key={w}
                      className={`text-center text-[10.5px] font-bold py-0.5 ${
                        i === 0 ? 'text-rose-300' : i === 6 ? 'text-sky-300' : 'text-slate-400'
                      }`}
                    >
                      {w}
                    </div>
                  ))}
                </div>

                {/* Day Cells */}
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: firstWeekday }).map((_, i) => (
                    <div key={`empty_${i}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const day = idx + 1;
                    const iso = `${calYear}-${pad2(calMonth)}-${pad2(day)}`;
                    const wd = (firstWeekday + day - 1) % 7;
                    const evs = byDay[iso] || [];
                    const isToday = iso === anchorIso;
                    const isSel = iso === calSelectedIso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setCalSelectedIso(iso)}
                        className={`min-h-[44px] rounded-xl border flex flex-col items-center justify-center gap-0.5 font-mono-tabular transition-all cursor-pointer ${
                          isSel
                            ? 'border-violet-400 bg-gradient-to-br from-violet-500/40 to-indigo-500/30 text-white shadow-[0_0_14px_rgba(139,92,246,0.45)] font-extrabold'
                            : isToday
                              ? 'border-amber-400/80 bg-amber-500/18 text-amber-100 font-extrabold'
                              : `border-white/6 bg-white/[0.03] hover:bg-white/[0.08] ${
                                  wd === 0 ? 'text-rose-300' : wd === 6 ? 'text-sky-300' : 'text-slate-200'
                                }`
                        }`}
                      >
                        <span className="text-[12px]">{day}</span>
                        <span className="flex items-center justify-center gap-0.5 min-h-[6px]">
                          {evs.slice(0, 3).map((e: any, di: number) => (
                            <span
                              key={di}
                              className="w-[5px] h-[5px] rounded-full"
                              style={{ background: CAL_HEX_MAP[e.color] || '#a78bfa' }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Day Inspector */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-200">
                  รายการวันที่ {formatThaiDateLabel(calSelectedIso)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const p = parsePhoneDate(anchorIso);
                    setCalYear(p.year);
                    setCalMonth(p.month);
                    setCalSelectedIso(toIsoDate(p));
                  }}
                  className="text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  กลับวันนี้ในเรื่อง
                </button>
              </div>

              {selectedEvents.length > 0 ? (
                <div className="space-y-2">
                  {selectedEvents.map((e: any) => {
                    const hex = CAL_HEX_MAP[e.color] || '#a78bfa';
                    return (
                      <div
                        key={e.id}
                        className="rounded-2xl p-3 space-y-1.5 border"
                        style={{
                          borderColor: `${hex}55`,
                          background: `linear-gradient(145deg, ${hex}1f, rgba(15,15,24,0.78))`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: hex }} />
                            <span className="text-[13px] font-extrabold text-white truncate">{e.title}</span>
                          </div>
                          {e.isHoliday ? (
                            <span className="text-[10px] font-bold text-rose-300 shrink-0">วันหยุดไทย</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onUpdatePhone(deletePhoneCalendarEvent(phone, char.id, e.id))}
                              className="w-6 h-6 rounded-lg bg-white/8 text-rose-300 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-300">
                          {e.time || 'ตลอดวัน'} · {e.category || 'นัดหมาย'}
                        </div>
                        {e.note && (
                          <div className="text-[11.5px] text-amber-100 bg-black/25 px-2.5 py-1.5 rounded-xl leading-relaxed">
                            📝 {e.note}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl p-4 border border-white/8 bg-white/[0.03] text-center text-xs text-slate-400">
                  ไม่มีนัดหมายในวันที่ {formatThaiDateLabel(calSelectedIso)} · ลองเลื่อนดูเดือน ต.ค. หรือ ธ.ค. ได้เลย!
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ═══ SCREEN 11: NOTES (บันทึก — Warm Amber Expandable Personal Diary) ═══ */}
      {screen === 'notes' && char && charData && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar(
            `บันทึก · ${char.name}`,
            'home',
            <>
              <button
                type="button"
                onClick={() =>
                  runSimulatedAI('กำลังแอบเปิดอ่านบันทึกส่วนตัวล่าสุด...', () => {
                    const res = addPhoneNote(phone, char.id, {
                      title: 'โน้ตด่วนหลังเจอกันเมื่อเย็น',
                      category: 'ความในใจ',
                      body: 'ตอนเธอยิ้มให้แล้วถามว่าโกรธอะไรอยู่ ใจแทบละลายตรงนั้นเลย แต่ปากดันตอบไปว่าเปล่า... คราวหน้าต้องพูดดีๆ กว่านี้แล้ว',
                    });
                    onUpdatePhone(res.phone);
                    showToast('ส่องพบบันทึกส่วนตัวใหม่ 1 รายการ');
                  })
                }
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-amber-300 flex items-center justify-center cursor-pointer"
                title="ส่องบันทึกด้วย AI"
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowAddNote((v) => !v)}
                className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-slate-100 flex items-center justify-center cursor-pointer"
                title="เพิ่มบันทึก"
              >
                <Plus className="w-4 h-4" />
              </button>
            </>
          )}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">
            {showAddNote && (
              <div className="rounded-2xl p-3 border border-amber-400/45 bg-amber-500/10 space-y-2">
                <input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="หัวข้อบันทึก"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                />
                <select
                  value={noteCat}
                  onChange={(e) => setNoteCat(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#12121e] px-3 py-2 text-xs text-white outline-none"
                >
                  {NOTE_CATEGORIES.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <textarea
                  rows={3}
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder="สิ่งที่ตัวละครแอบจดไว้ (หมวด 'นัดหมาย' จะซิงค์เข้าปฏิทินอัตโนมัติ)"
                  className="w-full rounded-xl border border-white/15 bg-black/40 p-2.5 text-xs text-white outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!noteTitle.trim()) return;
                    const res = addPhoneNote(phone, char.id, { title: noteTitle, category: noteCat, body: noteBody });
                    onUpdatePhone(res.phone);
                    setNoteTitle('');
                    setNoteBody('');
                    setShowAddNote(false);
                    showToast(noteCat.includes('นัดหมาย') ? 'บันทึกโน้ต + ซิงค์เข้าปฏิทินแล้ว' : 'เพิ่มบันทึกส่วนตัวแล้ว');
                  }}
                  className="w-full py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  บันทึกโน้ต
                </button>
              </div>
            )}

            {charData.notes.map((n: any) => {
              const isOpen = Boolean(expandedNotes[n.id]);
              return (
                <div
                  key={n.id}
                  onClick={() => setExpandedNotes((prev) => ({ ...prev, [n.id]: !prev[n.id] }))}
                  className="rounded-2xl p-3.5 sc-ph-note-amber space-y-2 cursor-pointer transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-amber-500/25 text-amber-300 flex items-center justify-center shrink-0">
                        {renderNoteCatIcon(n.category)}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-extrabold text-amber-50 truncate">{n.title}</div>
                        <div className="text-[10.5px] text-amber-300/85">
                          {n.category} · {n.updatedTime}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdatePhone(deletePhoneNote(phone, char.id, n.id));
                      }}
                      className="w-7 h-7 rounded-lg bg-black/25 text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className={`text-[12px] leading-relaxed text-amber-100/95 whitespace-pre-wrap ${isOpen ? '' : 'line-clamp-2'}`}>
                    {n.body}
                  </p>
                  <div className="text-[10px] font-bold text-amber-300/75 text-right">
                    {isOpen ? 'แตะเพื่อย่อ' : 'แตะเพื่ออ่านทั้งหมด'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ SCREEN 12: SILLYSHOPPING EXPRESS (Wishlist / 4-Stage Shipping / Completed) ═══ */}
      {screen === 'shopping' && char && charData && (() => {
        const sh = charData.shopping;
        const cur = charData.bank.currency || '฿';
        const wishTotal = sh.wishlist.reduce((s: number, i: any) => s + (Number(i.price) || 0), 0);
        const doneTotal = sh.completed.reduce((s: number, i: any) => s + (Number(i.price) || 0), 0);

        return (
          <div className="relative z-10 flex flex-col flex-1 min-h-0">
            {renderTopbar(
              `SillyShopping · ${char.name}`,
              'home',
              <>
                <button
                  type="button"
                  onClick={() =>
                    runSimulatedAI('กำลังอัปเดตตะกร้าและสถานะพัสดุ...', () => {
                      const next = addWishlistItem(phone, char.id, {
                        name: 'เทียนหอมกลิ่นหลังฝนตก (Soy Wax)',
                        price: 490,
                        shop: 'Aroma Lab TH',
                        rating: '4.9',
                        note: 'กลิ่นคล้ายเย็นวันนั้นมาก',
                      });
                      onUpdatePhone(next);
                      setShopTab('wishlist');
                      showToast('AI ส่องพบสินค้าที่กดถูกใจเพิ่ม 1 ชิ้น');
                    })
                  }
                  className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-orange-300 flex items-center justify-center cursor-pointer"
                  title="อัปเดตช้อปปิ้งด้วย AI"
                >
                  <Sparkles className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddWish((v) => !v)}
                  className="w-8 h-8 rounded-xl border border-white/12 bg-white/6 text-slate-100 flex items-center justify-center cursor-pointer"
                  title="เพิ่มสินค้าถูกใจ"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
              {/* 3-Tab Segmented Bar */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white/5 border border-white/10">
                <button
                  type="button"
                  onClick={() => setShopTab('wishlist')}
                  className={`py-2 px-1 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                    shopTab === 'wishlist' ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow' : 'text-slate-400'
                  }`}
                >
                  ❤️ ถูกใจ ({sh.wishlist.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShopTab('shipping')}
                  className={`py-2 px-1 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                    shopTab === 'shipping' ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow' : 'text-slate-400'
                  }`}
                >
                  📦 รอส่ง ({sh.shipping.length})
                </button>
                <button
                  type="button"
                  onClick={() => setShopTab('completed')}
                  className={`py-2 px-1 rounded-xl text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer ${
                    shopTab === 'completed' ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow' : 'text-slate-400'
                  }`}
                >
                  ✅ สำเร็จ ({sh.completed.length})
                </button>
              </div>

              {showAddWish && (
                <div className="rounded-2xl p-3 border border-orange-400/40 bg-orange-500/10 space-y-2">
                  <input
                    value={wishName}
                    onChange={(e) => setWishName(e.target.value)}
                    placeholder="ชื่อสินค้าที่กดถูกใจ"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={wishPrice}
                      onChange={(e) => setWishPrice(e.target.value)}
                      placeholder="ราคา"
                      className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                    />
                    <input
                      value={wishShop}
                      onChange={(e) => setWishShop(e.target.value)}
                      placeholder="ชื่อร้าน"
                      className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <input
                    value={wishNote}
                    onChange={(e) => setWishNote(e.target.value)}
                    placeholder="เหตุผลที่แอบกดถูกใจ"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!wishName.trim()) return;
                      onUpdatePhone(
                        addWishlistItem(phone, char.id, {
                          name: wishName,
                          price: Number(wishPrice) || 0,
                          shop: wishShop || 'SillyMall',
                          note: wishNote,
                        })
                      );
                      setWishName('');
                      setWishPrice('');
                      setWishShop('');
                      setWishNote('');
                      setShowAddWish(false);
                      setShopTab('wishlist');
                    }}
                    className="w-full py-2 rounded-xl bg-orange-500 text-white text-xs font-extrabold cursor-pointer"
                  >
                    เพิ่มลงถูกใจไว้
                  </button>
                </div>
              )}

              {/* Tab 1: Wishlist */}
              {shopTab === 'wishlist' && (
                <>
                  <div className="rounded-2xl px-3.5 py-2.5 border border-orange-400/35 bg-gradient-to-r from-orange-500/22 to-amber-500/10 flex items-center justify-between">
                    <span className="text-xs font-bold text-orange-100">มูลค่ารวมที่กดถูกใจ ({sh.wishlist.length} ชิ้น)</span>
                    <span className="text-sm font-extrabold text-orange-300 font-mono-tabular">{formatMoney(wishTotal, cur)}</span>
                  </div>
                  {sh.wishlist.map((w: any) => (
                    <div key={w.id} className="rounded-2xl p-3.5 border border-white/10 bg-white/[0.045] flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-extrabold text-white">{w.name}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {w.shop} · ★ {w.rating || '4.9'}
                        </div>
                        {w.note && <div className="text-[11.5px] text-orange-200/90 mt-1.5 italic">"{w.note}"</div>}
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[14px] font-extrabold text-orange-400 font-mono-tabular">
                          {formatMoney(w.price, cur)}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = orderWishlistToShipping(phone, char.id, w.id);
                            onUpdatePhone(res.phone);
                            setShopTab('shipping');
                            showToast(`สั่งซื้อแล้ว! เลขพัสดุ ${res.ordered?.trackingNo || generateTrackingCode()} · ตัดเงินใน SillyBank แล้ว`);
                          }}
                          className="mt-2 px-3 py-1.5 rounded-xl bg-orange-500/25 border border-orange-400/45 text-orange-100 text-[11px] font-extrabold cursor-pointer hover:bg-orange-500/35"
                        >
                          สั่งซื้อเลย
                        </button>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {/* Tab 2: Shipping (4-Stage Glowing Progress Bar + Pulsing Truck) */}
              {shopTab === 'shipping' && (
                <div className="space-y-2.5">
                  {sh.shipping.length > 0 ? (
                    sh.shipping.map((s: any) => {
                      const stIdx = getShipStageIndex(s.stage);
                      const stageMeta = SHOP_STAGES[stIdx] || SHOP_STAGES[0];
                      return (
                        <div
                          key={s.id}
                          className="rounded-2xl p-3.5 border border-orange-400/35 bg-gradient-to-br from-orange-500/14 to-[#0f0f18] space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-extrabold text-white">{s.name}</div>
                              <div className="text-[11px] text-slate-300 mt-0.5">
                                {s.shop} · <span className="font-mono-tabular text-orange-300">{s.trackingNo}</span>
                              </div>
                            </div>
                            <div className="text-[13.5px] font-extrabold text-orange-400 font-mono-tabular shrink-0">
                              {formatMoney(s.price, cur)}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11.5px] font-extrabold text-orange-200">
                            <span className="inline-flex items-center gap-1.5">
                              <Truck className="w-4 h-4 text-orange-400 sc-ph-truck-bounce" />
                              {stageMeta.label}
                            </span>
                            <span className="font-mono-tabular">{stageMeta.pct}%</span>
                          </div>

                          <div className="h-[7px] rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full rounded-full sc-ph-shop-glow transition-all duration-300" style={{ width: `${stageMeta.pct}%` }} />
                          </div>

                          <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
                            {SHOP_STAGES.map((st: any, idx: number) => (
                              <span key={st.key} className={idx <= stIdx ? 'text-orange-400 font-extrabold' : 'text-slate-500 font-semibold'}>
                                {st.short}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                            <span className="text-[11px] text-slate-400 truncate">
                              {s.detail} · คาดว่าถึง: {s.eta}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const res = advanceShippingItem(phone, char.id, s.id);
                                onUpdatePhone(res.phone);
                                if (res.completed) {
                                  setShopTab('completed');
                                  showToast('จัดส่งสำเร็จแล้ว! ย้ายไปยังแท็บสำเร็จแล้ว');
                                } else {
                                  showToast(`อัปเดตสถานะเป็น: ${res.item?.stage}`);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/15 text-slate-100 text-[11px] font-bold shrink-0 cursor-pointer hover:bg-white/15"
                            >
                              {stIdx >= 3 ? 'รับพัสดุแล้ว' : 'อัปเดตขั้นถัดไป'}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="rounded-2xl p-6 border border-white/8 bg-white/[0.03] text-center text-xs text-slate-400">
                      ไม่มีพัสดุรอจัดส่ง · ลองกด "สั่งซื้อเลย" จากแท็บ ❤️ ถูกใจ ดูสิ!
                    </div>
                  )}
                </div>
              )}

              {/* Tab 3: Completed */}
              {shopTab === 'completed' && (
                <>
                  <div className="rounded-2xl px-3.5 py-2.5 border border-emerald-400/30 bg-emerald-500/12 flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-100">ยอดช้อปสำเร็จสะสม ({sh.completed.length} ชิ้น)</span>
                    <span className="text-sm font-extrabold text-emerald-300 font-mono-tabular">{formatMoney(doneTotal, cur)}</span>
                  </div>
                  {sh.completed.map((d: any) => (
                    <div key={d.id} className="rounded-2xl p-3.5 border border-white/10 bg-white/[0.045] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13px] font-extrabold text-white flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate">{d.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {d.shop} · ส่งสำเร็จ {d.deliveredAt}
                        </div>
                        {d.review && <div className="text-[11px] text-slate-300 mt-1">"{d.review}"</div>}
                      </div>
                      <div className="text-[13px] font-extrabold text-emerald-400 font-mono-tabular shrink-0">
                        {formatMoney(d.price, cur)}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* ═══ SCREEN 13: SETTINGS ═══ */}
      {screen === 'settings' && (
        <div className="relative z-10 flex flex-col flex-1 min-h-0">
          {renderTopbar('ตั้งค่า SillyPhone OS', char ? 'home' : 'picker')}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            <div className="rounded-2xl p-3.5 border border-white/10 bg-white/[0.045] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-extrabold text-white">เปิดใช้งานโมดูล Phone</div>
                  <div className="text-[11px] text-slate-400">เปิดระบบแอบส่องมือถือตัวละครและซิงค์กับ SillyCore</div>
                </div>
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => onToggle(e.target.checked)}
                  className="w-4 h-4 accent-violet-500 cursor-pointer"
                />
              </div>
              <select
                value={mode}
                onChange={(e) => onChangeMode(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-[#12121e] px-3 py-2 text-xs text-white outline-none"
              >
                {['manual', 'separate', 'piggyback'].map((m) => (
                  <option key={m} value={m}>
                    {(EXECUTION_MODES as any)[m]?.label || m}
                  </option>
                ))}
              </select>
            </div>

            {/* Affects Roleplay Injection Toggle + Token Budget + Live Preview */}
            <div className="rounded-2xl p-3.5 border border-white/10 bg-white/[0.045] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] font-extrabold text-white">เนื้อหาในมือถือมีผลต่อการโรลเพลย์</div>
                  <div className="text-[11px] text-slate-400">
                    ฉีดสรุปร่างแชทค้าง / ค้นหาลับ / พัสดุ / นัดหมายเข้า Prompt ({directive.tokens}/{phone.config.tokenBudget || 320}t)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={phone.affectsRoleplay}
                  onChange={(e) => onUpdatePhone({ ...phone, affectsRoleplay: e.target.checked })}
                  className="w-4 h-4 accent-violet-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10.5px] text-slate-400 mb-1">
                  <span>เพดาน Token ที่ฉีดเข้าโรลเพลย์</span>
                  <span className="font-mono-tabular text-violet-300 font-bold">{phone.config.tokenBudget || 320}t</span>
                </div>
                <input
                  type="range"
                  min={150}
                  max={4000}
                  step={50}
                  value={phone.config.tokenBudget || 320}
                  onChange={(e) =>
                    onUpdatePhone({
                      ...phone,
                      config: { ...phone.config, tokenBudget: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-violet-500"
                />
              </div>
              {directive.text && (
                <pre className="p-2.5 rounded-xl bg-black/40 border border-white/8 text-[10.5px] text-slate-300 whitespace-pre-wrap leading-relaxed font-mono-tabular">
                  {directive.text}
                </pre>
              )}
            </div>

            {/* Canon Character Guard & AI Token Ceilings */}
            <div className="rounded-2xl p-3.5 border border-violet-400/25 bg-violet-500/[0.07] space-y-2.5">
              <div>
                <div className="text-[13px] font-extrabold text-white">Canon Guard &amp; คุมเพดาน Tokens</div>
                <div className="text-[11px] text-slate-300/80">
                  ส่ง Description ตัวละครเต็ม + Lorebook + Cast ให้ AI ใช้ตัวละครตรงต้นฉบับ (ห้ามมโนตัวละครแปลกปลอม)
                </div>
              </div>
              <label className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer">
                <span>อ่าน Description + Personality + Scenario เต็ม</span>
                <input
                  type="checkbox"
                  checked={phone.config.useDesc !== false}
                  onChange={(e) =>
                    onUpdatePhone({
                      ...phone,
                      config: { ...phone.config, useDesc: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-violet-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer">
                <span>เชื่อมต่อ Active ST Lorebook (World Info)</span>
                <input
                  type="checkbox"
                  checked={phone.config.useLorebook !== false}
                  onChange={(e) =>
                    onUpdatePhone({
                      ...phone,
                      config: { ...phone.config, useLorebook: e.target.checked },
                    })
                  }
                  className="w-4 h-4 accent-violet-500 cursor-pointer"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] text-slate-400 mb-1">AI Output Cap (1024–32768)</label>
                  <input
                    type="number"
                    min={1024}
                    max={32768}
                    step={512}
                    value={phone.config.aiMaxTokens || 4096}
                    onChange={(e) =>
                      onUpdatePhone({
                        ...phone,
                        config: {
                          ...phone.config,
                          aiMaxTokens: Math.max(1024, Math.min(32768, Number(e.target.value) || 4096)),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#12121e] px-2.5 py-1.5 text-xs font-mono-tabular text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-slate-400 mb-1">Context Budget (1500–24000)</label>
                  <input
                    type="number"
                    min={1500}
                    max={24000}
                    step={500}
                    value={phone.config.contextTokenBudget || 6000}
                    onChange={(e) =>
                      onUpdatePhone({
                        ...phone,
                        config: {
                          ...phone.config,
                          contextTokenBudget: Math.max(1500, Math.min(24000, Number(e.target.value) || 6000)),
                        },
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#12121e] px-2.5 py-1.5 text-xs font-mono-tabular text-white outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {[2048, 4096, 8192, 16384, 32768].map((cap) => (
                  <button
                    key={cap}
                    type="button"
                    onClick={() =>
                      onUpdatePhone({
                        ...phone,
                        config: { ...phone.config, aiMaxTokens: cap },
                      })
                    }
                    className={`px-2 py-0.5 rounded-lg text-[10.5px] font-mono-tabular font-bold border cursor-pointer ${
                      (phone.config.aiMaxTokens || 4096) === cap
                        ? 'bg-violet-500 text-white border-violet-400'
                        : 'bg-black/30 text-slate-300 border-white/12'
                    }`}
                  >
                    {cap / 1024}K
                  </button>
                ))}
              </div>
            </div>

            {/* Calendar Month Range Config */}
            <div className="rounded-2xl p-3.5 border border-white/10 bg-white/[0.045] space-y-2">
              <div className="text-[12.5px] font-extrabold text-white">ช่วงเดือนที่เลื่อนดูได้ในปฏิทิน</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10.5px] text-slate-400 mb-1">ย้อนหลัง (เดือน)</label>
                  <select
                    value={phone.config.calendarMonthsBefore}
                    onChange={(e) =>
                      onUpdatePhone({
                        ...phone,
                        config: { ...phone.config, calendarMonthsBefore: Number(e.target.value) },
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#12121e] px-2.5 py-2 text-xs text-white outline-none"
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} เดือน</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] text-slate-400 mb-1">ล่วงหน้า (เดือน)</label>
                  <select
                    value={phone.config.calendarMonthsAfter}
                    onChange={(e) =>
                      onUpdatePhone({
                        ...phone,
                        config: { ...phone.config, calendarMonthsAfter: Number(e.target.value) },
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#12121e] px-2.5 py-2 text-xs text-white outline-none"
                  >
                    {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>{n} เดือน</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {char && (
              <div className="rounded-2xl p-3.5 border border-white/10 bg-white/[0.045] space-y-2.5">
                <div className="text-[12.5px] font-extrabold text-white">เงื่อนไขการปลดล็อกของ {char.name}</div>
                <select
                  value={char.unlockMode}
                  onChange={(e) =>
                    onUpdatePhone(updatePhoneCharUnlock(phone, char.id, { unlockMode: e.target.value }))
                  }
                  className="w-full rounded-xl border border-white/15 bg-[#12121e] px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="always">เปิดส่องได้ตลอด (Always)</option>
                  <option value="axis">ล็อกตามค่าความสัมพันธ์ Relations (Axis)</option>
                  <option value="roleplay">ล็อกตามเนื้อเรื่อง (Roleplay)</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    onUpdatePhone(clearAllPhoneDataForChar(phone, char.id));
                    showToast(`ล้างข้อมูลในมือถือของ ${char.name} เรียบร้อยแล้ว`);
                  }}
                  className="w-full py-2 rounded-xl border border-rose-400/35 bg-rose-500/12 text-rose-200 text-xs font-bold cursor-pointer"
                >
                  ล้างข้อมูลในมือถือของ {char.name}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ═══ BOTTOM iOS HOME INDICATOR BACK BAR ═══ */}
      <button
        type="button"
        onClick={handleHomeBar}
        className="relative z-10 w-full py-2.5 bg-gradient-to-b from-transparent to-black/45 flex items-center justify-center cursor-pointer shrink-0"
        title="แตะเพื่อย้อนกลับ / หน้าโฮม"
        aria-label="ปุ่มโฮมมือถือ"
      >
        <span className="w-[120px] h-[4.5px] rounded-full bg-white/35" />
      </button>
    </div>
  );
}
