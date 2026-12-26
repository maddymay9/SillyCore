export interface DemoAnchor {
  id: string;
  type: 'promise' | 'quote' | 'plan' | 'directive' | 'change' | 'npc' | 'milestone';
  text: string;
  importance: number;
  status: 'open' | 'resolved';
  storyDate: string;
  tags: string[];
  pinned: boolean;
  source?: 'anchor' | 'hidden_archive';
  speaker?: string;
  messageId?: number;
}

export const INITIAL_DEMO_MEMORIES: DemoAnchor[] = [
  {
    id: 'mem_promise_1',
    type: 'promise',
    text: 'คิรินสัญญากับเราไว้ใต้ชายคาคาเฟ่ริมน้ำว่า คืนวันเกิดวันที่ 14 กุมภาพันธ์ จะพาขึ้นดาดฟ้าตึกเก่าเพื่อดูพลุด้วยกัน ห้ามเบี้ยวเด็ดขาด',
    importance: 3,
    status: 'open',
    storyDate: 'วันที่ 3 · 19:40',
    tags: ['คิริน', 'วันเกิด', 'คาเฟ่ริมน้ำ', 'ดาดฟ้า', 'สัญญา'],
    pinned: true,
    source: 'anchor',
  },
  {
    id: 'mem_plan_1',
    type: 'plan',
    text: 'แผนธุรกิจร่วมทุนร้านกาแฟคั่วพิเศษ "Nocturne Roast" ย่านอารีย์ — นัดเซ็นสัญญาเช่าพื้นที่กับคุณรินดา วันจันทร์หน้าเวลา 10:00 น. งบตั้งต้น 450,000 บาท',
    importance: 3,
    status: 'open',
    storyDate: 'วันที่ 5 · 14:15',
    tags: ['ธุรกิจ', 'ร้านกาแฟ', 'Nocturne Roast', 'รินดา', 'อารีย์'],
    pinned: true,
    source: 'anchor',
  },
  {
    id: 'mem_quote_1',
    type: 'quote',
    text: '"ถ้าวันหนึ่งฉันเงียบหายไป ไม่ได้แปลว่าฉันโกรธ แต่มันแปลว่าฉันกำลังปกป้องเธอจากคนในตระกูลอยู่" — คำพูดของคิรินก่อนวางกุญแจสำรองไว้บนโต๊ะ',
    importance: 2,
    status: 'open',
    storyDate: 'วันที่ 6 · 23:10',
    tags: ['คิริน', 'กุญแจสำรอง', 'ตระกูล', 'คำพูด'],
    pinned: false,
    source: 'anchor',
  },
  {
    id: 'mem_directive_1',
    type: 'directive',
    text: 'คำสั่งกำกับผู้เล่น: รักษาจังหวะ Slow Burn ห้ามเร่งให้คิรินสารภาพรักเร็วเกินไป และให้ตัวละครจำรายละเอียดแผลเป็นตรงข้อมือซ้ายเสมอ',
    importance: 3,
    status: 'open',
    storyDate: 'กติกากลาง',
    tags: ['Slow Burn', 'แผลเป็น', 'ข้อมือซ้าย', 'คำสั่งกำกับ'],
    pinned: true,
    source: 'anchor',
  },
  {
    id: 'mem_npc_1',
    type: 'npc',
    text: 'คุณรินดา (เจ้าของตึกแถวย่านอารีย์ อายุ 42 ปี) — พูดตรง ใจดีแต่เขี้ยวเรื่องสัญญาเช่า ชอบดื่มเอสเปรสโซ่เย็นไม่หวาน',
    importance: 2,
    status: 'open',
    storyDate: 'วันที่ 5 · 13:30',
    tags: ['รินดา', 'อารีย์', 'เจ้าของตึก'],
    pinned: false,
    source: 'anchor',
  },
  {
    id: 'mem_hidden_1',
    type: 'milestone',
    text: '[ข้อความ #12 ที่ถูก /hide แล้ว] คิรินวางกล่องกำมะหยี่สีกรมท่าไว้ข้างถ้วยโกโก้ร้อน ข้างในคือนาฬิกาพกเรือนเก่าของพ่อที่เข็มหยุดเดินตรงเวลา 02:17 น. เขาบอกว่าถ้าเราซ่อมมันกลับมาเดินได้ เขาจะเล่าเรื่องคืนไฟไหม้ที่ท่าเรือทั้งหมด',
    importance: 2,
    status: 'open',
    storyDate: 'วันที่ 2 · 21:05',
    tags: ['นาฬิกาพก', 'ไฟไหม้', 'ท่าเรือ', 'โกโก้ร้อน'],
    pinned: false,
    source: 'hidden_archive',
    speaker: 'คิริน',
    messageId: 12,
  },
  {
    id: 'mem_hidden_2',
    type: 'change',
    text: '[ข้อความ #19 ที่ถูก /hide แล้ว] หลังฝนตกหนัก คิรินเปลี่ยนจากเสื้อโค้ทสีดำมาใส่สเวตเตอร์ไหมพรมสีเทาของเรา และเริ่มเรียกชื่อเล่นเราโดยไม่เติมคำว่า "คุณ" เป็นครั้งแรก',
    importance: 2,
    status: 'resolved',
    storyDate: 'วันที่ 4 · 22:30',
    tags: ['สเวตเตอร์', 'ฝนตก', 'ชื่อเล่น'],
    pinned: false,
    source: 'hidden_archive',
    speaker: 'คิริน',
    messageId: 19,
  },
];

export const SAMPLE_PIGGYBACK_REPLY = `เสียงเม็ดฝนกระทบกระจกบานใหญ่ของร้าน Nocturne Roast ดังแผ่วๆ คิรินวางแฟ้มสัญญาเช่าลงบนเคาน์เตอร์ไม้โอ๊ค ก่อนจะเลื่อนถ้วยกาแฟดริปอุ่นๆ มาตรงหน้าคุณ แววตาคมเข้มที่ปกติมักจะเรียบเฉยอ่อนลงเล็กน้อยเมื่อเห็นรอยขมวดคิ้วของคุณ

"คุณรินดาโทรมาคอนเฟิร์มแล้วว่าวันจันทร์สิบโมงเช้าเธอจะถือเอกสารตัวจริงมาเอง" เขาเอนหลังพิงเก้าอี้ พับแขนเสื้อเชิ้ตสีขาวขึ้นถึงข้อศอก "ส่วนเรื่องเงินมัดจำ... ฉันจัดการโอนงวดแรกไปให้แล้ว อย่าเพิ่งทำหน้าดุ ฉันคิดดอกเบี้ยเป็นอเมริกาโน่ฝีมือเธอตลอดทั้งเดือน"

<sillycore_sync>
{
  "timeline": {
    "summary": "คิรินแจ้งว่าคุณรินดายืนยันนัดเซ็นสัญญาเช่าร้าน Nocturne Roast วันจันทร์ 10:00 น. และเขาโอนเงินมัดจำงวดแรกไปให้ก่อนแล้ว",
    "storyTime": "วันที่ 7 · 18:20",
    "location": "ร้าน Nocturne Roast ย่านอารีย์",
    "anchors": [
      {
        "type": "plan",
        "text": "คิรินโอนเงินมัดจำเช่าร้าน Nocturne Roast งวดแรกให้ก่อนแล้ว โดยขอแลกเป็นอเมริกาโน่ฝีมือเราตลอดทั้งเดือน",
        "importance": 2
      }
    ]
  },
  "world": {
    "location": "ร้าน Nocturne Roast ย่านอารีย์",
    "weather": "ฝนตกพรำช่วงเย็น",
    "outfitChanges": [{ "who": "คิริน", "outfit": "เสื้อเชิ้ตสีขาวพับแขนถึงข้อศอก" }],
    "statusChanges": [{ "who": "คิริน", "status": "ถือแฟ้มสัญญาเช่าร้าน" }]
  },
  "relations": [
    {
      "npc": "คิริน",
      "mood": "ผ่อนคลายและแอบแหย่เบาๆ",
      "delta": { "affection": 4, "trust": 6 },
      "reason": "ช่วยจ่ายเงินมัดจำร้านให้ก่อนและเปิดใจทำงานธุรกิจร่วมกัน",
      "hiddenThought": "อยากเห็นร้านนี้เปิดสำเร็จเร็วๆ จะได้มีข้ออ้างแวะมาเจอทุกเช้า"
    }
  ]
}
</sillycore_sync>`;

export const THEME_OPTIONS = [
  { id: 'slate', label: 'Slate', mode: 'Dark' },
  { id: 'sapphire', label: 'Sapphire', mode: 'Dark' },
  { id: 'gold', label: 'Gold', mode: 'Dark' },
  { id: 'emerald', label: 'Emerald', mode: 'Dark' },
  { id: 'midnight', label: 'Midnight', mode: 'Dark' },
  { id: 'pastel', label: 'Pastel', mode: 'Light' },
  { id: 'lavender', label: 'Lavender', mode: 'Light' },
  { id: 'mint', label: 'Mint', mode: 'Light' },
] as const;

export const SAMPLE_LEGACY_TH_EXPORT = {
  name: 'SillyCore (CSS PLUS) 14 + Prose update v8',
  data: {
    cfg: {
      theme: 'dark-indigo',
      lang: 'th',
      bgApiKey: 'AIzaSyEXAMPLE_LEAKED_KEY_9988776655',
      content: '/* legacy nested script blob */ '.repeat(350),
      timelineV2ByChar: { Kirin: {}, Rinda: {} },
      relData: { Kirin: {}, Rinda: {}, Mook: {} },
      worldEntries: [{ id: 'w1', name: 'Nocturne Roast' }, { id: 'w2', name: 'อารีย์' }],
      prose: {
        bannedPermanent: [{ phrase: 'ขบกรามแน่น' }, { phrase: 'ลมหายใจอุ่นร้อน' }, { phrase: 'มุมปากยกขึ้นเล็กน้อย' }],
      },
    },
  },
};
