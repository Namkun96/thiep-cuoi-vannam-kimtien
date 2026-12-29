/* ==========================================================================
   WEDDING STORE — SHARED CONFIG, INDEXEDDB, LUNAR CALENDAR & GITHUB PUBLISH
   Shared across: /, /nha-trai/, /nha-gai/, and /quan-ly/
   ========================================================================== */

(() => {
  'use strict';

  const DB_NAME = 'ThiepCuoiVanNamKimTienDB';
  const DB_VERSION = 1;
  const STORE_NAME = 'kv';
  const CONFIG_KEY = 'activeConfig';
  const LS_FALLBACK_KEY = 'thiep_cuoi_active_config_v1';

  const DEFAULT_SECTIONS = {
    door: true,
    envelope: true,
    interlude: false,
    families: true,
    ceremony: false,
    story: true,
    calendar: true,
    timeline: true,
    dresscode: true,
    vinyl: true,
    album: true,
    rsvp: true,
    gift: true,
    footer: true
  };

  const DEFAULT_ALBUM_ITEMS = [
    { src: 'images/banner-rings.webp', visible: true, caption: 'Khoảnh khắc nhẫn cưới' },
    { src: 'images/aodai-full.webp', visible: true, caption: 'Áo dài truyền thống' },
    { src: 'images/arch-closeup.webp', visible: true, caption: 'Nụ cười hạnh phúc' },
    { src: 'images/hands-rings.webp', visible: true, caption: 'Nắm tay trọn đời' },
    { src: 'images/hero-arch.webp', visible: true, caption: 'Cổng vòm Đông Dương' },
    { src: 'images/aodai-closeup.webp', visible: true, caption: 'Duyên dáng áo dài' },
    { src: 'images/bouquet.webp', visible: true, caption: 'Hoa cưới tinh khôi' }
  ];

  // Available invitation themes (shared by /, /nha-trai/, /nha-gai/)
  const THEMES = [
    { id: 'classic', label: 'Cổ điển — Đỏ đô & Vàng ánh kim' },
    { id: 'sky', label: 'Trắng — Xanh thanh lịch' }
  ];
  const THEME_IDS = THEMES.map((t) => t.id);
  const THEME_CACHE_KEY = 'thiep_cuoi_theme_v1';

  function normalizeTheme(value) {
    const v = String(value || '').trim().toLowerCase();
    return THEME_IDS.includes(v) ? v : 'classic';
  }

  // Invitation templates (mẫu thiệp). Each template has its own layout & admin settings.
  const TEMPLATES = [
    { id: 'classic', label: 'Mẫu 1 · Cổ điển Đông Dương', desc: 'Cửa mở dấu sáp 囍, phong bì tự mở, đĩa nhạc Vinyl. Có 2 tông màu.' },
    { id: 'letter', label: 'Mẫu 2 · Thiệp Thư Ren Đỏ Đô', desc: 'Phong bì ren & dấu sáp, Save the Date, timeline uốn lượn, Love Story, tim rơi.' }
  ];
  const TEMPLATE_IDS = TEMPLATES.map((t) => t.id);
  const TEMPLATE_CACHE_KEY = 'thiep_cuoi_template_v1';

  function normalizeTemplate(value) {
    const v = String(value || '').trim().toLowerCase();
    return TEMPLATE_IDS.includes(v) ? v : 'classic';
  }

  // Settings that only apply to template "letter" (Mẫu 2)
  const LETTER_SECTIONS = {
    cover: true,
    saveDate: true,
    announce: true,
    ceremony: true,
    widePhoto: true,
    families: true,
    party: true,
    calendar: true,
    timeline: true,
    loveStory: true,
    countdown: true,
    album: true,
    rsvp: true,
    gift: true,
    thanks: true,
    hearts: true,
    rsvpNote: true
  };

  const LETTER_TIMELINE_ICONS = [
    { id: 'arch', label: 'Cổng hoa' },
    { id: 'rings', label: 'Nhẫn cưới' },
    { id: 'glasses', label: 'Ly chúc mừng' },
    { id: 'feast', label: 'Mâm tiệc' },
    { id: 'camera', label: 'Máy ảnh' },
    { id: 'car', label: 'Xe hoa' },
    { id: 'music', label: 'Âm nhạc' },
    { id: 'heart', label: 'Trái tim' }
  ];

  const DEFAULT_LETTER = {
    sections: { ...LETTER_SECTIONS },
    texts: {
      coverTitle: 'Thiệp mời',
      announceTitle: 'Trân trọng báo tin\nLễ thành hôn',
      partyLead: 'Tới dự bữa cơm thân mật\nchung vui cùng gia đình chúng tôi',
      loveStory: 'Tình yêu của em và anh là một hành trình kỳ diệu, bắt đầu từ những điều rất đỗi bình thường. Chúng ta gặp nhau như một sự tình cờ của số phận, nhưng càng đi cùng nhau, em càng tin rằng đó là sự sắp đặt thật đẹp của cuộc đời. Từ những tin nhắn hỏi han mỗi ngày, những lần cùng nhau cười đùa, cho đến những lúc khó khăn vẫn nắm chặt tay nhau bước qua — tất cả đã dệt nên một câu chuyện yêu thương rất riêng của chúng mình.',
      albumIntro: 'Từng tấm ảnh là một lát cắt thời gian đầy cảm xúc — tất cả hòa quyện tạo nên bản giao hưởng ngọt ngào của tình yêu, niềm vui và những kỷ niệm mà chúng mình sẽ mãi nâng niu suốt cuộc đời.',
      rsvpIntro: 'Xác nhận sự có mặt của bạn để chúng mình đón tiếp một cách chu đáo nhất.\nChân thành cảm ơn!',
      rsvpNote: '{khach} ơi, nhớ bấm xác nhận tham dự giúp gia đình nhé!',
      thanks: 'Cảm ơn bạn đã dành tình cảm cho chúng mình! Sự hiện diện của bạn chính là món quà ý nghĩa nhất, và chúng mình vô cùng hạnh phúc khi được cùng bạn chia sẻ niềm vui trong ngày đặc biệt này.'
    },
    // Vị trí dòng nhắc xác nhận tham dự: 'bottom' (trên menu dưới cùng) | 'top' (đầu màn hình)
    rsvpNotePos: 'bottom',
    // Empty list = tự tạo các mốc từ giờ tiệc / giờ lễ của từng nhà
    timeline: []
  };

  function normalizeLetter(raw) {
    const out = JSON.parse(JSON.stringify(DEFAULT_LETTER));
    if (!raw || typeof raw !== 'object') return out;
    if (raw.sections && typeof raw.sections === 'object') {
      Object.keys(LETTER_SECTIONS).forEach((k) => {
        if (typeof raw.sections[k] === 'boolean') out.sections[k] = raw.sections[k];
      });
    }
    if (raw.texts && typeof raw.texts === 'object') {
      Object.keys(out.texts).forEach((k) => {
        if (typeof raw.texts[k] === 'string') out.texts[k] = raw.texts[k];
      });
    }
    if (raw.rsvpNotePos === 'top' || raw.rsvpNotePos === 'bottom') out.rsvpNotePos = raw.rsvpNotePos;
    if (Array.isArray(raw.timeline)) {
      const iconIds = LETTER_TIMELINE_ICONS.map((i) => i.id);
      out.timeline = raw.timeline
        .filter((it) => it && typeof it === 'object')
        .slice(0, 12)
        .map((it) => ({
          time: String(it.time || '').slice(0, 40),
          label: String(it.label || '').slice(0, 60),
          icon: iconIds.includes(it.icon) ? it.icon : 'heart'
        }));
    }
    return out;
  }

  const DEFAULT_CONFIG = {
    version: 2,
    updatedAt: 0,
    template: 'classic',
    theme: 'classic',
    letter: JSON.parse(JSON.stringify(DEFAULT_LETTER)),
    locks: { both: false, 'nha-trai': false, 'nha-gai': false, guests: [], message: '' },
    groomName: 'Nguyễn Văn Nam',
    brideName: 'Nguyễn Thị Kim Tiến',
    sheetViewUrl: 'https://docs.google.com/spreadsheets/d/1TAM_jS1z_ugR0zEztDiA2hwzTsZK034Fkw1nUW6jzvY/edit?gid=0#gid=0',
    sheetApiUrl: 'https://script.google.com/macros/s/AKfycbzu9k75BGDFtuCeWKLkPi_NXxsQCsXEz8ZNDLH2lryPV4pCBRm726BJ7quw5pRxdQDxGQ/exec',
    supabaseUrl: '',
    supabaseAnonKey: '',
    groom: {
      parent: 'Bà: Nguyễn Thị Xuyến',
      province: 'Thành phố Hà Nội',
      ward: 'Xã Thanh Oai',
      detailAddress: 'Đội 2, Cát Động, Kim Bài',
      venueNote: '',
      partyDate: '2027-01-02',
      partyTime: '16:30',
      ceremonyDate: '2027-01-03',
      ceremonyTime: '14:00',
      bankName: 'Tiên Phong - TPBank',
      bankAcc: '01867965501',
      bankOwner: 'NGUYEN VAN NAM',
      qrImage: 'images/custom/qr-groom.jpg?v=1795270992800',
      showAlbum: true,
      showGift: true
    },
    bride: {
      parent: 'Bà: Trần Thị ...',
      province: 'Thành phố Hà Nội',
      ward: 'Xã Đông Anh',
      detailAddress: 'Thôn Cầu Cả, Cổ Loa',
      venueNote: 'Bãi đỗ ô tô đầu đường cách tư gia khoảng 10 phút đi bộ nhẹ',
      partyDate: '2027-01-02',
      partyTime: '16:30',
      ceremonyDate: '2027-01-03',
      ceremonyTime: '09:30',
      bankName: 'Techcombank — CN Đông Anh',
      bankAcc: '1903 8899 12345',
      bankOwner: 'NGUYEN THI KIM TIEN',
      qrImage: '',
      showAlbum: true,
      showGift: true
    },
    sections: { ...DEFAULT_SECTIONS },
    albumConfig: {
      maxCount: 7,
      items: DEFAULT_ALBUM_ITEMS.map((item) => ({ ...item }))
    },
    photos: {
      hero: 'images/hero-arch.webp',
      interlude: 'images/banner-rings.webp',
      storyBg: 'images/hands-rings.webp',
      polaroidGroom: 'images/arch-closeup.webp',
      polaroidBride: 'images/aodai-closeup.webp',
      vinylLabel: 'images/arch-closeup.webp',
      rsvpThanks: 'images/aodai-closeup.webp',
      footerBg: 'images/banner-rings.webp',
      // Mẫu 2 (letter) — để trống = dùng ảnh tương ứng của Mẫu 1
      letterCover: '',
      letterWide: '',
      letterThanks: '',
      album: DEFAULT_ALBUM_ITEMS.map((item) => item.src)
    }
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeAlbumItem(raw, fallbackIdx) {
    if (typeof raw === 'string' && raw.trim()) {
      return {
        src: raw.trim(),
        visible: true,
        caption: DEFAULT_ALBUM_ITEMS[fallbackIdx]?.caption || ''
      };
    }
    if (raw && typeof raw === 'object' && typeof raw.src === 'string' && raw.src.trim()) {
      return {
        src: raw.src.trim(),
        visible: raw.visible !== false,
        caption: typeof raw.caption === 'string' ? raw.caption : ''
      };
    }
    return null;
  }

  /* ===== MÃ KIỂM TRA LINK KHÁCH (chống tự sửa tên trên link) ===== */
  const LINK_SALT = 'vannam-kimtien-0201-thiep';
  function hash53(str, seed = 0) {
    let h1 = 0xdeadbeef ^ seed;
    let h2 = 0x41c6ce57 ^ seed;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  // Mã ngắn gắn vào link (&ma=...) — đổi tên/đổi nhà trên link là mã không còn khớp
  function signGuestId(id) {
    return hash53(`${LINK_SALT}|${String(id || '')}`).toString(36).slice(-6);
  }
  function legacyLinkKey(id) {
    return hash53(`legacy|${String(id || '')}`).toString(36);
  }
  // Link hợp lệ khi: có mã đúng, hoặc là link cũ đã gửi trước khi có mã (danh sách trong assets/legacy-links.js)
  function isGuestLinkValid(id, ma) {
    if (!id) return true;
    if (ma && String(ma).trim().toLowerCase() === signGuestId(id)) return true;
    const legacy = window.WEDDING_LEGACY_LINKS;
    return Array.isArray(legacy) && legacy.includes(legacyLinkKey(id));
  }

  const LOCK_MODES = ['both', 'nha-trai', 'nha-gai'];
  function normalizeLocks(raw) {
    const out = { both: false, 'nha-trai': false, 'nha-gai': false, guests: [], message: '' };
    if (!raw || typeof raw !== 'object') return out;
    LOCK_MODES.forEach((m) => { out[m] = raw[m] === true; });
    if (typeof raw.message === 'string') out.message = raw.message.slice(0, 500);
    const seen = new Set();
    (Array.isArray(raw.guests) ? raw.guests : []).forEach((g) => {
      const id = String((g && typeof g === 'object' ? g.id : g) || '').trim();
      if (!id || seen.has(id)) return;
      seen.add(id);
      const mode = g && LOCK_MODES.includes(g.mode) ? g.mode : (id.match(/^K-(nha-trai|nha-gai|both)-/) || [])[1] || 'both';
      out.guests.push({ id, name: String((g && g.name) || '').slice(0, 120), mode, at: Number(g && g.at) || 0 });
    });
    return out;
  }

  /** Returns {locked, reason:'mode'|'guest', message} for a page mode + guest id. */
  function getLockState(cfg, mode, guestId) {
    const locks = normalizeLocks(cfg && cfg.locks);
    const m = LOCK_MODES.includes(mode) ? mode : 'both';
    if (locks[m]) return { locked: true, reason: 'mode', message: locks.message };
    if (guestId && locks.guests.some((g) => g.id === guestId)) return { locked: true, reason: 'guest', message: locks.message };
    return { locked: false, reason: '', message: locks.message };
  }

  function mergeConfig(incoming) {
    const base = clone(DEFAULT_CONFIG);
    if (!incoming || typeof incoming !== 'object') return base;
    if (typeof incoming.updatedAt === 'number') base.updatedAt = incoming.updatedAt;
    if (typeof incoming.theme === 'string') base.theme = normalizeTheme(incoming.theme);
    if (typeof incoming.template === 'string') base.template = normalizeTemplate(incoming.template);
    if (incoming.letter && typeof incoming.letter === 'object') base.letter = normalizeLetter(incoming.letter);
    if (incoming.locks && typeof incoming.locks === 'object') base.locks = normalizeLocks(incoming.locks);
    if (incoming.groomName) base.groomName = String(incoming.groomName);
    if (incoming.brideName) base.brideName = String(incoming.brideName);
    if (typeof incoming.sheetViewUrl === 'string' && incoming.sheetViewUrl.trim()) {
      base.sheetViewUrl = incoming.sheetViewUrl.trim();
    }
    if (typeof incoming.sheetApiUrl === 'string') {
      base.sheetApiUrl = incoming.sheetApiUrl.trim();
    }
    if (typeof incoming.supabaseUrl === 'string') {
      base.supabaseUrl = incoming.supabaseUrl.trim().replace(/\/+$/, '');
    }
    if (typeof incoming.supabaseAnonKey === 'string') {
      base.supabaseAnonKey = incoming.supabaseAnonKey.trim();
    }
    if (incoming.groom && typeof incoming.groom === 'object') {
      Object.assign(base.groom, incoming.groom);
    }
    if (incoming.bride && typeof incoming.bride === 'object') {
      Object.assign(base.bride, incoming.bride);
    }
    if (incoming.sections && typeof incoming.sections === 'object') {
      Object.keys(DEFAULT_SECTIONS).forEach((k) => {
        if (typeof incoming.sections[k] === 'boolean') {
          base.sections[k] = incoming.sections[k];
        }
      });
    }
    if (incoming.photos && typeof incoming.photos === 'object') {
      const incomingPhotos = { ...incoming.photos };
      delete incomingPhotos.album;
      Object.assign(base.photos, incomingPhotos);
    }

    // Resolve albumConfig (supports both new albumConfig.items and legacy photos.album)
    if (incoming.albumConfig && typeof incoming.albumConfig === 'object') {
      const rawMax = Number(incoming.albumConfig.maxCount);
      base.albumConfig.maxCount = Number.isFinite(rawMax) && rawMax >= 0 ? Math.min(20, Math.floor(rawMax)) : 7;
      if (Array.isArray(incoming.albumConfig.items)) {
        const cleaned = incoming.albumConfig.items
          .map((item, idx) => normalizeAlbumItem(item, idx))
          .filter(Boolean);
        base.albumConfig.items = cleaned;
      }
    } else if (incoming.photos && Array.isArray(incoming.photos.album) && incoming.photos.album.length > 0) {
      const cleaned = incoming.photos.album
        .map((src, idx) => normalizeAlbumItem(src, idx))
        .filter(Boolean);
      if (cleaned.length > 0) {
        base.albumConfig.items = cleaned;
        base.albumConfig.maxCount = cleaned.length;
      }
    }

    // Keep legacy photos.album array synchronized with albumConfig.items
    base.photos.album = base.albumConfig.items.map((item) => item.src);
    return base;
  }

  /**
   * Returns the ordered list of album items currently enabled to display on the invitation,
   * respecting per-photo `visible` flags and the chosen `maxCount` (0 = show all visible).
   */
  function getVisibleAlbumItems(cfg) {
    const items = Array.isArray(cfg?.albumConfig?.items)
      ? cfg.albumConfig.items
      : (Array.isArray(cfg?.photos?.album) ? cfg.photos.album.map((src) => ({ src, visible: true, caption: '' })) : []);
    const visibleOnly = items.filter((item) => item && item.src && item.visible !== false);
    const maxCount = Number(cfg?.albumConfig?.maxCount);
    if (Number.isFinite(maxCount) && maxCount > 0) {
      return visibleOnly.slice(0, maxCount);
    }
    return visibleOnly;
  }

  /**
   * Automatically composes a gap-free luxury editorial Album grid for ANY photo count (1..20).
   * Each block consumes 1, 2, or 3 photos cleanly so there are NEVER orphan half-empty rows!
   */
  function buildAlbumLayoutPlan(count) {
    const n = Math.max(0, Math.floor(Number(count) || 0));
    if (n === 0) return { label: 'Chưa chọn ảnh hiển thị', blocks: [] };

    const PRESETS = {
      1: { label: '1 ảnh · Khung toàn cảnh nổi bật', blocks: [{ type: 'hero1', count: 1 }] },
      2: { label: '2 ảnh · Bộ đôi cân đối 2 cột', blocks: [{ type: 'pair', count: 2 }] },
      3: { label: '3 ảnh · Tạp chí bất đối xứng (2 trái + 1 dọc phải)', blocks: [{ type: 'asym', count: 3 }] },
      4: { label: '4 ảnh · Lưới 2×2 cân đối tinh tế', blocks: [{ type: 'pair-sq', count: 2 }, { type: 'pair-sq', count: 2 }] },
      5: { label: '5 ảnh · 1 Ảnh bìa ngang + Lưới 2×2', blocks: [{ type: 'wide', count: 1 }, { type: 'pair-sq', count: 2 }, { type: 'pair-sq', count: 2 }] },
      6: { label: '6 ảnh · 1 Ngang lớn + Khối 3 ảnh + Bộ đôi dọc', blocks: [{ type: 'wide', count: 1 }, { type: 'asym', count: 3 }, { type: 'pair', count: 2 }] },
      7: { label: '7 ảnh · Bố cục Indochine chuẩn gốc', blocks: [{ type: 'wide', count: 1 }, { type: 'asym', count: 3 }, { type: 'wide', count: 1 }, { type: 'pair', count: 2 }] },
      8: { label: '8 ảnh · 2 Ngang lớn + 2 Khối bất đối xứng đảo chiều', blocks: [{ type: 'wide', count: 1 }, { type: 'asym', count: 3 }, { type: 'wide', count: 1 }, { type: 'asym-rev', count: 3 }] },
      9: { label: '9 ảnh · Bộ sưu tập tạp chí 4 tầng cân đối', blocks: [{ type: 'wide', count: 1 }, { type: 'asym', count: 3 }, { type: 'pair', count: 2 }, { type: 'asym-rev', count: 3 }] },
      10: { label: '10 ảnh · 2 Ngang lớn + 2 Khối 3 ảnh + Bộ đôi kết', blocks: [{ type: 'wide', count: 1 }, { type: 'asym', count: 3 }, { type: 'wide', count: 1 }, { type: 'asym-rev', count: 3 }, { type: 'pair', count: 2 }] },
      11: { label: '11 ảnh · 1 Ngang lớn + 2 Khối 3 ảnh + 2 Hàng đôi', blocks: [{ type: 'wide', count: 1 }, { type: 'asym', count: 3 }, { type: 'pair-sq', count: 2 }, { type: 'asym-rev', count: 3 }, { type: 'pair', count: 2 }] },
      12: { label: '12 ảnh · Đại tiệc Album Editorial 6 tầng', blocks: [{ type: 'wide', count: 1 }, { type: 'asym', count: 3 }, { type: 'wide', count: 1 }, { type: 'pair', count: 2 }, { type: 'asym-rev', count: 3 }, { type: 'pair', count: 2 }] }
    };

    if (PRESETS[n]) return PRESETS[n];

    // Dynamic gap-free composer for 13+ photos
    const blocks = [
      { type: 'wide', count: 1 },
      { type: 'asym', count: 3 },
      { type: 'wide', count: 1 },
      { type: 'asym-rev', count: 3 }
    ];
    let rem = n - 8;
    let flip = false;
    while (rem > 5) {
      blocks.push({ type: 'pair', count: 2 });
      blocks.push({ type: flip ? 'asym' : 'asym-rev', count: 3 });
      flip = !flip;
      rem -= 5;
    }
    if (rem === 1) blocks.push({ type: 'wide', count: 1 });
    else if (rem === 2) blocks.push({ type: 'pair', count: 2 });
    else if (rem === 3) blocks.push({ type: flip ? 'asym' : 'asym-rev', count: 3 });
    else if (rem === 4) { blocks.push({ type: 'pair-sq', count: 2 }); blocks.push({ type: 'pair-sq', count: 2 }); }
    else if (rem === 5) { blocks.push({ type: 'wide', count: 1 }); blocks.push({ type: 'pair-sq', count: 2 }); blocks.push({ type: 'pair-sq', count: 2 }); }

    return { label: `${n} ảnh · Bố cục Editorial tự động cân đối`, blocks };
  }

  /* ===== INDEXEDDB PERSISTENCE (SUPPORTS LARGE COMPRESSED IMAGES) ===== */
  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('No IndexedDB'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
    });
  }

  async function loadLocalConfig() {
    try {
      const db = await openDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(CONFIG_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      try {
        const raw = localStorage.getItem(LS_FALLBACK_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (__) {
        return null;
      }
    }
  }

  async function saveLocalConfig(cfg) {
    const normalized = mergeConfig(cfg);
    if (!normalized.updatedAt) normalized.updatedAt = Date.now();
    try {
      const db = await openDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(normalized, CONFIG_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {
      try {
        localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(normalized));
      } catch (__) {}
    }
    return normalized;
  }

  async function clearLocalConfig() {
    try {
      const db = await openDb();
      await new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(CONFIG_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch (_) {}
    try { localStorage.removeItem(LS_FALLBACK_KEY); } catch (_) {}
  }

  async function loadRemoteConfig(base = '.') {
    try {
      const url = `${base}/data/config.json?t=${Date.now()}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  async function loadConfig(base = '.') {
    const [remote, local] = await Promise.all([
      loadRemoteConfig(base),
      loadLocalConfig()
    ]);

    const remoteTs = remote && typeof remote.updatedAt === 'number' ? remote.updatedAt : 0;
    const localTs = local && typeof local.updatedAt === 'number' ? local.updatedAt : 0;

    if (local && localTs >= remoteTs && localTs > 0) {
      return { config: mergeConfig(local), source: 'local', hasLocalOverride: localTs > remoteTs };
    }
    if (remote) {
      return { config: mergeConfig(remote), source: 'remote', hasLocalOverride: false };
    }
    return { config: clone(DEFAULT_CONFIG), source: 'default', hasLocalOverride: false };
  }

  /* ===== VIETNAMESE LUNAR CALENDAR (HO NGOC DUC ASTRONOMICAL ALGORITHM, UTC+7) ===== */
  const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const WEEKDAYS_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const MONTHS_EN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  function jdFromDate(dd, mm, yy) {
    const a = Math.floor((14 - mm) / 12);
    const y = yy + 4800 - a;
    const m = mm + 12 * a - 3;
    let jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
    if (jd < 2299161) {
      jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
    }
    return jd;
  }

  function getNewMoonDay(k, timeZone) {
    const T = k / 1236.85;
    const T2 = T * T;
    const T3 = T2 * T;
    const dr = Math.PI / 180;
    let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
    Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
    const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
    const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
    const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
    let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
    C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
    C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
    C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
    C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
    C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
    C1 = C1 + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
    let deltat;
    if (T < -11) {
      deltat = 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3;
    } else {
      deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
    }
    return Math.floor(Jd1 + C1 - deltat + 0.5 + timeZone / 24);
  }

  function getSunLongitude(jdn, timeZone) {
    const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
    const T2 = T * T;
    const dr = Math.PI / 180;
    const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
    const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
    let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
    DL += (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
    let L = (L0 + DL) * dr;
    L -= Math.PI * 2 * Math.floor(L / (Math.PI * 2));
    return Math.floor((L / Math.PI) * 6);
  }

  function getLunarMonth11(yy, timeZone) {
    const off = jdFromDate(31, 12, yy) - 2415021;
    const k = Math.floor(off / 29.530588853);
    let nm = getNewMoonDay(k, timeZone);
    if (getSunLongitude(nm, timeZone) >= 9) {
      nm = getNewMoonDay(k - 1, timeZone);
    }
    return nm;
  }

  function getLeapMonthOffset(a11, timeZone) {
    const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
    let last = 0;
    let i = 1;
    let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    do {
      last = arc;
      i++;
      arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
    } while (arc !== last && i < 14);
    return i - 1;
  }

  function solarToLunar(dateStr) {
    const p = parseDateParts(dateStr);
    const timeZone = 7;
    const dayNumber = jdFromDate(p.day, p.month, p.year);
    const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
    let monthStart = getNewMoonDay(k + 1, timeZone);
    if (monthStart > dayNumber) monthStart = getNewMoonDay(k, timeZone);
    let a11 = getLunarMonth11(p.year, timeZone);
    let b11 = a11;
    let lunarYear;
    if (a11 >= monthStart) {
      lunarYear = p.year;
      a11 = getLunarMonth11(p.year - 1, timeZone);
    } else {
      lunarYear = p.year + 1;
      b11 = getLunarMonth11(p.year + 1, timeZone);
    }
    const lunarDay = dayNumber - monthStart + 1;
    const diff = Math.floor((monthStart - a11) / 29);
    let lunarLeap = 0;
    let lunarMonth = diff + 11;
    if (b11 - a11 > 365) {
      const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
      if (diff >= leapMonthDiff) {
        lunarMonth = diff + 10;
        if (diff === leapMonthDiff) lunarLeap = 1;
      }
    }
    if (lunarMonth > 12) lunarMonth -= 12;
    if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

    const canChi = `${CAN[(lunarYear + 6) % 10]} ${CHI[(lunarYear + 8) % 12]}`;
    const dd = String(lunarDay).padStart(2, '0');
    const mm = String(lunarMonth).padStart(2, '0');
    const leapStr = lunarLeap ? ' nhuận' : '';
    return {
      day: lunarDay,
      month: lunarMonth,
      year: lunarYear,
      leap: Boolean(lunarLeap),
      canChi,
      dd,
      mm,
      text: `ngày ${dd} tháng ${mm}${leapStr} năm ${canChi}`
    };
  }

  function parseDateParts(dateStr) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr || '').trim());
    const year = m ? parseInt(m[1], 10) : 2027;
    const month = m ? parseInt(m[2], 10) : 1;
    const day = m ? parseInt(m[3], 10) : 2;
    const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const wd = WEEKDAYS_VI[dt.getUTCDay()];
    return {
      year,
      month,
      day,
      dd: String(day).padStart(2, '0'),
      mm: String(month).padStart(2, '0'),
      weekdayVi: wd,
      weekdayUpper: wd.toUpperCase(),
      monthEn: MONTHS_EN[month - 1] || 'January',
      monthVi: `THÁNG ${String(month).padStart(2, '0')}`
    };
  }

  /* ===== ADDRESS & MAP HELPERS ===== */
  function shortProvince(prov) {
    return String(prov || '')
      .replace(/^Thành phố\s+/i, 'TP. ')
      .replace(/^Tỉnh\s+/i, 'Tỉnh ')
      .trim();
  }

  function formatFullAddress(side) {
    return [side?.detailAddress, side?.ward, side?.province]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join(', ');
  }

  function formatShortAddressHtml(side) {
    const line1 = [side?.detailAddress, side?.ward]
      .map((s) => String(s || '').trim())
      .filter(Boolean)
      .join(', ');
    const line2 = shortProvince(side?.province);
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (line1 && line2) return `${esc(line1)}<br/>${esc(line2)}`;
    return esc(line1 || line2 || '');
  }

  function buildMapUrl(fullAddr) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddr)}`;
  }

  // Link "Xem chỉ đường": ưu tiên link Google Maps ghim đúng vị trí (nếu đã nhập), nếu không thì tìm theo địa chỉ
  function venueMapUrl(sideCfg, fullAddr) {
    const link = String((sideCfg && sideCfg.mapLink) || '').trim();
    if (/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)\//i.test(link)) return link;
    return buildMapUrl(fullAddr);
  }

  function buildMapEmbedUrl(fullAddr) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(fullAddr)}&t=m&z=15&ie=UTF8&iwloc=&output=embed`;
  }

  function resolveAsset(src, base = '.') {
    if (!src) return '';
    if (/^(data:|https?:|blob:|\/)/i.test(src)) return src;
    return `${base}/${src.replace(/^\.?\//, '')}`;
  }

  /* ===== SMART IMAGE COMPRESSION FOR PHONE UPLOADS ===== */
  function compressImageFile(file, opts = {}) {
    const maxEdge = opts.maxEdge || 1200;
    const quality = opts.quality || 0.84;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Định dạng ảnh không hỗ trợ'));
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxEdge || h > maxEdge) {
            if (w >= h) {
              h = Math.round((h * maxEdge) / w);
              w = maxEdge;
            } else {
              w = Math.round((w * maxEdge) / h);
              h = maxEdge;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);

          let dataUrl = canvas.toDataURL('image/webp', quality);
          if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', quality);
          }
          resolve(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ===== OPTIONAL SINGLE-COMMIT PUBLISH TO GITHUB PAGES ===== */
  function dataUrlToBase64(dataUrl) {
    const m = /^data:image\/([a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUrl);
    if (!m) return null;
    const rawExt = m[1].toLowerCase();
    const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
    return { ext, base64: m[2] };
  }

  async function ghRequest(path, token, opts = {}) {
    const res = await fetch(`https://api.github.com${path}`, {
      cache: 'no-store',
      ...opts,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
        ...(opts.headers || {})
      }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const rawMsg = data.message || `GitHub API lỗi HTTP ${res.status}`;
      if (res.status === 403 && /Resource not accessible/i.test(rawMsg)) {
        throw new Error(
          'Token chưa đủ quyền GHI vào repo thiep-cuoi-vannam-kimtien (Resource not accessible). Hãy tạo lại Token bằng link "Tạo nhanh Token (đã tích sẵn quyền)" bên trên hoặc cấp quyền Contents: Read and write.'
        );
      }
      if (res.status === 401) {
        throw new Error('Token không hợp lệ hoặc đã hết hạn (401). Vui lòng tạo Token mới và bấm Kết nối lại.');
      }
      const err = new Error(rawMsg);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function decodeBase64Utf8(b64) {
    const binStr = atob(String(b64 || '').replace(/\s+/g, ''));
    const bytes = new Uint8Array(binStr.length);
    for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  async function verifyGitHubToken(token, opts = {}) {
    const cleanTok = String(token || '').trim();
    const owner = opts.owner || 'Namkun96';
    const repo = opts.repo || 'thiep-cuoi-vannam-kimtien';
    if (!cleanTok) throw new Error('Vui lòng dán GitHub Token');

    // Step 1: Verify repo access
    try {
      await ghRequest(`/repos/${owner}/${repo}?t=${Date.now()}`, cleanTok);
    } catch (err) {
      if (/Bad credentials|401/i.test(err.message)) {
        throw new Error('Token không đúng hoặc đã hết hạn. Vui lòng tạo Token mới.');
      }
      throw err;
    }

    // Step 2: Verify real WRITE permission (Contents: Read and write / repo scope)
    // Creates a tiny unreferenced blob without touching any branch or triggering deploy
    try {
      await ghRequest(`/repos/${owner}/${repo}/git/blobs`, cleanTok, {
        method: 'POST',
        body: JSON.stringify({ content: 'ok', encoding: 'utf-8' })
      });
    } catch (err) {
      if (/Resource not accessible|403|Not Found|404/i.test(err.message)) {
        throw new Error(
          'Token chưa có quyền GHI vào kho thiệp cưới (thiếu quyền Contents: Read and write hoặc chưa chọn đúng kho thiep-cuoi-vannam-kimtien). Hãy bấm link "Tạo nhanh Token (đã tích sẵn quyền)" bên trên rồi bấm Generate token và dán lại!'
        );
      }
      throw err;
    }

    return true;
  }

  async function fetchLatestGitHubConfig(token, opts = {}) {
    const cleanTok = String(token || '').trim();
    const owner = opts.owner || 'Namkun96';
    const repo = opts.repo || 'thiep-cuoi-vannam-kimtien';
    const branch = opts.branch || 'main';
    if (!cleanTok) return null;
    try {
      const file = await ghRequest(
        `/repos/${owner}/${repo}/contents/data/config.json?ref=${encodeURIComponent(branch)}&t=${Date.now()}`,
        cleanTok
      );
      if (file && file.content) {
        return mergeConfig(JSON.parse(decodeBase64Utf8(file.content)));
      }
    } catch (_) {}
    return null;
  }

  async function publishConfigToGitHub(config, opts = {}) {
    // Chặn lưu khi ô địa chỉ bị trình duyệt tự điền nhầm email
    for (const [k, label] of [['groom', 'Nhà Trai'], ['bride', 'Nhà Gái']]) {
      const addr = String((config && config[k] && config[k].detailAddress) || '').trim();
      if (/^\S+@\S+\.\S+$/.test(addr)) {
        throw new Error(`Địa chỉ chi tiết ${label} đang là email (${addr}) — có thể do trình duyệt tự điền nhầm. Hãy sửa lại địa chỉ rồi lưu.`);
      }
    }
    const token = String(opts.token || '').trim();
    const owner = opts.owner || 'Namkun96';
    const repo = opts.repo || 'thiep-cuoi-vannam-kimtien';
    const branch = opts.branch || 'main';
    const dirty = opts.dirty || null;
    const forceFullReplace = Boolean(opts.forceFullReplace);
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : () => {};

    if (!token) throw new Error('Chưa nhập GitHub Token');

    const localCandidate = mergeConfig(config);
    let published = localCandidate;

    // Smart merge onto freshest GitHub config so Groom & Bride never overwrite each other
    if (dirty && !forceFullReplace) {
      onProgress('Đang đồng bộ dữ liệu mới nhất từ GitHub...');
      const latestRemote = await fetchLatestGitHubConfig(token, { owner, repo, branch });
      if (latestRemote) {
        published = mergeConfig(latestRemote);
        if (dirty.groom) published.groom = clone(localCandidate.groom);
        if (dirty.bride) published.bride = clone(localCandidate.bride);
        if (dirty.coupleNames) {
          published.groomName = localCandidate.groomName;
          published.brideName = localCandidate.brideName;
        }
        if (dirty.sections) {
          published.sections = clone(localCandidate.sections);
        }
        if (dirty.theme) {
          published.theme = localCandidate.theme;
          published.template = localCandidate.template;
        }
        if (dirty.letter) {
          published.letter = clone(localCandidate.letter);
        }
        if (dirty.locks) {
          published.locks = clone(localCandidate.locks);
        }
        if (dirty.sheet) {
          published.sheetApiUrl = localCandidate.sheetApiUrl;
          published.sheetViewUrl = localCandidate.sheetViewUrl;
        }
        if (dirty.supabase) {
          published.supabaseUrl = localCandidate.supabaseUrl;
          published.supabaseAnonKey = localCandidate.supabaseAnonKey;
        }
        if (dirty.photoKeys && dirty.photoKeys.length) {
          dirty.photoKeys.forEach((k) => {
            if (k in published.photos) published.photos[k] = localCandidate.photos[k];
          });
        }
        if (dirty.albumConfig) {
          published.albumConfig = clone(localCandidate.albumConfig);
          published.photos.album = published.albumConfig.items.map((it) => it.src);
        } else if (dirty.albumIndices && dirty.albumIndices.length) {
          dirty.albumIndices.forEach((idx) => {
            if (idx >= 0 && idx < published.albumConfig.items.length && localCandidate.albumConfig.items[idx]) {
              published.albumConfig.items[idx] = clone(localCandidate.albumConfig.items[idx]);
            }
          });
          published.photos.album = published.albumConfig.items.map((it) => it.src);
        }
      }
    }

    published.updatedAt = Date.now();
    const versionTag = published.updatedAt;
    const treeEntries = [];

    const uploadImageSlot = async (slotName, dataUrl) => {
      const parsed = dataUrlToBase64(dataUrl);
      if (!parsed) return dataUrl;
      onProgress(`Đang tải ảnh ${slotName}...`);
      const blob = await ghRequest(`/repos/${owner}/${repo}/git/blobs`, token, {
        method: 'POST',
        body: JSON.stringify({ content: parsed.base64, encoding: 'base64' })
      });
      const repoPath = `images/custom/${slotName}.${parsed.ext}`;
      treeEntries.push({ path: repoPath, mode: '100644', type: 'blob', sha: blob.sha });
      return `${repoPath}?v=${versionTag}`;
    };

    if (published.groom.qrImage && published.groom.qrImage.startsWith('data:')) {
      published.groom.qrImage = await uploadImageSlot('qr-groom', published.groom.qrImage);
    }
    if (published.bride.qrImage && published.bride.qrImage.startsWith('data:')) {
      published.bride.qrImage = await uploadImageSlot('qr-bride', published.bride.qrImage);
    }

    for (const key of ['hero', 'interlude', 'storyBg', 'polaroidGroom', 'polaroidBride', 'vinylLabel', 'rsvpThanks', 'footerBg', 'letterCover', 'letterWide', 'letterThanks']) {
      if (published.photos[key] && published.photos[key].startsWith('data:')) {
        published.photos[key] = await uploadImageSlot(`photo-${key}`, published.photos[key]);
      }
    }

    if (Array.isArray(published.albumConfig?.items)) {
      for (let i = 0; i < published.albumConfig.items.length; i++) {
        const item = published.albumConfig.items[i];
        if (item && item.src && item.src.startsWith('data:')) {
          const suffix = `${i + 1}-${versionTag.toString(36).slice(-4)}`;
          item.src = await uploadImageSlot(`album-${suffix}`, item.src);
        }
      }
      published.photos.album = published.albumConfig.items.map((it) => it.src);
    }

    onProgress('Đang lưu data/config.json lên GitHub...');
    const configJsonStr = JSON.stringify(published, null, 2) + '\n';
    const configBlob = await ghRequest(`/repos/${owner}/${repo}/git/blobs`, token, {
      method: 'POST',
      body: JSON.stringify({ content: configJsonStr, encoding: 'utf-8' })
    });
    treeEntries.push({ path: 'data/config.json', mode: '100644', type: 'blob', sha: configBlob.sha });

    const commitAndUpdateRef = async (attempt) => {
      onProgress(attempt > 1 ? 'Đang đồng bộ lại nhánh main...' : 'Đang cập nhật nhánh main (GitHub Pages)...');
      const refData = await ghRequest(
        `/repos/${owner}/${repo}/git/ref/heads/${branch}?t=${Date.now()}-${attempt}`,
        token
      );
      const parentSha = refData.object.sha;
      const parentCommit = await ghRequest(
        `/repos/${owner}/${repo}/git/commits/${parentSha}?t=${Date.now()}`,
        token
      );

      const newTree = await ghRequest(`/repos/${owner}/${repo}/git/trees`, token, {
        method: 'POST',
        body: JSON.stringify({ base_tree: parentCommit.tree.sha, tree: treeEntries })
      });

      const newCommit = await ghRequest(`/repos/${owner}/${repo}/git/commits`, token, {
        method: 'POST',
        body: JSON.stringify({
          message: `Cập nhật cấu hình thiệp cưới (${new Date(versionTag).toLocaleString('vi-VN')})`,
          tree: newTree.sha,
          parents: [parentSha]
        })
      });

      try {
        await ghRequest(`/repos/${owner}/${repo}/git/refs/heads/${branch}`, token, {
          method: 'PATCH',
          body: JSON.stringify({ sha: newCommit.sha, force: false })
        });
        return newCommit;
      } catch (err) {
        if (attempt < 2 && (err.status === 422 || /fast forward/i.test(err.message))) {
          return commitAndUpdateRef(attempt + 1);
        }
        throw err;
      }
    };

    const newCommit = await commitAndUpdateRef(1);

    await saveLocalConfig(published);
    return { config: published, commitSha: newCommit.sha };
  }

  /* =========================================================================
     GOOGLE SHEET WEB APP DATABASE CLIENT + LOCAL MIRROR FALLBACK
     ========================================================================= */
  const LOCAL_GUESTS_KEY = 'thiep_cuoi_guest_db_local_v1';

  function normVi(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function nowVnStr() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function normalizeSideLabel(raw, mode) {
    const s = normVi(raw);
    if (s.includes('trai') || s === 'groom' || s === 'nha-trai') return 'Nhà Trai';
    if (s.includes('gai') || s === 'bride' || s === 'nha-gai') return 'Nhà Gái';
    if (s.includes('chung') || s === 'both') return 'Bản chung';
    if (mode === 'nha-trai') return 'Nhà Trai';
    if (mode === 'nha-gai') return 'Nhà Gái';
    return 'Bản chung';
  }

  function parseHeadcount(str) {
    const s = String(str || '');
    if (s.includes('3') || s.includes('4')) return 4;
    const m = /(\d+)/.exec(s);
    return m ? Math.max(1, parseInt(m[1], 10)) : 1;
  }

  function readLocalGuests() {
    try {
      const raw = localStorage.getItem(LOCAL_GUESTS_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function writeLocalGuests(arr) {
    try {
      localStorage.setItem(LOCAL_GUESTS_KEY, JSON.stringify(arr.slice(0, 500)));
    } catch (_) {}
  }

  // Xoá khách trong bộ nhớ dự phòng trên máy: theo ID hoặc tất cả trong nhóm (side)
  function deleteLocalGuests({ ids, all, side } = {}) {
    const list = readLocalGuests();
    const want = new Set((ids || []).map(String));
    const sideOk = (g) => {
      if (side === 'groom') return g.side === 'Nhà Trai';
      if (side === 'bride') return g.side === 'Nhà Gái';
      if (side === 'both') return g.side === 'Bản chung';
      if (side === 'groom_both') return g.side === 'Nhà Trai' || g.side === 'Bản chung';
      return true;
    };
    const keep = list.filter((g) => (all ? !sideOk(g) : !want.has(String(g.id))));
    writeLocalGuests(keep);
    return { ok: true, deleted: list.length - keep.length };
  }

  // Xoá khách mời trên Google Sheet (cần phiên đăng nhập trang quản lý: admin hoặc cô dâu)
  async function deleteSheetGuests(apiUrl, { accessToken, ids, all, side } = {}) {
    const clean = String(apiUrl || '').trim();
    deleteLocalGuests({ ids, all, side });
    if (!clean) return { ok: true, localOnly: true, deleted: 0 };
    const res = await fetch(clean, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'delete_guests', accessToken: accessToken || '', ids: ids || [], all: Boolean(all), side: side || 'all' })
    });
    const data = await res.json().catch(() => null);
    if (!data) throw new Error('Google Sheet không phản hồi. Hãy cập nhật mã Apps Script mới.');
    if (data.ok === false) {
      const msg = String(data.error || '');
      if (/không hợp lệ: delete_guests|không được hỗ trợ/i.test(msg)) throw new Error('Mã Apps Script đang dùng là bản cũ, chưa có chức năng xoá. Hãy cập nhật mã Apps Script mới (tab Hệ thống & Đồng bộ).');
      throw new Error(msg || 'Xoá không thành công');
    }
    return data;
  }

  function upsertLocalGuest(payload) {
    const list = readLocalGuests();
    const action = String(payload.action || '');
    if (action === 'set_fields') {
      list.forEach((x) => {
        if (String(x.id) !== String(payload.id)) return;
        if (x.rsvpGuest === undefined) x.rsvpGuest = x.rsvpStatus || 'Chưa phản hồi';
        if (payload.rsvpManual !== undefined) x.rsvpManual = String(payload.rsvpManual || '');
        if (payload.travel !== undefined) x.travel = String(payload.travel || '');
        x.rsvpStatus = x.rsvpGuest && x.rsvpGuest !== 'Chưa phản hồi' ? x.rsvpGuest : (x.rsvpManual || 'Chưa phản hồi');
      });
      writeLocalGuests(list);
      return null;
    }
    if (action === 'set_note') {
      list.forEach((x) => { if (String(x.id) === String(payload.id)) x.note = String(payload.note || ''); });
      writeLocalGuests(list);
      return null;
    }
    if (action === 'set_invited') {
      const ids = new Set((Array.isArray(payload.ids) ? payload.ids : [payload.id]).filter(Boolean).map(String));
      const val = String(payload.status || (payload.invited === true ? 'Đã mời' : 'Chưa mời'));
      list.forEach((x) => { if (ids.has(String(x.id))) x.invited = val; });
      writeLocalGuests(list);
      return null;
    }
    const ts = nowVnStr();
    const side = normalizeSideLabel(payload.side, payload.sourceMode);
    const isNamed = action === 'register_guest' ? true : Boolean(payload.isNamed);
    const type = isNamed ? 'Link riêng' : 'Vãng lai';
    const id = String(payload.id || '').trim();
    const name = String(payload.name || '').trim();
    const nName = normVi(name);

    let idx = -1;
    if (id) idx = list.findIndex((x) => x.id === id);
    if (idx === -1 && nName && type === 'Link riêng' && !id.includes('~')) {
      idx = list.findIndex((x) => x.type === 'Link riêng' && !String(x.id).includes('~') && normVi(x.name) === nName && x.side === side);
    }

    if (idx !== -1) {
      const cur = list[idx];
      if (action === 'register_guest') {
        if (payload.note) cur.note = String(payload.note);
        cur.link = payload.link || cur.link;
        cur.sourceMode = payload.sourceMode || cur.sourceMode;
        cur.updatedAt = ts;
      } else if (action === 'track_open') {
        cur.viewed = 'Đã xem';
        cur.openCount = (Number(cur.openCount) || 0) + 1;
        cur.lastOpen = ts;
        cur.updatedAt = ts;
        if (payload.link && !cur.link) cur.link = payload.link;
        if (payload.sourceMode) cur.sourceMode = payload.sourceMode;
      } else if (action === 'submit_rsvp') {
        if (cur.type === 'Vãng lai' || !cur.name || cur.name.startsWith('Khách vãng lai')) {
          cur.name = name || cur.name;
        }
        if (side !== 'Bản chung' || cur.side === 'Bản chung') cur.side = side;
        cur.viewed = 'Đã xem';
        cur.openCount = Math.max(1, Number(cur.openCount) || 0);
        if (!cur.lastOpen) cur.lastOpen = ts;
        cur.rsvpStatus = payload.status || 'Sẽ tham dự';
        cur.guestCount = payload.count || '1 người';
        cur.wish = payload.wish || '';
        cur.updatedAt = ts;
      }
      list.splice(idx, 1);
      list.unshift(cur);
      writeLocalGuests(list);
      return cur;
    }

    const row = {
      id: id || `${isNamed ? 'K' : 'V'}-${Date.now()}`,
      type,
      side,
      name: name || 'Khách vãng lai (chưa nhập tên)',
      note: action === 'register_guest' ? String(payload.note || '') : '',
      link: String(payload.link || ''),
      viewed: action === 'register_guest' ? 'Chưa xem' : 'Đã xem',
      openCount: action === 'register_guest' ? 0 : 1,
      lastOpen: action === 'register_guest' ? '' : ts,
      rsvpStatus: action === 'submit_rsvp' ? (payload.status || 'Sẽ tham dự') : 'Chưa phản hồi',
      guestCount: action === 'submit_rsvp' ? (payload.count || '1 người') : '',
      wish: action === 'submit_rsvp' ? String(payload.wish || '') : '',
      sourceMode: String(payload.sourceMode || 'both'),
      updatedAt: ts,
      createdAt: ts
    };
    list.unshift(row);
    writeLocalGuests(list);
    return row;
  }

  function isRowAllowedForScope(item, scope) {
    if (scope === 'groom') return item.side === 'Nhà Trai' || item.side === 'Bản chung';
    if (scope === 'bride_only') return item.side === 'Nhà Gái';
    if (scope === 'bride') return item.side === 'Nhà Gái' || item.side === 'Bản chung';
    return true;
  }

  function computeGuestStats(rows) {
    const stats = {
      total: rows.length,
      groom: 0,
      bride: 0,
      both: 0,
      named: 0,
      walkin: 0,
      viewed: 0,
      unviewed: 0,
      attending: 0,
      declined: 0,
      pending: 0,
      estPeople: 0
    };
    rows.forEach((r) => {
      if (r.side === 'Nhà Trai') stats.groom++;
      else if (r.side === 'Nhà Gái') stats.bride++;
      else stats.both++;

      if (r.type === 'Link riêng') stats.named++;
      else stats.walkin++;

      if (r.viewed === 'Đã xem') stats.viewed++;
      else stats.unviewed++;

      if (r.rsvpStatus === 'Sẽ tham dự') {
        stats.attending++;
        stats.estPeople += parseHeadcount(r.guestCount);
      } else if (r.rsvpStatus === 'Rất tiếc bận') {
        stats.declined++;
      } else {
        stats.pending++;
      }
    });
    return stats;
  }

  // Trạng thái mời: yes = Đã mời, no = Chưa mời, missed = Gọi không nghe máy, other = Khác
  function invitedKey(v) {
    const n = normVi(v);
    if (n === 'da moi') return 'yes';
    if (n === 'goi khong nghe may') return 'missed';
    if (n.startsWith('khac')) return 'other';
    return 'no';
  }

  // Lọc + phân trang danh sách khách ngay trên trình duyệt (không cần gọi lại Google Sheet)
  function filterGuestRows(rows, filters = {}, source = 'local') {
    const scope = String(filters.scope || 'all');
    const allRows = (Array.isArray(rows) ? rows : []).filter((item) => isRowAllowedForScope(item, scope));
    const stats = computeGuestStats(allRows);
    const sideFilter = String(filters.side || 'all');
    const typeFilter = String(filters.type || 'all');
    const rsvpFilter = String(filters.rsvp || 'all');
    const viewedFilter = String(filters.viewed || 'all');
    const invitedFilter = String(filters.invited || 'all');
    const q = normVi(filters.q || '');

    const filtered = allRows.filter((item) => {
      if (sideFilter === 'groom' && item.side !== 'Nhà Trai') return false;
      if (sideFilter === 'bride' && item.side !== 'Nhà Gái') return false;
      if (sideFilter === 'both' && item.side !== 'Bản chung') return false;
      if (sideFilter === 'groom_both' && item.side !== 'Nhà Trai' && item.side !== 'Bản chung') return false;
      if (sideFilter === 'bride_both' && item.side !== 'Nhà Gái' && item.side !== 'Bản chung') return false;
      if (typeFilter === 'named' && item.type !== 'Link riêng') return false;
      if (typeFilter === 'walkin' && (item.type === 'Link riêng' || item.type === 'Link lạ')) return false;
      if (typeFilter === 'suspect' && item.type !== 'Link lạ') return false;
      if (viewedFilter === 'yes' && item.viewed !== 'Đã xem') return false;
      if (viewedFilter === 'no' && item.viewed === 'Đã xem') return false;
      if (rsvpFilter === 'attending' && item.rsvpStatus !== 'Sẽ tham dự') return false;
      if (rsvpFilter === 'declined' && item.rsvpStatus !== 'Rất tiếc bận') return false;
      if (rsvpFilter === 'pending' && (item.rsvpStatus === 'Sẽ tham dự' || item.rsvpStatus === 'Rất tiếc bận')) return false;
      if (invitedFilter !== 'all' && invitedKey(item.invited) !== invitedFilter) return false;
      if (q) {
        const hay = normVi(`${item.name} ${item.note || ''} ${item.invited || ''} ${item.travel || ''} ${item.wish} ${item.side} ${item.id}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const pageSize = Math.max(1, Math.min(100, parseInt(filters.pageSize, 10) || 10));
    const totalFiltered = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    const page = Math.max(1, Math.min(totalPages, parseInt(filters.page, 10) || 1));
    const start = (page - 1) * pageSize;
    return {
      ok: true,
      source,
      scopeApplied: true,
      stats,
      page,
      pageSize,
      totalFiltered,
      totalPages,
      items: filtered.slice(start, start + pageSize)
    };
  }

  function queryLocalGuests(filters = {}) {
    return filterGuestRows(readLocalGuests(), filters, 'local');
  }

  // Tải TOÀN BỘ danh sách khách (theo quyền) trong 1 lần gọi -> lọc/chuyển trang tức thì ở trình duyệt
  async function fetchAllSheetGuests(apiUrl, scope = 'all') {
    const clean = String(apiUrl || '').trim();
    if (!clean) return { ok: true, source: 'local', rows: readLocalGuests() };
    const params = (p) => ({ action: 'list_guests', scope, side: 'all', type: 'all', rsvp: 'all', viewed: 'all', invited: 'all', q: '', page: String(p), pageSize: '5000', t: String(Date.now()) });
    const first = await sheetGet(clean, params(1));
    let rows = Array.isArray(first.items) ? first.items.slice() : [];
    // Apps Script bản cũ giới hạn 50 dòng/trang -> tải nốt các trang còn lại song song
    const totalP = Math.min(60, Math.max(1, parseInt(first.totalPages, 10) || 1));
    if (totalP > 1) {
      const rest = await Promise.all(Array.from({ length: totalP - 1 }, (_, i) => sheetGet(clean, params(i + 2))));
      rest.forEach((r) => { if (Array.isArray(r.items)) rows = rows.concat(r.items); });
    }
    rows = rows.filter((r) => isRowAllowedForScope(r, scope)).map((r) => {
      const o = { ...r };
      delete o.tab; delete o.rowIndex; delete o.seq;
      return o;
    });
    return { ok: true, source: 'google_sheet', rows };
  }

  async function sheetGet(apiUrl, paramsObj = {}) {
    const clean = String(apiUrl || '').trim();
    if (!clean) throw new Error('Chưa cấu hình link Google Apps Script');
    const qs = new URLSearchParams(paramsObj);
    const sep = clean.includes('?') ? '&' : '?';
    const res = await fetch(`${clean}${sep}${qs.toString()}`, { method: 'GET', redirect: 'follow' });
    const data = await res.json();
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || `Google Sheet API lỗi HTTP ${res.status}`);
    }
    return data;
  }

  async function sheetPost(apiUrl, payload) {
    // Always mirror locally for instant preview & resilience
    upsertLocalGuest(payload);
    const clean = String(apiUrl || '').trim();
    if (!clean) return { ok: true, localOnly: true };
    try {
      // text/plain avoids CORS preflight OPTIONS so Google Apps Script handles POST cleanly
      const res = await fetch(clean, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({ ok: true }));
      return data;
    } catch (_) {
      // Fallback fire-and-forget no-cors POST if browser restricts cross-origin response
      try {
        await fetch(clean, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });
      } catch (__) {}
      return { ok: true, opaque: true };
    }
  }

  async function pingSheet(apiUrl) {
    return sheetGet(apiUrl, { action: 'ping', t: String(Date.now()) });
  }

  async function listSheetGuests(apiUrl, filters = {}) {
    const clean = String(apiUrl || '').trim();
    if (!clean) return queryLocalGuests(filters);

    const scope = String(filters.scope || 'all');
    const side = String(filters.side || 'all');
    const pageSize = Math.max(1, Math.min(50, parseInt(filters.pageSize, 10) || 10));
    const page = Math.max(1, parseInt(filters.page, 10) || 1);

    if (scope === 'bride_only') {
      const fetchBridePage = (p) =>
        sheetGet(clean, {
          action: 'list_guests',
          scope: 'bride_only',
          side: 'bride',
          type: 'all',
          rsvp: 'all',
          viewed: 'all',
          q: '',
          page: String(p),
          pageSize: '50',
          t: String(Date.now())
        });

      const first = await fetchBridePage(1);
      let allBride = Array.isArray(first.items) ? first.items.slice() : [];
      const totalP = Math.min(20, Math.max(1, parseInt(first.totalPages, 10) || 1));
      if (totalP > 1) {
        const rest = await Promise.all(
          Array.from({ length: totalP - 1 }, (_, i) => fetchBridePage(i + 2))
        );
        rest.forEach((r) => {
          if (Array.isArray(r.items)) allBride = allBride.concat(r.items);
        });
      }

      allBride = allBride.filter((r) => r.side === 'Nhà Gái');
      const stats = computeGuestStats(allBride);

      const typeFilter = String(filters.type || 'all');
      const rsvpFilter = String(filters.rsvp || 'all');
      const viewedFilter = String(filters.viewed || 'all');
      const q = normVi(filters.q || '');

      const filtered = allBride.filter((item) => {
        if (typeFilter === 'named' && item.type !== 'Link riêng') return false;
        if (typeFilter === 'walkin' && item.type !== 'Khách vãng lai') return false;
        if (rsvpFilter === 'attending' && item.rsvpStatus !== 'Sẽ tham dự') return false;
        if (rsvpFilter === 'declined' && item.rsvpStatus !== 'Rất tiếc bận') return false;
        if (rsvpFilter === 'pending' && item.rsvpStatus !== 'Chưa phản hồi') return false;
        if (viewedFilter === 'yes' && item.viewed !== 'Đã xem') return false;
        if (viewedFilter === 'no' && item.viewed === 'Đã xem') return false;
        if (filters.invited === 'yes' && item.invited !== 'Đã mời') return false;
        if (filters.invited === 'no' && item.invited === 'Đã mời') return false;
        if (q) {
          const hay = normVi(`${item.name} ${item.note || ''} ${item.wish} ${item.side} ${item.id}`);
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const totalFiltered = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
      const safePage = Math.max(1, Math.min(totalPages, page));
      const start = (safePage - 1) * pageSize;

      return {
        ok: true,
        source: 'google_sheet',
        stats,
        page: safePage,
        pageSize,
        totalFiltered,
        totalPages,
        items: filtered.slice(start, start + pageSize)
      };
    }

    const baseParams = {
      action: 'list_guests',
      scope,
      side,
      type: filters.type || 'all',
      rsvp: filters.rsvp || 'all',
      viewed: filters.viewed || 'all',
      invited: filters.invited || 'all',
      q: filters.q || '',
      page: String(page),
      pageSize: String(pageSize),
      t: String(Date.now())
    };

    const data = await sheetGet(clean, baseParams);

    // If GAS already applied role scoping natively, return directly
    if (scope === 'all' || data.scopeApplied) {
      return { ...data, source: 'google_sheet' };
    }

    // Backward-compatible guard when user hasn't redeployed updated GAS yet:
    // Fetch only permitted sides (groom+both or bride+both) so the other family's records never leak.
    const ownSide = scope === 'groom' ? 'groom' : 'bride';
    if (side === ownSide || side === 'both') {
      const safeItems = (Array.isArray(data.items) ? data.items : []).filter((r) => isRowAllowedForScope(r, scope));
      return { ...data, items: safeItems, source: 'google_sheet' };
    }

    const [ownRes, bothRes] = await Promise.all([
      sheetGet(clean, { ...baseParams, side: ownSide, page: '1', pageSize: '50' }),
      sheetGet(clean, { ...baseParams, side: 'both', page: '1', pageSize: '50' })
    ]);
    const combined = [...(ownRes.items || []), ...(bothRes.items || [])].filter((r) => isRowAllowedForScope(r, scope));
    const totalFiltered = combined.length;
    const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
    const safePage = Math.max(1, Math.min(totalPages, page));
    const start = (safePage - 1) * pageSize;

    return {
      ok: true,
      source: 'google_sheet',
      stats: computeGuestStats(combined),
      page: safePage,
      pageSize,
      totalFiltered,
      totalPages,
      items: combined.slice(start, start + pageSize)
    };
  }

  // side: 'groom' (thiệp nhà trai) | 'bride' (thiệp nhà gái) | 'all' (thiệp chung)
  async function listSheetWishes(apiUrl, side = 'all') {
    const clean = String(apiUrl || '').trim();
    if (!clean) return { ok: true, wishes: [] };
    try {
      return await sheetGet(clean, { action: 'list_wishes', side: String(side || 'all'), t: String(Date.now()) });
    } catch (_) {
      return { ok: false, wishes: [] };
    }
  }

  window.WeddingStore = {
    DEFAULT_CONFIG,
    DEFAULT_SECTIONS,
    THEMES,
    THEME_CACHE_KEY,
    normalizeTheme,
    TEMPLATES,
    TEMPLATE_CACHE_KEY,
    normalizeTemplate,
    LETTER_SECTIONS,
    LETTER_TIMELINE_ICONS,
    DEFAULT_LETTER,
    normalizeLetter,
    DEFAULT_ALBUM_ITEMS,
    clone,
    mergeConfig,
    normalizeLocks,
    getLockState,
    signGuestId,
    legacyLinkKey,
    isGuestLinkValid,
    getVisibleAlbumItems,
    buildAlbumLayoutPlan,
    loadConfig,
    loadLocalConfig,
    saveLocalConfig,
    clearLocalConfig,
    solarToLunar,
    parseDateParts,
    formatFullAddress,
    formatShortAddressHtml,
    buildMapUrl,
    venueMapUrl,
    buildMapEmbedUrl,
    resolveAsset,
    compressImageFile,
    verifyGitHubToken,
    fetchLatestGitHubConfig,
    publishConfigToGitHub,
    upsertLocalGuest,
    queryLocalGuests,
    sheetGet,
    sheetPost,
    pingSheet,
    listSheetGuests,
    fetchAllSheetGuests,
    filterGuestRows,
    invitedKey,
    listSheetWishes,
    deleteSheetGuests,
    deleteLocalGuests
  };
})();
