/**
 * SillyCore — Character-Spy Smartphone OS UI Renderer (Native ST Extension — v0.5.2)
 *
 * Full-bleed edge-to-edge dark-luxe Character-Spy OS inside SillyCore Panel.
 * Zero Demo Data Policy: Renders strictly from chatState.phone (empty states prompt user to Sync Cast / Scan AI / Add Character).
 */

import { storage } from '../core/storage.js';
import { EXECUTION_MODES } from '../core/modulesRegistry.js';
import { eventBus } from '../core/eventBus.js';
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
  syncPhoneInjection,
  scanPhoneMainCharactersAI,
  discoverPhoneRoomsAI,
  generatePhoneChatAI,
  generatePhoneSearchAI,
  generatePhoneFeedAI,
  generatePhoneShoppingAI,
  generatePhoneNotesAI,
  generatePhoneBankAI,
  generatePhoneCalendarAI,
  refreshPhoneBatchAI,
} from '../modules/phone.js';

function esc(v = '') {
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const CAL_HEX_MAP = Object.fromEntries(CALENDAR_COLORS.map((c) => [c.id, c.hex]));

export function createPhoneUIState() {
  const now = new Date();
  return {
    screen: 'auto', // 'auto' | 'worldtype' | 'picker' | 'home' | 'refreshconfig' | 'chatlist' | 'addroom' | 'conversation' | 'bank' | 'search' | 'feed' | 'calendar' | 'notes' | 'shopping' | 'settings'
    activeRoomId: null,
    draftRevealedRooms: {},
    feedTab: 'public', // 'public' | 'private'
    expandedComments: {},
    shopTab: 'shipping', // 'wishlist' | 'shipping' | 'completed'
    expandedNotes: {},
    hideBalance: false,
    calViewYear: now.getFullYear(),
    calViewMonth: now.getMonth() + 1,
    calSelectedIso: toIsoDate({ year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() }),
    calShowAnchorForm: false,
    calShowAddForm: false,
    searchLocalQuery: '',
    searchLocalHits: [],
    showAddCharForm: false,
    showAddNoteForm: false,
    showAddWishForm: false,
    showAddTxForm: false,
    showAddPostForm: false,
    refreshApps: ['search', 'feed', 'shopping', 'notes', 'bank', 'calendar'],
    refreshDepth: 25,
    busy: false,
    statusText: '',
  };
}

function resolveScreen(phState, phone) {
  if (phState.screen !== 'auto') return phState.screen;
  if (!phone.worldMode && phone.characters.length === 0) return 'worldtype';
  if (phone.characters.length === 0) return 'picker';
  const { char } = getActivePhoneChar(phone);
  return char ? 'home' : 'picker';
}

function renderStatusBar(timeLabel, targetLabel, screen) {
  return `
    <div class="sc-ph-statusbar">
      <div style="display:flex;align-items:center;gap:6px;">
        <button type="button" class="sc-ph-exit-pill" data-sc-action="nav" data-pane="home" title="กลับหน้าหลัก SillyCore">
          <i class="fa-solid fa-chevron-left"></i><span>SC</span>
        </button>
      </div>
      <button type="button" class="sc-ph-island" data-sc-action="ph-go" data-screen="${screen === 'picker' ? 'settings' : 'picker'}" title="สลับเครื่องตัวละคร">
        <span class="sc-ph-spy-dot"></span>
        <span>${esc(targetLabel || 'เลือกมือถือ')}</span>
      </button>
      <div style="display:flex;align-items:center;justify-content:flex-end;gap:6px;font-size:11px;opacity:.88;">
        <span>${esc(timeLabel || '20:30')}</span>
        <i class="fa-solid fa-wifi"></i>
        <i class="fa-solid fa-battery-three-quarters"></i>
      </div>
    </div>
  `;
}

function renderAppTopbar(title, backScreen, rightHtml = '') {
  return `
    <div class="sc-ph-app-topbar">
      <div style="display:flex;align-items:center;gap:9px;min-width:0;">
        <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-go" data-screen="${esc(backScreen)}" aria-label="ย้อนกลับ">
          <i class="fa-solid fa-chevron-left"></i>
        </button>
        <div style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(title)}</div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">${rightHtml}</div>
    </div>
  `;
}

function renderBusyBanner(phState) {
  if (!phState.busy && !phState.statusText) return '';
  return `
    <div style="margin:0 14px 4px;padding:8px 11px;border-radius:12px;font-size:11.5px;display:flex;align-items:center;gap:8px;background:rgba(139,92,246,0.18);border:1px solid rgba(167,139,250,0.38);color:#ede9fe;">
      ${phState.busy ? '<i class="fa-solid fa-spinner fa-spin"></i>' : '<i class="fa-solid fa-circle-info"></i>'}
      <span>${esc(phState.statusText || 'กำลังประมวลผล...')}</span>
    </div>
  `;
}

export async function renderPhonePane(settings, chatId, phState) {
  const chatState = await storage.loadChatState(chatId);
  const phone = ensurePhoneShape(chatState.phone);
  const relationsNpcs = Array.isArray(chatState.relations?.npcs) ? chatState.relations.npcs : [];
  const { char, charData } = getActivePhoneChar(phone);
  const screen = resolveScreen(phState, phone);
  const clockTime = charData?.guessedTime || chatState.storyClock?.time || '20:30';
  const targetLabel = char ? `ส่อง · ${char.name}` : 'SillyPhone';

  let bodyHtml = '';

  // ── Screen: World Mode Selector ───────────────────────────────────────────
  if (screen === 'worldtype') {
    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar('เริ่มต้น SillyPhone OS', 'picker')}
        <div class="sc-ph-app-scroll">
          <div class="sc-ph-card" style="text-align:center;padding:18px 14px;background:linear-gradient(155deg,rgba(139,92,246,0.18),rgba(15,23,42,0.5));border-color:rgba(167,139,250,0.34);">
            <div style="font-size:26px;color:#c4b5fd;"><i class="fa-solid fa-mobile-screen-button"></i></div>
            <div style="font-size:15px;font-weight:800;">เลือกโหมดโลกสำหรับแอบส่องมือถือตัวละคร</div>
            <div style="font-size:12px;color:#cbd5e1;line-height:1.5;">
              มือถือนี้คือ <b>เครื่องของตัวละคร</b> ที่คุณแอบส่องอยู่เงียบๆ เลือกรูปแบบการค้นหารายชื่อตัวละครในเรื่องนี้
            </div>
          </div>

          <button type="button" class="sc-ph-picker-card" data-sc-action="ph-set-worldmode" data-mode="single" style="text-align:left;width:100%;color:#f8fafc;">
            <div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#8b5cf6,#6366f1);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">
              <i class="fa-solid fa-user"></i>
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13.5px;font-weight:800;">1-on-1 ตัวละครเดี่ยว</div>
              <div style="font-size:11.5px;color:#94a3b8;">เหมาะกับแชทตัวละครหลัก 1 คน ดึงชื่อจาก Cast/Card ได้ทันที</div>
            </div>
          </button>

          <button type="button" class="sc-ph-picker-card" data-sc-action="ph-set-worldmode" data-mode="rpg" style="text-align:left;width:100%;color:#f8fafc;">
            <div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#ec4899,#f43f5e);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">
              <i class="fa-solid fa-users"></i>
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13.5px;font-weight:800;">RPG / หลายตัวละคร (AI Scan)</div>
              <div style="font-size:11.5px;color:#94a3b8;">ให้ AI สแกนตัวละครทั้งหมดที่มีมือถือ และสลับเครื่องส่องได้อิสระ</div>
            </div>
          </button>

          <button type="button" class="sc-ph-picker-card" data-sc-action="ph-set-worldmode" data-mode="manual" style="text-align:left;width:100%;color:#f8fafc;">
            <div style="width:44px;height:44px;border-radius:14px;background:linear-gradient(135deg,#14b8a6,#0ea5e9);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;">
              <i class="fa-solid fa-compass"></i>
            </div>
            <div style="flex:1;min-width:0;">
              <div style="font-size:13.5px;font-weight:800;">Open World / เพิ่มเอง</div>
              <div style="font-size:11.5px;color:#94a3b8;">กำหนดชื่อตัวละครและเงื่อนไขการล็อกหน้าจอได้ด้วยตัวเอง</div>
            </div>
          </button>
        </div>
      </div>
    `;
  }

  // ── Screen: Character Phone Picker ────────────────────────────────────────
  else if (screen === 'picker') {
    const cardsHtml = phone.characters.length
      ? phone.characters
          .map((c) => {
            const lock = getPhoneCharUnlockStatus(c, relationsNpcs);
            const cStats = getCharPhoneStats(phone.byChar[c.id]);
            const grad = phoneAvatarGradientFor(c.name);
            return `
              <div class="sc-ph-picker-card ${lock.unlocked ? '' : 'is-locked'}" data-sc-action="ph-select-char" data-char-id="${esc(c.id)}">
                <div style="width:48px;height:48px;border-radius:999px;background:${grad};display:flex;align-items:center;justify-content:center;font-size:19px;font-weight:800;color:#fff;flex-shrink:0;position:relative;">
                  ${esc(getInitialChar(c.name))}
                  ${!lock.unlocked ? '<span style="position:absolute;inset:0;border-radius:999px;background:rgba(0,0,0,0.58);display:flex;align-items:center;justify-content:center;font-size:15px;"><i class="fa-solid fa-lock"></i></span>' : ''}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;align-items:center;gap:6px;">
                    <span style="font-size:14px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.name)}</span>
                    ${c.id === phone.activeCharId ? '<span style="font-size:10px;color:#6ee7b7;font-weight:700;">· กำลังเลือก</span>' : ''}
                  </div>
                  <div style="font-size:11px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${esc(lock.unlocked ? (c.roleNote || `${cStats.roomsCount} ห้องแชท · ${cStats.notesCount} บันทึก · ${cStats.shippingCount} พัสดุ`) : lock.reason)}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:5px;">
                  ${!lock.unlocked ? `<button type="button" class="sc-ph-icon-btn" data-sc-action="ph-toggle-lock" data-char-id="${esc(c.id)}" title="ปลดล็อกเครื่องนี้"><i class="fa-solid fa-key"></i></button>` : ''}
                  <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-remove-char" data-char-id="${esc(c.id)}" title="ลบเครื่องนี้" style="color:#fda4af;"><i class="fa-solid fa-trash-can"></i></button>
                </div>
              </div>
            `;
          })
          .join('')
      : `
        <div class="sc-ph-card" style="text-align:center;padding:24px 16px;">
          <div style="font-size:28px;color:#94a3b8;"><i class="fa-solid fa-user-secret"></i></div>
          <div style="font-size:13.5px;font-weight:700;">ยังไม่มีมือถือของตัวละครในแชทนี้</div>
          <div style="font-size:11.5px;color:#94a3b8;line-height:1.5;">
            กด <b>ซิงค์ Cast (0 API)</b> เพื่อดึงตัวละครจาก Relations/Cast หรือกด <b>สแกน AI</b> / เพิ่มเองได้เลย
          </div>
        </div>
      `;

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar('เลือกมือถือที่จะแอบส่อง', char ? 'home' : 'worldtype', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-go" data-screen="worldtype" title="เปลี่ยนโหมดโลก"><i class="fa-solid fa-earth-asia"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-go" data-screen="settings" title="ตั้งค่า Phone"><i class="fa-solid fa-gear"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;">
            <button type="button" class="sc-btn" data-sc-action="ph-sync-cast" style="font-size:11.5px;padding:9px 6px;justify-content:center;background:rgba(16,185,129,0.16);border-color:rgba(52,211,153,0.38);color:#a7f3d0;">
              <i class="fa-solid fa-users"></i> ซิงค์ Cast
            </button>
            <button type="button" class="sc-btn" data-sc-action="ph-ai-scan-chars" style="font-size:11.5px;padding:9px 6px;justify-content:center;background:rgba(139,92,246,0.18);border-color:rgba(167,139,250,0.4);color:#ddd6fe;">
              <i class="fa-solid fa-wand-magic-sparkles"></i> สแกน AI
            </button>
            <button type="button" class="sc-btn" data-sc-action="ph-toggle-add-char" style="font-size:11.5px;padding:9px 6px;justify-content:center;">
              <i class="fa-solid fa-plus"></i> เพิ่มเอง
            </button>
          </div>

          ${phState.showAddCharForm ? `
            <div class="sc-ph-card" style="border-color:rgba(167,139,250,0.42);">
              <div style="font-size:12px;font-weight:700;">เพิ่มมือถือตัวละครใหม่</div>
              <input id="sc-ph-new-char-name" class="sc-input" placeholder="ชื่อตัวละคร (เจ้าของเครื่อง)" />
              <input id="sc-ph-new-char-role" class="sc-input" placeholder="บทบาทสั้นๆ (ไม่บังคับ)" />
              <select id="sc-ph-new-char-unlock" class="sc-select">
                <option value="always">เปิดส่องได้ตลอด (Always)</option>
                <option value="axis">ล็อกตามค่าความสัมพันธ์ (Relations Axis)</option>
                <option value="roleplay">ล็อกไว้ก่อน — ปลดในเนื้อเรื่อง (Roleplay)</option>
              </select>
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-create-char" style="justify-content:center;">สร้างเครื่องนี้</button>
            </div>
          ` : ''}

          <div style="display:flex;flex-direction:column;gap:8px;">
            ${cardsHtml}
          </div>
        </div>
      </div>
    `;
  }

  // ── Screen: Home (SILLY OS HOME — Character Aura + Clock + Avatar + 8 Icons) ─
  else if (screen === 'home' && char && charData) {
    const stats = getCharPhoneStats(charData);
    const charGrad = phoneAvatarGradientFor(char.name);
    const appTilesHtml = PHONE_HOME_APPS.map((app) => {
      let badgeHtml = '';
      if (app.id === 'chat' && (stats.unreadChats > 0 || stats.draftCount > 0)) {
        badgeHtml = stats.draftCount > 0
          ? `<span class="sc-ph-badge sc-ph-badge-amber" title="มีร่างข้อความค้าง">${stats.draftCount}</span>`
          : `<span class="sc-ph-badge">${stats.unreadChats}</span>`;
      } else if (app.id === 'shopping' && stats.shippingCount > 0) {
        badgeHtml = `<span class="sc-ph-badge">${stats.shippingCount}</span>`;
      } else if (app.id === 'notes' && stats.notesCount > 0) {
        badgeHtml = `<span class="sc-ph-badge sc-ph-badge-amber">${stats.notesCount}</span>`;
      } else if (app.id === 'calendar' && stats.upcomingEventsCount > 0) {
        badgeHtml = `<span class="sc-ph-badge">${stats.upcomingEventsCount}</span>`;
      }
      const targetScreen = app.id === 'chat' ? 'chatlist' : app.id;
      return `
        <button type="button" class="sc-ph-app-btn" data-sc-action="ph-go" data-screen="${esc(targetScreen)}">
          <div class="sc-ph-app-icon" style="background:${app.grad};">
            <i class="${app.icon}"></i>
            ${badgeHtml}
          </div>
          <span style="font-size:11.5px;font-weight:600;">${esc(app.label)}</span>
        </button>
      `;
    }).join('');

    bodyHtml = `
      <div class="sc-ph-aura" style="background:${charGrad};"></div>
      ${renderBusyBanner(phState)}
      <div class="sc-ph-home-body">
        <div class="sc-ph-time-widget">
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-go" data-screen="refreshconfig" title="รีเฟรชข้อมูลในมือถือ (Batch AI)" style="position:absolute;top:11px;right:11px;background:rgba(139,92,246,0.22);border-color:rgba(167,139,250,0.42);color:#ddd6fe;">
            <i class="fa-solid fa-rotate"></i>
          </button>
          <div style="font-size:10px;letter-spacing:.14em;color:#a78bfa;font-weight:700;">SILLY OS HOME</div>
          <div class="sc-ph-clock-big">${esc(charData.guessedTime || '20:30')}</div>
          <button type="button" data-sc-action="ph-go" data-screen="calendar" style="margin-top:3px;background:transparent;border:none;color:#cbd5e1;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;">
            ${esc(charData.guessedDate || formatThaiDateLabel(charData.anchorDate, { includeYear: false }))} · แตะดูปฏิทิน
          </button>
        </div>

        <div class="sc-ph-char-hero">
          <div class="sc-ph-char-avatar-lg" style="background:${charGrad};">
            ${esc(getInitialChar(char.name))}
          </div>
          <div style="font-size:18px;font-weight:800;letter-spacing:-0.01em;">${esc(char.name)}</div>
          <div class="sc-ph-spy-status">
            <span class="sc-ph-spy-dot"></span>
            <span>แอบส่องอยู่เงียบๆ</span>
            <span style="color:#64748b;">·</span>
            <button type="button" data-sc-action="ph-go" data-screen="picker" style="background:transparent;border:none;color:#c4b5fd;font-size:11px;font-weight:700;cursor:pointer;padding:0;font-family:inherit;">สลับเครื่อง</button>
          </div>
        </div>

        <div class="sc-ph-grid">
          ${appTilesHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: Batch Refresh Config ──────────────────────────────────────────
  else if (screen === 'refreshconfig' && char) {
    const appOpts = [
      { id: 'search', label: 'เสิร์ช (SillySearch)' },
      { id: 'feed', label: 'ฟีด (สาธารณะ + ระบายลับ)' },
      { id: 'shopping', label: 'ช้อปปิ้ง (4 ขั้นตอนพัสดุ)' },
      { id: 'notes', label: 'บันทึกส่วนตัว (Notes)' },
      { id: 'bank', label: 'ธนาคาร (SillyBank)' },
      { id: 'calendar', label: 'ปฏิทิน (นัดหมาย + ย้อนหลัง/อนาคต)' },
    ];
    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`รีเฟรชมือถือของ ${char.name}`, 'home')}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          <div class="sc-ph-card">
            <div style="font-size:13px;font-weight:800;">Batch Refresh (1 API Call เชื่อมโยงทุกแอพ)</div>
            <div style="font-size:11.5px;color:#94a3b8;line-height:1.5;">
              AI จะอ่านเหตุการณ์ล่าสุดในโรลเพลย์แล้วอัปเดตทุกแอพที่เลือกในครั้งเดียว พร้อมซิงค์ Shopping → Bank และ Notes → Calendar อัตโนมัติ
            </div>
            <label style="font-size:11.5px;color:#cbd5e1;font-weight:600;margin-top:4px;">จำนวนข้อความแชทล่าสุดที่ให้ AI อ่าน</label>
            <select id="sc-ph-refresh-depth" class="sc-select">
              <option value="12" ${phState.refreshDepth === 12 ? 'selected' : ''}>12 ข้อความล่าสุด (ประหยัด)</option>
              <option value="25" ${phState.refreshDepth === 25 ? 'selected' : ''}>25 ข้อความล่าสุด (แนะนำ)</option>
              <option value="40" ${phState.refreshDepth === 40 ? 'selected' : ''}>40 ข้อความล่าสุด (ละเอียด)</option>
            </select>
          </div>

          <div class="sc-ph-card">
            <div style="font-size:12px;font-weight:700;">เลือกแอพที่จะอัปเดต</div>
            ${appOpts
              .map(
                (o) => `
              <label style="display:flex;align-items:center;gap:9px;padding:6px 4px;font-size:12.5px;cursor:pointer;">
                <input type="checkbox" data-sc-change="ph-refresh-app-toggle" data-app="${esc(o.id)}" ${phState.refreshApps.includes(o.id) ? 'checked' : ''} />
                <span>${esc(o.label)}</span>
              </label>
            `
              )
              .join('')}
          </div>

          <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-run-batch-refresh" ${phState.busy ? 'disabled' : ''} style="justify-content:center;padding:12px;font-size:13px;">
            <i class="fa-solid fa-bolt"></i> เริ่มรีเฟรชข้อมูลมือถือเดี๋ยวนี้ (1 API Call)
          </button>
        </div>
      </div>
    `;
  }

  // ── Screen: Chat List (SillyChat) ─────────────────────────────────────────
  else if (screen === 'chatlist' && char && charData) {
    const roomsHtml = charData.rooms.length
      ? charData.rooms
          .map((r) => {
            const lastMsg = r.messages?.[r.messages.length - 1];
            const hasDraft = Boolean(String(r.draft || '').trim());
            const grad = r.type === 'system' ? 'linear-gradient(135deg,#2563eb,#0ea5e9)' : phoneAvatarGradientFor(r.name);
            return `
              <div class="sc-ph-picker-card" data-sc-action="ph-open-room" data-room-id="${esc(r.id)}">
                <div style="width:44px;height:44px;border-radius:999px;background:${grad};display:flex;align-items:center;justify-content:center;font-weight:800;color:#fff;flex-shrink:0;">
                  ${r.type === 'system' ? '<i class="fa-solid fa-bell"></i>' : r.type === 'group' ? '<i class="fa-solid fa-users"></i>' : esc(getInitialChar(r.name))}
                </div>
                <div style="flex:1;min-width:0;">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <span style="font-size:13.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(r.name)}</span>
                    <span style="font-size:10.5px;color:#94a3b8;flex-shrink:0;">${esc(lastMsg?.time || '')}</span>
                  </div>
                  <div style="font-size:11.5px;color:${hasDraft ? '#fcd34d' : '#94a3b8'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;">
                    ${hasDraft ? '📌 ร่างค้าง: ยังพิมพ์ค้างไว้ไม่ได้ส่ง...' : esc(lastMsg ? `${lastMsg.me ? `${char.name}: ` : ''}${lastMsg.text}` : (r.relation || 'แตะเพื่อส่องแชท'))}
                  </div>
                </div>
                ${r.unread > 0 ? `<span class="sc-ph-badge" style="position:static;">${r.unread}</span>` : ''}
              </div>
            `;
          })
          .join('')
      : `
        <div class="sc-ph-card" style="text-align:center;padding:22px 14px;">
          <div style="font-size:24px;color:#34d399;"><i class="fa-solid fa-comments"></i></div>
          <div style="font-size:13px;font-weight:700;">ยังไม่มีห้องแชทในเครื่องของ ${esc(char.name)}</div>
          <div style="font-size:11.5px;color:#94a3b8;">กด ✨ ค้นหาห้องแชทด้วย AI หรือ + เพิ่มห้องเอง</div>
        </div>
      `;

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`SillyChat · ${char.name}`, 'home', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-discover-rooms" title="ค้นหาห้องแชทด้วย AI" style="color:#c4b5fd;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-go" data-screen="addroom" title="เพิ่มห้องแชทเอง"><i class="fa-solid fa-plus"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          ${roomsHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: Add Chat Room ─────────────────────────────────────────────────
  else if (screen === 'addroom' && char) {
    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar('เพิ่มห้องแชทใหม่', 'chatlist')}
        <div class="sc-ph-app-scroll">
          <div class="sc-ph-card">
            <label style="font-size:11.5px;color:#cbd5e1;font-weight:600;">ชื่อห้องแชท / คู่สนทนา</label>
            <input id="sc-ph-room-name" class="sc-input" placeholder="เช่น คุณ, แม่, แก๊งเพื่อน, SillyBank" />
            <label style="font-size:11.5px;color:#cbd5e1;font-weight:600;">ประเภทห้อง</label>
            <select id="sc-ph-room-type" class="sc-select">
              <option value="dm">แชทเดี่ยว (DM)</option>
              <option value="group">แชทกลุ่ม (Group)</option>
              <option value="system">แจ้งเตือนระบบ (เช่น SillyBank)</option>
            </select>
            <label style="font-size:11.5px;color:#cbd5e1;font-weight:600;">ความสัมพันธ์ / คำอธิบาย</label>
            <input id="sc-ph-room-rel" class="sc-input" placeholder="เช่น เพื่อนร่วมงาน, แม่, แจ้งเตือนเงินเข้าออก" />
            <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-create-room" style="justify-content:center;margin-top:4px;">สร้างห้องแชท</button>
          </div>
        </div>
      </div>
    `;
  }

  // ── Screen: Conversation (Character-POV + Hidden Mind Draft!) ─────────────
  else if (screen === 'conversation' && char && charData) {
    const room = charData.rooms.find((r) => r.id === phState.activeRoomId) || charData.rooms[0];
    if (!room) {
      bodyHtml = `<div class="sc-ph-app-screen">${renderAppTopbar('ไม่พบห้องแชท', 'chatlist')}</div>`;
    } else {
      const hasDraft = Boolean(String(room.draft || '').trim());
      const draftOpen = Boolean(phState.draftRevealedRooms[room.id]);
      const msgsHtml = (room.messages || []).length
        ? room.messages
            .map((m) => {
              if (m.kind === 'system_notification' || room.type === 'system') {
                return `
                  <div class="sc-ph-sys-notif">
                    <div style="font-size:10.5px;font-weight:800;color:#7dd3fc;margin-bottom:3px;"><i class="fa-solid fa-bell"></i> ${esc(m.sender || room.name)} · ${esc(m.time || '')}</div>
                    <div>${esc(m.text)}</div>
                  </div>
                `;
              }
              const isChar = Boolean(m.me);
              return `
                <div class="sc-ph-bubble-wrap ${isChar ? 'is-char' : 'is-other'}">
                  <div style="font-size:10px;color:#94a3b8;padding:0 4px;">${esc(isChar ? `${char.name} (เจ้าของเครื่อง)` : m.sender)}</div>
                  <div class="sc-ph-bubble ${isChar ? 'is-char' : 'is-other'}">${esc(m.text)}</div>
                  <div style="font-size:9.5px;color:#64748b;padding:0 4px;">${esc(m.time || '')}</div>
                </div>
              `;
            })
            .join('')
        : `<div style="text-align:center;font-size:12px;color:#94a3b8;padding:28px 12px;">ยังไม่มีข้อความในห้องนี้ · กดปุ่ม ✨ ด้านบนเพื่อจำลองแชทของ ${esc(char.name)}</div>`;

      bodyHtml = `
        <div class="sc-ph-app-screen">
          ${renderAppTopbar(room.name, 'chatlist', `
            <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-gen-chat" data-room-id="${esc(room.id)}" title="สร้างข้อความแชทด้วย AI" style="color:#6ee7b7;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
            <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-delete-room" data-room-id="${esc(room.id)}" title="ลบห้องนี้" style="color:#fda4af;"><i class="fa-solid fa-trash-can"></i></button>
          `)}
          ${renderBusyBanner(phState)}
          <div style="text-align:center;font-size:10.5px;color:#6ee7b7;padding:5px 10px;background:rgba(16,185,129,0.08);border-bottom:1px solid rgba(255,255,255,0.06);">
            <i class="fa-solid fa-shield-halved"></i> เข้ารหัสแชทสปายสมบูรณ์ · สีเขียวขวาคือ ${esc(char.name)}
          </div>
          <div class="sc-ph-chat-stream">
            ${msgsHtml}
          </div>
          ${hasDraft ? `
            <div class="sc-ph-draft-box" data-sc-action="ph-toggle-draft" data-room-id="${esc(room.id)}">
              <div style="font-size:11px;font-weight:800;color:#fbbf24;display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span><i class="fa-solid fa-unlock-keyhole"></i> ${draftOpen ? `ร่างข้อความที่ ${esc(char.name)} พิมพ์ค้างไว้แต่ไม่กล้าส่ง` : 'แอบเห็นมีร่างข้อความเขียนค้างไว้ — แตะเพื่อดู!'}</span>
                <i class="fa-solid fa-chevron-${draftOpen ? 'up' : 'down'}"></i>
              </div>
              ${draftOpen ? `<div style="margin-top:6px;font-size:12.5px;line-height:1.5;color:#fef3c7;font-style:italic;">"${esc(room.draft)}"</div>` : ''}
            </div>
          ` : ''}
          <div class="sc-ph-composer">
            <select id="sc-ph-msg-as" class="sc-select" style="width:auto;max-width:96px;padding:7px 6px;font-size:11px;">
              <option value="char">${esc(char.name)}</option>
              <option value="other">${esc(room.name)}</option>
            </select>
            <input id="sc-ph-msg-input" class="sc-ph-composer-pill" placeholder="เพิ่มข้อความจำลอง..." />
            <button type="button" class="sc-ph-send-circle" data-sc-action="ph-send-msg" data-room-id="${esc(room.id)}" aria-label="ส่งข้อความ">
              <i class="fa-solid fa-paper-plane"></i>
            </button>
          </div>
        </div>
      `;
    }
  }

  // ── Screen: SillyBank (Platinum Debit + Eye Toggle + Cashflow) ────────────
  else if (screen === 'bank' && char && charData) {
    const b = charData.bank;
    const maskedBal = `${b.currency || '฿'}●●●●●●●●`;
    const txsHtml = (b.transactions || []).length
      ? b.transactions
          .map((t) => {
            const isIn = t.type === 'in';
            return `
              <div class="sc-ph-card" style="flex-direction:row;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <div style="width:36px;height:36px;border-radius:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0;background:${isIn ? 'rgba(16,185,129,0.18)' : 'rgba(244,63,94,0.18)'};color:${isIn ? '#34d399' : '#fb7185'};">
                    <i class="fa-solid fa-${isIn ? 'arrow-down' : 'arrow-up'}"></i>
                  </div>
                  <div style="min-width:0;">
                    <div style="font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(t.title)}</div>
                    <div style="font-size:10.5px;color:#94a3b8;">${esc(t.time || '')}${t.note ? ` · ${esc(t.note)}` : ''}</div>
                  </div>
                </div>
                <div style="font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;color:${isIn ? '#34d399' : '#fb7185'};flex-shrink:0;">
                  ${isIn ? '+' : '-'}${esc(formatMoney(t.amount, b.currency))}
                </div>
              </div>
            `;
          })
          .join('')
      : `<div class="sc-ph-card" style="text-align:center;font-size:12px;color:#94a3b8;padding:18px;">ยังไม่มีรายการเดินบัญชี · กด ✨ อัปเดตจาก AI หรือเพิ่มรายการเอง</div>`;

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`${b.bankName || 'SillyBank'} · ${char.name}`, 'home', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-gen-bank" title="อัปเดตบัญชีด้วย AI" style="color:#93c5fd;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-toggle-add-tx" title="เพิ่มรายการ"><i class="fa-solid fa-plus"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          <div class="sc-ph-platinum-card">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div>
                <div style="font-size:10px;letter-spacing:.16em;color:#93c5fd;font-weight:700;">PLATINUM DEBIT</div>
                <div style="font-size:12.5px;font-weight:800;color:#f8fafc;">${esc(b.bankName || 'SillyBank')}</div>
              </div>
              <div class="sc-ph-emv-chip"></div>
            </div>
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <span style="font-size:11px;color:#94a3b8;">ยอดเงินคงเหลือ</span>
                <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-toggle-hide-bal" style="width:28px;height:28px;border-radius:8px;" title="ซ่อน/แสดงยอดเงิน">
                  <i class="fa-solid fa-eye${phState.hideBalance ? '-slash' : ''}"></i>
                </button>
              </div>
              <div style="font-size:28px;font-weight:800;letter-spacing:-0.02em;font-variant-numeric:tabular-nums;color:#ffffff;margin-top:2px;">
                ${phState.hideBalance ? esc(maskedBal) : esc(formatMoney(b.balance, b.currency))}
              </div>
            </div>
            <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:8px;">
              <div>
                <div style="font-size:9.5px;color:#94a3b8;letter-spacing:.08em;">CARD HOLDER</div>
                <div style="font-size:12.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;">${esc(b.holderName || char.name)}</div>
              </div>
              <div style="font-size:11.5px;color:#cbd5e1;font-variant-numeric:tabular-nums;">${esc(b.accountNo || 'xxx-x-x0000-x')}</div>
            </div>
          </div>

          <div class="sc-ph-cashflow-grid">
            <div class="sc-ph-cashflow-in">
              <div style="font-size:10.5px;color:#a7f3d0;">รายรับเดือนนี้</div>
              <div style="font-size:15px;font-weight:800;color:#34d399;font-variant-numeric:tabular-nums;margin-top:2px;">
                ${phState.hideBalance ? '••••' : `+${esc(formatMoney(b.monthlyIncome, b.currency))}`}
              </div>
            </div>
            <div class="sc-ph-cashflow-out">
              <div style="font-size:10.5px;color:#fecdd3;">รายจ่ายเดือนนี้</div>
              <div style="font-size:15px;font-weight:800;color:#fb7185;font-variant-numeric:tabular-nums;margin-top:2px;">
                ${phState.hideBalance ? '••••' : `-${esc(formatMoney(b.monthlyExpense, b.currency))}`}
              </div>
            </div>
          </div>

          ${phState.showAddTxForm ? `
            <div class="sc-ph-card" style="border-color:rgba(96,165,250,0.4);">
              <div style="font-size:12px;font-weight:700;">บันทึกรายการเดินบัญชี</div>
              <select id="sc-ph-tx-type" class="sc-select">
                <option value="out">รายจ่าย / โอนออก</option>
                <option value="in">รายรับ / โอนเข้า</option>
              </select>
              <input id="sc-ph-tx-title" class="sc-input" placeholder="รายการ (เช่น ค่ากาแฟ, เงินเดือน)" />
              <input id="sc-ph-tx-amount" type="number" class="sc-input" placeholder="จำนวนเงิน" />
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-add-tx" style="justify-content:center;">บันทึกรายการ</button>
            </div>
          ` : ''}

          <div style="font-size:11.5px;font-weight:700;color:#94a3b8;padding:2px 2px 0;">รายการเคลื่อนไหวล่าสุด</div>
          ${txsHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: SillySearch (Character's Secret Searches + Local World Search) ─
  else if (screen === 'search' && char && charData) {
    const historyHtml = (charData.searchHistory || []).length
      ? charData.searchHistory
          .map(
            (s) => `
          <div class="sc-ph-card" style="flex-direction:row;align-items:flex-start;gap:10px;">
            <div style="width:36px;height:36px;border-radius:999px;background:rgba(14,165,233,0.18);color:#38bdf8;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
              <i class="fa-solid fa-magnifying-glass"></i>
            </div>
            <div style="flex:1;min-width:0;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span style="font-size:10.5px;color:#38bdf8;font-weight:700;">${esc(s.category || 'ทั่วไป')}</span>
                <span style="font-size:10px;color:#64748b;">${esc(s.time || '')}</span>
              </div>
              <div style="font-size:13px;font-weight:700;color:#f8fafc;margin-top:2px;">"${esc(s.query)}"</div>
              ${s.snippet ? `<div style="font-size:11.5px;color:#94a3b8;margin-top:3px;line-height:1.45;">${esc(s.snippet)}</div>` : ''}
            </div>
          </div>
        `
          )
          .join('')
      : `<div class="sc-ph-card" style="text-align:center;font-size:12px;color:#94a3b8;padding:20px;">ยังไม่มีประวัติการแอบค้นหาของ ${esc(char.name)} · กด ✨ เพื่อส่องประวัติล่าสุด</div>`;

    const localHitsHtml = (phState.searchLocalHits || []).length
      ? `
        <div class="sc-ph-card" style="border-color:rgba(56,189,248,0.38);">
          <div style="font-size:11px;font-weight:800;color:#7dd3fc;">ผลค้นหาฐานข้อมูลโลก (0 API)</div>
          ${phState.searchLocalHits
            .map(
              (h) => `
            <div style="padding-top:6px;border-top:1px solid rgba(255,255,255,0.08);">
              <div style="font-size:12px;font-weight:700;">${esc(h.title)} <span style="font-size:10px;color:#94a3b8;">· ${esc(h.source)}</span></div>
              <div style="font-size:11px;color:#cbd5e1;margin-top:2px;">${esc(h.snippet)}</div>
            </div>
          `
            )
            .join('')}
        </div>
      `
      : '';

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`SillySearch · ${char.name}`, 'home', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-gen-search" title="ส่องประวัติค้นหาใหม่ (AI)" style="color:#38bdf8;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          <div style="display:flex;gap:7px;">
            <input id="sc-ph-search-input" class="sc-input" value="${esc(phState.searchLocalQuery)}" placeholder="ค้นหาในฐานข้อมูลโลก (0 API) หรือเพิ่มคำค้น..." style="flex:1;" />
            <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-run-local-search" style="padding:0 13px;"><i class="fa-solid fa-magnifying-glass"></i></button>
          </div>
          ${localHitsHtml}
          <div style="font-size:11.5px;font-weight:700;color:#94a3b8;padding:2px 2px 0;">ประวัติการแอบค้นหาล่าสุด</div>
          ${historyHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: SillyFeed (Public + Private Venting) ──────────────────────────
  else if (screen === 'feed' && char && charData) {
    const isPriv = phState.feedTab === 'private';
    const posts = isPriv ? charData.feed.privatePosts : charData.feed.publicPosts;

    const postsHtml = posts.length
      ? posts
          .map((p) => {
            const commentsOpen = Boolean(phState.expandedComments[p.id]);
            const cardCls = isPriv ? 'is-private' : p.isCharPost ? 'is-char' : '';
            return `
              <div class="sc-ph-feed-card ${cardCls}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <div style="display:flex;align-items:center;gap:9px;min-width:0;">
                    <div style="width:36px;height:36px;border-radius:999px;background:${isPriv ? 'linear-gradient(135deg,#e11d48,#881337)' : phoneAvatarGradientFor(p.author)};display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px;color:#fff;flex-shrink:0;">
                      ${isPriv ? '<i class="fa-solid fa-lock"></i>' : esc(getInitialChar(p.author))}
                    </div>
                    <div style="min-width:0;">
                      <div style="font-size:13px;font-weight:800;display:flex;align-items:center;gap:6px;">
                        <span>${esc(p.author)}</span>
                        ${isPriv ? '<span style="font-size:10px;color:#fda4af;">· เฉพาะฉันเท่านั้น</span>' : p.isCharPost ? '<span style="font-size:10px;color:#c4b5fd;">· กำลังส่อง</span>' : ''}
                      </div>
                      <div style="font-size:10.5px;color:#94a3b8;">${esc(p.handle || '')} · ${esc(p.time || '')}</div>
                    </div>
                  </div>
                </div>
                <div style="font-size:13px;line-height:1.55;color:#f1f5f9;white-space:pre-wrap;">${esc(p.text)}</div>
                ${!isPriv ? `
                  <div style="display:flex;align-items:center;gap:14px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.07);">
                    <button type="button" data-sc-action="ph-feed-like" data-post-id="${esc(p.id)}" data-scope="public" style="background:transparent;border:none;color:${p.liked ? '#fb7185' : '#94a3b8'};font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-family:inherit;">
                      <i class="fa-${p.liked ? 'solid' : 'regular'} fa-heart"></i> ${Number(p.likes) || 0}
                    </button>
                    <button type="button" data-sc-action="ph-feed-repost" data-post-id="${esc(p.id)}" style="background:transparent;border:none;color:${p.reposted ? '#34d399' : '#94a3b8'};font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-family:inherit;">
                      <i class="fa-solid fa-retweet"></i> ${Number(p.reposts) || 0}
                    </button>
                    <button type="button" data-sc-action="ph-feed-toggle-comments" data-post-id="${esc(p.id)}" style="background:transparent;border:none;color:#94a3b8;font-size:12px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-family:inherit;">
                      <i class="fa-regular fa-comment"></i> ${(p.comments || []).length}
                    </button>
                  </div>
                  ${commentsOpen && (p.comments || []).length ? `
                    <div style="display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:12px;background:rgba(0,0,0,0.28);">
                      ${p.comments
                        .map(
                          (cm) => `
                        <div style="font-size:11.5px;line-height:1.45;">
                          <span style="font-weight:800;color:${cm.author === char.name ? '#c4b5fd' : '#e2e8f0'};">${esc(cm.author)}:</span>
                          <span style="color:#cbd5e1;"> ${esc(cm.text)}</span>
                        </div>
                      `
                        )
                        .join('')}
                    </div>
                  ` : ''}
                ` : ''}
              </div>
            `;
          })
          .join('')
      : `<div class="sc-ph-card" style="text-align:center;font-size:12px;color:#94a3b8;padding:22px;">${isPriv ? 'ยังไม่มีโพสต์ระบายลับ (เฉพาะฉันเท่านั้น)' : 'ยังไม่มีโพสต์ในฟีดสาธารณะ'} · กด ✨ เพื่อให้ AI สร้างฟีด</div>`;

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`SillyFeed · ${char.name}`, 'home', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-gen-feed" title="สร้างฟีดด้วย AI" style="color:#c4b5fd;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-toggle-add-post" title="เพิ่มโพสต์"><i class="fa-solid fa-plus"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          <div class="sc-ph-seg" style="grid-template-columns:repeat(2,minmax(0,1fr));">
            <button type="button" class="sc-ph-seg-btn ${!isPriv ? 'is-active-violet' : ''}" data-sc-action="ph-feed-tab" data-tab="public">
              <i class="fa-solid fa-globe"></i> ฟีดสาธารณะ (${charData.feed.publicPosts.length})
            </button>
            <button type="button" class="sc-ph-seg-btn ${isPriv ? 'is-active-crimson' : ''}" data-sc-action="ph-feed-tab" data-tab="private">
              <i class="fa-solid fa-lock"></i> ระบายความในใจ (${charData.feed.privatePosts.length})
            </button>
          </div>

          ${phState.showAddPostForm ? `
            <div class="sc-ph-card">
              <textarea id="sc-ph-post-text" class="sc-textarea" rows="2" placeholder="${isPriv ? 'เขียนโพสต์ระบายความในใจ (เฉพาะฉันเท่านั้น)...' : 'เขียนโพสต์ลงฟีดสาธารณะ...'}"></textarea>
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-create-post" style="justify-content:center;">เพิ่มโพสต์</button>
            </div>
          ` : ''}

          ${postsHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: Calendar (Past & Future Months + Thai Holidays + Anchor Time) ─
  else if (screen === 'calendar' && char && charData) {
    const anchorIso = charData.anchorDate || toIsoDate(parsePhoneDate(''));
    const range = getCalendarMonthRange(anchorIso, phone.config.calendarMonthsBefore, phone.config.calendarMonthsAfter);
    const viewY = phState.calViewYear;
    const viewM = phState.calViewMonth;
    const prevM = shiftMonth(viewY, viewM, -1);
    const nextM = shiftMonth(viewY, viewM, 1);
    const canPrev = isMonthInRange(prevM.year, prevM.month, range);
    const canNext = isMonthInRange(nextM.year, nextM.month, range);

    const holidays = getThaiHolidaysForMonth(viewM, viewY);
    const monthPrefix = `${viewY}-${pad2(viewM)}-`;
    const charEvents = (charData.calendar.events || []).filter((e) => String(e.date || '').startsWith(monthPrefix));
    const allMonthEvents = [...charEvents, ...holidays];

    const byDay = {};
    for (const ev of allMonthEvents) {
      if (!byDay[ev.date]) byDay[ev.date] = [];
      byDay[ev.date].push(ev);
    }

    const firstWeekday = new Date(viewY, viewM - 1, 1).getDay();
    const daysInMonth = new Date(viewY, viewM, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push('<div></div>');
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${viewY}-${pad2(viewM)}-${pad2(d)}`;
      const wd = (firstWeekday + d - 1) % 7;
      const evs = byDay[iso] || [];
      const isToday = iso === anchorIso;
      const isSel = iso === phState.calSelectedIso;
      const dots = evs
        .slice(0, 3)
        .map((e) => `<span class="sc-ph-cal-dot" style="background:${CAL_HEX_MAP[e.color] || '#a78bfa'};"></span>`)
        .join('');
      cells.push(`
        <button type="button" class="sc-ph-cal-cell ${wd === 0 ? 'is-sun' : wd === 6 ? 'is-sat' : ''} ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''}" data-sc-action="ph-cal-select-day" data-iso="${esc(iso)}">
          <span style="font-size:12px;">${d}</span>
          <span class="sc-ph-cal-dots">${dots}</span>
        </button>
      `);
    }

    const selectedEvents = byDay[phState.calSelectedIso] || [];
    const selHtml = selectedEvents.length
      ? selectedEvents
          .map((e) => {
            const hex = CAL_HEX_MAP[e.color] || '#a78bfa';
            return `
              <div class="sc-ph-card" style="border-color:${hex}55;background:linear-gradient(145deg,${hex}1e,rgba(15,15,24,0.75));">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <div style="display:flex;align-items:center;gap:7px;">
                    <span style="width:9px;height:9px;border-radius:999px;background:${hex};display:inline-block;"></span>
                    <span style="font-size:13px;font-weight:800;">${esc(e.title)}</span>
                  </div>
                  ${!e.isHoliday ? `<button type="button" class="sc-ph-icon-btn" data-sc-action="ph-cal-delete-event" data-event-id="${esc(e.id)}" style="width:26px;height:26px;color:#fda4af;"><i class="fa-solid fa-xmark"></i></button>` : '<span style="font-size:10px;color:#fda4af;font-weight:700;">วันหยุดไทย</span>'}
                </div>
                <div style="font-size:11px;color:#cbd5e1;">${esc(e.time || 'ตลอดวัน')} · ${esc(e.category || 'นัดหมาย')}</div>
                ${e.note ? `<div style="font-size:11.5px;color:#fde68a;background:rgba(0,0,0,0.22);padding:7px 9px;border-radius:10px;">📝 ${esc(e.note)}</div>` : ''}
              </div>
            `;
          })
          .join('')
      : `<div class="sc-ph-card" style="text-align:center;font-size:11.5px;color:#94a3b8;padding:14px;">ไม่มีนัดหมายในวันที่ ${esc(formatThaiDateLabel(phState.calSelectedIso))}</div>`;

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`ปฏิทิน · ${char.name}`, 'home', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-gen-calendar" title="สร้างนัดหมายด้วย AI" style="color:#fda4af;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-cal-toggle-anchor" title="ตั้งวัน/เวลาอ้างอิง"><i class="fa-solid fa-clock"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-cal-toggle-add" title="เพิ่มนัดหมาย"><i class="fa-solid fa-plus"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          ${phState.calShowAnchorForm ? `
            <div class="sc-ph-card" style="border-color:rgba(251,191,36,0.45);">
              <div style="font-size:12px;font-weight:800;color:#fde68a;">ตั้งวันและเวลาปัจจุบันในเรื่อง (Anchor)</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <input id="sc-ph-anchor-date" type="date" class="sc-input" value="${esc(anchorIso)}" />
                <input id="sc-ph-anchor-time" type="time" class="sc-input" value="${esc(charData.anchorTime || '20:30')}" />
              </div>
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-save-anchor" style="justify-content:center;">บันทึกวันเวลาอ้างอิง</button>
            </div>
          ` : ''}

          ${phState.calShowAddForm ? `
            <div class="sc-ph-card" style="border-color:rgba(167,139,250,0.45);">
              <div style="font-size:12px;font-weight:800;">เพิ่มนัดหมายวันที่ ${esc(formatThaiDateLabel(phState.calSelectedIso))}</div>
              <input id="sc-ph-cal-title" class="sc-input" placeholder="ชื่อนัดหมาย" />
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <input id="sc-ph-cal-time" class="sc-input" value="18:30" placeholder="เวลา เช่น 18:30" />
                <select id="sc-ph-cal-color" class="sc-select">
                  ${CALENDAR_COLORS.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join('')}
                </select>
              </div>
              <input id="sc-ph-cal-note" class="sc-input" placeholder="โน้ตส่วนตัวสั้นๆ (ไม่บังคับ)" />
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-cal-add-event" style="justify-content:center;">บันทึกนัดหมาย</button>
            </div>
          ` : ''}

          <div class="sc-ph-card" style="padding:11px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-cal-prev" ${canPrev ? '' : 'disabled style="opacity:.35;cursor:not-allowed;"'}>
                <i class="fa-solid fa-chevron-left"></i>
              </button>
              <div style="text-align:center;">
                <div style="font-size:14px;font-weight:800;">${esc(THAI_MONTH_NAMES[viewM - 1])} ${viewY + 543}</div>
                <div style="font-size:10px;color:#94a3b8;">ย้อนหลังได้ ${phone.config.calendarMonthsBefore} เดือน · ล่วงหน้า ${phone.config.calendarMonthsAfter} เดือน</div>
              </div>
              <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-cal-next" ${canNext ? '' : 'disabled style="opacity:.35;cursor:not-allowed;"'}>
                <i class="fa-solid fa-chevron-right"></i>
              </button>
            </div>

            <div class="sc-ph-cal-grid" style="margin-bottom:4px;">
              ${THAI_WEEKDAY_SHORT.map((w, idx) => `<div style="text-align:center;font-size:10.5px;font-weight:700;color:${idx === 0 ? '#fda4af' : idx === 6 ? '#93c5fd' : '#94a3b8'};padding:3px 0;">${w}</div>`).join('')}
            </div>
            <div class="sc-ph-cal-grid">
              ${cells.join('')}
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;">
            <span style="font-size:12px;font-weight:800;color:#e2e8f0;">รายการวันที่ ${esc(formatThaiDateLabel(phState.calSelectedIso))}</span>
            <button type="button" data-sc-action="ph-cal-jump-today" style="background:transparent;border:none;color:#fbbf24;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;">กลับวันนี้ในเรื่อง</button>
          </div>
          ${selHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: Notes (บันทึก — Warm Amber Personal Diary) ────────────────────
  else if (screen === 'notes' && char && charData) {
    const notesHtml = (charData.notes || []).length
      ? charData.notes
          .map((n) => {
            const isOpen = Boolean(phState.expandedNotes[n.id]);
            const catMeta = NOTE_CATEGORIES.find((c) => c.id === n.category) || NOTE_CATEGORIES[NOTE_CATEGORIES.length - 1];
            return `
              <div class="sc-ph-note-card" data-sc-action="ph-toggle-note" data-note-id="${esc(n.id)}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                    <span style="width:28px;height:28px;border-radius:9px;background:rgba(245,158,11,0.22);color:#fbbf24;display:inline-flex;align-items:center;justify-content:center;font-size:12px;flex-shrink:0;">
                      <i class="${catMeta.icon}"></i>
                    </span>
                    <div style="min-width:0;">
                      <div style="font-size:13px;font-weight:800;color:#fef3c7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(n.title)}</div>
                      <div style="font-size:10.5px;color:#fcd34d;opacity:.85;">${esc(n.category)} · ${esc(n.updatedTime || '')}</div>
                    </div>
                  </div>
                  <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-delete-note" data-note-id="${esc(n.id)}" style="width:26px;height:26px;color:#fda4af;"><i class="fa-solid fa-trash-can"></i></button>
                </div>
                <div style="font-size:12px;line-height:1.55;color:#fde68a;white-space:pre-wrap;${isOpen ? '' : 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;'}">
                  ${esc(n.body || '(ไม่มีรายละเอียดเพิ่มเติม)')}
                </div>
              </div>
            `;
          })
          .join('')
      : `<div class="sc-ph-card" style="text-align:center;font-size:12px;color:#94a3b8;padding:22px;">ยังไม่มีบันทึกส่วนตัวของ ${esc(char.name)} · กด ✨ เพื่อส่องโน้ตลับ</div>`;

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`บันทึก · ${char.name}`, 'home', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-gen-notes" title="ส่องบันทึกด้วย AI" style="color:#fbbf24;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-toggle-add-note" title="เพิ่มบันทึก"><i class="fa-solid fa-plus"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          ${phState.showAddNoteForm ? `
            <div class="sc-ph-card" style="border-color:rgba(251,191,36,0.45);">
              <input id="sc-ph-note-title" class="sc-input" placeholder="หัวข้อบันทึก" />
              <select id="sc-ph-note-cat" class="sc-select">
                ${NOTE_CATEGORIES.map((c) => `<option value="${esc(c.id)}">${esc(c.label)}</option>`).join('')}
              </select>
              <textarea id="sc-ph-note-body" class="sc-textarea" rows="3" placeholder="เนื้อหาที่ตัวละครแอบจดไว้..."></textarea>
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-add-note" style="justify-content:center;">บันทึกโน้ต</button>
            </div>
          ` : ''}
          ${notesHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: SillyShopping Express (Wishlist / 4-Stage Shipping / Completed) ─
  else if (screen === 'shopping' && char && charData) {
    const tab = phState.shopTab || 'shipping';
    const sh = charData.shopping;
    const cur = charData.bank.currency || '฿';
    const wishTotal = sh.wishlist.reduce((sum, i) => sum + (Number(i.price) || 0), 0);
    const doneTotal = sh.completed.reduce((sum, i) => sum + (Number(i.price) || 0), 0);

    let listHtml = '';
    if (tab === 'wishlist') {
      listHtml = `
        <div class="sc-ph-shop-summary">
          <span style="font-size:12px;font-weight:700;color:#fed7aa;">มูลค่ารวมที่กดถูกใจ (${sh.wishlist.length} ชิ้น)</span>
          <span style="font-size:14px;font-weight:800;color:#fb923c;font-variant-numeric:tabular-nums;">${esc(formatMoney(wishTotal, cur))}</span>
        </div>
        ${sh.wishlist.length
          ? sh.wishlist
              .map(
                (w) => `
            <div class="sc-ph-card">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
                <div style="min-width:0;">
                  <div style="font-size:13.5px;font-weight:800;">${esc(w.name)}</div>
                  <div style="font-size:11px;color:#94a3b8;margin-top:2px;">${esc(w.shop)} · ★ ${esc(w.rating || '4.9')}</div>
                  ${w.note ? `<div style="font-size:11.5px;color:#fdba74;margin-top:4px;">"${esc(w.note)}"</div>` : ''}
                </div>
                <div style="text-align:right;flex-shrink:0;">
                  <div style="font-size:14px;font-weight:800;color:#fb923c;font-variant-numeric:tabular-nums;">${esc(formatMoney(w.price, cur))}</div>
                  <button type="button" class="sc-btn" data-sc-action="ph-shop-order" data-wish-id="${esc(w.id)}" style="margin-top:6px;padding:5px 10px;font-size:11px;background:rgba(249,115,22,0.22);border-color:rgba(251,146,60,0.45);color:#ffedd5;">
                    สั่งซื้อเลย
                  </button>
                </div>
              </div>
            </div>
          `
              )
              .join('')
          : `<div class="sc-ph-card" style="text-align:center;font-size:12px;color:#94a3b8;padding:20px;">ยังไม่มีสินค้าที่กดถูกใจไว้</div>`}
      `;
    } else if (tab === 'shipping') {
      listHtml = sh.shipping.length
        ? sh.shipping
            .map((s) => {
              const stIdx = getShipStageIndex(s.stage);
              const stageMeta = SHOP_STAGES[stIdx] || SHOP_STAGES[0];
              return `
                <div class="sc-ph-card" style="border-color:rgba(251,146,60,0.34);background:linear-gradient(155deg,rgba(249,115,22,0.12),rgba(15,15,24,0.8));">
                  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                    <div style="min-width:0;">
                      <div style="font-size:13.5px;font-weight:800;">${esc(s.name)}</div>
                      <div style="font-size:11px;color:#cbd5e1;">${esc(s.shop)} · <span style="font-family:monospace;color:#fdba74;">${esc(s.trackingNo)}</span></div>
                    </div>
                    <div style="font-size:13.5px;font-weight:800;color:#fb923c;font-variant-numeric:tabular-nums;">${esc(formatMoney(s.price, cur))}</div>
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:#fed7aa;font-weight:700;">
                    <span><i class="fa-solid fa-truck-fast sc-ph-truck-anim"></i> ${esc(stageMeta.label)}</span>
                    <span style="font-variant-numeric:tabular-nums;">${stageMeta.pct}%</span>
                  </div>
                  <div class="sc-ph-track-bar"><div class="sc-ph-track-fill" style="width:${stageMeta.pct}%;"></div></div>
                  <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;text-align:center;font-size:10px;">
                    ${SHOP_STAGES.map((st, idx) => `<span style="color:${idx <= stIdx ? '#fb923c' : '#64748b'};font-weight:${idx === stIdx ? '800' : '600'};">${esc(st.short)}</span>`).join('')}
                  </div>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:4px;border-top:1px solid rgba(255,255,255,0.08);">
                    <span style="font-size:11px;color:#94a3b8;">${esc(s.detail || '')} · คาดว่าถึง: ${esc(s.eta || '-')}</span>
                    <button type="button" class="sc-btn" data-sc-action="ph-shop-advance" data-ship-id="${esc(s.id)}" style="padding:5px 9px;font-size:11px;flex-shrink:0;">
                      ${stIdx >= 3 ? 'รับพัสดุแล้ว' : 'อัปเดตขั้นถัดไป'}
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')
        : `<div class="sc-ph-card" style="text-align:center;font-size:12px;color:#94a3b8;padding:20px;">ไม่มีพัสดุรอจัดส่งในขณะนี้</div>`;
    } else {
      listHtml = `
        <div class="sc-ph-shop-summary">
          <span style="font-size:12px;font-weight:700;color:#fed7aa;">ยอดช้อปสำเร็จสะสม (${sh.completed.length} ชิ้น)</span>
          <span style="font-size:14px;font-weight:800;color:#34d399;font-variant-numeric:tabular-nums;">${esc(formatMoney(doneTotal, cur))}</span>
        </div>
        ${sh.completed.length
          ? sh.completed
              .map(
                (d) => `
            <div class="sc-ph-card">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <div style="min-width:0;">
                  <div style="font-size:13px;font-weight:800;">${esc(d.name)}</div>
                  <div style="font-size:11px;color:#94a3b8;">${esc(d.shop)} · จัดส่งสำเร็จ ${esc(d.deliveredAt || '')}</div>
                </div>
                <div style="font-size:13px;font-weight:800;color:#34d399;font-variant-numeric:tabular-nums;">${esc(formatMoney(d.price, cur))}</div>
              </div>
            </div>
          `
              )
              .join('')
          : `<div class="sc-ph-card" style="text-align:center;font-size:12px;color:#94a3b8;padding:20px;">ยังไม่มีประวัติคำสั่งซื้อที่สำเร็จแล้ว</div>`}
      `;
    }

    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar(`SillyShopping · ${char.name}`, 'home', `
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-ai-gen-shopping" title="อัปเดตรายการช้อปด้วย AI" style="color:#fb923c;"><i class="fa-solid fa-wand-magic-sparkles"></i></button>
          <button type="button" class="sc-ph-icon-btn" data-sc-action="ph-toggle-add-wish" title="เพิ่มสินค้าที่ถูกใจ"><i class="fa-solid fa-plus"></i></button>
        `)}
        ${renderBusyBanner(phState)}
        <div class="sc-ph-app-scroll">
          <div class="sc-ph-seg" style="grid-template-columns:repeat(3,minmax(0,1fr));">
            <button type="button" class="sc-ph-seg-btn ${tab === 'wishlist' ? 'is-active-orange' : ''}" data-sc-action="ph-shop-tab" data-tab="wishlist">❤️ ถูกใจ (${sh.wishlist.length})</button>
            <button type="button" class="sc-ph-seg-btn ${tab === 'shipping' ? 'is-active-orange' : ''}" data-sc-action="ph-shop-tab" data-tab="shipping">📦 รอส่ง (${sh.shipping.length})</button>
            <button type="button" class="sc-ph-seg-btn ${tab === 'completed' ? 'is-active-orange' : ''}" data-sc-action="ph-shop-tab" data-tab="completed">✅ สำเร็จ (${sh.completed.length})</button>
          </div>

          ${phState.showAddWishForm ? `
            <div class="sc-ph-card" style="border-color:rgba(251,146,60,0.42);">
              <input id="sc-ph-wish-name" class="sc-input" placeholder="ชื่อสินค้าที่ตัวละครแอบกดถูกใจ" />
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <input id="sc-ph-wish-price" type="number" class="sc-input" placeholder="ราคา" />
                <input id="sc-ph-wish-shop" class="sc-input" placeholder="ชื่อร้าน" />
              </div>
              <input id="sc-ph-wish-note" class="sc-input" placeholder="หมายเหตุสั้นๆ (ไม่บังคับ)" />
              <button type="button" class="sc-btn sc-btn-primary" data-sc-action="ph-add-wish" style="justify-content:center;">เพิ่มลงถูกใจไว้</button>
            </div>
          ` : ''}

          ${listHtml}
        </div>
      </div>
    `;
  }

  // ── Screen: Settings ──────────────────────────────────────────────────────
  else {
    const phoneMod = settings.modules?.phone || { enabled: false, mode: 'manual' };
    const directive = buildPhoneDirective(phone, chatState.storyClock);
    bodyHtml = `
      <div class="sc-ph-app-screen">
        ${renderAppTopbar('ตั้งค่า SillyPhone OS', char ? 'home' : 'picker')}
        <div class="sc-ph-app-scroll">
          <div class="sc-ph-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <div style="font-size:13px;font-weight:800;">เปิดใช้งานโมดูล Phone</div>
                <div style="font-size:11px;color:#94a3b8;">เปิดระบบแอบส่องมือถือตัวละครและซิงค์กับ SillyCore</div>
              </div>
              <label class="sc-switch">
                <input type="checkbox" data-sc-change="module-toggle" data-module="phone" ${phoneMod.enabled ? 'checked' : ''} />
                <span class="sc-switch-track"></span>
              </label>
            </div>
            <label style="font-size:11px;color:#cbd5e1;font-weight:600;">โหมดทำงาน</label>
            <select class="sc-select" data-sc-change="module-mode" data-module="phone">
              ${['manual', 'separate', 'piggyback']
                .map((m) => `<option value="${m}" ${phoneMod.mode === m ? 'selected' : ''}>${esc(EXECUTION_MODES[m]?.label || m)}</option>`)
                .join('')}
            </select>
          </div>

          <div class="sc-ph-card">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <div style="font-size:13px;font-weight:800;">เนื้อหาในมือถือมีผลต่อการโรลเพลย์</div>
                <div style="font-size:11px;color:#94a3b8;">ฉีดสรุปร่างแชทค้าง/ค้นหาลับ/พัสดุ/นัดหมายเข้า Prompt (${directive.tokens} / ${phone.config.tokenBudget}t)</div>
              </div>
              <label class="sc-switch">
                <input type="checkbox" data-sc-change="ph-toggle-affects-rp" ${phone.affectsRoleplay ? 'checked' : ''} />
                <span class="sc-switch-track"></span>
              </label>
            </div>
            <div>
              <div style="display:flex;justify-content:space-between;font-size:11px;color:#cbd5e1;margin-bottom:4px;">
                <span>เพดาน Token ฉีดเข้าโรลเพลย์</span>
                <strong class="sc-mono" style="color:#fbbf24;">${phone.config.tokenBudget}t</strong>
              </div>
              <input type="range" min="150" max="4000" step="50" value="${phone.config.tokenBudget}" data-sc-change="ph-inject-token-budget" style="width:100%;" />
            </div>
            ${directive.text ? `<pre style="margin:0;padding:9px;border-radius:10px;background:rgba(0,0,0,0.35);font-size:10.5px;color:#cbd5e1;white-space:pre-wrap;line-height:1.45;">${esc(directive.text)}</pre>` : ''}
          </div>

          <div class="sc-ph-card" style="border-color:rgba(167,139,250,0.4);">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div style="font-size:13px;font-weight:800;color:#e9d5ff;"><i class="fa-solid fa-shield-halved"></i> Canon Guard &amp; คุมเพดาน Tokens</div>
              <span style="font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.2);color:#6ee7b7;font-weight:700;">กันคนแปลกหน้า</span>
            </div>
            <div style="font-size:11px;color:#cbd5e1;line-height:1.45;">
              ส่ง Character Card/Description เต็ม + Scenario + Active ST Lorebook + Relations Cast เพื่อให้ตัวละครที่ทักแชทตรงกับคานอนจริง
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:4px;">
              <div>
                <div style="font-size:12px;font-weight:700;">อ่าน Description &amp; Scenario เต็ม</div>
                <div style="font-size:10.5px;color:#94a3b8;">ไม่ตัดสั้น 1,200 ตัวอักษรเหมือนรุ่นเก่า</div>
              </div>
              <label class="sc-switch">
                <input type="checkbox" data-sc-change="ph-toggle-use-desc" ${phone.config.useDesc !== false ? 'checked' : ''} />
                <span class="sc-switch-track"></span>
              </label>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
              <div>
                <div style="font-size:12px;font-weight:700;">เชื่อม Active ST Lorebook</div>
                <div style="font-size:10.5px;color:#94a3b8;">ดึงตัวละครรอง ครอบครัว เพื่อน และข้อมูลโลกจาก Lorebook</div>
              </div>
              <label class="sc-switch">
                <input type="checkbox" data-sc-change="ph-toggle-use-lorebook" ${phone.config.useLorebook !== false ? 'checked' : ''} />
                <span class="sc-switch-track"></span>
              </label>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;padding-top:4px;">
              <div>
                <label style="font-size:11px;color:#94a3b8;">AI Max Output Tokens</label>
                <input type="number" class="sc-input" min="1024" max="32768" step="512" value="${phone.config.aiMaxTokens || 4096}" data-sc-change="ph-ai-max-tokens" />
              </div>
              <div>
                <label style="font-size:11px;color:#94a3b8;">งบบริบท Canon (Input)</label>
                <input type="number" class="sc-input" min="1500" max="24000" step="500" value="${phone.config.contextTokenBudget || 6000}" data-sc-change="ph-ctx-token-budget" />
              </div>
            </div>
          </div>

          <div class="sc-ph-card">
            <div style="font-size:12.5px;font-weight:800;">ช่วงเดือนที่เลื่อนดูได้ในปฏิทิน</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
              <div>
                <label style="font-size:11px;color:#94a3b8;">ย้อนหลัง (เดือน)</label>
                <select class="sc-select" data-sc-change="ph-cal-months-before">
                  ${[0, 1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${phone.config.calendarMonthsBefore === n ? 'selected' : ''}>${n} เดือน</option>`).join('')}
                </select>
              </div>
              <div>
                <label style="font-size:11px;color:#94a3b8;">ล่วงหน้า (เดือน)</label>
                <select class="sc-select" data-sc-change="ph-cal-months-after">
                  ${[0, 1, 2, 3, 4, 5, 6].map((n) => `<option value="${n}" ${phone.config.calendarMonthsAfter === n ? 'selected' : ''}>${n} เดือน</option>`).join('')}
                </select>
              </div>
            </div>
          </div>

          ${char ? `
            <div class="sc-ph-card">
              <div style="font-size:12.5px;font-weight:800;">เงื่อนไขการปลดล็อกของ ${esc(char.name)}</div>
              <select class="sc-select" data-sc-change="ph-char-unlock-mode" data-char-id="${esc(char.id)}">
                <option value="always" ${char.unlockMode === 'always' ? 'selected' : ''}>เปิดส่องได้ตลอด (Always)</option>
                <option value="axis" ${char.unlockMode === 'axis' ? 'selected' : ''}>ล็อกตามค่าความสัมพันธ์ Relations (Axis)</option>
                <option value="roleplay" ${char.unlockMode === 'roleplay' ? 'selected' : ''}>ล็อกตามเนื้อเรื่อง (Roleplay)</option>
              </select>
              <button type="button" class="sc-btn" data-sc-action="ph-wipe-char" data-char-id="${esc(char.id)}" style="justify-content:center;color:#fda4af;border-color:rgba(244,63,94,0.36);">
                <i class="fa-solid fa-broom"></i> ล้างข้อมูลในมือถือของ ${esc(char.name)}
              </button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  return `
    <div class="sc-ph-os ${screen === 'home' ? 'is-home' : ''}">
      ${renderStatusBar(clockTime, targetLabel, screen)}
      ${bodyHtml}
      <button type="button" class="sc-ph-home-indicator-btn" data-sc-action="ph-home-bar" title="แตะเพื่อย้อนกลับ / หน้าโฮม">
        <span class="sc-ph-home-indicator"></span>
      </button>
    </div>
  `;
}

// ── Event Handlers (Click Actions & Change Events) ───────────────────────────

export async function handlePhoneAction({ action, dataset, dialog, phState, chatId, render }) {
  if (!action || !action.startsWith('ph-')) return false;

  const chatState = await storage.loadChatState(chatId);
  let phone = ensurePhoneShape(chatState.phone);
  const { char } = getActivePhoneChar(phone);
  const charId = dataset.charId || char?.id || '';

  const saveAndRender = async (nextPhone) => {
    chatState.phone = ensurePhoneShape(nextPhone);
    await storage.saveChatState(chatId, chatState);
    await syncPhoneInjection(chatId);
    render();
  };

  if (action === 'ph-go' && dataset.screen) {
    phState.screen = dataset.screen;
    phState.statusText = '';
    if (dataset.screen === 'calendar' && char && phone.byChar[char.id]) {
      const parsed = parsePhoneDate(phone.byChar[char.id].anchorDate);
      phState.calViewYear = parsed.year;
      phState.calViewMonth = parsed.month;
      phState.calSelectedIso = toIsoDate(parsed);
    }
    render();
    return true;
  }

  if (action === 'ph-home-bar') {
    const cur = resolveScreen(phState, phone);
    if (cur === 'conversation' || cur === 'addroom') phState.screen = 'chatlist';
    else if (['chatlist', 'bank', 'search', 'feed', 'calendar', 'notes', 'shopping', 'settings', 'refreshconfig'].includes(cur)) {
      phState.screen = char ? 'home' : 'picker';
    } else if (cur === 'home') {
      phState.screen = 'picker';
    } else {
      phState.screen = char ? 'home' : 'worldtype';
    }
    render();
    return true;
  }

  if (action === 'ph-set-worldmode' && dataset.mode) {
    phone = setPhoneWorldMode(phone, dataset.mode);
    phState.screen = 'picker';
    await saveAndRender(phone);
    return true;
  }

  if (action === 'ph-sync-cast') {
    const res = syncPhoneCharsFromCast(phone, chatState.relations?.npcs || [], chatState.relations?.castSetup || {});
    phState.statusText = res.addedCount > 0 ? `ซิงค์ตัวละครเพิ่ม ${res.addedCount} คนเรียบร้อย (0 API)` : 'ซิงค์แล้ว (ยังไม่มีตัวละครใหม่ใน Cast/Relations)';
    await saveAndRender(res.phone);
    return true;
  }

  if (action === 'ph-toggle-add-char') {
    phState.showAddCharForm = !phState.showAddCharForm;
    render();
    return true;
  }

  if (action === 'ph-create-char') {
    const name = dialog?.querySelector('#sc-ph-new-char-name')?.value?.trim();
    const roleNote = dialog?.querySelector('#sc-ph-new-char-role')?.value?.trim() || '';
    const unlockMode = dialog?.querySelector('#sc-ph-new-char-unlock')?.value || 'always';
    if (!name) return true;
    const res = addPhoneChar(phone, { name, roleNote, unlockMode, manual: true });
    phState.showAddCharForm = false;
    phState.screen = 'home';
    await saveAndRender(res.phone);
    return true;
  }

  if (action === 'ph-select-char' && charId) {
    const target = phone.characters.find((c) => c.id === charId);
    const lock = getPhoneCharUnlockStatus(target, chatState.relations?.npcs || []);
    if (!lock.unlocked) {
      phState.statusText = `เครื่องของ ${target?.name} ล็อกอยู่ — กดปุ่มกุญแจเพื่อปลดล็อก`;
      render();
      return true;
    }
    phone.activeCharId = charId;
    phState.screen = 'home';
    phState.statusText = '';
    await saveAndRender(phone);
    return true;
  }

  if (action === 'ph-toggle-lock' && charId) {
    phone = togglePhoneCharManualUnlock(phone, charId);
    phState.statusText = 'ปลดล็อกหน้าจอเรียบร้อยแล้ว';
    await saveAndRender(phone);
    return true;
  }

  if (action === 'ph-remove-char' && charId) {
    phone = removePhoneChar(phone, charId);
    await saveAndRender(phone);
    return true;
  }

  if (action === 'ph-wipe-char' && charId) {
    phone = clearAllPhoneDataForChar(phone, charId);
    phState.statusText = 'ล้างข้อมูลในเครื่องนี้เรียบร้อยแล้ว';
    await saveAndRender(phone);
    return true;
  }

  // Chat actions
  if (action === 'ph-create-room' && charId) {
    const name = dialog?.querySelector('#sc-ph-room-name')?.value?.trim();
    const type = dialog?.querySelector('#sc-ph-room-type')?.value || 'dm';
    const relation = dialog?.querySelector('#sc-ph-room-rel')?.value?.trim() || '';
    if (!name) return true;
    const res = addPhoneRoom(phone, charId, { name, type, relation });
    phState.activeRoomId = res.room?.id || null;
    phState.screen = 'conversation';
    await saveAndRender(res.phone);
    return true;
  }

  if (action === 'ph-open-room' && dataset.roomId && charId) {
    phone = markPhoneRoomRead(phone, charId, dataset.roomId);
    phState.activeRoomId = dataset.roomId;
    phState.screen = 'conversation';
    await saveAndRender(phone);
    return true;
  }

  if (action === 'ph-delete-room' && dataset.roomId && charId) {
    phone = removePhoneRoom(phone, charId, dataset.roomId);
    phState.activeRoomId = null;
    phState.screen = 'chatlist';
    await saveAndRender(phone);
    return true;
  }

  if (action === 'ph-toggle-draft' && dataset.roomId) {
    phState.draftRevealedRooms[dataset.roomId] = !phState.draftRevealedRooms[dataset.roomId];
    render();
    return true;
  }

  if (action === 'ph-send-msg' && dataset.roomId && charId) {
    const input = dialog?.querySelector('#sc-ph-msg-input');
    const asWho = dialog?.querySelector('#sc-ph-msg-as')?.value || 'char';
    const text = input?.value?.trim();
    if (!text) return true;
    phone = appendPhoneChatMessage(phone, charId, dataset.roomId, {
      sender: asWho === 'char' ? char?.name : undefined,
      text,
      me: asWho === 'char',
    });
    await saveAndRender(phone);
    return true;
  }

  // Search
  if (action === 'ph-run-local-search' && charId) {
    const q = dialog?.querySelector('#sc-ph-search-input')?.value?.trim() || '';
    phState.searchLocalQuery = q;
    if (!q) {
      phState.searchLocalHits = [];
      render();
      return true;
    }
    phState.searchLocalHits = searchInWorldLocal(q, {
      worldState: chatState.world,
      timeline: chatState.timeline,
      hiddenArchive: chatState.hiddenArchive,
    });
    phone = addPhoneSearchEntry(phone, charId, {
      query: q,
      category: 'ค้นหาเอง',
      snippet: phState.searchLocalHits[0]?.snippet || 'บันทึกประวัติการค้นหา',
    });
    await saveAndRender(phone);
    return true;
  }

  // Feed
  if (action === 'ph-feed-tab' && dataset.tab) {
    phState.feedTab = dataset.tab;
    render();
    return true;
  }
  if (action === 'ph-toggle-add-post') {
    phState.showAddPostForm = !phState.showAddPostForm;
    render();
    return true;
  }
  if (action === 'ph-create-post' && charId) {
    const text = dialog?.querySelector('#sc-ph-post-text')?.value?.trim();
    if (!text) return true;
    phone = addPhoneFeedPost(phone, charId, {
      scope: phState.feedTab,
      author: char?.name || 'เจ้าของเครื่อง',
      handle: phState.feedTab === 'private' ? 'เฉพาะฉันเท่านั้น' : `@${char?.name || 'owner'}`,
      text,
      isCharPost: true,
    });
    phState.showAddPostForm = false;
    await saveAndRender(phone);
    return true;
  }
  if (action === 'ph-feed-like' && dataset.postId && charId) {
    phone = togglePhoneFeedLike(phone, charId, dataset.postId, dataset.scope || 'public');
    await saveAndRender(phone);
    return true;
  }
  if (action === 'ph-feed-repost' && dataset.postId && charId) {
    phone = togglePhoneFeedRepost(phone, charId, dataset.postId);
    await saveAndRender(phone);
    return true;
  }
  if (action === 'ph-feed-toggle-comments' && dataset.postId) {
    phState.expandedComments[dataset.postId] = !phState.expandedComments[dataset.postId];
    render();
    return true;
  }

  // Bank
  if (action === 'ph-toggle-hide-bal') {
    phState.hideBalance = !phState.hideBalance;
    render();
    return true;
  }
  if (action === 'ph-toggle-add-tx') {
    phState.showAddTxForm = !phState.showAddTxForm;
    render();
    return true;
  }
  if (action === 'ph-add-tx' && charId) {
    const type = dialog?.querySelector('#sc-ph-tx-type')?.value || 'out';
    const title = dialog?.querySelector('#sc-ph-tx-title')?.value?.trim();
    const amount = Number(dialog?.querySelector('#sc-ph-tx-amount')?.value || 0);
    if (!title || !amount) return true;
    phone = addPhoneBankTransaction(phone, charId, { type, title, amount });
    phState.showAddTxForm = false;
    await saveAndRender(phone);
    return true;
  }

  // Shopping
  if (action === 'ph-shop-tab' && dataset.tab) {
    phState.shopTab = dataset.tab;
    render();
    return true;
  }
  if (action === 'ph-toggle-add-wish') {
    phState.showAddWishForm = !phState.showAddWishForm;
    render();
    return true;
  }
  if (action === 'ph-add-wish' && charId) {
    const name = dialog?.querySelector('#sc-ph-wish-name')?.value?.trim();
    const price = Number(dialog?.querySelector('#sc-ph-wish-price')?.value || 0);
    const shop = dialog?.querySelector('#sc-ph-wish-shop')?.value?.trim() || 'SillyMall';
    const note = dialog?.querySelector('#sc-ph-wish-note')?.value?.trim() || '';
    if (!name) return true;
    phone = addWishlistItem(phone, charId, { name, price, shop, note });
    phState.showAddWishForm = false;
    phState.shopTab = 'wishlist';
    await saveAndRender(phone);
    return true;
  }
  if (action === 'ph-shop-order' && dataset.wishId && charId) {
    const res = orderWishlistToShipping(phone, charId, dataset.wishId);
    phState.shopTab = 'shipping';
    phState.statusText = res.ordered ? `สั่งซื้อแล้ว! เลขพัสดุ ${res.ordered.trackingNo} (ตัดเงินใน SillyBank อัตโนมัติ)` : '';
    await saveAndRender(res.phone);
    return true;
  }
  if (action === 'ph-shop-advance' && dataset.shipId && charId) {
    const res = advanceShippingItem(phone, charId, dataset.shipId);
    if (res.completed) phState.shopTab = 'completed';
    await saveAndRender(res.phone);
    return true;
  }

  // Notes
  if (action === 'ph-toggle-note' && dataset.noteId) {
    phState.expandedNotes[dataset.noteId] = !phState.expandedNotes[dataset.noteId];
    render();
    return true;
  }
  if (action === 'ph-toggle-add-note') {
    phState.showAddNoteForm = !phState.showAddNoteForm;
    render();
    return true;
  }
  if (action === 'ph-add-note' && charId) {
    const title = dialog?.querySelector('#sc-ph-note-title')?.value?.trim();
    const category = dialog?.querySelector('#sc-ph-note-cat')?.value || 'ความในใจ';
    const body = dialog?.querySelector('#sc-ph-note-body')?.value?.trim() || '';
    if (!title) return true;
    phone = addPhoneNote(phone, charId, { title, category, body }).phone;
    phState.showAddNoteForm = false;
    await saveAndRender(phone);
    return true;
  }
  if (action === 'ph-delete-note' && dataset.noteId && charId) {
    phone = deletePhoneNote(phone, charId, dataset.noteId);
    await saveAndRender(phone);
    return true;
  }

  // Calendar
  if (action === 'ph-cal-prev' || action === 'ph-cal-next') {
    const delta = action === 'ph-cal-prev' ? -1 : 1;
    const next = shiftMonth(phState.calViewYear, phState.calViewMonth, delta);
    phState.calViewYear = next.year;
    phState.calViewMonth = next.month;
    phState.calSelectedIso = `${next.year}-${String(next.month).padStart(2, '0')}-01`;
    render();
    return true;
  }
  if (action === 'ph-cal-select-day' && dataset.iso) {
    phState.calSelectedIso = dataset.iso;
    render();
    return true;
  }
  if (action === 'ph-cal-jump-today' && charId) {
    const parsed = parsePhoneDate(phone.byChar[charId]?.anchorDate);
    phState.calViewYear = parsed.year;
    phState.calViewMonth = parsed.month;
    phState.calSelectedIso = toIsoDate(parsed);
    render();
    return true;
  }
  if (action === 'ph-cal-toggle-anchor') {
    phState.calShowAnchorForm = !phState.calShowAnchorForm;
    render();
    return true;
  }
  if (action === 'ph-cal-toggle-add') {
    phState.calShowAddForm = !phState.calShowAddForm;
    render();
    return true;
  }
  if (action === 'ph-save-anchor' && charId) {
    const anchorDate = dialog?.querySelector('#sc-ph-anchor-date')?.value;
    const anchorTime = dialog?.querySelector('#sc-ph-anchor-time')?.value;
    phone = setPhoneAnchorDateTime(phone, charId, { anchorDate, anchorTime });
    if (chatState.storyClock) {
      if (anchorTime) chatState.storyClock.time = anchorTime;
      if (anchorDate) chatState.storyClock.date = formatThaiDateLabel(anchorDate, { includeYear: false });
    }
    const parsed = parsePhoneDate(anchorDate);
    phState.calViewYear = parsed.year;
    phState.calViewMonth = parsed.month;
    phState.calSelectedIso = toIsoDate(parsed);
    phState.calShowAnchorForm = false;
    await saveAndRender(phone);
    return true;
  }
  if (action === 'ph-cal-add-event' && charId) {
    const title = dialog?.querySelector('#sc-ph-cal-title')?.value?.trim();
    const time = dialog?.querySelector('#sc-ph-cal-time')?.value?.trim() || '18:30';
    const color = dialog?.querySelector('#sc-ph-cal-color')?.value || 'violet';
    const note = dialog?.querySelector('#sc-ph-cal-note')?.value?.trim() || '';
    if (!title) return true;
    phone = addPhoneCalendarEvent(phone, charId, { date: phState.calSelectedIso, time, title, color, note }).phone;
    phState.calShowAddForm = false;
    await saveAndRender(phone);
    return true;
  }
  if (action === 'ph-cal-delete-event' && dataset.eventId && charId) {
    phone = deletePhoneCalendarEvent(phone, charId, dataset.eventId);
    await saveAndRender(phone);
    return true;
  }

  // AI Separate-Lane Runners
  const runAI = async (label, fn) => {
    phState.busy = true;
    phState.statusText = label;
    render();
    try {
      await fn();
      phState.statusText = 'อัปเดตข้อมูลเรียบร้อยแล้ว';
    } catch (err) {
      phState.statusText = `เกิดข้อผิดพลาด: ${err?.message || err}`;
    } finally {
      phState.busy = false;
      render();
    }
  };

  if (action === 'ph-ai-scan-chars') {
    await runAI('กำลังให้ AI สแกนตัวละครที่มีมือถือในเรื่อง...', () => scanPhoneMainCharactersAI(chatId));
    return true;
  }
  if (action === 'ph-ai-discover-rooms' && charId) {
    await runAI('กำลังค้นหาห้องแชทในมือถือตัวละคร...', () => discoverPhoneRoomsAI(chatId, charId));
    return true;
  }
  if (action === 'ph-ai-gen-chat' && dataset.roomId && charId) {
    await runAI('กำลังจำลองบทสนทนาและร่างข้อความค้าง...', () => generatePhoneChatAI(chatId, charId, dataset.roomId));
    return true;
  }
  if (action === 'ph-ai-gen-search' && charId) {
    await runAI('กำลังส่องประวัติการค้นหาลับ...', () => generatePhoneSearchAI(chatId, charId));
    return true;
  }
  if (action === 'ph-ai-gen-feed' && charId) {
    await runAI('กำลังส่องฟีดสาธารณะและโพสต์ระบายลับ...', () => generatePhoneFeedAI(chatId, charId));
    return true;
  }
  if (action === 'ph-ai-gen-shopping' && charId) {
    await runAI('กำลังเช็กตะกร้าและสถานะพัสดุ...', () => generatePhoneShoppingAI(chatId, charId));
    return true;
  }
  if (action === 'ph-ai-gen-notes' && charId) {
    await runAI('กำลังแอบเปิดอ่านบันทึกส่วนตัว...', () => generatePhoneNotesAI(chatId, charId));
    return true;
  }
  if (action === 'ph-ai-gen-bank' && charId) {
    await runAI('กำลังดึงยอดเงินและรายการเดินบัญชี...', () => generatePhoneBankAI(chatId, charId));
    return true;
  }
  if (action === 'ph-ai-gen-calendar' && charId) {
    await runAI('กำลังอัปเดตนัดหมายในปฏิทิน...', () => generatePhoneCalendarAI(chatId, charId));
    return true;
  }
  if (action === 'ph-run-batch-refresh' && charId) {
    const depth = Number(dialog?.querySelector('#sc-ph-refresh-depth')?.value || phState.refreshDepth || 25);
    const checkedEls = dialog ? Array.from(dialog.querySelectorAll('[data-sc-change="ph-refresh-app-toggle"]:checked')) : [];
    const selectedApps = checkedEls.length ? checkedEls.map((n) => n.dataset.app).filter(Boolean) : phState.refreshApps;
    phState.refreshApps = selectedApps;
    phState.refreshDepth = depth;
    await runAI('กำลัง Batch Refresh ทุกแอพที่เลือก (1 API Call)...', async () => {
      await refreshPhoneBatchAI(chatId, charId, { apps: selectedApps, scanDepth: depth });
      phState.screen = 'home';
    });
    return true;
  }

  return false;
}

export async function handlePhoneChange({ changeType, el, chatId, render }) {
  if (!changeType || !changeType.startsWith('ph-')) return false;
  const chatState = await storage.loadChatState(chatId);
  let phone = ensurePhoneShape(chatState.phone);

  if (changeType === 'ph-toggle-affects-rp') {
    phone.affectsRoleplay = Boolean(el.checked);
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    await syncPhoneInjection(chatId);
    eventBus.emit('phone:updated', { chatId, affectsRoleplay: phone.affectsRoleplay });
    render();
    return true;
  }

  if (changeType === 'ph-cal-months-before') {
    phone.config.calendarMonthsBefore = Math.max(0, Math.min(6, Number(el.value) || 0));
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }

  if (changeType === 'ph-cal-months-after') {
    phone.config.calendarMonthsAfter = Math.max(0, Math.min(6, Number(el.value) || 0));
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }

  if (changeType === 'ph-char-unlock-mode' && el.dataset.charId) {
    phone = updatePhoneCharUnlock(phone, el.dataset.charId, { unlockMode: el.value });
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }

  if (changeType === 'ph-toggle-use-desc') {
    phone.config.useDesc = Boolean(el.checked);
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }

  if (changeType === 'ph-toggle-use-lorebook') {
    phone.config.useLorebook = Boolean(el.checked);
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }

  if (changeType === 'ph-ai-max-tokens') {
    phone.config.aiMaxTokens = Math.max(1024, Math.min(32768, Number(el.value) || 4096));
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }

  if (changeType === 'ph-ctx-token-budget') {
    phone.config.contextTokenBudget = Math.max(1500, Math.min(24000, Number(el.value) || 6000));
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    render();
    return true;
  }

  if (changeType === 'ph-inject-token-budget') {
    phone.config.tokenBudget = Math.max(150, Math.min(4000, Number(el.value) || 320));
    chatState.phone = phone;
    await storage.saveChatState(chatId, chatState);
    await syncPhoneInjection(chatId);
    render();
    return true;
  }

  if (changeType === 'ph-refresh-app-toggle') {
    // Handled via DOM state in refreshconfig when needed; persist default preference
    return true;
  }

  return false;
}
