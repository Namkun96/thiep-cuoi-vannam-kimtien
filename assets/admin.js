/* ==========================================================================
   CỔNG QUẢN LÝ THIỆP CƯỚI (/quan-ly/) — PORTAL CONSOLE CONTROLLER
   - Luxury Portal Sidebar Tabs (Tổng quan · Nội dung 2 họ · Ảnh & Album ·
     Ẩn/Hiện mục & Xem trước · Khách mời & Google Sheet · Hệ thống)
   - Section Visibility Toggles (13 sections including Timeline) + Live Iframe Preview
   - Smart Adaptive Album Manager (Select photo count 1..12/All, show/hide per photo,
     drag-drop multi upload, reorder, captions, automatic gap-free layout preview)
   - 100% Google Sheet Apps Script RSVP/Guest Sync + Optional Supabase RBAC + GitHub Sync
   ========================================================================== */

(() => {
  'use strict';

  const WS = window.WeddingStore;
  const SB = window.WeddingSupabase;
  const BASE = '..';
  const HISTORY_KEY = 'thiep_cuoi_guest_link_history_v1';
  const GH_TOKEN_KEY = 'thiep_cuoi_gh_token_v1';

  const $ = (id) => document.getElementById(id);

  const FEATURED_SLOTS = [
    { key: 'hero', label: 'Ảnh bìa đầu trang (Hero)', sub: 'Khung mở đầu toàn màn hình', scope: 'both' },
    { key: 'polaroidGroom', label: 'Ảnh Polaroid Chú Rể', sub: 'Khung “The Groom”', scope: 'groom' },
    { key: 'polaroidBride', label: 'Ảnh Polaroid Cô Dâu', sub: 'Khung “The Bride”', scope: 'bride' },
    { key: 'vinylLabel', label: 'Ảnh tâm đĩa nhạc Vinyl', sub: 'Ảnh tròn giữa đĩa nhạc', scope: 'both' },
    { key: 'footerBg', label: 'Ảnh nền lời cảm ơn', sub: 'Ảnh nền mục “Thank you!”', scope: 'both' }
  ];

  const SECTION_TOGGLE_DEFS = [
    { key: 'door', title: 'Cửa mở dấu sáp 囍 (Màn mở thiệp)', desc: 'Hiệu ứng mở đôi cánh cửa đỏ trước khi vào ảnh bìa chính.', tag: 'Mở đầu' },
    { key: 'envelope', title: 'Phong bì tự mở & Đếm ngược (Countdown)', desc: 'Phong bì đỏ mở thư mời kèm đồng hồ đếm ngược ngày cưới.', tag: 'Mở đầu' },
    { key: 'families', title: 'Thông tin 2 họ, Lời mời & Bản đồ Maps', desc: 'Tên phụ huynh, ngày giờ tiệc/lễ, địa chỉ và bản đồ chỉ đường.', tag: 'Chính' },
    { key: 'ceremony', title: 'Hiển thị Lễ Thành Hôn / Lễ Vu Quy', desc: 'Bật/tắt phần thời gian & đánh dấu lịch Lễ Thành Hôn (Nhà Trai), Lễ Vu Quy (Nhà Gái) và thiệp chung. Mặc định đang tắt.', tag: 'Lễ chính', highlight: true },
    { key: 'story', title: 'Câu chuyện & Ảnh Polaroid Cô Dâu – Chú Rể', desc: 'Khung ảnh Polaroid đôi kèm lời nhắn yêu thương.', tag: 'Câu chuyện' },
    { key: 'calendar', title: 'Lịch tháng “Save the date”', desc: 'Lịch tháng đánh dấu trái tim ngày tiệc cưới và ngày lễ chính.', tag: 'Lịch trình' },
    { key: 'timeline', title: 'Lịch trình chi tiết (Timeline)', desc: 'Trục thời gian các mốc đón khách, khai tiệc, lễ thành hôn / vu quy.', tag: 'Timeline', highlight: true },
    { key: 'dresscode', title: 'Gợi ý trang phục (Dress code)', desc: 'Bảng màu trang phục tham dự (Kem, Be, Đỏ rượu, Đen).', tag: 'Lịch trình' },
    { key: 'vinyl', title: 'Đĩa nhạc xoay Vinyl (Beautiful in White)', desc: 'Khối đĩa nhạc phát nhạc nền tương tác ở giữa thiệp.', tag: 'Âm nhạc' },
    { key: 'album', title: 'Album ảnh cưới (“Our Album”)', desc: 'Bộ sưu tập ảnh cưới tự động điều chỉnh bố cục theo số ảnh chọn.', tag: 'Album' },
    { key: 'rsvp', title: 'Form xác nhận tham dự (RSVP) & Sổ lời chúc', desc: 'Khách xác nhận đi hay bận và gửi lời chúc trực tiếp về Google Sheet.', tag: 'Google Sheet' },
    { key: 'gift', title: 'Hộp mừng cưới & Mã QR chuyển khoản', desc: 'Hiển thị nút mở mã QR mừng cưới Nhà Trai & Nhà Gái.', tag: 'Mừng cưới' },
    { key: 'footer', title: 'Lời cảm ơn cuối trang (“Thank you!”)', desc: 'Khối cảm ơn nền ảnh điện ảnh và thanh tên cặp đôi cuối trang.', tag: 'Kết thúc' }
  ];

  // Mẫu 2 · Thiệp Thư Ren Đỏ Đô — ảnh & các mục riêng
  const LETTER_FEATURED_SLOTS = [
    { key: 'letterCover', fallback: 'hero', label: 'Ảnh khung “Save the Date”', sub: 'Ảnh dọc trong khung viền đỏ đô đầu thiệp', scope: 'both' },
    { key: 'letterWide', fallback: 'hero', label: 'Ảnh ngang giữa thiệp', sub: 'Ảnh tràn viền sau phần Hôn lễ cử hành', scope: 'both' },
    { key: 'polaroidGroom', label: 'Ảnh Polaroid Chú Rể', sub: 'Khung Love Story “Chú Rể”', scope: 'groom' },
    { key: 'polaroidBride', label: 'Ảnh Polaroid Cô Dâu', sub: 'Khung Love Story “Cô Dâu”', scope: 'bride' },
    { key: 'letterThanks', fallback: 'rsvpThanks', label: 'Ảnh lời cảm ơn cuối thiệp', sub: 'Ảnh nền mục “Thank you!”', scope: 'both' }
  ];

  const LETTER_TOGGLE_DEFS = [
    { key: 'cover', title: 'Phong bì ren & dấu sáp (Màn mở thiệp)', desc: 'Phong bì đỏ đô có ren, dấu sáp và tên khách mời — chạm để mở thiệp.', tag: 'Mở đầu' },
    { key: 'saveDate', title: '“Save the Date” & ảnh khung', desc: 'Ảnh cưới trong khung viền, tên hai bạn và ngày cưới.', tag: 'Mở đầu' },
    { key: 'announce', title: 'Thiệp báo tin lễ thành hôn', desc: 'Đôi thiên nga, phong bì đỏ, bó hoa và tấm thiệp ren ghi tên hai bạn.', tag: 'Chính' },
    { key: 'ceremony', title: 'Hôn lễ cử hành (Lễ Thành Hôn / Vu Quy)', desc: 'Giờ, thứ, ngày dương & âm của lễ chính theo từng nhà.', tag: 'Lễ chính', highlight: true },
    { key: 'widePhoto', title: 'Ảnh ngang tràn viền', desc: 'Một ảnh cưới lớn giữa thiệp.', tag: 'Ảnh' },
    { key: 'families', title: 'Thông tin Nhà Trai & Nhà Gái', desc: 'Tên phụ huynh và địa chỉ hai gia đình.', tag: 'Chính' },
    { key: 'party', title: 'Bữa cơm thân mật & Chỉ đường', desc: 'Giờ tiệc, ngày lớn, âm lịch, địa chỉ và nút “Xem chỉ đường”.', tag: 'Chính' },
    { key: 'calendar', title: 'Lịch tháng viền ren', desc: 'Lịch tháng nền đỏ đô, trái tim đánh dấu ngày cưới.', tag: 'Lịch trình' },
    { key: 'timeline', title: 'Timeline đường cong', desc: 'Các mốc thời gian trong ngày cưới — sửa ở mục “Nội dung Mẫu 2”.', tag: 'Timeline', highlight: true },
    { key: 'loveStory', title: 'Love Story & ảnh Polaroid', desc: 'Nền đỏ đô, ảnh Chú Rể – Cô Dâu và đoạn câu chuyện tình yêu.', tag: 'Câu chuyện' },
    { key: 'countdown', title: 'Đếm ngược thời gian', desc: 'Ô đếm ngày, giờ, phút, giây tới ngày cưới.', tag: 'Lịch trình' },
    { key: 'album', title: 'Album hình cưới (2 cột)', desc: 'Dùng chung danh sách ảnh ở tab “Ảnh cưới & Album”.', tag: 'Album' },
    { key: 'rsvp', title: 'Form gửi lời chúc & xác nhận', desc: 'Khách gửi lời chúc, xác nhận tham dự về Google Sheet.', tag: 'Google Sheet' },
    { key: 'gift', title: 'Nút “Gửi mừng cưới” (Mã QR)', desc: 'Mở hộp QR chuyển khoản. Bật/tắt riêng từng nhà vẫn ở tab Nội dung 2 họ.', tag: 'Mừng cưới' },
    { key: 'thanks', title: 'Lời cảm ơn “Thank you!”', desc: 'Ảnh cuối thiệp phủ lớp đỏ đô và lời cảm ơn.', tag: 'Kết thúc' },
    { key: 'hearts', title: 'Hiệu ứng tim rơi', desc: 'Những trái tim đỏ nhỏ rơi nhẹ suốt thiệp.', tag: 'Hiệu ứng' },
    { key: 'rsvpNote', title: 'Dòng nhắc “Xác nhận tham dự”', desc: 'Dải ghi chú nổi có hiệu ứng ở đầu/cuối màn hình, bấm vào sẽ tới form xác nhận. Tự ẩn khi khách đã gửi xác nhận.', tag: 'Google Sheet', highlight: true }
  ];

  const LETTER_TEXT_FIELDS = [
    { key: 'coverTitle', label: 'Chữ trên phong bì', rows: 1 },
    { key: 'announceTitle', label: 'Tiêu đề thiệp báo tin', rows: 2 },
    { key: 'partyLead', label: 'Lời mời bữa cơm thân mật', rows: 2 },
    { key: 'loveStory', label: 'Câu chuyện tình yêu (Love Story)', rows: 6 },
    { key: 'albumIntro', label: 'Lời dẫn Album', rows: 3 },
    { key: 'rsvpIntro', label: 'Lời dẫn form xác nhận', rows: 2 },
    { key: 'rsvpNote', label: 'Dòng nhắc xác nhận tham dự ({khach} = tên khách mời)', rows: 2 },
    { key: 'thanks', label: 'Lời cảm ơn cuối thiệp', rows: 3 }
  ];

  const isLetter = () => WS.normalizeTemplate(draft.template) === 'letter';
  function ensureLetter() {
    draft.letter = WS.normalizeLetter(draft.letter);
    return draft.letter;
  }

  const ALBUM_COUNT_PRESETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 0];

  let vnUnits = [];
  let draft = WS.clone(WS.DEFAULT_CONFIG);
  let activeTab = 'OVERVIEW';
  let activeSide = 'groom';
  let pendingPhotoSlot = null;
  let lastSideCreated = 'nha-trai';
  let previewInitialized = false;
  let previewReady = false;
  let dirty = {
    groom: false,
    bride: false,
    coupleNames: false,
    sections: false,
    theme: false,
    letter: false,
    locks: false,
    albumConfig: false,
    sheet: false,
    supabase: false,
    photoKeys: new Set(),
    albumIndices: new Set(),
    forceFullReplace: false
  };

  let authState = {
    mode: 'open_admin',
    role: 'admin',
    session: null,
    profile: null,
    remoteGhToken: '',
    firstAdminRegMode: false
  };

  const DB_PAGE_SIZE = 10;
  let dbState = {
    selected: new Set(),
    side: 'all',
    type: 'all',
    viewed: 'all',
    rsvp: 'all',
    invited: 'all',
    q: '',
    page: 1,
    pageSize: (() => { const n = parseInt(localStorage.getItem('admin_db_page_size') || '10', 10); return [10, 20, 50].includes(n) ? n : 10; })(),
    cache: null, // { rows, source, error } — toàn bộ danh sách khách tải 1 lần, lọc & chuyển trang tại chỗ
    lastResult: null
  };
  let dbSearchTimer = null;

  function resetDirty() {
    dirty = {
      groom: false,
      bride: false,
      coupleNames: false,
      sections: false,
      theme: false,
      letter: false,
      locks: false,
      albumConfig: false,
      sheet: false,
      supabase: false,
      photoKeys: new Set(),
      albumIndices: new Set(),
      forceFullReplace: false
    };
    updateDirtyIndicator();
  }

  function hasAnyUnsavedChanges() {
    return (
      dirty.groom ||
      dirty.bride ||
      dirty.coupleNames ||
      dirty.sections ||
      dirty.theme ||
      dirty.letter ||
      dirty.albumConfig ||
      dirty.sheet ||
      dirty.supabase ||
      dirty.photoKeys.size > 0 ||
      dirty.albumIndices.size > 0 ||
      dirty.forceFullReplace
    );
  }

  function updateDirtyIndicator() {
    const isDirty = hasAnyUnsavedChanges();
    const dot = $('saveDirtyDot');
    const txt = $('saveDirtyText');
    if (dot) dot.classList.toggle('dirty', isDirty);
    if (txt) {
      txt.textContent = isDirty
        ? 'Bạn có thay đổi chưa lưu — bấm nút Lưu bên phải để cập nhật lên thiệp!'
        : 'Mọi thay đổi đều xem trước tức thì — bấm Lưu để xuất bản lên thiệp chính';
    }
  }

  function markDraftChanged(scrollToSection) {
    updateDirtyIndicator();
    updateOverviewCards();
    postDraftToPreview(scrollToSection);
  }

  function getRoleScope() {
    if (authState.role === 'groom') return 'groom';
    if (authState.role === 'bride') return 'bride'; // Nhà Gái + Bản chung
    return 'all';
  }

  function encodeTokenHash(tok) {
    return btoa(tok).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeTokenHash(encoded) {
    try {
      const norm = encoded.replace(/-/g, '+').replace(/_/g, '/');
      const pad = norm.length % 4 ? '='.repeat(4 - (norm.length % 4)) : '';
      return atob(norm + pad);
    } catch (_) {
      return '';
    }
  }

  const COPY_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  const MSG_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="13" y2="13"/></svg>';
  const EXT_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
  const EYE_ON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  const UP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>';
  const DOWN_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>';
  const TRASH_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

  function showToast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(window._adminToastTimer);
    window._adminToastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
  }

  function normVi(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .trim();
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise((resolve) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      ta.remove();
      resolve();
    });
  }

  /* =========================================================================
     0. PORTAL TAB NAVIGATION & OVERVIEW SUMMARY
     ========================================================================= */
  function setActivePortalTab(tabKey) {
    if (authState.role === 'bride') {
      tabKey = 'GUESTS';
    } else if (tabKey === 'SYSTEM' && authState.role !== 'admin') {
      tabKey = 'OVERVIEW';
    }
    activeTab = tabKey;
    document.querySelectorAll('[data-portal-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.portalTab === tabKey);
    });
    document.querySelectorAll('[data-tab-panel]').forEach((panel) => {
      panel.classList.toggle('hidden', panel.dataset.tabPanel !== tabKey);
    });

    if (tabKey === 'LAYOUT') {
      ensureLivePreviewLoaded();
      renderSectionToggles();
    } else if (tabKey === 'MEDIA') {
      renderAllPhotoSlots();
    } else if (tabKey === 'OVERVIEW') {
      updateOverviewCards();
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initPortalTabs() {
    document.querySelectorAll('[data-portal-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setActivePortalTab(btn.dataset.portalTab));
    });
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setActivePortalTab(btn.dataset.jumpTab));
    });
  }

  function updateOverviewCards() {
    const visibleAlbum = WS.getVisibleAlbumItems(draft);
    const sec = { ...WS.DEFAULT_SECTIONS, ...(draft.sections || {}) };
    const enabledSections = SECTION_TOGGLE_DEFS.filter((s) => sec[s.key] !== false).length;

    if ($('navAlbumBadge')) {
      $('navAlbumBadge').textContent = sec.album === false ? 'Ẩn' : String(visibleAlbum.length);
    }
    if ($('ovAlbumSummary')) {
      $('ovAlbumSummary').textContent = sec.album === false ? 'Đang ẩn' : `${visibleAlbum.length} ảnh`;
    }
    if ($('ovSectionSummary')) {
      const tlState = sec.timeline === false ? ' · Đã ẩn Timeline' : ' · Có Timeline';
      $('ovSectionSummary').textContent = `${enabledSections}/${SECTION_TOGGLE_DEFS.length} mục bật${tlState}`;
    }

    renderThreeLinksList();
  }

  function renderThreeLinksList() {
    const container = $('threeLinksContainer');
    if (!container) return;
    const root = getSiteRootUrl();
    const links = [
      { key: 'both', label: 'Bản chung (Đầy đủ Nhà Trai & Nhà Gái)', url: root },
      { key: 'nha-trai', label: 'Thiệp Nhà Trai (Chú rể Nguyễn Văn Nam)', url: `${root}nha-trai/` },
      { key: 'nha-gai', label: 'Thiệp Nhà Gái (Cô dâu Nguyễn Thị Kim Tiến)', url: `${root}nha-gai/` }
    ].filter((l) => isLinkSideAllowed(l.key));

    container.innerHTML = links.map((l) => `
      <div class="link-row-item">
        <div>
          <span class="link-row-title">${escHtml(l.label)}</span>
          <code class="link-row-url">${escHtml(l.url)}</code>
        </div>
        <div class="link-row-actions">
          <a href="${escHtml(l.url)}" target="_blank" rel="noopener" class="btn btn-outline btn-xs">Mở xem ↗</a>
          <button type="button" class="btn btn-soft btn-xs" data-quick-copy="${escHtml(l.url)}" data-quick-label="${escHtml(l.label)}">Sao chép</button>
        </div>
      </div>
    `).join('');
  }

  /* =========================================================================
     1. PERSONALIZED GUEST LINK GENERATOR
     ========================================================================= */
  function getSiteRootUrl() {
    try {
      const u = new URL('../', window.location.href);
      return u.href.replace(/index\.html$/i, '');
    } catch (_) {
      return 'https://thiepcuoi-vannam-kimtien.com/';
    }
  }

  function genGuestId() {
    return `K-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`;
  }

  function formatGuestNameForUrl(guestName) {
    return String(guestName || '')
      .trim()
      .replace(/\s*&\s*/g, ' và ')
      .replace(/[?#/%+]+/g, ' ')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function buildDeterministicGuestId(sidePath, guestName) {
    const slug = normVi(guestName)
      .replace(/\s*&\s*/g, ' va ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'khach';
    return `K-${sidePath || 'both'}-${slug}`;
  }

  // Khách trùng tên: mã khách thêm "~2", "~3"... và link thêm &so=2 (thiệp vẫn hiện đúng tên)
  function exactName(n) {
    return String(n || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  // Nhãn "trùng tên #n" chỉ hiện khi thật sự có khách khác cùng tên (giống cả dấu)
  function dupBadgeNo(item) {
    const n = dupNumberFromId(item.id);
    if (!n) return 0;
    const base = String(item.id).replace(/~\d+$/, '');
    const rows = (dbState.cache && dbState.cache.rows) || [];
    const twin = rows.some((r) => r.id !== item.id && (r.id === base || String(r.id).startsWith(`${base}~`)) && exactName(r.name) === exactName(item.name || item.guest));
    return twin ? n : 0;
  }
  function dupNumberFromId(id) {
    const m = String(id || '').match(/~(\d+)$/);
    return m ? parseInt(m[1], 10) : 0;
  }
  function buildGuestUrl(sidePath, guestName, dupNo = 0) {
    const root = getSiteRootUrl();
    const path = sidePath === 'both' ? '' : `${sidePath}/`;
    const cleanName = formatGuestNameForUrl(guestName);
    if (!cleanName) return `${root}${path}`;
    // &ma= : mã kiểm tra, khách tự sửa tên trên link sẽ bị chặn
    const n = parseInt(dupNo, 10) || 0;
    const id = buildDeterministicGuestId(sidePath, guestName) + (n >= 2 ? `~${n}` : '');
    const ma = WS.signGuestId(id);
    return `${root}${path}?moi=${cleanName}${n >= 2 ? `&so=${n}` : ''}&ma=${ma}`;
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function saveHistory(arr) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(arr.slice(0, 15)));
    } catch (_) {}
  }

  function isLinkSideAllowed(side) {
    if (authState.role === 'groom') return side === 'nha-trai' || side === 'both';
    if (authState.role === 'bride') return side === 'nha-gai';
    return true;
  }

  // Tạo link: thêm quyền tạo link chung (2 họ) cho cả tài khoản Nhà Trai & Nhà Gái
  function canCreateLinkSide(side) {
    return isLinkSideAllowed(side) || side === 'both';
  }

  // Lịch sử link: gộp link tạo trên máy này + mọi link khách có tên trên Google Sheet
  // (để cô dâu/chú rể dùng máy khác vẫn thấy đủ các link đã tạo)
  function collectHistoryItems() {
    const out = [];
    const seen = new Set();
    const sheetIds = dbState.cache && dbState.cache.source !== 'local' && !dbState.cache.error && Array.isArray(dbState.cache.rows)
      ? new Set(dbState.cache.rows.map((r) => String(r.id || '')))
      : null;
    loadHistory().forEach((item) => {
      if (!canCreateLinkSide(item.side)) return;
      const id = item.gid || buildDeterministicGuestId(item.side, item.guest);
      if (sheetIds && !sheetIds.has(String(id))) return; // khách đã bị xoá khỏi Google Sheet
      if (seen.has(id)) return;
      seen.add(id);
      out.push({ id, guest: item.guest, side: item.side, url: item.url, note: item.note || '', createdAt: item.ts ? vnNowStr(new Date(item.ts)) : '' });
    });
    const rows = dbState.cache && Array.isArray(dbState.cache.rows) ? dbState.cache.rows : [];
    rows.forEach((r) => {
      if (r.type !== 'Link riêng' || !r.id || seen.has(String(r.id))) return;
      const inv = inviteInfoForItem(r);
      if (!inv || !canCreateLinkSide(inv.mode)) return;
      seen.add(String(r.id));
      const cached = out.find((x) => x.id === r.id);
      if (cached) return;
      out.push({ id: String(r.id), guest: inv.name, side: inv.mode, url: inv.url, note: r.note || '', createdAt: r.createdAt || '' });
    });
    // bổ sung ghi chú mới nhất từ Sheet cho link tạo trên máy này
    out.forEach((x) => {
      const r = rows.find((y) => String(y.id) === x.id);
      if (!r) return;
      if (!x.note && r.note) x.note = r.note;
      if (r.createdAt) x.createdAt = r.createdAt; // ngày tạo trên Sheet là chuẩn
    });
    return out;
  }

  function renderHistory() {
    const list = collectHistoryItems();
    const wrap = $('linkHistoryWrap');
    const container = $('linkHistoryList');
    if (!wrap || !container) return;
    wrap.classList.remove('hidden');
    if ($('linkHistoryCount')) $('linkHistoryCount').textContent = `(${list.length})`;
    if (!list.length) {
      container.innerHTML = '<div class="lock-guest-empty">Chưa có link khách mời nào. Nhập tên khách ở trên rồi bấm tạo link.</div>';
      return;
    }
    container.innerHTML = list.map((item) => {
      const sideLabel = item.side === 'nha-trai' ? 'Nhà Trai' : (item.side === 'nha-gai' ? 'Nhà Gái' : 'Bản 2 họ');
      return `
        <div class="history-item">
          <div class="history-meta">
            <div class="history-name">${escHtml(item.guest)}${dupBadgeNo(item) ? ` <span class="grc-dup-badge">#${dupBadgeNo(item)}</span>` : ''} <span style="color:var(--gold); font-weight:600; font-size:11.5px;">· ${sideLabel}</span></div>
            ${item.createdAt ? `<div class="history-date">Ngày tạo: ${escHtml(fmtVnTime(item.createdAt))}</div>` : ''}
            ${item.note ? `<div class="history-note">📝 ${escHtml(item.note)}</div>` : ''}
            <div class="history-sub">${escHtml(item.url)}</div>
          </div>
          <div class="history-actions">
            <button type="button" class="mini-icon-btn" data-hist-url="${escHtml(item.url)}" data-hist-guest="${escHtml(item.guest)}" title="Copy link">${COPY_SVG}</button>
            <button type="button" class="mini-icon-btn" data-hist-invite="${escHtml(item.url)}" data-hist-guest="${escHtml(item.guest)}" data-hist-side="${escHtml(item.side)}" title="Copy tin nhắn mời">${MSG_SVG}</button>
            <a href="${escHtml(item.url)}" target="_blank" rel="noopener" class="mini-icon-btn" title="Mở thiệp">${EXT_SVG}</a>
            ${lockBtnHtml(item.id, item.guest, item.side)}
          </div>
        </div>
      `;
    }).join('');
  }

  /* ---------- Mẫu tin nhắn mời tự động theo danh xưng khách ---------- */
  const KIN_WORDS = ['bạn', 'em', 'anh', 'chị', 'bác', 'cậu', 'dì', 'chú', 'cô', 'mợ', 'thím', 'dượng', 'ông', 'bà'];
  const capFirst = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
  function lowerKin(word) {
    const w = String(word || '').toLowerCase();
    return KIN_WORDS.includes(w) ? w : word;
  }
  function parseGuestForInvite(rawName) {
    let name = String(rawName || '').trim().replace(/\s+/g, ' ');
    let withFamily = false;
    const famRe = /\s*(?:,|-)?\s*(?:và|&|\+|cùng|va)\s+(?:cả\s+)?(?:gia\s*đình|gia\s*dinh|gđ|gd)\.?\s*$/i;
    if (famRe.test(name)) { withFamily = true; name = name.replace(famRe, '').trim(); }
    const words = name.split(' ').filter(Boolean);
    const first = (words[0] || '').toLowerCase();
    if (!KIN_WORDS.includes(first)) {
      return { type: 'friend', display: name || 'bạn', title: '', withFamily };
    }
    if (first === 'bạn') {
      const rest = words.slice(1).join(' ');
      return { type: 'friend', display: rest || 'bạn', title: '', withFamily };
    }
    // Danh xưng = các từ xưng hô đứng đầu (VD "Cô chú Hải" -> "cô chú") + xưng hô sau "và/&" (VD "Anh Minh & Chị Lan" -> "anh chị")
    const titles = [];
    for (const w of words) { const lw = w.toLowerCase(); if (KIN_WORDS.includes(lw) && lw !== 'bạn') titles.push(lw); else break; }
    const pairRe = /(?:&|\bvà\b|\+)\s*(\S+)/gi;
    let mm;
    while ((mm = pairRe.exec(name))) { const lw = mm[1].toLowerCase(); if (KIN_WORDS.includes(lw) && lw !== 'bạn' && !titles.includes(lw)) titles.push(lw); }
    const display = name.replace(/\s*&\s*/g, ' và ')
      .replace(/(^|\svà\s|\s\+\s)(\S+)/gi, (m0, pre, w) => pre + lowerKin(w));
    const title = titles.join(' ');
    let type = 'elder';
    if (first === 'em') type = 'junior';
    else if (first === 'anh' || first === 'chị') type = 'senior';
    return { type, display, title, withFamily };
  }
  function fmtInviteTime(dateStr, timeStr) {
    const p = String(dateStr || '').split('-').map(Number);
    if (p.length !== 3 || !p[0]) return '';
    const d = new Date(p[0], p[1] - 1, p[2]);
    const wd = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][d.getDay()];
    const [hh, mi] = String(timeStr || '').split(':');
    const time = hh ? `${Number(hh)}h${mi && mi !== '00' ? mi : ''}` : '';
    const dd = String(p[2]).padStart(2, '0');
    const mo = String(p[1]).padStart(2, '0');
    return `${time ? time + ', ' : ''}${wd} ngày ${dd}/${mo}/${p[0]}`;
  }
  function fmtWeddingDays(sideCfg) {
    const ds = [sideCfg.partyDate, sideCfg.ceremonyDate].filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || ''))).sort();
    if (!ds.length) return '';
    const parts = (x) => x.split('-');
    const [y1, m1, d1] = parts(ds[0]);
    const [y2, m2, d2] = parts(ds[ds.length - 1]);
    if (ds[0] === ds[ds.length - 1]) return `${d1}/${m1}/${y1}`;
    if (y1 === y2 && m1 === m2) return `${d1}-${d2}/${m1}/${y1}`;
    return `${d1}/${m1}${y1 !== y2 ? '/' + y1 : ''} - ${d2}/${m2}/${y2}`;
  }
  function buildInviteMessage(side, guestName, url) {
    // Link chung: tài khoản cô dâu gửi thì lấy giờ & xưng hô Nhà Gái, còn lại theo Nhà Trai
    const brideVoice = side === 'nha-gai' || (side === 'both' && authState.role === 'bride');
    const sideCfg = (brideVoice ? draft.bride : draft.groom) || {};
    const g = parseGuestForInvite(guestName);
    const days = fmtWeddingDays(sideCfg);
    const when = fmtInviteTime(sideCfg.partyDate, sideCfg.partyTime);
    const fam = g.withFamily ? ' cùng gia đình' : '';
    const meal = `tới chung vui và dự bữa cơm thân mật cùng gia đình`;
    const at = when ? ` vào lúc ${when}` : '';
    // Người gửi: thiệp Nhà Trai = chú rể (anh), thiệp Nhà Gái = cô dâu (chị) khi khách là em
    const elderSelf = brideVoice ? 'chị' : 'anh';
    let self, lines;
    if (g.type === 'junior') {
      self = elderSelf;
      lines = [
        `Mời ${g.display}${fam} ${meal} ${self}${at}.`,
        `${capFirst(self)} xin phép gửi thiệp mời online. Em xem và xác nhận giúp ${self} nhé:`,
        url,
        `Cảm ơn em nhiều ❤️`
      ];
    } else if (g.type === 'senior') {
      self = 'em';
      const t = g.title || 'anh';
      lines = [
        `Em mời ${g.display}${fam} ${meal} em${at}.`,
        `Em xin phép gửi thiệp mời online. ${capFirst(t)} xem và xác nhận giúp em ạ:`,
        url,
        `Em cảm ơn ${t} nhiều ❤️`
      ];
    } else if (g.type === 'elder') {
      self = 'cháu';
      const t = g.title || 'bác';
      lines = [
        `Cháu mời ${g.display}${fam} ${meal} cháu${at}.`,
        `Cháu xin phép gửi thiệp mời online. ${capFirst(t)} xem và xác nhận giúp cháu ạ:`,
        url,
        `Cháu cảm ơn ${t} nhiều ạ ❤️`
      ];
    } else {
      self = 'mình';
      lines = [
        `Mời ${g.display}${fam} ${meal} mình${at}.`,
        `Mình xin phép gửi thiệp mời online. ${capFirst(g.display)} xem và xác nhận giúp mình nhé:`,
        url,
        `Cảm ơn ${g.display} nhiều ❤️`
      ];
    }
    const intro = days ? `Ngày ${days} gia đình có tổ chức đám cưới cho ${self}.` : '';
    return [intro ? `${intro} ${lines[0]}` : lines[0], ...lines.slice(1)].join('\n');
  }
  /* ---------- Trạng thái mời (cột TrangThaiMoi): Đã mời / Chưa mời / Gọi không nghe máy / Khác ---------- */
  const INVITED_OPTS = [
    { key: 'no', label: 'Chưa mời' },
    { key: 'yes', label: 'Đã mời' },
    { key: 'missed', label: 'Gọi không nghe máy' },
    { key: 'other', label: 'Khác' }
  ];
  function invitedDetail(v) {
    return String(v || '').replace(/^khác\s*:?\s*/i, '').trim();
  }
  function invitedControlHtml(item) {
    const key = WS.invitedKey(item.invited);
    const id = escHtml(item.id);
    const detail = key === 'other' ? invitedDetail(item.invited) : '';
    return `
      <div class="grc-invited is-${key}">
        <span class="grc-invited-lbl">Trạng thái mời</span>
        <select class="grc-invited-sel" data-db-invited="${id}" aria-label="Trạng thái mời">
          ${INVITED_OPTS.map((o) => `<option value="${o.key}" ${o.key === key ? 'selected' : ''}>${o.label}</option>`).join('')}
        </select>
        <input type="text" class="grc-invited-other${key === 'other' ? '' : ' hidden'}" data-db-invited-other="${id}" maxlength="200" placeholder="Nhập chi tiết (VD: hẹn gọi lại tối nay)..." value="${escHtml(detail)}" />
      </div>`;
  }
  // Trạng thái tham dự tự chọn + cách di chuyển (lưu cột RSVPTuChon / DiChuyen)
  const RSVP_MANUAL_OPTS = ['Chưa phản hồi', 'Sẽ tham dự', 'Rất tiếc bận'];
  const TRAVEL_OPTS = [['', 'Chưa chọn'], ['Tự di chuyển', 'Tự di chuyển'], ['Đi chung xe', 'Đi chung xe']];
  // Trạng thái khách tự tích trên thiệp ('' nếu khách chưa phản hồi)
  function guestRsvpOf(item) {
    const g = String(item.rsvpGuest !== undefined ? item.rsvpGuest : (item.rsvpStatus || '')).trim();
    return g && g !== 'Chưa phản hồi' ? g : '';
  }
  function combineRsvp(guest, manual) {
    return guest && guest !== 'Chưa phản hồi' ? guest : (manual || 'Chưa phản hồi');
  }
  function attendControlHtml(item) {
    const id = escHtml(item.id);
    const manual = item.rsvpManual || 'Chưa phản hồi';
    const guest = guestRsvpOf(item);
    const mCls = manual === 'Sẽ tham dự' ? 'is-yes' : (manual === 'Rất tiếc bận' ? 'is-no' : '');
    const tCls = item.travel ? 'is-set' : '';
    return `
      <div class="grc-attend">
        <label class="grc-attend-item ${mCls}">
          <span class="grc-invited-lbl">Tham dự (tôi chọn)</span>
          <select class="grc-invited-sel" data-db-rsvp-manual="${id}" aria-label="Trạng thái tham dự tự chọn">
            ${RSVP_MANUAL_OPTS.map((o) => `<option value="${o}" ${o === manual ? 'selected' : ''}>${o}</option>`).join('')}
          </select>
        </label>
        <label class="grc-attend-item ${tCls}">
          <span class="grc-invited-lbl">Di chuyển</span>
          <select class="grc-invited-sel" data-db-travel="${id}" aria-label="Cách di chuyển">
            ${TRAVEL_OPTS.map(([v, l]) => `<option value="${v}" ${v === (item.travel || '') ? 'selected' : ''}>${l}</option>`).join('')}
          </select>
        </label>
        ${guest ? `<p class="grc-attend-hint">Khách đã tự xác nhận trên thiệp: <strong>${escHtml(guest)}</strong> — trạng thái chung ưu tiên theo khách.</p>` : ''}
      </div>`;
  }
  async function saveGuestFields(id, fields) {
    const row = dbState.cache ? dbState.cache.rows.find((x) => String(x.id) === String(id)) : null;
    const prev = row ? { rsvpManual: row.rsvpManual, travel: row.travel, rsvpStatus: row.rsvpStatus, rsvpGuest: row.rsvpGuest } : null;
    if (row) {
      if (row.rsvpGuest === undefined) row.rsvpGuest = row.rsvpStatus || 'Chưa phản hồi';
      if (fields.rsvpManual !== undefined) row.rsvpManual = fields.rsvpManual === 'Chưa phản hồi' ? '' : fields.rsvpManual;
      if (fields.travel !== undefined) row.travel = fields.travel;
      row.rsvpStatus = combineRsvp(row.rsvpGuest, row.rsvpManual);
      renderGuestDbFromCache();
    }
    const payload = { action: 'set_fields', id };
    if (fields.rsvpManual !== undefined) payload.rsvpManual = fields.rsvpManual === 'Chưa phản hồi' ? '' : fields.rsvpManual;
    if (fields.travel !== undefined) payload.travel = fields.travel;
    try {
      const res = await WS.sheetPost(draft.sheetApiUrl, payload);
      if (res && res.ok === false) {
        const oldScript = /không hợp lệ|không được hỗ trợ/i.test(String(res.error || ''));
        throw new Error(oldScript ? 'Apps Script chưa được cập nhật bản mới (bản 11)' : (res.error || 'Lỗi không xác định'));
      }
      showToast(fields.travel !== undefined ? 'Đã lưu cách di chuyển' : 'Đã lưu trạng thái tham dự');
    } catch (err) {
      if (row && prev) { Object.assign(row, prev); renderGuestDbFromCache(); }
      showToast(`Chưa lưu được: ${err.message}`);
    }
  }
  function invitedValueFor(key, detail) {
    if (key === 'yes') return 'Đã mời';
    if (key === 'missed') return 'Gọi không nghe máy';
    if (key === 'other') return detail ? `Khác: ${detail}` : 'Khác';
    return 'Chưa mời';
  }
  const invitedSaveSeq = {};
  async function saveGuestInvited(id, value, opts = {}) {
    const row = dbState.cache ? dbState.cache.rows.find((x) => String(x.id) === String(id)) : null;
    const prev = row ? row.invited : '';
    if (row) row.invited = value;
    const deletableChanged = row && WS.invitedKey(prev) !== WS.invitedKey(value) && (WS.invitedKey(prev) === 'yes' || WS.invitedKey(value) === 'yes');
    if (opts.rerender !== false) {
      // Đổi sang/khỏi "Đã mời" thì nút xoá thay đổi -> vẽ lại; giữ con trỏ ở ô "Khác" nếu đang nhập
      renderGuestDbFromCache();
      if (opts.focusOther) document.querySelector(`[data-db-invited-other="${CSS.escape(String(id))}"]`)?.focus();
    } else if (deletableChanged) {
      renderGuestDbFromCache();
    }
    if (row && dbState.selected.has(String(id)) && !canDeleteGuest(row)) { dbState.selected.delete(String(id)); syncBulkBar(); }
    const seq = (invitedSaveSeq[id] = (invitedSaveSeq[id] || 0) + 1);
    try {
      const res = await WS.sheetPost(draft.sheetApiUrl, { action: 'set_invited', id, status: value, invited: WS.invitedKey(value) === 'yes' });
      if (res && res.ok === false) {
        const oldScript = /không hợp lệ|không được hỗ trợ/i.test(String(res.error || ''));
        throw new Error(oldScript ? 'Apps Script chưa được cập nhật bản mới' : (res.error || 'Lỗi không xác định'));
      }
      if (seq === invitedSaveSeq[id]) showToast(`Đã lưu trạng thái mời: ${value}`);
    } catch (err) {
      if (seq !== invitedSaveSeq[id]) return;
      if (row) row.invited = prev;
      renderGuestDbFromCache();
      showToast(`Chưa cập nhật được Google Sheet: ${err.message}`);
    }
  }

  // Ghi chú khách: sửa trực tiếp trong danh sách, bấm ra ngoài là tự lưu vào cột GhiChu
  async function saveGuestNote(el) {
    const id = el.getAttribute('data-db-note');
    const value = String(el.value || '').trim().slice(0, 500);
    const row = dbState.cache ? dbState.cache.rows.find((x) => String(x.id) === String(id)) : null;
    const prev = row ? (row.note || '') : '';
    if (value === prev) return;
    if (row) row.note = value;
    el.classList.add('is-saving');
    try {
      const res = await WS.sheetPost(draft.sheetApiUrl, { action: 'set_note', id, note: value });
      if (res && res.ok === false) {
        const oldScript = /không hợp lệ|không được hỗ trợ/i.test(String(res.error || ''));
        throw new Error(oldScript ? 'Apps Script chưa được cập nhật bản mới' : (res.error || 'Lỗi không xác định'));
      }
      el.classList.add('is-saved');
      setTimeout(() => el.classList.remove('is-saved'), 1400);
      showToast(value ? 'Đã lưu ghi chú' : 'Đã xoá ghi chú');
      renderHistory();
    } catch (err) {
      if (row) row.note = prev;
      el.value = prev;
      showToast(`Chưa lưu được ghi chú: ${err.message}`);
    } finally {
      el.classList.remove('is-saving');
    }
  }

  // Dữ liệu tạo tin nhắn mời cho 1 dòng khách trong danh sách (kể cả khách cũ & khách vãng lai)
  function inviteInfoForItem(item) {
    if (!item) return null;
    let mode = lockModeFromId(item.id);
    if (!mode) mode = ['nha-trai', 'nha-gai', 'both'].includes(item.sourceMode) ? item.sourceMode : '';
    if (!mode) mode = item.side === 'Nhà Trai' ? 'nha-trai' : (item.side === 'Nhà Gái' ? 'nha-gai' : 'both');
    const isNamed = item.type === 'Link riêng' && String(item.name || '').trim();
    const name = isNamed ? String(item.name).trim() : 'Bạn';
    // Link cũ có mã gid thì giữ nguyên để khách vẫn khớp đúng bản ghi
    const url = isNamed && /[?&]gid=/.test(String(item.link || '')) ? String(item.link) : buildGuestUrl(mode, isNamed ? name : '', isNamed ? dupNumberFromId(item.id) : 0);
    return { mode, name, url };
  }
  function showInviteMessage(side, guestName, url) {
    const ta = $('inviteMsgText');
    if (!ta) return;
    ta.value = buildInviteMessage(side, guestName, url);
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight + 2, 360)}px`;
  }

  let sheetVersionCache = 0;
  async function getSheetVersion() {
    if (sheetVersionCache) return sheetVersionCache;
    try { const r = await WS.pingSheet(draft.sheetApiUrl); sheetVersionCache = Number(r && r.version) || 1; } catch (_) { sheetVersionCache = 0; }
    return sheetVersionCache;
  }

  async function generateGuestLink(side) {
    if (!canCreateLinkSide(side)) {
      showToast('Tài khoản của bạn không có quyền tạo link phía nhà còn lại.');
      return;
    }
    const name = $('guestNameInput').value.trim();
    const note = String($('guestNoteInput')?.value || '').trim().slice(0, 500);
    if (!name) {
      showToast('Vui lòng nhập tên khách mời trước khi tạo link!');
      $('guestNameInput').focus();
      return;
    }
    lastSideCreated = side;

    const existingHist = loadHistory();
    const sideLabel = side === 'nha-trai' ? 'Nhà Trai' : (side === 'nha-gai' ? 'Nhà Gái' : 'Bản chung');
    const baseId = buildDeterministicGuestId(side, name);
    // Khi đã tải được danh sách từ Google Sheet thì chỉ dựa vào Sheet (khách đã xoá không còn tính là "đã có");
    // chỉ dùng lịch sử trên máy khi chưa tải được Sheet
    const sheetRows = dbState.cache && Array.isArray(dbState.cache.rows) && !dbState.cache.error ? dbState.cache.rows : null;
    // Danh sách khách đang dùng mã này hoặc mã ~2, ~3... (Sheet nếu tải được, không thì lịch sử trên máy)
    const known = sheetRows
      ? sheetRows.filter((r) => r.type === 'Link riêng').map((r) => ({ id: String(r.id || ''), name: r.name }))
      : existingHist.map((x) => ({ id: String(x.gid || ''), name: x.guest }));
    const family = known.filter((k) => k.id === baseId || k.id.startsWith(`${baseId}~`));
    const takenIds = new Set(family.map((k) => k.id));
    // Trùng tên thật = giống hệt cả dấu (VD "Bạn Dung" khác "Bạn Dũng" dù bỏ dấu thì giống nhau)
    const sameName = family.filter((k) => exactName(k.name) === exactName(name));
    let dupNo = 0;
    if (sameName.length) {
      const makeNew = window.confirm(
        `Đã có ${sameName.length} khách tên "${name}" (${sideLabel}).\n\n` +
        `• Bấm OK: tạo thêm 1 khách MỚI trùng tên, có link riêng (link của khách cũ giữ nguyên, thiệp vẫn ghi "${name}").\n` +
        `• Bấm Huỷ: không tạo gì cả. Link của khách cũ có sẵn trong danh sách khách mời bên dưới.`
      );
      if (!makeNew) {
        $('linkResultBox')?.classList.add('hidden');
        showToast('Đã huỷ, không tạo link mới.');
        return;
      }
    }
    if (takenIds.has(baseId)) {
      if (String(draft.sheetApiUrl || '').trim() && (await getSheetVersion()) < 9) {
        alert('Cần cập nhật Google Apps Script lên bản mới nhất trước khi tạo khách này.\nXem hướng dẫn cập nhật trong tab Hệ thống & Đồng bộ.');
        return;
      }
      dupNo = 2;
      while (takenIds.has(`${baseId}~${dupNo}`)) dupNo++;
    }
    const gid = dupNo ? `${baseId}~${dupNo}` : baseId;
    const url = buildGuestUrl(side, name, dupNo);

    const tagEl = $('linkSideTag');
    tagEl.className = 'link-side-tag' + (side === 'nha-gai' ? ' bride' : (side === 'both' ? ' both' : ''));
    tagEl.textContent = side === 'nha-trai' ? 'Thiệp Nhà Trai' : (side === 'nha-gai' ? 'Thiệp Nhà Gái' : 'Bản Đầy Đủ (2 Họ)');

    $('linkGuestPreview').textContent = `Kính mời: ${name}`;
    $('generatedUrlInput').value = url;
    $('btnOpenGeneratedLink').href = url;
    $('linkResultBox').classList.remove('hidden');
    showInviteMessage(side, name, url);

    const copyBtn = $('btnCopyGeneratedLink');
    copyBtn.classList.remove('copied');
    const svg = $('copyIconSvg');
    if (svg) svg.outerHTML = COPY_SVG.replace('<svg ', '<svg id="copyIconSvg" ');
    $('copyBtnLabel').textContent = 'Copy';

    const hist = existingHist.filter((x) => x.url !== url && String(x.gid || '') !== gid);
    hist.unshift({ guest: name, side, gid, url, note, ts: Date.now() });
    saveHistory(hist);
    renderHistory();

    if (dbState.cache) {
      const exist = dbState.cache.rows.find((r) => String(r.id) === gid);
      if (exist) { if (note) exist.note = note; exist.link = url; }
      else {
        dbState.cache.rows.unshift({
          id: gid, type: 'Link riêng', side: sideLabel, name, note, invited: 'Chưa mời', link: url,
          viewed: 'Chưa xem', openCount: 0, lastOpen: '', rsvpStatus: 'Chưa phản hồi', guestCount: '', wish: '',
          sourceMode: side, updatedAt: vnNowStr(), createdAt: vnNowStr()
        });
      }
      renderGuestDbFromCache();
    }
    WS.sheetPost(draft.sheetApiUrl, {
      action: 'register_guest',
      id: gid,
      name,
      note,
      side: sideLabel,
      isNamed: true,
      link: url,
      sourceMode: side
    }).finally(() => {
      loadGuestDb(1, { force: true });
    });

    if ($('guestNoteInput')) $('guestNoteInput').value = '';
    showToast(`Đã tạo link & ghi nhận vào Google Sheet: ${name}${dupNo ? ` (link riêng #${dupNo})` : ''}!`);
  }

  function initLinkGenerator() {
    // Trình duyệt (nhất là điện thoại) có thể tự khôi phục nhầm nội dung ô khác vào ô tên/ghi chú khi tải lại trang
    const resetGuestInputs = () => {
      ['guestNameInput', 'guestNoteInput'].forEach((k) => { const el = $(k); if (el && document.activeElement !== el) el.value = ''; });
    };
    resetGuestInputs();
    setTimeout(resetGuestInputs, 0);
    window.addEventListener('pageshow', (e) => { if (e.persisted) resetGuestInputs(); });
    $('btnCreateGroomLink')?.addEventListener('click', () => generateGuestLink('nha-trai'));
    $('btnCreateBrideLink')?.addEventListener('click', () => generateGuestLink('nha-gai'));
    $('btnCreateBothLink')?.addEventListener('click', () => generateGuestLink('both'));

    $('guestNameInput')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const fallbackSide = authState.role === 'bride' ? 'nha-gai' : 'nha-trai';
        generateGuestLink(canCreateLinkSide(lastSideCreated) ? lastSideCreated : fallbackSide);
      }
    });

    $('btnCopyGeneratedLink')?.addEventListener('click', () => {
      const url = $('generatedUrlInput').value;
      if (!url) return;
      copyText(url).then(() => {
        const btn = $('btnCopyGeneratedLink');
        btn.classList.add('copied');
        const svg = $('copyIconSvg');
        if (svg) svg.outerHTML = CHECK_SVG.replace('<svg ', '<svg id="copyIconSvg" ');
        $('copyBtnLabel').textContent = 'Đã copy';
        showToast('Đã sao chép đường link thiệp cưới!');
        setTimeout(() => {
          btn.classList.remove('copied');
          const curSvg = $('copyIconSvg');
          if (curSvg) curSvg.outerHTML = COPY_SVG.replace('<svg ', '<svg id="copyIconSvg" ');
          $('copyBtnLabel').textContent = 'Copy';
        }, 1800);
      });
    });

    $('linkHistoryList')?.addEventListener('click', (e) => {
      const inv = e.target.closest('[data-hist-invite]');
      if (inv) {
        const msg = buildInviteMessage(inv.dataset.histSide, inv.dataset.histGuest || '', inv.dataset.histInvite);
        copyText(msg).then(() => {
          inv.innerHTML = CHECK_SVG;
          showToast(`Đã copy tin nhắn mời ${inv.dataset.histGuest || ''}!`);
          setTimeout(() => { inv.innerHTML = MSG_SVG; }, 1400);
        });
        return;
      }
      const btn = e.target.closest('[data-hist-url]');
      if (!btn) return;
      const url = btn.dataset.histUrl;
      const guest = btn.dataset.histGuest || '';
      if (!url) return;
      copyText(url).then(() => {
        btn.innerHTML = CHECK_SVG;
        showToast(`Đã copy link của ${guest}!`);
        setTimeout(() => { btn.innerHTML = COPY_SVG; }, 1400);
      });
    });

    $('btnCopyInviteMsg')?.addEventListener('click', () => {
      const txt = $('inviteMsgText')?.value || '';
      if (!txt.trim()) return;
      copyText(txt).then(() => {
        const b = $('btnCopyInviteMsg');
        b.textContent = '✓ Đã copy lời mời';
        showToast('Đã sao chép tin nhắn mời — dán gửi khách qua Zalo/Messenger nhé!');
        setTimeout(() => { b.textContent = 'Copy lời mời'; }, 1800);
      });
    });

    // Lịch sử link gần đây: mặc định thu gọn, bấm thanh tiêu đề để xổ xuống / thu lại
    $('btnToggleHistory')?.addEventListener('click', () => {
      const btn = $('btnToggleHistory');
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      $('linkHistoryBody').hidden = !open;
    });

    $('btnClearHistory')?.addEventListener('click', () => {
      saveHistory([]);
      renderHistory();
      showToast('Đã xóa lịch sử link gần đây');
    });

    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-quick-copy]');
      if (!btn) return;
      const url = btn.dataset.quickCopy;
      const lbl = btn.dataset.quickLabel || 'đường dẫn';
      copyText(url).then(() => showToast(`Đã copy ${lbl}!`));
    });

    renderHistory();
  }

  /* =========================================================================
     2. TWO-LEVEL VIETNAM ADDRESS PICKER, COUPLE NAMES & TIME SELECTORS
     ========================================================================= */
  function populateTimeSelects() {
    const hoursHtml = Array.from({ length: 24 }, (_, h) => {
      const v = String(h).padStart(2, '0');
      return `<option value="${v}">${v} giờ</option>`;
    }).join('');
    const minsHtml = Array.from({ length: 60 }, (_, m) => {
      const v = String(m).padStart(2, '0');
      return `<option value="${v}">${v} phút</option>`;
    }).join('');

    ['cfgPartyHour', 'cfgCeremonyHour'].forEach((id) => { if ($(id)) $(id).innerHTML = hoursHtml; });
    ['cfgPartyMin', 'cfgCeremonyMin'].forEach((id) => { if ($(id)) $(id).innerHTML = minsHtml; });
  }

  function populateProvinces(selectedProvince) {
    const sel = $('cfgProvince');
    if (!sel) return;
    if (!vnUnits.length) {
      sel.innerHTML = `<option value="${escHtml(selectedProvince || 'Thành phố Hà Nội')}">${escHtml(selectedProvince || 'Thành phố Hà Nội')}</option>`;
      return;
    }
    sel.innerHTML = vnUnits.map(([pName]) => `<option value="${escHtml(pName)}">${escHtml(pName)}</option>`).join('');
    if (selectedProvince && vnUnits.some(([p]) => p === selectedProvince)) {
      sel.value = selectedProvince;
    } else {
      sel.selectedIndex = 0;
    }
  }

  function populateWards(provinceName, selectedWard, filterText = '') {
    const sel = $('cfgWard');
    if (!sel) return;
    const found = vnUnits.find(([p]) => p === provinceName);
    const allWards = found ? found[1] : [];
    const q = normVi(filterText);
    const filtered = q ? allWards.filter((w) => normVi(w).includes(q)) : allWards;
    const listToShow = filtered.length ? filtered : allWards;

    if (!listToShow.length) {
      sel.innerHTML = `<option value="${escHtml(selectedWard || '')}">${escHtml(selectedWard || '— Chọn Xã / Phường —')}</option>`;
      return;
    }
    sel.innerHTML = listToShow.map((w) => `<option value="${escHtml(w)}">${escHtml(w)}</option>`).join('');
    if (selectedWard && listToShow.includes(selectedWard)) {
      sel.value = selectedWard;
    } else if (selectedWard && !q) {
      const opt = document.createElement('option');
      opt.value = selectedWard;
      opt.textContent = selectedWard;
      sel.prepend(opt);
      sel.value = selectedWard;
    } else {
      sel.selectedIndex = 0;
    }
  }

  function updateAddressPreview() {
    const sideCfg = draft[activeSide];
    const full = WS.formatFullAddress(sideCfg);
    if ($('addrPreviewPill')) {
      $('addrPreviewPill').innerHTML = `<strong>Địa chỉ hiển thị trên thiệp &amp; Bản đồ:</strong> ${escHtml(full || '(Chưa nhập địa chỉ)')}`;
    }
  }

  function updateLunarPreviews() {
    const sideCfg = draft[activeSide];
    const renderLine = (dateStr, timeStr) => {
      const p = WS.parseDateParts(dateStr);
      const l = WS.solarToLunar(dateStr);
      return `${p.weekdayVi}, ${p.dd}/${p.mm}/${p.year} lúc ${timeStr} · Âm lịch: ${l.text}`;
    };
    if ($('partyLunarPreview')) $('partyLunarPreview').textContent = renderLine(sideCfg.partyDate, sideCfg.partyTime);
    if ($('ceremonyLunarPreview')) $('ceremonyLunarPreview').textContent = renderLine(sideCfg.ceremonyDate, sideCfg.ceremonyTime);
  }

  function renderQrPreview() {
    const qrSrc = draft[activeSide].qrImage;
    const img = $('qrPreviewImg');
    const ph = $('qrPlaceholderTxt');
    const rmBtn = $('btnRemoveQr');
    if (!img || !ph || !rmBtn) return;

    if (qrSrc) {
      img.src = WS.resolveAsset(qrSrc, BASE);
      img.classList.remove('hidden');
      ph.classList.add('hidden');
      rmBtn.classList.remove('hidden');
    } else {
      img.src = '';
      img.classList.add('hidden');
      ph.classList.remove('hidden');
      rmBtn.classList.add('hidden');
    }
  }

  function loadSideToForm(side) {
    activeSide = side;
    const isGroom = side === 'groom';
    const sideCfg = draft[side];

    if ($('cfgGroomName')) $('cfgGroomName').value = draft.groomName || '';
    if ($('cfgBrideName')) $('cfgBrideName').value = draft.brideName || '';

    $('tabBtnGroom')?.classList.toggle('active', isGroom);
    $('tabBtnGroom')?.setAttribute('aria-selected', isGroom ? 'true' : 'false');
    $('tabBtnBride')?.classList.toggle('active', !isGroom);
    $('tabBtnBride')?.setAttribute('aria-selected', !isGroom ? 'true' : 'false');

    const famHead = $('secFamilyHeading')?.querySelector('span');
    if (famHead) famHead.textContent = isGroom ? 'Thông tin gia đình Nhà Trai' : 'Thông tin gia đình Nhà Gái';
    if ($('lblPartyTime')) $('lblPartyTime').textContent = isGroom ? 'Tiệc Cưới Nhà Trai' : 'Tiệc Cưới Nhà Gái';
    if ($('lblCeremonyTime')) $('lblCeremonyTime').textContent = isGroom ? 'Lễ Thành Hôn (Nhà Trai)' : 'Lễ Vu Quy (Nhà Gái)';
    const bankHead = $('secBankHeading')?.querySelector('span');
    if (bankHead) bankHead.textContent = isGroom ? 'Thông tin Hộp Mừng Cưới Nhà Trai' : 'Thông tin Hộp Mừng Cưới Nhà Gái';
    if ($('lblSideGiftToggle')) {
      $('lblSideGiftToggle').textContent = isGroom ? 'Hiện Mừng cưới Nhà Trai' : 'Hiện Mừng cưới Nhà Gái';
    }
    if ($('btnToggleSideGiftConfig')) {
      const sideGiftOn = (draft.sections?.gift !== false) && (sideCfg.showGift !== false);
      $('btnToggleSideGiftConfig').classList.toggle('on', sideGiftOn);
      $('btnToggleSideGiftConfig').setAttribute('aria-pressed', sideGiftOn ? 'true' : 'false');
    }

    if ($('cfgParentName')) $('cfgParentName').value = sideCfg.parent || '';
    if ($('cfgWardSearch')) $('cfgWardSearch').value = '';
    populateProvinces(sideCfg.province);
    populateWards(sideCfg.province, sideCfg.ward);
    if ($('cfgDetailAddress')) $('cfgDetailAddress').value = sideCfg.detailAddress || '';
    if ($('cfgVenueNote')) $('cfgVenueNote').value = sideCfg.venueNote || '';
    if ($('cfgMapLink')) $('cfgMapLink').value = sideCfg.mapLink || '';

    if ($('cfgPartyDate')) $('cfgPartyDate').value = sideCfg.partyDate || '2027-01-02';
    const [pH = '16', pM = '30'] = String(sideCfg.partyTime || '16:30').split(':');
    if ($('cfgPartyHour')) $('cfgPartyHour').value = pH.padStart(2, '0');
    if ($('cfgPartyMin')) $('cfgPartyMin').value = pM.padStart(2, '0');

    if ($('cfgCeremonyDate')) $('cfgCeremonyDate').value = sideCfg.ceremonyDate || '2027-01-03';
    const [cH = '08', cM = '00'] = String(sideCfg.ceremonyTime || '08:00').split(':');
    if ($('cfgCeremonyHour')) $('cfgCeremonyHour').value = cH.padStart(2, '0');
    if ($('cfgCeremonyMin')) $('cfgCeremonyMin').value = cM.padStart(2, '0');

    if ($('cfgBankName')) $('cfgBankName').value = sideCfg.bankName || '';
    if ($('cfgBankAcc')) $('cfgBankAcc').value = sideCfg.bankAcc || '';
    if ($('cfgBankOwner')) $('cfgBankOwner').value = sideCfg.bankOwner || '';

    updateAddressPreview();
    updateLunarPreviews();
    renderQrPreview();
  }

  function bindConfigFormEvents() {
    $('tabBtnGroom')?.addEventListener('click', () => loadSideToForm('groom'));
    $('tabBtnBride')?.addEventListener('click', () => loadSideToForm('bride'));

    $('btnToggleSideGiftConfig')?.addEventListener('click', () => {
      const nextOn = !((draft.sections?.gift !== false) && (draft[activeSide].showGift !== false));
      draft[activeSide].showGift = nextOn;
      dirty[activeSide] = true;
      if (nextOn) {
        draft.sections = { ...WS.DEFAULT_SECTIONS, ...(draft.sections || {}), gift: true };
        dirty.sections = true;
      }
      loadSideToForm(activeSide);
      renderSectionToggles();
      markDraftChanged('gift');
      const sideTxt = activeSide === 'groom' ? 'Nhà Trai' : 'Nhà Gái';
      showToast(nextOn ? `Đã bật Hộp Mừng Cưới trên thiệp ${sideTxt}` : `Đã ẩn Hộp Mừng Cưới & menu chân trang trên thiệp ${sideTxt}`);
    });

    $('cfgGroomName')?.addEventListener('input', (e) => {
      draft.groomName = e.target.value;
      dirty.coupleNames = true;
      markDraftChanged();
    });
    $('cfgBrideName')?.addEventListener('input', (e) => {
      draft.brideName = e.target.value;
      dirty.coupleNames = true;
      markDraftChanged();
    });

    $('cfgParentName')?.addEventListener('input', (e) => {
      draft[activeSide].parent = e.target.value;
      dirty[activeSide] = true;
      markDraftChanged();
    });

    $('cfgProvince')?.addEventListener('change', (e) => {
      draft[activeSide].province = e.target.value;
      if ($('cfgWardSearch')) $('cfgWardSearch').value = '';
      populateWards(e.target.value, '');
      draft[activeSide].ward = $('cfgWard').value;
      dirty[activeSide] = true;
      updateAddressPreview();
      markDraftChanged();
    });

    $('cfgWardSearch')?.addEventListener('input', (e) => {
      populateWards($('cfgProvince').value, draft[activeSide].ward, e.target.value);
      if ($('cfgWard').value) {
        draft[activeSide].ward = $('cfgWard').value;
        dirty[activeSide] = true;
        updateAddressPreview();
        markDraftChanged();
      }
    });

    $('cfgWard')?.addEventListener('change', (e) => {
      draft[activeSide].ward = e.target.value;
      dirty[activeSide] = true;
      updateAddressPreview();
      markDraftChanged();
    });

    $('cfgDetailAddress')?.addEventListener('input', (e) => {
      // Chặn trình duyệt tự điền email/tài khoản vào ô địa chỉ
      if (/^\S+@\S+\.\S+$/.test(e.target.value.trim())) {
        e.target.value = draft[activeSide].detailAddress || '';
        showToast('Ô địa chỉ không nhận email — có thể trình duyệt đã tự điền nhầm, đã khôi phục địa chỉ cũ.');
        return;
      }
      draft[activeSide].detailAddress = e.target.value;
      dirty[activeSide] = true;
      updateAddressPreview();
      markDraftChanged();
    });

    $('cfgMapLink')?.addEventListener('input', (e) => {
      draft[activeSide].mapLink = e.target.value.trim();
      dirty[activeSide] = true;
      markDraftChanged();
    });

    $('cfgVenueNote')?.addEventListener('input', (e) => {
      draft[activeSide].venueNote = e.target.value;
      dirty[activeSide] = true;
      markDraftChanged();
    });

    const syncPartyTime = () => {
      draft[activeSide].partyDate = $('cfgPartyDate').value || '2027-01-02';
      draft[activeSide].partyTime = `${$('cfgPartyHour').value}:${$('cfgPartyMin').value}`;
      dirty[activeSide] = true;
      updateLunarPreviews();
      markDraftChanged();
    };
    $('cfgPartyDate')?.addEventListener('change', syncPartyTime);
    $('cfgPartyHour')?.addEventListener('change', syncPartyTime);
    $('cfgPartyMin')?.addEventListener('change', syncPartyTime);

    const syncCeremonyTime = () => {
      draft[activeSide].ceremonyDate = $('cfgCeremonyDate').value || '2027-01-03';
      draft[activeSide].ceremonyTime = `${$('cfgCeremonyHour').value}:${$('cfgCeremonyMin').value}`;
      dirty[activeSide] = true;
      updateLunarPreviews();
      markDraftChanged();
    };
    $('cfgCeremonyDate')?.addEventListener('change', syncCeremonyTime);
    $('cfgCeremonyHour')?.addEventListener('change', syncCeremonyTime);
    $('cfgCeremonyMin')?.addEventListener('change', syncCeremonyTime);

    $('cfgBankName')?.addEventListener('input', (e) => { draft[activeSide].bankName = e.target.value; dirty[activeSide] = true; markDraftChanged(); });
    $('cfgBankAcc')?.addEventListener('input', (e) => { draft[activeSide].bankAcc = e.target.value; dirty[activeSide] = true; markDraftChanged(); });
    $('cfgBankOwner')?.addEventListener('input', (e) => { draft[activeSide].bankOwner = e.target.value; dirty[activeSide] = true; markDraftChanged(); });

    $('cfgQrFileInput')?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        showToast('Đang tối ưu ảnh mã QR...');
        const dataUrl = await WS.compressImageFile(file, { maxEdge: 640, quality: 0.92 });
        draft[activeSide].qrImage = dataUrl;
        dirty[activeSide] = true;
        renderQrPreview();
        markDraftChanged();
        showToast('Đã tải ảnh QR thành công — hãy bấm Lưu cấu hình!');
      } catch (err) {
        showToast(err.message || 'Không thể đọc ảnh QR');
      }
    });

    $('btnRemoveQr')?.addEventListener('click', () => {
      draft[activeSide].qrImage = '';
      dirty[activeSide] = true;
      renderQrPreview();
      markDraftChanged();
      showToast('Đã xóa ảnh QR (chuyển về mẫu mặc định)');
    });
  }

  /* =========================================================================
     3. FEATURED PHOTOS & SMART ADAPTIVE ALBUM MANAGER
     ========================================================================= */
  function ensureAlbumStructure() {
    if (!draft.albumConfig || typeof draft.albumConfig !== 'object') {
      draft.albumConfig = {
        maxCount: 7,
        items: WS.DEFAULT_ALBUM_ITEMS.map((it) => ({ ...it }))
      };
    }
    if (!Array.isArray(draft.albumConfig.items)) {
      draft.albumConfig.items = WS.DEFAULT_ALBUM_ITEMS.map((it) => ({ ...it }));
    }
  }

  function syncLegacyAlbumArray() {
    ensureAlbumStructure();
    draft.photos.album = draft.albumConfig.items.map((it) => it.src);
  }

  function renderFeaturedSlots() {
    const featGrid = $('featuredPhotosGrid');
    if (!featGrid) return;
    const slotDefs = isLetter() ? LETTER_FEATURED_SLOTS : FEATURED_SLOTS;
    const visibleFeatured = slotDefs.filter((s) => {
      if (authState.role === 'groom' && s.scope === 'bride') return false;
      if (authState.role === 'bride' && s.scope === 'groom') return false;
      return true;
    });

    featGrid.innerHTML = visibleFeatured.map((s) => {
      const cur = draft.photos[s.key];
      const def = WS.DEFAULT_CONFIG.photos[s.key];
      const isCustom = Boolean(cur) && cur !== def;
      const shown = cur || (s.fallback ? draft.photos[s.fallback] : '') || def;
      const resolved = WS.resolveAsset(shown, BASE);
      return `
        <div class="feat-card">
          <div class="feat-meta">
            <strong>${escHtml(s.label)}</strong>
            <span>${escHtml(s.sub)}</span>
          </div>
          <div class="feat-thumb" data-photo-slot="${escHtml(s.key)}" title="Bấm để đổi ảnh">
            <img src="${escHtml(resolved)}" alt="${escHtml(s.label)}" loading="lazy" />
          </div>
          <div class="feat-actions">
            <button type="button" class="btn btn-soft btn-xs" style="flex:1;" data-photo-slot="${escHtml(s.key)}">Đổi ảnh</button>
            ${isCustom ? `<button type="button" class="btn btn-outline btn-xs" data-reset-slot="${escHtml(s.key)}" title="Khôi phục mặc định">↺</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderAlbumCountControls() {
    ensureAlbumStructure();
    const maxCount = Number(draft.albumConfig.maxCount) || 0;
    const activeItems = WS.getVisibleAlbumItems(draft);
    const totalVisible = draft.albumConfig.items.filter((it) => it.visible !== false).length;
    const plan = WS.buildAlbumLayoutPlan(activeItems.length);
    const masterOn = (draft.sections?.album !== false);
    const groomAlbumOn = masterOn && (draft.groom?.showAlbum !== false);
    const brideAlbumOn = masterOn && (draft.bride?.showAlbum !== false);
    const anyAlbumEnabled = groomAlbumOn || brideAlbumOn;

    $('wrapToggleAlbumGroom')?.classList.toggle('hidden', authState.role === 'bride');
    $('wrapToggleAlbumBride')?.classList.toggle('hidden', authState.role === 'groom');
    $('btnToggleAlbumGroom')?.classList.toggle('on', groomAlbumOn);
    $('btnToggleAlbumBride')?.classList.toggle('on', brideAlbumOn);

    if ($('albumVisibleCountBadge')) {
      $('albumVisibleCountBadge').textContent = anyAlbumEnabled ? String(activeItems.length) : '0 (Đang ẩn)';
    }
    if ($('albumTotalBankCount')) {
      $('albumTotalBankCount').textContent = String(draft.albumConfig.items.length);
    }

    const sel = $('cfgAlbumCountSelect');
    if (sel) {
      const valStr = String(maxCount);
      if (Array.from(sel.options).some((o) => o.value === valStr)) {
        sel.value = valStr;
      } else {
        sel.value = '0';
      }
    }

    const pillsWrap = $('albumCountPills');
    if (pillsWrap) {
      pillsWrap.innerHTML = ALBUM_COUNT_PRESETS.map((n) => {
        const label = n === 0 ? 'Tất cả' : `${n} ảnh`;
        const isActive = maxCount === n;
        return `<button type="button" class="count-pill ${isActive ? 'active' : ''}" data-album-count="${n}">${label}</button>`;
      }).join('');
    }

    if ($('albumLayoutLabel')) {
      $('albumLayoutLabel').textContent = anyAlbumEnabled
        ? plan.label
        : 'Album đang ẩn ở cả 2 nhà (gạt công tắc Nhà Trai / Nhà Gái để bật lại)';
    }

    const statusBadge = $('albumCountStatusNote');
    if (statusBadge) {
      if (!anyAlbumEnabled) {
        statusBadge.className = 'badge badge-amber';
        statusBadge.textContent = 'Đang ẩn Album ở cả 2 nhà';
      } else if (!groomAlbumOn || !brideAlbumOn) {
        const activeSideLabel = groomAlbumOn ? 'chỉ Nhà Trai' : 'chỉ Nhà Gái';
        statusBadge.className = 'badge badge-green';
        statusBadge.textContent = `Hiện ${activeItems.length} ảnh (${activeSideLabel})`;
      } else if (maxCount > 0 && totalVisible < maxCount) {
        statusBadge.className = 'badge badge-amber';
        statusBadge.textContent = `Đang có ${totalVisible}/${maxCount} ảnh bật — hãy thêm hoặc bật thêm ảnh`;
      } else {
        statusBadge.className = 'badge badge-green';
        statusBadge.textContent = `Đang hiện ${activeItems.length} ảnh (cả 2 nhà)`;
      }
    }
  }

  function renderAlbumMiniPreview() {
    const grid = $('albumMiniPreviewGrid');
    const sub = $('albumMiniSub');
    if (!grid) return;

    const masterOn = (draft.sections?.album !== false);
    const anyAlbumEnabled = masterOn && ((draft.groom?.showAlbum !== false) || (draft.bride?.showAlbum !== false));
    const items = WS.getVisibleAlbumItems(draft);
    if (!anyAlbumEnabled) {
      if (sub) sub.textContent = 'Mục Album đang được ẩn ở cả 2 nhà';
      grid.innerHTML = '<div style="text-align:center; padding:26px 10px; font-size:12px; opacity:0.75; border:1px dashed rgba(255,255,255,0.28); border-radius:8px;">Đã tắt hiển thị Album</div>';
      return;
    }
    if (!items.length) {
      if (sub) sub.textContent = 'Chưa có ảnh nào được bật hiển thị';
      grid.innerHTML = '<div style="text-align:center; padding:26px 10px; font-size:12px; opacity:0.75; border:1px dashed rgba(255,255,255,0.28); border-radius:8px;">Hãy bật ít nhất 1 ảnh ở cột bên trái</div>';
      return;
    }

    const plan = WS.buildAlbumLayoutPlan(items.length);
    if (sub) sub.textContent = plan.label;

    let cursor = 0;
    const tile = (idx, cls) => {
      const it = items[idx];
      if (!it) return '';
      const src = WS.resolveAsset(it.src, BASE);
      return `<div class="am-tile ${cls}"><img src="${escHtml(src)}" alt="" loading="lazy" /><span class="am-num">${idx + 1}</span></div>`;
    };

    const parts = [];
    plan.blocks.forEach((blk) => {
      if (blk.type === 'hero1') {
        parts.push(tile(cursor, 'hero1'));
        cursor += 1;
      } else if (blk.type === 'wide') {
        parts.push(tile(cursor, 'wide'));
        cursor += 1;
      } else if (blk.type === 'pair') {
        parts.push(`<div class="am-row-two">${tile(cursor, 'tall')}${tile(cursor + 1, 'tall')}</div>`);
        cursor += 2;
      } else if (blk.type === 'pair-sq') {
        parts.push(`<div class="am-row-two">${tile(cursor, 'balanced')}${tile(cursor + 1, 'balanced')}</div>`);
        cursor += 2;
      } else if (blk.type === 'asym') {
        parts.push(`<div class="am-row-asym"><div class="am-stack">${tile(cursor, 'square')}${tile(cursor + 2, 'square')}</div>${tile(cursor + 1, 'fill')}</div>`);
        cursor += 3;
      } else if (blk.type === 'asym-rev') {
        parts.push(`<div class="am-row-asym rev">${tile(cursor, 'fill')}<div class="am-stack">${tile(cursor + 1, 'square')}${tile(cursor + 2, 'square')}</div></div>`);
        cursor += 3;
      }
    });
    grid.innerHTML = parts.join('');
  }

  function renderAlbumItemsGrid() {
    ensureAlbumStructure();
    const grid = $('albumItemsGrid');
    if (!grid) return;

    const items = draft.albumConfig.items;
    const maxCount = Number(draft.albumConfig.maxCount) || 0;

    if (!items.length) {
      grid.innerHTML = '<div class="guest-db-empty" style="grid-column:1/-1;">Chưa có ảnh nào trong kho Album. Hãy bấm <strong>+ Thêm ảnh</strong> hoặc kéo thả ảnh vào khung phía trên!</div>';
      return;
    }

    let shownRank = 0;
    grid.innerHTML = items.map((item, idx) => {
      const isVisible = item.visible !== false;
      let stateCls = 'is-hidden-item';
      let stateTag = 'Đang ẩn';
      if (isVisible) {
        shownRank++;
        if (maxCount === 0 || shownRank <= maxCount) {
          stateCls = 'is-active-on-card';
          stateTag = `Hiển thị #${shownRank}`;
        } else {
          stateCls = 'is-overflow-item';
          stateTag = `Chờ (vượt ${maxCount} ảnh)`;
        }
      }

      const resolved = WS.resolveAsset(item.src, BASE);
      return `
        <div class="album-item-card ${stateCls}" data-album-card-idx="${idx}">
          <div class="album-item-thumb" data-photo-slot="album:${idx}" title="Bấm để thay ảnh này">
            <img src="${escHtml(resolved)}" alt="Album ${idx + 1}" loading="lazy" />
            <span class="album-item-state-tag">${escHtml(stateTag)}</span>
          </div>
          <div class="album-item-body">
            <div class="album-item-top">
              <strong style="font-size:12.5px;">Ảnh #${idx + 1}</strong>
              <div class="album-item-controls">
                <button type="button" class="mini-icon-btn ${isVisible ? '' : 'is-eye-off'}" data-album-toggle="${idx}" title="${isVisible ? 'Đang hiện — bấm để ẩn ảnh này' : 'Đang ẩn — bấm để hiện lại'}">
                  ${isVisible ? EYE_ON_SVG : EYE_OFF_SVG}
                </button>
                <button type="button" class="mini-icon-btn" data-album-move="${idx}:-1" ${idx === 0 ? 'disabled' : ''} title="Đưa lên trước">${UP_SVG}</button>
                <button type="button" class="mini-icon-btn" data-album-move="${idx}:1" ${idx === items.length - 1 ? 'disabled' : ''} title="Đưa xuống sau">${DOWN_SVG}</button>
                <button type="button" class="mini-icon-btn" data-album-delete="${idx}" title="Xóa ảnh khỏi Album">${TRASH_SVG}</button>
              </div>
            </div>
            <input type="text" class="album-caption-input" data-album-caption="${idx}" value="${escHtml(item.caption || '')}" placeholder="Chú thích ngắn cho ảnh..." />
          </div>
        </div>
      `;
    }).join('');
  }

  function renderAllPhotoSlots() {
    renderFeaturedSlots();
    renderAlbumCountControls();
    renderAlbumItemsGrid();
    renderAlbumMiniPreview();
  }

  async function addFilesToAlbum(fileList) {
    const files = Array.from(fileList || []).filter((f) => f && f.type && f.type.startsWith('image/'));
    if (!files.length) return;
    ensureAlbumStructure();

    const dropTitle = document.querySelector('#albumDropzone .dropzone-title');
    const origTitle = dropTitle?.textContent || '';
    let added = 0;

    for (let i = 0; i < files.length; i++) {
      if (dropTitle) dropTitle.textContent = `Đang nén & thêm ảnh ${i + 1}/${files.length}...`;
      try {
        const dataUrl = await WS.compressImageFile(files[i], { maxEdge: 1200, quality: 0.84 });
        const cleanName = files[i].name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        draft.albumConfig.items.push({
          src: dataUrl,
          visible: true,
          caption: cleanName.slice(0, 48)
        });
        added++;
      } catch (_) {}
    }

    if (dropTitle) dropTitle.textContent = origTitle;
    if (added > 0) {
      syncLegacyAlbumArray();
      dirty.albumConfig = true;
      renderAllPhotoSlots();
      markDraftChanged('album');
      const visibleCount = draft.albumConfig.items.filter((it) => it.visible !== false).length;
      const maxCount = Number(draft.albumConfig.maxCount) || 0;
      if (maxCount > 0 && visibleCount > maxCount) {
        showToast(`Đã thêm ${added} ảnh! Đang chọn hiện ${maxCount} ảnh — bạn có thể chọn số lượng lớn hơn ở thanh trên.`);
      } else {
        showToast(`Đã thêm ${added} ảnh cưới mới vào Album — hãy bấm Lưu!`);
      }
    }
  }

  function initPhotoUploader() {
    const singleInput = $('sharedPhotoInput');
    const multiInput = $('albumMultiFileInput');
    const dropzone = $('albumDropzone');

    // Count select & pills
    const setAlbumMaxCount = (val) => {
      ensureAlbumStructure();
      const num = Math.max(0, Math.min(20, parseInt(val, 10) || 0));
      draft.albumConfig.maxCount = num;
      dirty.albumConfig = true;
      renderAlbumCountControls();
      renderAlbumItemsGrid();
      renderAlbumMiniPreview();
      markDraftChanged('album');
      const plan = WS.buildAlbumLayoutPlan(WS.getVisibleAlbumItems(draft).length);
      showToast(`Đã chuyển bố cục Album: ${plan.label}`);
    };

    $('cfgAlbumCountSelect')?.addEventListener('change', (e) => setAlbumMaxCount(e.target.value));
    $('albumCountPills')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-album-count]');
      if (!btn) return;
      setAlbumMaxCount(btn.dataset.albumCount);
    });

    const toggleAlbumForSide = (sideKey) => {
      const sideLabel = sideKey === 'groom' ? 'Nhà Trai' : 'Nhà Gái';
      const nextOn = !((draft.sections?.album !== false) && (draft[sideKey].showAlbum !== false));
      draft[sideKey].showAlbum = nextOn;
      dirty[sideKey] = true;
      if (nextOn) {
        draft.sections = { ...WS.DEFAULT_SECTIONS, ...(draft.sections || {}), album: true };
        dirty.sections = true;
      }
      renderAlbumCountControls();
      renderAlbumMiniPreview();
      renderSectionToggles();
      markDraftChanged('album');
      showToast(nextOn ? `Đã bật Album trên thiệp ${sideLabel}` : `Đã ẩn Album & menu Album trên thiệp ${sideLabel}`);
    };

    $('btnToggleAlbumGroom')?.addEventListener('click', () => toggleAlbumForSide('groom'));
    $('btnToggleAlbumBride')?.addEventListener('click', () => toggleAlbumForSide('bride'));

    $('btnShowAllAlbumItems')?.addEventListener('click', () => {
      ensureAlbumStructure();
      draft.albumConfig.items.forEach((it) => { it.visible = true; });
      dirty.albumConfig = true;
      renderAllPhotoSlots();
      markDraftChanged('album');
      showToast('Đã bật hiển thị tất cả ảnh trong kho Album!');
    });

    $('btnRestoreDefaultAlbum')?.addEventListener('click', () => {
      if (!window.confirm('Khôi phục lại 7 ảnh mẫu mặc định cho mục Album?')) return;
      draft.albumConfig = {
        maxCount: 7,
        items: WS.DEFAULT_ALBUM_ITEMS.map((it) => ({ ...it }))
      };
      syncLegacyAlbumArray();
      dirty.albumConfig = true;
      renderAllPhotoSlots();
      markDraftChanged('album');
      showToast('Đã khôi phục 7 ảnh Album mặc định');
    });

    $('btnAddMoreAlbumPhotos')?.addEventListener('click', () => multiInput?.click());
    dropzone?.addEventListener('click', () => multiInput?.click());
    dropzone?.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('drag-over'); });
    dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
    dropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      if (e.dataTransfer?.files?.length) addFilesToAlbum(e.dataTransfer.files);
    });

    multiInput?.addEventListener('change', (e) => {
      const files = e.target.files;
      if (files && files.length) addFilesToAlbum(files);
      e.target.value = '';
    });

    // Album item actions (toggle visible, reorder, delete, caption)
    $('albumItemsGrid')?.addEventListener('click', (e) => {
      const toggleBtn = e.target.closest('[data-album-toggle]');
      if (toggleBtn) {
        const idx = parseInt(toggleBtn.dataset.albumToggle, 10);
        const item = draft.albumConfig.items[idx];
        if (!item) return;
        item.visible = item.visible === false;
        dirty.albumConfig = true;
        renderAlbumCountControls();
        renderAlbumItemsGrid();
        renderAlbumMiniPreview();
        markDraftChanged('album');
        return;
      }

      const moveBtn = e.target.closest('[data-album-move]');
      if (moveBtn) {
        const [idxStr, dirStr] = moveBtn.dataset.albumMove.split(':');
        const idx = parseInt(idxStr, 10);
        const dir = parseInt(dirStr, 10);
        const target = idx + dir;
        const arr = draft.albumConfig.items;
        if (target < 0 || target >= arr.length) return;
        [arr[idx], arr[target]] = [arr[target], arr[idx]];
        syncLegacyAlbumArray();
        dirty.albumConfig = true;
        renderAlbumItemsGrid();
        renderAlbumMiniPreview();
        markDraftChanged('album');
        return;
      }

      const delBtn = e.target.closest('[data-album-delete]');
      if (delBtn) {
        const idx = parseInt(delBtn.dataset.albumDelete, 10);
        if (!window.confirm(`Xóa ảnh #${idx + 1} khỏi kho Album?`)) return;
        draft.albumConfig.items.splice(idx, 1);
        syncLegacyAlbumArray();
        dirty.albumConfig = true;
        renderAllPhotoSlots();
        markDraftChanged('album');
        showToast('Đã xóa ảnh khỏi Album');
      }
    });

    $('albumItemsGrid')?.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-album-caption]');
      if (!inp) return;
      const idx = parseInt(inp.dataset.albumCaption, 10);
      if (draft.albumConfig.items[idx]) {
        draft.albumConfig.items[idx].caption = inp.value;
        dirty.albumConfig = true;
        markDraftChanged();
      }
    });

    // Click any featured slot or album thumbnail to replace single photo
    document.addEventListener('click', (e) => {
      const resetBtn = e.target.closest('[data-reset-slot]');
      if (resetBtn) {
        e.stopPropagation();
        const key = resetBtn.dataset.resetSlot;
        draft.photos[key] = WS.DEFAULT_CONFIG.photos[key];
        dirty.photoKeys.add(key);
        renderFeaturedSlots();
        markDraftChanged();
        showToast('Đã khôi phục ảnh mặc định');
        return;
      }

      const slotEl = e.target.closest('[data-photo-slot]');
      if (slotEl) {
        pendingPhotoSlot = slotEl.dataset.photoSlot;
        singleInput?.click();
      }
    });

    singleInput?.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file || !pendingPhotoSlot) return;
      const targetSlot = pendingPhotoSlot;
      try {
        showToast('Đang nén & tối ưu ảnh...');
        const dataUrl = await WS.compressImageFile(file, { maxEdge: 1200, quality: 0.84 });
        if (targetSlot.startsWith('album:')) {
          const idx = parseInt(targetSlot.split(':')[1], 10);
          ensureAlbumStructure();
          if (draft.albumConfig.items[idx]) {
            draft.albumConfig.items[idx].src = dataUrl;
            syncLegacyAlbumArray();
            dirty.albumConfig = true;
            if (idx === 3) {
              draft.photos.storyBg = dataUrl;
              dirty.photoKeys.add('storyBg');
            }
          }
        } else {
          draft.photos[targetSlot] = dataUrl;
          dirty.photoKeys.add(targetSlot);
          if (targetSlot === 'polaroidBride') {
            draft.photos.rsvpThanks = dataUrl;
            dirty.photoKeys.add('rsvpThanks');
          }
        }
        renderAllPhotoSlots();
        markDraftChanged();
        showToast('Đã cập nhật ảnh mới — hãy bấm Lưu cấu hình!');
      } catch (err) {
        showToast(err.message || 'Không thể tải ảnh này');
      }
    });
  }

  /* =========================================================================
     4. SECTION VISIBILITY CUSTOMIZER (WITH TIMELINE) & LIVE PHONE PREVIEW
     ========================================================================= */
  function getPreviewUrlForSide(side) {
    if (side === 'nha-trai') return '../nha-trai/?preview=1';
    if (side === 'nha-gai') return '../nha-gai/?preview=1';
    return '../?preview=1';
  }

  function ensureLivePreviewLoaded() {
    const frame = $('livePreviewFrame');
    if (!frame) return;
    if (!previewInitialized) {
      previewInitialized = true;
      const side = $('previewSideSelect')?.value || 'both';
      frame.src = getPreviewUrlForSide(side);
      if ($('btnOpenPreviewNewTab')) {
        $('btnOpenPreviewNewTab').href = side === 'both' ? '../' : `../${side}/`;
      }
    } else if (previewReady) {
      postDraftToPreview();
    }
  }

  function postDraftToPreview(scrollTo) {
    const frame = $('livePreviewFrame');
    if (!frame || !frame.contentWindow || !previewInitialized) return;
    try {
      frame.contentWindow.postMessage(
        { type: 'WEDDING_PREVIEW_CONFIG', config: WS.mergeConfig(draft), scrollTo: scrollTo || null },
        window.location.origin
      );
    } catch (_) {}
  }

  function renderTemplatePicker() {
    const container = $('templatePickerList');
    if (!container) return;
    const current = WS.normalizeTemplate(draft.template);
    container.innerHTML = '';
    WS.TEMPLATES.forEach((tpl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `template-option template-option--${tpl.id}` + (tpl.id === current ? ' active' : '');
      btn.setAttribute('aria-pressed', tpl.id === current ? 'true' : 'false');
      btn.innerHTML = `<span class="template-thumb" aria-hidden="true"><i></i><b></b></span>
        <span class="theme-option-text"><strong></strong><em></em><small>${tpl.id === current ? 'Đang dùng' : 'Bấm để chọn mẫu này'}</small></span>`;
      btn.querySelector('strong').textContent = tpl.label;
      btn.querySelector('em').textContent = tpl.desc;
      btn.addEventListener('click', () => {
        if (WS.normalizeTemplate(draft.template) === tpl.id) return;
        draft.template = tpl.id;
        if (tpl.id === 'letter') ensureLetter();
        dirty.theme = true;
        renderSectionToggles();
        renderFeaturedSlots();
        markDraftChanged();
        showToast(`Đã chọn “${tpl.label}” — các mục cấu hình đã đổi theo mẫu. Bấm Lưu để áp dụng cho cả 3 link thiệp`);
      });
      container.appendChild(btn);
    });
    $('themeToneWrap')?.classList.toggle('hidden', current !== 'classic');
    $('letterContentCard')?.classList.toggle('hidden', current !== 'letter');
    $('btnPresetNoTimeline')?.classList.toggle('hidden', current !== 'classic');
    if ($('layoutSectionTitle')) {
      $('layoutSectionTitle').textContent = current === 'letter'
        ? 'Bật / Tắt từng phần của Mẫu 2 · Thiệp Thư'
        : 'Bật / Tắt từng phần hiển thị trên thiệp';
    }
    if (current === 'letter') renderLetterContentEditor();
  }

  function renderLetterContentEditor() {
    const wrap = $('letterTextFields');
    const tlWrap = $('letterTimelineList');
    if (!wrap || !tlWrap) return;
    const L = ensureLetter();
    if (!wrap.dataset.ready) {
      wrap.innerHTML = LETTER_TEXT_FIELDS.map((f) => `
        <div class="field-group">
          <label class="field-label" for="letterText_${f.key}"><span>${escHtml(f.label)}</span></label>
          ${f.rows > 1
            ? `<textarea id="letterText_${f.key}" class="input" rows="${f.rows}" data-letter-text="${f.key}" autocomplete="off"></textarea>`
            : `<input id="letterText_${f.key}" type="text" class="input" data-letter-text="${f.key}" />`}
        </div>`).join('') + `
        <div class="field-group">
          <label class="field-label" for="letterNotePos"><span>Vị trí dòng nhắc xác nhận tham dự</span></label>
          <select id="letterNotePos" class="select" data-letter-notepos>
            <option value="bottom">Cuối màn hình (ngay trên menu)</option>
            <option value="top">Đầu màn hình</option>
          </select>
        </div>`;
      wrap.dataset.ready = '1';
    }
    if ($('letterNotePos')) $('letterNotePos').value = L.rsvpNotePos || 'bottom';
    wrap.querySelectorAll('[data-letter-text]').forEach((el) => {
      const v = L.texts[el.dataset.letterText] || '';
      if (document.activeElement !== el && el.value !== v) el.value = v;
    });

    const auto = !L.timeline.length;
    if ($('letterTimelineAuto')) $('letterTimelineAuto').classList.toggle('hidden', !auto);
    const iconOpts = (sel) => WS.LETTER_TIMELINE_ICONS.map((ic) => `<option value="${ic.id}" ${ic.id === sel ? 'selected' : ''}>${escHtml(ic.label)}</option>`).join('');
    tlWrap.innerHTML = L.timeline.map((it, idx) => `
      <div class="letter-tl-row">
        <input type="text" class="input" placeholder="VD: 11h30" value="${escHtml(it.time)}" data-letter-tl="${idx}:time" />
        <input type="text" class="input" placeholder="VD: Đón khách" value="${escHtml(it.label)}" data-letter-tl="${idx}:label" />
        <select class="select" data-letter-tl="${idx}:icon">${iconOpts(it.icon)}</select>
        <button type="button" class="btn btn-outline btn-xs" data-letter-tl-del="${idx}" title="Xóa mốc">✕</button>
      </div>`).join('');
  }

  function initLetterContentEditor() {
    const card = $('letterContentCard');
    if (!card) return;
    const touch = (scrollKey) => {
      dirty.letter = true;
      markDraftChanged(scrollKey);
    };
    card.addEventListener('input', (e) => {
      const t = e.target.closest('[data-letter-text]');
      if (t) {
        ensureLetter().texts[t.dataset.letterText] = t.value;
        touch();
        return;
      }
      const tl = e.target.closest('[data-letter-tl]');
      if (tl) {
        const [idx, field] = tl.dataset.letterTl.split(':');
        const L = ensureLetter();
        if (L.timeline[idx]) {
          L.timeline[idx][field] = tl.value;
          touch('timeline');
        }
      }
    });
    card.addEventListener('change', (e) => {
      if (e.target.matches('[data-letter-notepos]')) {
        ensureLetter().rsvpNotePos = e.target.value === 'top' ? 'top' : 'bottom';
        touch();
        return;
      }
      if (e.target.matches('select[data-letter-tl]')) {
        const [idx, field] = e.target.dataset.letterTl.split(':');
        const L = ensureLetter();
        if (L.timeline[idx]) {
          L.timeline[idx][field] = e.target.value;
          touch('timeline');
        }
      }
    });
    card.addEventListener('click', (e) => {
      const del = e.target.closest('[data-letter-tl-del]');
      if (del) {
        ensureLetter().timeline.splice(parseInt(del.dataset.letterTlDel, 10), 1);
        renderLetterContentEditor();
        touch('timeline');
        return;
      }
      if (e.target.closest('#btnLetterTlAdd')) {
        const L = ensureLetter();
        if (L.timeline.length >= 12) { showToast('Tối đa 12 mốc thời gian'); return; }
        L.timeline.push({ time: '', label: '', icon: 'heart' });
        renderLetterContentEditor();
        touch('timeline');
        return;
      }
      if (e.target.closest('#btnLetterTlPreset')) {
        const L = ensureLetter();
        L.timeline = [
          { time: '11h30', label: 'Đón khách', icon: 'arch' },
          { time: '12h00', label: 'Làm lễ', icon: 'rings' },
          { time: '12h30', label: 'Khai tiệc', icon: 'glasses' }
        ];
        renderLetterContentEditor();
        touch('timeline');
        showToast('Đã tạo 3 mốc mẫu — hãy sửa giờ cho đúng ngày cưới của bạn');
        return;
      }
      if (e.target.closest('#btnLetterTlAutoReset')) {
        ensureLetter().timeline = [];
        renderLetterContentEditor();
        touch('timeline');
        showToast('Timeline sẽ tự tạo theo giờ tiệc & giờ lễ của từng nhà');
        return;
      }
      if (e.target.closest('#btnLetterTextsReset')) {
        ensureLetter().texts = { ...WS.DEFAULT_LETTER.texts };
        renderLetterContentEditor();
        touch();
        showToast('Đã khôi phục lời văn mặc định của Mẫu 2');
      }
    });
  }

  function renderThemePicker() {
    renderTemplatePicker();
    const container = $('themePickerList');
    if (!container) return;
    const current = WS.normalizeTheme(draft.theme);
    container.innerHTML = '';
    WS.THEMES.forEach((theme) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-option theme-option--${theme.id}` + (theme.id === current ? ' active' : '');
      btn.setAttribute('aria-pressed', theme.id === current ? 'true' : 'false');
      btn.innerHTML = `<span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="theme-option-text"><strong></strong><small>${theme.id === current ? 'Đang dùng' : 'Bấm để chọn'}</small></span>`;
      btn.querySelector('strong').textContent = theme.label;
      btn.addEventListener('click', () => {
        if (WS.normalizeTheme(draft.theme) === theme.id) return;
        draft.theme = theme.id;
        dirty.theme = true;
        renderThemePicker();
        markDraftChanged();
        showToast(`Đã chọn giao diện “${theme.label}” — bấm Lưu để áp dụng cho cả 3 link thiệp`);
      });
      container.appendChild(btn);
    });
  }

  function renderLetterSectionToggles(container) {
    const L = ensureLetter();
    const enabledCount = LETTER_TOGGLE_DEFS.filter((d) => L.sections[d.key] !== false).length;
    if ($('layoutActiveCountBadge')) {
      $('layoutActiveCountBadge').textContent = `${enabledCount}/${LETTER_TOGGLE_DEFS.length} mục đang hiện`;
    }
    container.innerHTML = LETTER_TOGGLE_DEFS.map((item) => {
      const isOn = L.sections[item.key] !== false;
      const cls = `${isOn ? '' : 'is-off'} ${item.highlight ? 'highlight-timeline' : ''}`.trim();
      const canScroll = !['cover', 'hearts'].includes(item.key);
      return `
        <div class="section-toggle-row ${cls}">
          <div class="st-info">
            <div class="st-title">
              <span>${escHtml(item.title)}</span>
              <span class="badge ${item.highlight ? 'badge-burgundy' : 'badge-slate'}">${escHtml(item.tag)}</span>
            </div>
            <div class="st-desc">${escHtml(item.desc)}</div>
          </div>
          <div class="st-controls">
            ${canScroll ? `<button type="button" class="btn btn-soft btn-xs" data-scroll-preview="${escHtml(item.key)}" ${isOn ? '' : 'disabled'}>Xem</button>` : ''}
            <button type="button" class="switch-btn ${isOn ? 'on' : ''}" data-toggle-letter-section="${escHtml(item.key)}" aria-pressed="${isOn ? 'true' : 'false'}" aria-label="Bật tắt ${escHtml(item.title)}"></button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderSectionToggles() {
    renderThemePicker();
    const container = $('sectionToggleList');
    if (!container) return;
    if (isLetter()) {
      renderLetterSectionToggles(container);
      return;
    }
    const sec = { ...WS.DEFAULT_SECTIONS, ...(draft.sections || {}) };
    const allowGroom = authState.role !== 'bride';
    const allowBride = authState.role !== 'groom';

    const isPerSideEnabled = (key) => {
      if (key === 'album') {
        const master = sec.album !== false;
        return master && ((draft.groom?.showAlbum !== false) || (draft.bride?.showAlbum !== false));
      }
      if (key === 'gift') {
        const master = sec.gift !== false;
        return master && ((draft.groom?.showGift !== false) || (draft.bride?.showGift !== false));
      }
      return sec[key] !== false;
    };

    const enabledCount = SECTION_TOGGLE_DEFS.filter((s) => isPerSideEnabled(s.key)).length;
    if ($('layoutActiveCountBadge')) {
      $('layoutActiveCountBadge').textContent = `${enabledCount}/${SECTION_TOGGLE_DEFS.length} mục đang hiện`;
    }

    container.innerHTML = SECTION_TOGGLE_DEFS.map((item) => {
      if (item.key === 'album' || item.key === 'gift') {
        const prop = item.key === 'album' ? 'showAlbum' : 'showGift';
        const master = sec[item.key] !== false;
        const gOn = master && draft.groom?.[prop] !== false;
        const bOn = master && draft.bride?.[prop] !== false;
        const anyOn = gOn || bOn;
        const extraDesc = item.key === 'album'
          ? `Đang chọn ${WS.getVisibleAlbumItems(draft).length} ảnh · Ẩn riêng từng nhà sẽ tự ẩn luôn nút Album ở thanh menu chân trang.`
          : 'Cấu hình riêng cho thiệp Nhà Trai & Nhà Gái · Khi ẩn sẽ tự ẩn luôn menu Mừng cưới ở chân trang.';

        return `
          <div class="section-toggle-row highlight-timeline ${anyOn ? '' : 'is-off'}">
            <div class="st-info">
              <div class="st-title">
                <span>${escHtml(item.title)}</span>
                <span class="badge badge-burgundy">Theo từng nhà</span>
              </div>
              <div class="st-desc">${escHtml(extraDesc)}</div>
              <div class="side-switch-group" style="margin-top:8px;">
                ${allowGroom ? `
                  <label class="side-switch-pill">
                    <span>Nhà Trai</span>
                    <button type="button" class="switch-btn ${gOn ? 'on' : ''}" data-toggle-side-feature="groom:${item.key}" aria-pressed="${gOn ? 'true' : 'false'}"></button>
                  </label>
                ` : ''}
                ${allowBride ? `
                  <label class="side-switch-pill">
                    <span>Nhà Gái</span>
                    <button type="button" class="switch-btn ${bOn ? 'on' : ''}" data-toggle-side-feature="bride:${item.key}" aria-pressed="${bOn ? 'true' : 'false'}"></button>
                  </label>
                ` : ''}
              </div>
            </div>
            <div class="st-controls">
              <button type="button" class="btn btn-soft btn-xs" data-scroll-preview="${escHtml(item.key)}" ${anyOn ? '' : 'disabled'}>Xem</button>
            </div>
          </div>
        `;
      }

      const isOn = sec[item.key] !== false;
      const cls = `${isOn ? '' : 'is-off'} ${item.highlight ? 'highlight-timeline' : ''}`.trim();
      return `
        <div class="section-toggle-row ${cls}">
          <div class="st-info">
            <div class="st-title">
              <span>${escHtml(item.title)}</span>
              <span class="badge ${item.highlight ? 'badge-burgundy' : 'badge-slate'}">${escHtml(item.tag)}</span>
            </div>
            <div class="st-desc">${escHtml(item.desc)}</div>
          </div>
          <div class="st-controls">
            ${item.key !== 'door' ? `<button type="button" class="btn btn-soft btn-xs" data-scroll-preview="${escHtml(item.key)}" ${isOn ? '' : 'disabled'}>Xem</button>` : ''}
            <button type="button" class="switch-btn ${isOn ? 'on' : ''}" data-toggle-section="${escHtml(item.key)}" aria-pressed="${isOn ? 'true' : 'false'}" aria-label="Bật tắt ${escHtml(item.title)}"></button>
          </div>
        </div>
      `;
    }).join('');
  }

  function initLayoutCustomizer() {
    window.addEventListener('message', (ev) => {
      if (ev.origin !== window.location.origin) return;
      if (ev.data && ev.data.type === 'WEDDING_PREVIEW_READY') {
        previewReady = true;
        postDraftToPreview();
      }
    });

    $('sectionToggleList')?.addEventListener('click', (e) => {
      const sideSw = e.target.closest('[data-toggle-side-feature]');
      if (sideSw) {
        const [sideKey, feat] = sideSw.dataset.toggleSideFeature.split(':');
        if (!sideKey || !feat || !draft[sideKey]) return;
        const prop = feat === 'album' ? 'showAlbum' : 'showGift';
        const master = draft.sections?.[feat] !== false;
        const nextOn = !(master && draft[sideKey][prop] !== false);

        draft[sideKey][prop] = nextOn;
        dirty[sideKey] = true;
        if (nextOn) {
          draft.sections = { ...WS.DEFAULT_SECTIONS, ...(draft.sections || {}), [feat]: true };
          dirty.sections = true;
        }

        renderSectionToggles();
        if (feat === 'album') {
          renderAlbumCountControls();
          renderAlbumMiniPreview();
        }
        if (feat === 'gift' && sideKey === activeSide) {
          loadSideToForm(activeSide);
        }

        // If user is previewing the other side, auto-switch phone preview to the side they just toggled
        const targetPreviewSide = sideKey === 'groom' ? 'nha-trai' : 'nha-gai';
        const previewSel = $('previewSideSelect');
        if (previewSel && previewSel.value !== targetPreviewSide && previewSel.value !== 'both') {
          previewSel.value = targetPreviewSide;
          previewReady = false;
          previewInitialized = true;
          if ($('livePreviewFrame')) $('livePreviewFrame').src = getPreviewUrlForSide(targetPreviewSide);
          if ($('btnOpenPreviewNewTab')) $('btnOpenPreviewNewTab').href = `../${targetPreviewSide}/`;
        }

        markDraftChanged(nextOn ? feat : null);
        const sideLabel = sideKey === 'groom' ? 'Nhà Trai' : 'Nhà Gái';
        const featLabel = feat === 'album' ? 'Album ảnh' : 'Hộp Mừng Cưới';
        showToast(nextOn ? `Đã hiện ${featLabel} trên thiệp ${sideLabel}` : `Đã ẩn ${featLabel} (& menu chân trang) trên thiệp ${sideLabel}`);
        return;
      }

      const lsw = e.target.closest('[data-toggle-letter-section]');
      if (lsw) {
        const key = lsw.dataset.toggleLetterSection;
        const L = ensureLetter();
        L.sections[key] = L.sections[key] === false;
        dirty.letter = true;
        renderSectionToggles();
        markDraftChanged(L.sections[key] ? key : null);
        const def = LETTER_TOGGLE_DEFS.find((d) => d.key === key);
        showToast(`${L.sections[key] ? 'Đã hiện' : 'Đã ẩn'}: ${def ? def.title : key}`);
        return;
      }

      const sw = e.target.closest('[data-toggle-section]');
      if (sw) {
        const key = sw.dataset.toggleSection;
        draft.sections = { ...WS.DEFAULT_SECTIONS, ...(draft.sections || {}) };
        draft.sections[key] = draft.sections[key] === false;
        dirty.sections = true;
        renderSectionToggles();
        const scrollKey = key === 'ceremony' ? 'families' : key;
        markDraftChanged(draft.sections[key] ? scrollKey : null);
        const def = SECTION_TOGGLE_DEFS.find((d) => d.key === key);
        showToast(`${draft.sections[key] ? 'Đã hiện' : 'Đã ẩn'}: ${def ? def.title : key}`);
        return;
      }

      const scrollBtn = e.target.closest('[data-scroll-preview]');
      if (scrollBtn) {
        ensureLivePreviewLoaded();
        const targetSec = scrollBtn.dataset.scrollPreview === 'ceremony' ? 'families' : scrollBtn.dataset.scrollPreview;
        postDraftToPreview(targetSec);
      }
    });

    $('btnEnableAllSections')?.addEventListener('click', () => {
      if (isLetter()) {
        const L = ensureLetter();
        Object.keys(L.sections).forEach((k) => { L.sections[k] = true; });
        dirty.letter = true;
        renderSectionToggles();
        markDraftChanged();
        showToast('Đã bật hiển thị tất cả mục của Mẫu 2!');
        return;
      }
      draft.sections = Object.fromEntries(Object.keys(WS.DEFAULT_SECTIONS).map((k) => [k, true]));
      draft.groom.showAlbum = true;
      draft.groom.showGift = true;
      draft.bride.showAlbum = true;
      draft.bride.showGift = true;
      dirty.sections = true;
      dirty.groom = true;
      dirty.bride = true;
      renderSectionToggles();
      renderAlbumCountControls();
      renderAlbumMiniPreview();
      loadSideToForm(activeSide);
      markDraftChanged();
      showToast('Đã bật hiển thị tất cả mục cho cả Nhà Trai & Nhà Gái!');
    });

    $('btnPresetNoTimeline')?.addEventListener('click', () => {
      draft.sections = { ...WS.DEFAULT_SECTIONS, ...(draft.sections || {}), timeline: false, dresscode: false };
      dirty.sections = true;
      renderSectionToggles();
      markDraftChanged('calendar');
      showToast('Đã ẩn mục Timeline & Dress code!');
    });

    $('previewSideSelect')?.addEventListener('change', (e) => {
      const side = e.target.value;
      const frame = $('livePreviewFrame');
      previewReady = false;
      previewInitialized = true;
      if (frame) frame.src = getPreviewUrlForSide(side);
      if ($('btnOpenPreviewNewTab')) {
        $('btnOpenPreviewNewTab').href = side === 'both' ? '../' : `../${side}/`;
      }
    });

    $('btnReloadPreview')?.addEventListener('click', () => {
      const frame = $('livePreviewFrame');
      if (!frame) return;
      previewReady = false;
      frame.src = getPreviewUrlForSide($('previewSideSelect')?.value || 'both');
    });
  }

  /* =========================================================================
     5. GITHUB TOKEN SYNC, BRIDE MAGIC SETUP LINK & SAVE / RESET CONTROLS
     ========================================================================= */
  function getSavedToken() {
    try { return (localStorage.getItem(GH_TOKEN_KEY) || '').trim(); } catch (_) { return ''; }
  }

  function getEffectiveToken() {
    if (authState.role === 'admin') {
      return getSavedToken() || authState.remoteGhToken || '';
    }
    return authState.remoteGhToken || getSavedToken() || '';
  }

  function updateSyncBadge() {
    const hasLocalToken = Boolean(getSavedToken());
    const hasEffectiveToken = Boolean(getEffectiveToken());
    const badge = $('syncStatusBadge');
    if (badge) {
      badge.textContent = hasEffectiveToken ? 'Đã kết nối GitHub' : 'Lưu trên máy này';
      badge.classList.toggle('connected', hasEffectiveToken);
    }
    const ovPill = $('ovSyncPill');
    if (ovPill) {
      ovPill.className = `badge ${hasEffectiveToken ? 'badge-green' : 'badge-amber'}`;
      ovPill.textContent = hasEffectiveToken ? 'Đã kết nối GitHub · Tự xuất bản Web' : 'Đang lưu cục bộ (chưa gắn GitHub Token)';
    }
    $('btnClearToken')?.classList.toggle('hidden', !hasLocalToken);
    $('shareBrideSetupBox')?.classList.toggle('hidden', !hasLocalToken);
    if ($('btnSaveLabel')) {
      $('btnSaveLabel').textContent = hasEffectiveToken ? 'Lưu & Cập nhật lên Web' : 'Lưu cấu hình thiệp';
    }
  }

  function setStatusBanner(type, htmlMsg) {
    const el = $('saveStatusBanner');
    if (!el) return;
    el.className = `status-banner ${type}`;
    el.innerHTML = htmlMsg;
    el.classList.remove('hidden');
  }

  function consumeSetupHash() {
    const rawHash = (window.location.hash || '').replace(/^#/, '');
    if (!rawHash) return { tab: null, autoConnected: false };
    const hp = new URLSearchParams(rawHash);
    const tab = hp.get('tab');
    const encodedKey = hp.get('k');
    let autoConnected = false;

    if (encodedKey) {
      const decoded = decodeTokenHash(encodedKey).trim();
      if (decoded) {
        try { localStorage.setItem(GH_TOKEN_KEY, decoded); } catch (_) {}
        autoConnected = true;
      }
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (_) {}
    }
    return { tab: tab === 'bride' || tab === 'groom' ? tab : null, autoConnected };
  }

  function initSaveAndSync() {
    const savedTok = getSavedToken();
    if (savedTok && $('ghTokenInput')) $('ghTokenInput').value = savedTok;
    updateSyncBadge();

    $('btnSaveToken')?.addEventListener('click', async () => {
      if (authState.role !== 'admin') return;
      const tok = $('ghTokenInput').value.trim();
      if (!tok) {
        showToast('Vui lòng dán GitHub Token trước khi kết nối!');
        return;
      }
      const btn = $('btnSaveToken');
      btn.disabled = true;
      btn.textContent = 'Đang kiểm tra...';
      try {
        await WS.verifyGitHubToken(tok);
        try { localStorage.setItem(GH_TOKEN_KEY, tok); } catch (_) {}
        authState.remoteGhToken = tok;

        let savedToCloud = false;
        if (SB && SB.isConfigured(draft) && authState.session && authState.role === 'admin') {
          try {
            await SB.setAppSetting(draft, authState.session, 'github_token', tok);
            savedToCloud = true;
          } catch (_) {}
        }

        updateSyncBadge();
        setStatusBanner(
          'ok',
          savedToCloud
            ? '✅ Kết nối GitHub thành công &amp; đã đồng bộ bảo mật vào Supabase! Từ giờ bấm <strong>Lưu &amp; Cập nhật lên Web</strong> là tự xuất bản cho tất cả khách mời.'
            : '✅ Kết nối GitHub thành công! Từ giờ mỗi lần bấm <strong>Lưu &amp; Cập nhật lên Web</strong>, toàn bộ chỉnh sửa sẽ tự đồng bộ lên trang chính.'
        );
        showToast('Kết nối GitHub thành công!');
      } catch (err) {
        setStatusBanner('err', `⚠️ Không thể kết nối Token: <strong>${escHtml(err.message)}</strong>`);
        showToast('Token chưa hợp lệ hoặc thiếu quyền ghi!');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Kết nối';
      }
    });

    $('btnCopyBrideSetupLink')?.addEventListener('click', () => {
      if (authState.role !== 'admin') return;
      const tok = getSavedToken();
      if (!tok) {
        showToast('Vui lòng kết nối GitHub Token trước!');
        return;
      }
      const cleanBase = `${window.location.origin}${window.location.pathname}`;
      const magicUrl = `${cleanBase}#tab=bride&k=${encodeTokenHash(tok)}`;
      copyText(magicUrl).then(() => showToast('Đã copy link cấu hình gửi Cô Dâu!'));
    });

    $('btnClearToken')?.addEventListener('click', () => {
      if (authState.role !== 'admin') return;
      try { localStorage.removeItem(GH_TOKEN_KEY); } catch (_) {}
      if ($('ghTokenInput')) $('ghTokenInput').value = '';
      updateSyncBadge();
      showToast('Đã ngắt kết nối GitHub Token khỏi máy này');
    });

    $('btnDownloadConfigJson')?.addEventListener('click', () => {
      if (authState.role !== 'admin') return;
      const exportData = WS.mergeConfig(draft);
      exportData.updatedAt = Date.now();
      const blob = new Blob([JSON.stringify(exportData, null, 2) + '\n'], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'config.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Đã tải xuống file config.json!');
    });

    $('btnResetDefaults')?.addEventListener('click', async () => {
      if (authState.role !== 'admin') return;
      const ok = window.confirm('Khôi phục toàn bộ thông tin, ẩn/hiện mục & hình ảnh về giá trị mặc định ban đầu?');
      if (!ok) return;
      draft = WS.clone(WS.DEFAULT_CONFIG);
      dirty.forceFullReplace = true;
      await WS.clearLocalConfig();
      loadSideToForm(activeSide);
      renderAllPhotoSlots();
      renderSectionToggles();
      syncSheetConnectionUI();
      syncSupabaseConnectionUI();
      updateOverviewCards();
      postDraftToPreview();
      loadGuestDb(1, { force: true });
      setStatusBanner('warn', 'Đã khôi phục toàn bộ cấu hình về mặc định. Bấm <strong>Lưu &amp; Cập nhật lên Web</strong> nếu bạn muốn xuất bản bản mặc định.');
      showToast('Đã khôi phục về mặc định!');
    });

    $('btnSaveAllConfig')?.addEventListener('click', async () => {
      if (authState.role === 'bride') {
        showToast('Tài khoản Cô dâu chỉ có quyền tạo link mời & xem khách Nhà Gái.');
        return;
      }
      const saveBtn = $('btnSaveAllConfig');
      const labelEl = $('btnSaveLabel');
      const token = getEffectiveToken();
      const isAdmin = authState.role === 'admin';

      saveBtn.disabled = true;
      labelEl.textContent = 'Đang lưu...';

      try {
        syncLegacyAlbumArray();
        draft.updatedAt = Date.now();
        await WS.saveLocalConfig(draft);

        if (token) {
          const allowGroom = isAdmin || authState.role === 'groom';
          const allowBride = isAdmin || authState.role === 'bride';
          const dirtyGroom = allowGroom && dirty.groom;
          const dirtyBride = allowBride && dirty.bride;
          const dirtySheet = isAdmin && dirty.sheet;
          const dirtySupabase = isAdmin && dirty.supabase;

          const hasAnyDirty =
            dirtyGroom ||
            dirtyBride ||
            dirty.coupleNames ||
            dirty.sections ||
            dirty.theme ||
            dirty.letter ||
            dirty.locks ||
            dirty.albumConfig ||
            dirtySheet ||
            dirtySupabase ||
            dirty.photoKeys.size > 0 ||
            dirty.albumIndices.size > 0;

          const dirtyPayload = hasAnyDirty
            ? {
                groom: dirtyGroom,
                bride: dirtyBride,
                coupleNames: isAdmin && dirty.coupleNames,
                sections: dirty.sections,
                theme: dirty.theme,
                letter: dirty.letter,
                locks: dirty.locks,
                albumConfig: dirty.albumConfig,
                sheet: dirtySheet,
                supabase: dirtySupabase,
                photoKeys: Array.from(dirty.photoKeys),
                albumIndices: Array.from(dirty.albumIndices)
              }
            : null;

          const { config: published } = await WS.publishConfigToGitHub(draft, {
            token,
            dirty: dirtyPayload,
            forceFullReplace: isAdmin && dirty.forceFullReplace,
            onProgress: (step) => {
              labelEl.textContent = isAdmin ? step : 'Đang cập nhật lên thiệp cưới...';
            }
          });
          draft = published;
          resetDirty();
          loadSideToForm(activeSide);
          renderAllPhotoSlots();
          renderSectionToggles();
          syncSheetConnectionUI();
          syncSupabaseConnectionUI();
          updateOverviewCards();
          postDraftToPreview();

          setStatusBanner(
            'ok',
            '✅ Đã lưu và đồng bộ trực tiếp lên <strong>GitHub Pages</strong>! Cả 3 đường dẫn (<a href="../nha-trai/" target="_blank" style="text-decoration:underline;">Nhà Trai</a>, <a href="../nha-gai/" target="_blank" style="text-decoration:underline;">Nhà Gái</a>, <a href="../" target="_blank" style="text-decoration:underline;">Bản chung</a>) sẽ cập nhật công khai sau ~30 giây.'
          );
          showToast('Đã lưu & xuất bản lên trang chính thành công!');
        } else {
          resetDirty();
          postDraftToPreview();
          setStatusBanner(
            'ok',
            isAdmin
              ? '✅ Đã lưu cấu hình thành công trên máy này (xem thử ngay trên các link thiệp)!<br/><span style="font-weight:500;">Để mọi khách mời trên điện thoại khác đều thấy thay đổi mới, hãy vào tab <strong>Hệ thống &amp; Đồng bộ → GitHub Token</strong> kết nối 1 lần duy nhất.</span>'
              : '✅ Đã lưu cấu hình tạm trên máy này. Hãy báo Admin kết nối đồng bộ Web để xuất bản công khai.'
          );
          showToast('Đã lưu cấu hình thiệp!');
        }
      } catch (err) {
        setStatusBanner(
          'err',
          isAdmin
            ? `⚠️ Đã lưu xem trước trên máy này, nhưng đồng bộ GitHub gặp lỗi: <strong>${escHtml(err.message)}</strong>.`
            : '⚠️ Đã lưu tạm trên máy này nhưng chưa đồng bộ được lên mạng. Vui lòng báo Admin kiểm tra.'
        );
        $('saveStatusBanner')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        showToast(isAdmin ? `Lỗi đồng bộ Web: ${err.message}` : 'Có lỗi khi cập nhật lên Web!');
      } finally {
        saveBtn.disabled = false;
        updateSyncBadge();
      }
    });
  }

  /* =========================================================================
     6. GUEST DATABASE LOOKUP (GOOGLE SHEET + 10 RECORDS/PAGE PAGINATION)
     ========================================================================= */
  let dbRequestSeq = 0;

  function setSheetConnectMsg(type, html) {
    const el = $('sheetConnectMsg');
    if (!el) return;
    if (!html) {
      el.classList.add('hidden');
      el.innerHTML = '';
      return;
    }
    el.className = `status-banner ${type}`;
    el.innerHTML = html;
    el.classList.remove('hidden');
  }

  function syncSheetConnectionUI() {
    const viewUrl = draft.sheetViewUrl || WS.DEFAULT_CONFIG.sheetViewUrl;
    const apiUrl = String(draft.sheetApiUrl || '').trim();

    if ($('sheetOpenLink')) $('sheetOpenLink').href = viewUrl;
    if ($('btnOpenSheetQuick')) $('btnOpenSheetQuick').href = viewUrl;
    if ($('btnTopOpenSheet')) $('btnTopOpenSheet').href = viewUrl;
    if ($('cfgSheetApiUrl')) $('cfgSheetApiUrl').value = apiUrl;

    const badge = $('sheetStatusBadge');
    if (badge) {
      if (apiUrl) {
        badge.textContent = 'Đã kết nối Google Sheet';
        badge.classList.add('connected');
      } else {
        badge.textContent = 'Chưa gắn Apps Script';
        badge.classList.remove('connected');
      }
    }
  }

  function renderGuestStats(stats) {
    const s = stats || {};
    const totalStr = String(s.total || 0);
    const typeSplitStr = `${s.named || 0} riêng · ${s.walkin || 0} vãng lai`;
    const viewedStr = String(s.viewed || 0);
    const unviewedStr = `${s.unviewed || 0} chưa mở`;
    const attStr = String(s.attending || 0);
    const estStr = `~${s.estPeople || 0} khách dự kiến`;

    if ($('statTotal')) $('statTotal').textContent = totalStr;
    if ($('ovStatTotal')) $('ovStatTotal').textContent = totalStr;
    if ($('accGuestCountPill')) $('accGuestCountPill').textContent = totalStr;

    if ($('statTypeSplit')) $('statTypeSplit').textContent = typeSplitStr;
    if ($('ovStatTypeSplit')) $('ovStatTypeSplit').textContent = typeSplitStr;

    if ($('statViewed')) $('statViewed').textContent = viewedStr;
    if ($('ovStatViewed')) $('ovStatViewed').textContent = viewedStr;

    if ($('statUnviewed')) $('statUnviewed').textContent = unviewedStr;
    if ($('ovStatUnviewed')) $('ovStatUnviewed').textContent = unviewedStr;

    if ($('statAttending')) $('statAttending').textContent = attStr;
    if ($('ovStatAttending')) $('ovStatAttending').textContent = attStr;

    if ($('statEstPeople')) $('statEstPeople').textContent = estStr;
    if ($('ovStatEstPeople')) $('ovStatEstPeople').textContent = estStr;

    if (authState.role === 'groom') {
      if ($('statSideSplitLbl')) $('statSideSplitLbl').textContent = 'Trai / Chung';
      if ($('statSideSplit')) $('statSideSplit').textContent = `${s.groom || 0} / ${s.both || 0}`;
    } else if (authState.role === 'bride') {
      if ($('statSideSplitLbl')) $('statSideSplitLbl').textContent = 'Khách Nhà Gái';
      if ($('statSideSplit')) $('statSideSplit').textContent = `${s.bride || 0}`;
    } else {
      if ($('statSideSplitLbl')) $('statSideSplitLbl').textContent = 'Nhà Trai / Gái';
      if ($('statSideSplit')) $('statSideSplit').textContent = `${s.groom || 0} / ${s.bride || 0}`;
    }
    if ($('statDeclined')) $('statDeclined').textContent = `${s.declined || 0} báo bận`;
  }

  function buildPageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [1];
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    if (start > 2) pages.push('...');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('...');
    pages.push(total);
    return pages;
  }

  function formatSourcePathLabel(sourceMode) {
    if (sourceMode === 'nha-trai') return '/nha-trai/';
    if (sourceMode === 'nha-gai') return '/nha-gai/';
    return '/ (Bản chung)';
  }


  /* ---------- Khóa link thiệp (theo nhóm link & theo từng khách) ---------- */
  const LOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>';
  const UNLOCK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.8"/></svg>';
  const LOCK_MODE_DEFS = [
    { key: 'both', title: 'Link chung (2 họ)', path: '/' },
    { key: 'nha-trai', title: 'Toàn bộ link Nhà Trai', path: '/nha-trai/' },
    { key: 'nha-gai', title: 'Toàn bộ link Nhà Gái', path: '/nha-gai/' }
  ];
  function getLocks() {
    draft.locks = WS.normalizeLocks(draft.locks);
    return draft.locks;
  }
  function lockModeFromId(id) {
    const m = String(id || '').match(/^K-(nha-trai|nha-gai|both)-/);
    return m ? m[1] : '';
  }
  function isGuestLocked(id) {
    return getLocks().guests.some((g) => g.id === id);
  }
  function lockBtnHtml(id, name, mode) {
    if (!id || !isLinkSideAllowed(mode) || authState.mode === 'login_required') return '';
    const on = isGuestLocked(id);
    return `<button type="button" class="mini-icon-btn${on ? ' is-locked' : ''}" data-lock-guest="${escHtml(id)}" data-lock-name="${escHtml(name || '')}" data-lock-mode="${escHtml(mode)}" title="${on ? 'Đang khóa — bấm để mở khóa link này' : 'Khóa link thiệp của khách này'}">${on ? LOCK_SVG : UNLOCK_SVG}</button>`;
  }
  function setLockStatus(type, text) {
    const el = $('lockStatusMsg');
    if (!el) return;
    if (!text) { el.classList.add('hidden'); return; }
    el.className = `lock-status-msg ${type}`;
    el.textContent = text;
  }
  function renderLockPanel() {
    const card = $('lockPanelCard');
    if (!card) return;
    const locks = getLocks();
    const modes = LOCK_MODE_DEFS.filter((d) => isLinkSideAllowed(d.key));
    card.classList.toggle('hidden', authState.mode === 'login_required' || !modes.length);
    const list = $('lockModeList');
    if (list) {
      list.innerHTML = modes.map((d) => {
        const on = locks[d.key] === true;
        return `
          <div class="lock-mode-row${on ? ' is-locked' : ''}">
            <div>
              <div class="lock-mode-name">${escHtml(d.title)}</div>
              <div class="lock-mode-sub">${on ? 'Đang khóa — khách mở link sẽ thấy thông báo' : `Đang mở · ${escHtml(d.path)} (gồm mọi link khách của nhóm này)`}</div>
            </div>
            <button type="button" class="switch-btn lock-sw ${on ? 'on' : ''}" data-lock-mode-toggle="${d.key}" aria-pressed="${on}" aria-label="Khóa ${escHtml(d.title)}"></button>
          </div>`;
      }).join('');
    }
    const gl = $('lockGuestList');
    if (gl) {
      const guests = locks.guests.filter((g) => isLinkSideAllowed(g.mode));
      gl.innerHTML = guests.length
        ? guests.map((g) => `
            <div class="lock-guest-item">
              <div><span class="lg-name">${escHtml(g.name || g.id)}</span> <span class="lg-side">· ${g.mode === 'nha-trai' ? 'Nhà Trai' : (g.mode === 'nha-gai' ? 'Nhà Gái' : 'Bản chung')}</span></div>
              <button type="button" class="btn btn-soft btn-sm" data-lock-guest="${escHtml(g.id)}" data-lock-name="${escHtml(g.name)}" data-lock-mode="${escHtml(g.mode)}">Mở khóa</button>
            </div>`).join('')
        : '<div class="lock-guest-empty">Chưa khóa link khách nào.</div>';
    }
    const msgEl = $('lockMessageInput');
    if (msgEl && document.activeElement !== msgEl) msgEl.value = locks.message || '';
  }
  let lockPublishChain = Promise.resolve();
  function publishLocks(doneText) {
    draft.updatedAt = Date.now();
    renderLockPanel();
    renderHistory();
    if (dbState.lastResult) renderGuestDbResult(dbState.lastResult);
    const token = getEffectiveToken();
    lockPublishChain = lockPublishChain.then(async () => {
      await WS.saveLocalConfig(draft);
      if (!token) {
        dirty.locks = true;
        updateDirtyIndicator();
        setLockStatus('warn', 'Đã lưu trên máy này. Chưa kết nối GitHub nên khách chưa bị khóa — hãy kết nối GitHub Token rồi bấm Lưu.');
        return;
      }
      setLockStatus('warn', 'Đang cập nhật khóa lên web...');
      const pendingLocks = WS.clone(draft.locks);
      const { config: published } = await WS.publishConfigToGitHub(draft, {
        token,
        dirty: { groom: false, bride: false, locks: true, sheet: false, supabase: false, photoKeys: [], albumIndices: [] }
      });
      draft.locks = WS.clone(published.locks || pendingLocks);
      draft.updatedAt = published.updatedAt || draft.updatedAt;
      await WS.saveLocalConfig(draft);
      setLockStatus('ok', `✅ ${doneText} Có hiệu lực sau khoảng 1 phút.`);
      showToast(doneText);
    }).catch((err) => {
      dirty.locks = true;
      updateDirtyIndicator();
      setLockStatus('err', `⚠️ Chưa cập nhật được lên web: ${err && err.message ? err.message : err}`);
    });
    return lockPublishChain;
  }
  function toggleModeLock(key) {
    if (!isLinkSideAllowed(key)) { showToast('Tài khoản của bạn không có quyền khóa nhóm link này.'); return; }
    const locks = getLocks();
    const def = LOCK_MODE_DEFS.find((d) => d.key === key);
    const next = !locks[key];
    if (next && !window.confirm(`Khóa ${def ? def.title : key}?\nMọi khách mở link này sẽ chỉ thấy thông báo thiệp đang tạm khóa.`)) return;
    locks[key] = next;
    publishLocks(next ? `Đã khóa ${def ? def.title : key}.` : `Đã mở khóa ${def ? def.title : key}.`);
  }
  function toggleGuestLock(id, name, mode) {
    if (!isLinkSideAllowed(mode)) { showToast('Tài khoản của bạn không có quyền khóa link này.'); return; }
    const locks = getLocks();
    const idx = locks.guests.findIndex((g) => g.id === id);
    if (idx >= 0) {
      locks.guests.splice(idx, 1);
      publishLocks(`Đã mở khóa link của ${name || id}.`);
    } else {
      if (!window.confirm(`Khóa link thiệp của "${name || id}"?\nKhách này mở link sẽ chỉ thấy thông báo thiệp đang tạm khóa.`)) return;
      locks.guests.unshift({ id, name: name || '', mode, at: Date.now() });
      publishLocks(`Đã khóa link của ${name || id}.`);
    }
  }
  function initLockPanel() {
    document.addEventListener('click', (e) => {
      const m = e.target.closest('[data-lock-mode-toggle]');
      if (m) { toggleModeLock(m.getAttribute('data-lock-mode-toggle')); return; }
      const g = e.target.closest('[data-lock-guest]');
      if (g) {
        e.preventDefault();
        toggleGuestLock(g.getAttribute('data-lock-guest'), g.getAttribute('data-lock-name'), g.getAttribute('data-lock-mode'));
      }
    });
    $('btnSaveLockMessage')?.addEventListener('click', () => {
      getLocks().message = String($('lockMessageInput')?.value || '').trim().slice(0, 500);
      publishLocks('Đã lưu lời nhắn khi thiệp bị khóa.');
    });
    renderLockPanel();
  }

  /* ---------- Xoá khách mời: admin (mọi nhóm) & cô dâu (chỉ Nhà Gái) ---------- */
  function canDeleteGuests() { return authState.role === 'admin' || authState.role === 'bride'; }
  function canDeleteGuest(item) {
    // Khách link riêng đã mời: không cho xoá (khách vãng lai xoá bình thường)
    if (item && item.type === 'Link riêng' && WS.invitedKey(item.invited) === 'yes') return false;
    if (authState.role === 'admin') return true;
    return authState.role === 'bride' && item.side === 'Nhà Gái';
  }
  function currentPageItems() {
    return (dbState.lastResult && Array.isArray(dbState.lastResult.items) ? dbState.lastResult.items : []).filter((it) => it.id && canDeleteGuest(it));
  }
  function sideGroupLabel(side) {
    return ({ all: 'TẤT CẢ khách mời', groom: 'khách Nhà Trai', bride: 'khách Nhà Gái', both: 'khách Bản chung', groom_both: 'khách Nhà Trai & Bản chung' })[side] || 'khách mời';
  }
  function syncBulkBar() {
    const bar = $('dbBulkBar');
    if (!bar) return;
    const show = canDeleteGuests() && authState.mode !== 'login_required';
    bar.classList.toggle('hidden', !show);
    if (!show) return;
    const n = dbState.selected.size;
    const delSel = $('btnDbDeleteSelected');
    if (delSel) { delSel.disabled = !n; delSel.textContent = `Xoá đã chọn (${n})`; }
    const pageIds = currentPageItems().map((it) => String(it.id));
    const all = $('dbSelectAll');
    if (all) {
      all.checked = pageIds.length > 0 && pageIds.every((id) => dbState.selected.has(id));
      all.indeterminate = !all.checked && pageIds.some((id) => dbState.selected.has(id));
    }
  }
  async function deleteGuests({ ids }) {
    const apiUrl = String(draft.sheetApiUrl || '').trim();
    const idSet = new Set((ids || []).map(String));
    // Xoá ngay trên màn hình, gửi Google Sheet chạy nền; lỗi thì khôi phục
    const backup = dbState.cache ? dbState.cache.rows.slice() : null;
    if (dbState.cache) dbState.cache.rows = dbState.cache.rows.filter((r) => !idSet.has(String(r.id)));
    const histBackup = loadHistory();
    saveHistory(histBackup.filter((x) => !idSet.has(String(x.gid || buildDeterministicGuestId(x.side, x.guest)))));
    dbState.selected.clear();
    renderGuestDbFromCache();
    try {
      let accessToken = '';
      if (SB && SB.isConfigured(draft)) {
        try { const sess = await SB.ensureValidSession(draft); accessToken = sess?.access_token || authState.session?.access_token || ''; } catch (_) {}
      }
      const res = await WS.deleteSheetGuests(apiUrl, { accessToken, ids: [...idSet] });
      showToast(res.localOnly ? 'Đã xoá trên máy này.' : `Đã xoá ${res.deleted || 0} khách mời khỏi Google Sheet.`);
    } catch (err) {
      saveHistory(histBackup);
      if (backup && dbState.cache) { dbState.cache.rows = backup; renderGuestDbFromCache(); }
      throw err;
    }
  }

  // Giờ Việt Nam dạng "dd/MM/yyyy HH:mm"
  function vnNowStr(d = new Date()) {
    const vn = new Date(d.getTime() + 7 * 3600 * 1000);
    const p2 = (n) => String(n).padStart(2, '0');
    return `${p2(vn.getUTCDate())}/${p2(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} ${p2(vn.getUTCHours())}:${p2(vn.getUTCMinutes())}`;
  }

  // "Mon Dec 21 2026 06:34:00 GMT+0700 (...)" (Apps Script bản cũ) -> "21/12/2026 06:34" giờ Việt Nam
  function fmtVnTime(v) {
    const str = String(v || '').trim();
    if (!str || /^\d{1,2}\/\d{1,2}\/\d{4}/.test(str)) return str;
    const d = new Date(str.replace(/\s*\(.*\)\s*$/, ''));
    if (Number.isNaN(d.getTime())) return str;
    const vn = new Date(d.getTime() + 7 * 3600 * 1000);
    const p2 = (n) => String(n).padStart(2, '0');
    return `${p2(vn.getUTCDate())}/${p2(vn.getUTCMonth() + 1)}/${vn.getUTCFullYear()} ${p2(vn.getUTCHours())}:${p2(vn.getUTCMinutes())}`;
  }

  function renderGuestDbResult(res, fallbackErrorMsg = '') {
    renderGuestStats(res.stats);

    const noteEl = $('dbSourceNote');
    if (noteEl) {
      if (authState.role !== 'admin') {
        const scopeLabel = authState.role === 'groom' ? 'Nhà Trai &amp; Bản chung' : 'Nhà Gái &amp; Bản chung';
        noteEl.innerHTML = `🟢 Đang hiển thị danh sách khách mời thuộc <strong>${scopeLabel}</strong> (${res.stats?.total || 0} bản ghi · đồng bộ Google Sheet).`;
      } else if (res.source === 'google_sheet') {
        noteEl.innerHTML = `🟢 Đang tra cứu trực tiếp từ <strong>Google Sheet</strong> (${res.stats?.total || 0} bản ghi · tự động ghi nhận từ cả 3 link thiệp).`;
      } else if (fallbackErrorMsg) {
        noteEl.innerHTML = `⚠️ Không kết nối được Google Sheet (${escHtml(fallbackErrorMsg)}). Đang hiển thị tạm dữ liệu trên máy này.`;
      } else {
        noteEl.innerHTML = '🟡 Đang hiển thị dữ liệu lưu trên máy này. Kiểm tra link Apps Script trong tab <strong>Hệ thống &amp; Đồng bộ</strong>.';
      }
    }

    const listEl = $('guestDbList');
    const pagerEl = $('guestDbPager');
    const numsEl = $('dbPageNumbers');
    const rangeEl = $('dbRangeSummary');
    if (!listEl) return;

    const items = Array.isArray(res.items) ? res.items : [];
    const page = res.page || 1;
    const pageSize = res.pageSize || dbState.pageSize || DB_PAGE_SIZE;
    const totalFiltered = res.totalFiltered || 0;
    const totalPages = res.totalPages || 1;

    if (!items.length) {
      const hasFilters = dbState.side !== 'all' || dbState.type !== 'all' || dbState.viewed !== 'all' || dbState.rsvp !== 'all' || dbState.invited !== 'all' || Boolean(dbState.q);
      listEl.innerHTML = hasFilters
        ? '<div class="guest-db-empty">Không tìm thấy khách mời nào khớp bộ lọc hiện tại.</div>'
        : '<div class="guest-db-empty">Chưa có bản ghi khách mời nào. Hãy tạo link khách mời ở khung bên trên hoặc mở thử link thiệp!</div>';
      pagerEl?.classList.add('hidden');
      if (rangeEl) rangeEl.textContent = '';
      syncBulkBar();
      return;
    }

    const startOffset = (page - 1) * pageSize;
    listEl.innerHTML = items.map((item, idx) => {
      const stt = startOffset + idx + 1;
      const isNamed = item.type === 'Link riêng';
      const sideCls = item.side === 'Nhà Trai' ? 'side-groom' : (item.side === 'Nhà Gái' ? 'side-bride' : 'side-both');
      const isViewed = item.viewed === 'Đã xem';
      const openCount = Number(item.openCount) || 0;
      const viewLabel = isViewed ? `Đã mở (${Math.max(1, openCount)} lần)` : 'Chưa mở thiệp';

      let rsvpCls = 'pending';
      let rsvpLabel = 'Chưa phản hồi';
      if (item.rsvpStatus === 'Sẽ tham dự') {
        rsvpCls = 'attending';
        rsvpLabel = `Sẽ tham dự${item.guestCount ? ` · ${item.guestCount}` : ''}`;
      } else if (item.rsvpStatus === 'Rất tiếc bận') {
        rsvpCls = 'declined';
        rsvpLabel = 'Rất tiếc bận';
      }
      if (rsvpCls !== 'pending' && !guestRsvpOf(item) && item.rsvpManual) rsvpLabel += ' (tôi chọn)';
      const travelBadge = item.travel ? `<span class="g-badge travel">${item.travel === 'Đi chung xe' ? '🚌' : '🚗'} ${escHtml(item.travel)}</span>` : '';

      const canDel = canDeleteGuest(item);
      const delBtn = canDel && item.id
        ? `<button type="button" class="mini-icon-btn is-danger" data-db-del="${escHtml(item.id)}" data-db-del-name="${escHtml(item.name || 'Khách vãng lai')}" title="Xoá khách mời này">${TRASH_SVG}</button>`
        : '';
      const lockMode = lockModeFromId(item.id);
      const lockBtn = isNamed && lockMode ? lockBtnHtml(item.id, item.name, lockMode) : '';
      const isLinkLocked = Boolean(lockBtn) && isGuestLocked(item.id);
      const actionsHtml = (item.link || delBtn || lockBtn)
        ? `<div class="grc-actions">
             ${item.link ? `<button type="button" class="mini-icon-btn" data-db-copy="${escHtml(item.link)}" title="Copy link thiệp">${COPY_SVG}</button>
             <a href="${escHtml(item.link)}" target="_blank" rel="noopener" class="mini-icon-btn" title="Mở link thiệp">${EXT_SVG}</a>` : ''}
             ${lockBtn}
             ${delBtn}
           </div>`
        : '';
      const isSel = dbState.selected.has(String(item.id));
      const selHtml = canDel && item.id
        ? `<label class="grc-select"><input type="checkbox" data-db-sel="${escHtml(item.id)}" ${isSel ? 'checked' : ''} aria-label="Chọn để xoá" /></label>`
        : '';

      const metaParts = [`<span>Nguồn: <strong>${escHtml(formatSourcePathLabel(item.sourceMode))}</strong></span>`];
      const createdAt = item.createdAt || (!item.lastOpen ? item.updatedAt : '');
      if (createdAt) metaParts.push(`<span>Ngày tạo: <strong>${escHtml(fmtVnTime(createdAt))}</strong></span>`);
      if (item.lastOpen) metaParts.push(`<span>Mở gần nhất: ${escHtml(fmtVnTime(item.lastOpen))}</span>`);
      if (item.id) metaParts.push(`<span>Mã: ${escHtml(item.id)}</span>`);

      const wishHtml = item.wish ? `<p class="grc-wish">“${escHtml(item.wish)}”</p>` : '';
      const inv = item.type === 'Link lạ' ? null : inviteInfoForItem(item);
      const inviteHtml = inv && canCreateLinkSide(inv.mode)
        ? `<button type="button" class="grc-invite-btn" data-db-invite="${escHtml(String(stt))}" data-inv-mode="${escHtml(inv.mode)}" data-inv-name="${escHtml(inv.name)}" data-inv-url="${escHtml(inv.url)}">${MSG_SVG}<span>Copy tin nhắn mời${inv.name === 'Bạn' ? ' (gửi chung: Bạn)' : ''}</span></button>`
        : '';

      return `
        <article class="guest-row-card${isSel ? ' is-selected' : ''}${isLinkLocked ? ' is-link-locked' : ''}" data-guest-id="${escHtml(item.id)}">
          <div class="grc-top">
            <div class="grc-title-wrap">
              <div class="grc-name">${selHtml}<span class="grc-stt">#${stt}</span>${escHtml(item.name || 'Khách vãng lai')}${dupBadgeNo(item) ? `<span class="grc-dup-badge" title="Khách trùng tên — dùng ô Ghi chú để phân biệt">trùng tên #${dupBadgeNo(item)}</span>` : ''}${isLinkLocked ? '<span class="grc-lock-badge">Đã khóa link</span>' : ''}</div>
              <div class="grc-badges">
                <span class="g-badge ${isNamed ? 'named' : (item.type === 'Link lạ' ? 'suspect' : 'walkin')}" ${item.type === 'Link lạ' ? 'title="Có người tự sửa tên trên link — thiệp đã bị chặn"' : ''}>${isNamed ? 'Link riêng' : (item.type === 'Link lạ' ? '⚠️ Link lạ (sửa tên)' : 'Vãng lai')}</span>
                <span class="g-badge ${sideCls}">${escHtml(item.side || 'Bản chung')}</span>
                <span class="g-badge ${isViewed ? 'viewed' : 'unviewed'}">${escHtml(viewLabel)}</span>
                <span class="g-badge ${rsvpCls}">${escHtml(rsvpLabel)}</span>
                ${travelBadge}
              </div>
            </div>
            ${actionsHtml}
          </div>
          <div class="grc-meta">${metaParts.join('')}</div>
          ${item.id ? invitedControlHtml(item) : ''}
          ${item.id && item.type !== 'Link lạ' ? attendControlHtml(item) : ''}
          ${item.id ? `<div class="grc-note-edit">
            <label class="grc-note-lbl" for="note-${escHtml(item.id)}">Ghi chú</label>
            <textarea id="note-${escHtml(item.id)}" autocomplete="off" class="grc-note-input" rows="1" maxlength="500" data-db-note="${escHtml(item.id)}" placeholder="Thêm ghi chú về khách (chỉ lưu Google Sheet, không hiện trên thiệp)...">${escHtml(item.note || '')}</textarea>
          </div>` : ''}
          ${wishHtml}
          ${inviteHtml}
        </article>
      `;
    }).join('');

    syncBulkBar();
    const fromIdx = startOffset + 1;
    const toIdx = startOffset + items.length;
    if (rangeEl) {
      rangeEl.textContent = `Hiển thị ${fromIdx}–${toIdx} trên tổng ${totalFiltered} bản ghi (Trang ${page}/${totalPages} · ${pageSize} bản ghi/trang)`;
    }

    if (pagerEl && numsEl) {
      if (totalPages > 1) {
        pagerEl.classList.remove('hidden');
        $('btnDbPrev').disabled = page <= 1;
        $('btnDbNext').disabled = page >= totalPages;
        const model = buildPageNumbers(page, totalPages);
        numsEl.innerHTML = model.map((p) => {
          if (p === '...') return '<span style="padding:0 4px; color:var(--muted); font-weight:700;">…</span>';
          return `<button type="button" class="pager-btn ${p === page ? 'active' : ''}" data-db-page="${p}">${p}</button>`;
        }).join('');
      } else {
        pagerEl.classList.add('hidden');
        numsEl.innerHTML = '';
      }
    }
  }

  function currentDbQuery() {
    return {
      scope: getRoleScope(),
      side: dbState.side,
      type: dbState.type,
      viewed: dbState.viewed,
      rsvp: dbState.rsvp,
      invited: dbState.invited,
      q: dbState.q,
      page: dbState.page,
      pageSize: dbState.pageSize
    };
  }

  // Vẽ lại danh sách từ dữ liệu đã tải (tức thì, không gọi Google Sheet)
  function renderGuestDbFromCache() {
    if (!dbState.cache) return;
    const res = WS.filterGuestRows(dbState.cache.rows, currentDbQuery(), dbState.cache.source);
    dbState.page = res.page || 1;
    dbState.lastResult = res;
    renderGuestDbResult(res, dbState.cache.error || '');
    document.querySelectorAll('#guestDbList [data-db-note]').forEach((el) => {
      if (el.value) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; }
    });
    renderHistory();
  }

  async function loadGuestDb(targetPage, opts = {}) {
    if (authState.mode === 'login_required') return;
    if (typeof targetPage === 'number' && !Number.isNaN(targetPage)) {
      dbState.page = Math.max(1, targetPage);
    }
    if (dbState.cache && !opts.force) {
      renderGuestDbFromCache();
      return;
    }
    const reqId = ++dbRequestSeq;
    const apiUrl = String(draft.sheetApiUrl || '').trim();
    if (apiUrl && $('guestDbList') && !$('guestDbList').children.length) {
      $('guestDbList').innerHTML = '<div class="guest-db-empty">Đang tải danh sách khách mời từ Google Sheet...</div>';
    }
    $('btnRefreshGuestDb')?.classList.add('is-loading');
    try {
      const res = await WS.fetchAllSheetGuests(apiUrl, getRoleScope());
      if (reqId !== dbRequestSeq) return;
      dbState.cache = { rows: res.rows, source: res.source, error: '' };
    } catch (err) {
      if (reqId !== dbRequestSeq) return;
      dbState.cache = { rows: WS.queryLocalGuests({ pageSize: 100000 }).items, source: 'local', error: err.message };
    } finally {
      if (reqId === dbRequestSeq) $('btnRefreshGuestDb')?.classList.remove('is-loading');
    }
    renderGuestDbFromCache();
  }

  function initGuestDatabase() {
    $('dbSideTabs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-db-side]');
      if (!btn) return;
      $('dbSideTabs').querySelectorAll('[data-db-side]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      dbState.side = btn.dataset.dbSide || 'all';
      dbState.selected.clear();
      loadGuestDb(1);
    });

    $('dbFilterType')?.addEventListener('change', (e) => { dbState.type = e.target.value; loadGuestDb(1); });
    $('dbFilterViewed')?.addEventListener('change', (e) => { dbState.viewed = e.target.value; loadGuestDb(1); });
    $('dbFilterRsvp')?.addEventListener('change', (e) => { dbState.rsvp = e.target.value; loadGuestDb(1); });
    $('guestDbList')?.addEventListener('change', (e) => {
      const rsvpSel = e.target.closest('select[data-db-rsvp-manual]');
      if (rsvpSel) { saveGuestFields(rsvpSel.getAttribute('data-db-rsvp-manual'), { rsvpManual: rsvpSel.value }); return; }
      const travelSel = e.target.closest('select[data-db-travel]');
      if (travelSel) { saveGuestFields(travelSel.getAttribute('data-db-travel'), { travel: travelSel.value }); return; }
      const sel = e.target.closest('select[data-db-invited]');
      if (sel) {
        const id = sel.getAttribute('data-db-invited');
        const key = sel.value;
        const other = sel.parentElement.querySelector('[data-db-invited-other]');
        const detail = key === 'other' && other ? other.value.trim() : '';
        saveGuestInvited(id, invitedValueFor(key, detail), { focusOther: key === 'other' });
        return;
      }
      const other = e.target.closest('[data-db-invited-other]');
      if (other) {
        saveGuestInvited(other.getAttribute('data-db-invited-other'), invitedValueFor('other', other.value.trim()), { rerender: false });
        return;
      }
      const noteEl = e.target.closest('[data-db-note]');
      if (noteEl) saveGuestNote(noteEl);
    });
    // Ô ghi chú tự giãn theo nội dung
    $('guestDbList')?.addEventListener('input', (e) => {
      const noteEl = e.target.closest('[data-db-note]');
      if (noteEl) { noteEl.style.height = 'auto'; noteEl.style.height = `${noteEl.scrollHeight + 2}px`; }
    });
    $('guestDbList')?.addEventListener('keydown', (e) => {
      const other = e.target.closest('[data-db-invited-other]');
      if (other && e.key === 'Enter') { e.preventDefault(); other.blur(); }
    });
    $('dbFilterInvited')?.addEventListener('change', (e) => { dbState.invited = e.target.value; loadGuestDb(1); });
    if ($('dbPageSize')) $('dbPageSize').value = String(dbState.pageSize);
    $('dbPageSize')?.addEventListener('change', (e) => {
      dbState.pageSize = parseInt(e.target.value, 10) || 10;
      try { localStorage.setItem('admin_db_page_size', String(dbState.pageSize)); } catch (_) {}
      loadGuestDb(1);
    });

    $('dbSearchInput')?.addEventListener('input', (e) => {
      dbState.q = e.target.value.trim();
      clearTimeout(dbSearchTimer);
      dbSearchTimer = setTimeout(() => loadGuestDb(1), 220);
    });

    $('btnRefreshGuestDb')?.addEventListener('click', () => {
      loadGuestDb(dbState.page, { force: true });
      showToast('Đã làm mới danh sách từ Google Sheet!');
    });

    $('btnDbPrev')?.addEventListener('click', () => { if (dbState.page > 1) loadGuestDb(dbState.page - 1); });
    $('btnDbNext')?.addEventListener('click', () => { if (dbState.lastResult && dbState.page < dbState.lastResult.totalPages) loadGuestDb(dbState.page + 1); });
    $('dbPageNumbers')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-db-page]');
      if (!btn) return;
      const p = parseInt(btn.dataset.dbPage, 10);
      if (p && p !== dbState.page) loadGuestDb(p);
    });

    $('guestDbList')?.addEventListener('change', (e) => {
      const cb = e.target.closest('[data-db-sel]');
      if (!cb) return;
      const id = String(cb.dataset.dbSel);
      if (cb.checked) dbState.selected.add(id); else dbState.selected.delete(id);
      cb.closest('.guest-row-card')?.classList.toggle('is-selected', cb.checked);
      syncBulkBar();
    });
    $('dbSelectAll')?.addEventListener('change', (e) => {
      currentPageItems().forEach((it) => { if (e.target.checked) dbState.selected.add(String(it.id)); else dbState.selected.delete(String(it.id)); });
      $('guestDbList').querySelectorAll('[data-db-sel]').forEach((cb) => {
        cb.checked = dbState.selected.has(String(cb.dataset.dbSel));
        cb.closest('.guest-row-card')?.classList.toggle('is-selected', cb.checked);
      });
      syncBulkBar();
    });
    const runDelete = async (btn, opts) => {
      if (btn) btn.disabled = true;
      try { await deleteGuests(opts); } catch (err) { alert(`⚠️ Không xoá được: ${err.message}`); } finally { if (btn) btn.disabled = false; syncBulkBar(); }
    };
    $('btnDbDeleteSelected')?.addEventListener('click', (e) => {
      if (!canDeleteGuests()) return;
      const ids = [...dbState.selected];
      if (!ids.length) return;
      if (!confirm(`Xoá ${ids.length} khách mời đã chọn?\nDữ liệu sẽ bị xoá khỏi Google Sheet và không thể khôi phục.`)) return;
      runDelete(e.currentTarget, { ids });
    });
    $('guestDbList')?.addEventListener('click', (e) => {
      const del = e.target.closest('[data-db-del]');
      if (del) {
        if (!canDeleteGuests()) return;
        if (!confirm(`Xoá khách mời "${del.dataset.dbDelName}"?\nKhông thể khôi phục sau khi xoá.`)) return;
        runDelete(null, { ids: [del.dataset.dbDel] });
        return;
      }
      const invBtn = e.target.closest('[data-db-invite]');
      if (invBtn) {
        const msg = buildInviteMessage(invBtn.dataset.invMode, invBtn.dataset.invName, invBtn.dataset.invUrl);
        copyText(msg).then(() => {
          invBtn.classList.add('copied');
          const lbl = invBtn.querySelector('span');
          const old = lbl ? lbl.textContent : '';
          if (lbl) lbl.textContent = 'Đã copy tin nhắn mời ✓';
          showToast(`Đã copy tin nhắn mời ${invBtn.dataset.invName}!`);
          setTimeout(() => { invBtn.classList.remove('copied'); if (lbl) lbl.textContent = old; }, 1600);
        });
        return;
      }
      const btn = e.target.closest('[data-db-copy]');
      if (!btn) return;
      const link = btn.dataset.dbCopy;
      if (!link) return;
      copyText(link).then(() => {
        btn.innerHTML = CHECK_SVG;
        showToast('Đã copy link thiệp mời!');
        setTimeout(() => { btn.innerHTML = COPY_SVG; }, 1400);
      });
    });

    $('btnCopyGasCode')?.addEventListener('click', async () => {
      if (authState.role !== 'admin') return;
      const btn = $('btnCopyGasCode');
      btn.disabled = true;
      try {
        const res = await fetch(`${BASE}/scripts/google-apps-script.gs?v=${Date.now()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const code = await res.text();
        await copyText(code);
        setSheetConnectMsg('ok', '✅ Đã copy toàn bộ mã <strong>Google Apps Script</strong>! Mở Google Sheet → <strong>Tiện ích mở rộng → Apps Script</strong> → dán đè và bấm Lưu → Triển khai.');
        showToast('Đã copy mã Google Apps Script!');
      } catch (err) {
        setSheetConnectMsg('err', `⚠️ Không thể tải mã Apps Script (${escHtml(err.message)}).`);
      } finally {
        btn.disabled = false;
      }
    });

    $('btnConnectSheet')?.addEventListener('click', async () => {
      if (authState.role !== 'admin') return;
      const input = $('cfgSheetApiUrl');
      const btn = $('btnConnectSheet');
      const url = (input?.value || '').trim();

      if (!url) {
        if (draft.sheetApiUrl) {
          draft.sheetApiUrl = '';
          dirty.sheet = true;
          draft.updatedAt = Date.now();
          await WS.saveLocalConfig(draft);
          syncSheetConnectionUI();
          loadGuestDb(1, { force: true });
          setSheetConnectMsg('warn', 'Đã ngắt link Google Apps Script trên máy này.');
          showToast('Đã ngắt kết nối Apps Script');
        } else {
          showToast('Vui lòng dán đường link Google Apps Script (.../exec)!');
          input?.focus();
        }
        return;
      }

      if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(url)) {
        setSheetConnectMsg('err', '⚠️ Đường link chưa đúng định dạng Apps Script Web App (<code>https://script.google.com/macros/s/.../exec</code>).');
        return;
      }

      btn.disabled = true;
      btn.textContent = 'Đang kiểm tra...';
      setSheetConnectMsg('warn', 'Đang kiểm tra kết nối tới Google Sheet...');

      try {
        await WS.pingSheet(url);
        draft.sheetApiUrl = url;
        dirty.sheet = true;
        draft.updatedAt = Date.now();
        await WS.saveLocalConfig(draft);
        syncSheetConnectionUI();

        const tok = getEffectiveToken();
        if (tok) {
          btn.textContent = 'Đang đồng bộ Web...';
          const { config: published } = await WS.publishConfigToGitHub(draft, {
            token: tok,
            dirty: { groom: false, bride: false, sheet: true, supabase: false, photoKeys: [], albumIndices: [] }
          });
          draft = published;
          dirty.sheet = false;
          syncSheetConnectionUI();
          setSheetConnectMsg('ok', '✅ <strong>Đã kết nối Google Sheet &amp; đồng bộ lên cả 3 link thiệp!</strong>');
          showToast('Kết nối Google Sheet & đồng bộ Web thành công!');
        } else {
          setSheetConnectMsg('ok', '✅ <strong>Kết nối Google Sheet thành công!</strong>');
          showToast('Kết nối Google Sheet thành công!');
        }
        await loadGuestDb(1, { force: true });
      } catch (err) {
        setSheetConnectMsg('err', `⚠️ Chưa kết nối được Google Sheet: <strong>${escHtml(err.message)}</strong>`);
        showToast('Lỗi kết nối Google Sheet!');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Kết nối Sheet';
      }
    });

    window.addEventListener('storage', (e) => {
      if (e.key === 'thiep_cuoi_guest_db_local_v1' && !String(draft.sheetApiUrl || '').trim()) loadGuestDb(dbState.page, { force: true });
    });
  }

  /* =========================================================================
     7. SUPABASE AUTH, ROLE-BASED PERMISSIONS (ADMIN / GROOM / BRIDE) & USER CRUD
     ========================================================================= */
  function setAuthGateMsg(type, html) {
    const el = $('authGateMsg');
    if (!el) return;
    if (!html) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.className = `status-banner ${type}`;
    el.innerHTML = html;
    el.classList.remove('hidden');
  }

  function setSupabaseConnectMsg(type, html) {
    const el = $('supabaseConnectMsg');
    if (!el) return;
    if (!html) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.className = `status-banner ${type}`;
    el.innerHTML = html;
    el.classList.remove('hidden');
  }

  function setUserMgmtMsg(type, html) {
    const el = $('userMgmtMsg');
    if (!el) return;
    if (!html) { el.classList.add('hidden'); el.innerHTML = ''; return; }
    el.className = `status-banner ${type}`;
    el.innerHTML = html;
    el.classList.remove('hidden');
  }

  function syncSupabaseConnectionUI() {
    const configured = SB && SB.isConfigured(draft);
    if ($('cfgSupabaseUrl')) $('cfgSupabaseUrl').value = draft.supabaseUrl || '';
    if ($('cfgSupabaseAnonKey')) $('cfgSupabaseAnonKey').value = draft.supabaseAnonKey || '';
    const badge = $('supabaseStatusBadge');
    if (badge) {
      badge.textContent = configured ? 'Đã kết nối Supabase' : 'Chưa kết nối';
      badge.classList.toggle('connected', Boolean(configured));
    }
    $('btnDisconnectSupabase')?.classList.toggle('hidden', !configured);
    const canManageUsers = Boolean(configured && authState.mode === 'authenticated' && authState.role === 'admin' && authState.session);
    $('userMgmtPanel')?.classList.toggle('hidden', !canManageUsers);
  }

  function renderSessionBar() {
    const bar = $('sessionBar');
    const pill = $('sessionRolePill');
    const nameEl = $('sessionUserName');
    const btnSignOut = $('btnSignOut');
    const btnQuickSb = $('btnOpenSupabaseQuick');
    if (!bar) return;

    if (authState.mode === 'open_admin') {
      pill.className = 'role-pill admin';
      pill.textContent = 'Admin';
      nameEl.textContent = 'Quản trị toàn quyền';
      btnSignOut?.classList.add('hidden');
      btnQuickSb?.classList.remove('hidden');
      return;
    }

    const roleMap = {
      admin: { cls: 'admin', label: 'Admin' },
      groom: { cls: 'groom', label: 'Chú rể' },
      bride: { cls: 'bride', label: 'Cô dâu' }
    };
    const r = roleMap[authState.role] || roleMap.groom;
    pill.className = `role-pill ${r.cls}`;
    pill.textContent = r.label;
    nameEl.textContent = authState.profile?.full_name || authState.profile?.email || r.label;
    btnSignOut?.classList.remove('hidden');
    btnQuickSb?.classList.add('hidden');
  }

  function renderScopedDbSideTabs(role) {
    const container = $('dbSideTabs');
    if (!container) return;
    if (role === 'groom') {
      container.classList.remove('hidden');
      container.classList.add('cols-3');
      container.innerHTML = `
        <button type="button" class="db-side-tab active" data-db-side="groom_both">Tất cả</button>
        <button type="button" class="db-side-tab" data-db-side="groom">Nhà Trai</button>
        <button type="button" class="db-side-tab" data-db-side="both">Bản chung</button>
      `;
      dbState.side = 'groom_both';
    } else if (role === 'bride') {
      container.classList.remove('hidden');
      container.classList.add('cols-3');
      container.innerHTML = `
        <button type="button" class="db-side-tab active" data-db-side="bride_both">Tất cả</button>
        <button type="button" class="db-side-tab" data-db-side="bride">Nhà Gái</button>
        <button type="button" class="db-side-tab" data-db-side="both">Bản chung</button>
      `;
      dbState.side = 'bride_both';
    } else {
      container.classList.remove('hidden');
      container.classList.remove('cols-3');
      container.innerHTML = `
        <button type="button" class="db-side-tab active" data-db-side="all">Tất cả</button>
        <button type="button" class="db-side-tab" data-db-side="groom">Nhà Trai</button>
        <button type="button" class="db-side-tab" data-db-side="bride">Nhà Gái</button>
        <button type="button" class="db-side-tab" data-db-side="both">Bản chung</button>
      `;
      dbState.side = 'all';
    }
  }

  function applyRolePermissions(preferredTab) {
    const role = authState.role;
    const isAdmin = role === 'admin';
    const isGroom = role === 'groom';
    const isBride = role === 'bride';

    const showLogin = authState.mode === 'login_required';
    $('authGateSection')?.classList.toggle('hidden', !showLogin);
    $('studioWorkspace')?.classList.toggle('hidden', showLogin);
    $('stickySaveBar')?.classList.toggle('hidden', showLogin || isBride);

    renderSessionBar();
    if (showLogin) return;

    document.querySelectorAll('[data-admin-only="true"]').forEach((el) => {
      el.classList.toggle('hidden', !isAdmin);
    });

    // Tài khoản Cô dâu chỉ thấy và chỉ có quyền vào tab Khách mời & Tạo link Nhà Gái
    document.querySelectorAll('[data-portal-tab]').forEach((btn) => {
      const tab = btn.dataset.portalTab;
      if (isBride) {
        btn.classList.toggle('hidden', tab !== 'GUESTS');
      } else if (!isAdmin && tab === 'SYSTEM') {
        btn.classList.add('hidden');
      } else {
        btn.classList.remove('hidden');
      }
    });

    document.querySelectorAll('[data-preview-side]').forEach((a) => {
      const s = a.dataset.previewSide;
      const allowed = isAdmin || (isGroom && (s === 'groom' || s === 'both')) || (isBride && s === 'bride');
      a.classList.toggle('hidden', !allowed);
    });

    $('btnCreateGroomLink')?.classList.toggle('hidden', isBride);
    $('btnCreateBrideLink')?.classList.toggle('hidden', isGroom);
    $('btnCreateBothLink')?.classList.remove('hidden');
    $('linkBtnRow')?.classList.toggle('single-col', isGroom || isBride);
    if (isGroom) lastSideCreated = 'nha-trai';
    else if (isBride) lastSideCreated = 'nha-gai';
    $('linkResultBox')?.classList.add('hidden');

    if ($('secGuestDbTitle')) {
      $('secGuestDbTitle').textContent = isBride
        ? 'Khách Mời & Link Thiệp Nhà Gái'
        : 'Khách Mời, Link Riêng & Phản Hồi RSVP';
    }
    if ($('linkGenDesc')) {
      $('linkGenDesc').textContent = isBride
        ? 'Nhập tên khách mời phía Nhà Gái rồi bấm "Tạo link Nhà Gái". Tên khách sẽ tự hiển thị trang trọng trên thiệp Nhà Gái và đồng bộ vào danh sách khách Nhà Gái.'
        : 'Nhập tên khách muốn mời rồi chọn loại thiệp. Tên khách sẽ tự hiển thị trang trọng trên bìa thiệp, lời mời, phần xác nhận và tự ghi vào Google Sheet.';
    }

    renderHistory();
    renderLockPanel();

    renderScopedDbSideTabs(role);

    $('configSideTabs')?.classList.toggle('hidden', !isAdmin);
    if (isGroom) {
      if ($('configScopeDesc')) $('configScopeDesc').innerHTML = 'Chỉnh sửa thông tin <strong>Nhà Trai</strong>. Khi bấm <strong>Lưu</strong>, thiệp Nhà Trai và bản chung sẽ tự cập nhật.';
      loadSideToForm('groom');
    } else if (!isBride) {
      if ($('configScopeDesc')) $('configScopeDesc').innerHTML = 'Chọn tab <strong>Nhà Trai</strong> hoặc <strong>Nhà Gái</strong> để chỉnh sửa thông tin tương ứng. Khi bấm <strong>Lưu</strong>, cả 3 link thiệp sẽ đồng bộ.';
      loadSideToForm(preferredTab || activeSide || 'groom');
    }

    if (!isBride) {
      renderAllPhotoSlots();
      renderSectionToggles();
      updateOverviewCards();
      syncSheetConnectionUI();
      syncSupabaseConnectionUI();
      updateSyncBadge();
    }
    loadGuestDb(1, { force: true });

    if (isAdmin && authState.mode === 'authenticated') {
      loadUsersList();
    }
    setActivePortalTab(isBride ? 'GUESTS' : (activeTab || 'OVERVIEW'));
  }

  async function renderUsersList(users) {
    const container = $('usersListContainer');
    if (!container) return;
    if (!Array.isArray(users) || !users.length) {
      container.innerHTML = '<div class="guest-db-empty">Chưa có tài khoản nào trong Supabase.</div>';
      return;
    }
    const myId = authState.profile?.id || authState.session?.user?.id || '';
    const roleBadgeMap = {
      admin: { cls: 'admin', label: 'Admin' },
      groom: { cls: 'groom', label: 'Chú rể' },
      bride: { cls: 'bride', label: 'Cô dâu' }
    };
    container.innerHTML = users.map((u) => {
      const rb = roleBadgeMap[u.role] || roleBadgeMap.groom;
      const isSelf = u.id === myId;
      const isActive = Boolean(u.is_active);
      return `
        <div class="user-row-card" data-user-id="${escHtml(u.id)}">
          <div class="user-row-top">
            <div style="min-width:0;">
              <div class="user-row-name">${escHtml(u.full_name || u.email)} ${isSelf ? '<span style="color:var(--gold); font-size:11px;">(Bạn)</span>' : ''}</div>
              <div class="user-row-email">${escHtml(u.email)}</div>
            </div>
            <span class="role-pill ${rb.cls}">${rb.label}</span>
          </div>
          <div class="user-row-controls">
            <select class="select user-role-select" data-user-role-sel="${escHtml(u.id)}" ${isSelf ? 'disabled' : ''}>
              <option value="groom" ${u.role === 'groom' ? 'selected' : ''}>Chú rể (Nhà Trai + Chung)</option>
              <option value="bride" ${u.role === 'bride' ? 'selected' : ''}>Cô dâu (Chỉ tạo link &amp; xem khách Nhà Gái)</option>
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin (Toàn quyền)</option>
            </select>
            <button type="button" class="user-ctrl-btn ${isActive ? 'active-ok' : 'locked'}" data-user-toggle-active="${escHtml(u.id)}" data-cur-active="${isActive ? '1' : '0'}" ${isSelf ? 'disabled' : ''}>
              ${isActive ? 'Đang mở' : 'Đang khóa'}
            </button>
            ${!isSelf ? `<button type="button" class="user-ctrl-btn" data-user-delete="${escHtml(u.id)}" data-user-email="${escHtml(u.email)}">Xóa</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  }

  async function loadUsersList() {
    if (!SB || !SB.isConfigured(draft) || !authState.session || authState.role !== 'admin') return;
    const container = $('usersListContainer');
    try {
      const users = await SB.listUsers(draft, authState.session);
      renderUsersList(users);
    } catch (err) {
      if (container) container.innerHTML = `<div class="guest-db-empty">Không tải được danh sách user: ${escHtml(err.message)}</div>`;
    }
  }

  async function activateAuthenticatedSession(session, preferredTab) {
    const profile = await SB.getCurrentProfile(draft, session);
    if (!profile) {
      await SB.signOut(draft, session);
      throw new Error('Không tìm thấy hồ sơ phân quyền cho tài khoản này trong bảng user_profiles.');
    }
    if (!profile.is_active) {
      await SB.signOut(draft, session);
      throw new Error('Tài khoản của bạn đang bị khóa.');
    }

    authState.mode = 'authenticated';
    authState.session = session;
    authState.profile = profile;
    authState.role = profile.role || 'groom';

    const settings = await SB.getAppSettings(draft, session);
    authState.remoteGhToken = String(settings.github_token || '').trim();

    const localTok = getSavedToken();
    if (authState.role === 'admin' && localTok && !authState.remoteGhToken) {
      try {
        await SB.setAppSetting(draft, session, 'github_token', localTok);
        authState.remoteGhToken = localTok;
      } catch (_) {}
    }

    const effTok = getEffectiveToken();
    if (effTok) {
      const freshGh = await WS.fetchLatestGitHubConfig(effTok);
      if (freshGh && (freshGh.updatedAt || 0) > (draft.updatedAt || 0)) {
        draft = freshGh;
      }
    }

    applyRolePermissions(preferredTab);
  }

  async function refreshLoginGateMode() {
    if (!SB || !SB.isConfigured(draft)) return;
    const hasAdmin = await SB.hasAnyAdmin(draft);
    if (!hasAdmin) {
      authState.firstAdminRegMode = true;
      $('authFirstAdminNameGroup')?.classList.remove('hidden');
      if ($('authGateTitle')) $('authGateTitle').textContent = 'Tạo Tài Khoản Admin Đầu Tiên';
      if ($('authSubmitLabel')) $('authSubmitLabel').textContent = 'Tạo tài khoản Admin & Đăng nhập';
    } else {
      authState.firstAdminRegMode = false;
      $('authFirstAdminNameGroup')?.classList.add('hidden');
      if ($('authGateTitle')) $('authGateTitle').textContent = 'Đăng Nhập Cổng Quản Lý';
      if ($('authSubmitLabel')) $('authSubmitLabel').textContent = 'Đăng nhập';
    }
  }

  function initSupabaseAndAuth() {
    $('btnOpenSupabaseQuick')?.addEventListener('click', () => {
      setActivePortalTab('SYSTEM');
      $('supabaseSetupDetails')?.setAttribute('open', '');
    });

    $('btnSignOut')?.addEventListener('click', async () => {
      await SB.signOut(draft, authState.session);
      authState.session = null;
      authState.profile = null;
      authState.remoteGhToken = '';
      authState.mode = 'login_required';
      authState.role = 'groom';
      applyRolePermissions();
      await refreshLoginGateMode();
      setAuthGateMsg('ok', 'Đã đăng xuất an toàn.');
      showToast('Đã đăng xuất!');
    });

    $('authLoginForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = ($('authEmailInput')?.value || '').trim();
      const password = $('authPasswordInput')?.value || '';
      const fullName = ($('authFullNameInput')?.value || '').trim();
      const submitBtn = $('btnAuthSubmit');
      const labelEl = $('authSubmitLabel');
      const origLabel = labelEl?.textContent || 'Đăng nhập';

      if (!email || !password) {
        setAuthGateMsg('err', 'Vui lòng nhập đầy đủ Email và Mật khẩu.');
        return;
      }

      submitBtn.disabled = true;
      if (labelEl) labelEl.textContent = authState.firstAdminRegMode ? 'Đang tạo Admin...' : 'Đang đăng nhập...';
      setAuthGateMsg('', '');

      try {
        let session = null;
        if (authState.firstAdminRegMode) {
          const signUpRes = await SB.signUpStateless(draft, { email, password, fullName: fullName || 'Admin Quản Trị', role: 'admin' });
          if (signUpRes && signUpRes.access_token) {
            SB.saveSession(signUpRes);
            session = SB.getStoredSession();
          } else {
            session = await SB.signIn(draft, email, password);
          }
        } else {
          session = await SB.signIn(draft, email, password);
        }
        await activateAuthenticatedSession(session);
        $('authPasswordInput').value = '';
        showToast(`Xin chào ${authState.profile?.full_name || authState.profile?.email}!`);
      } catch (err) {
        setAuthGateMsg('err', `⚠️ ${escHtml(err.message)}`);
      } finally {
        submitBtn.disabled = false;
        if (labelEl) labelEl.textContent = origLabel;
      }
    });

    $('btnCopySupabaseSql')?.addEventListener('click', async () => {
      if (authState.role !== 'admin') return;
      const btn = $('btnCopySupabaseSql');
      btn.disabled = true;
      try {
        const res = await fetch(`${BASE}/scripts/supabase-schema.sql?v=${Date.now()}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await copyText(await res.text());
        setSupabaseConnectMsg('ok', '✅ Đã copy mã SQL khởi tạo Supabase!');
        showToast('Đã copy mã SQL Supabase!');
      } catch (err) {
        setSupabaseConnectMsg('err', `⚠️ Lỗi tải SQL: ${escHtml(err.message)}`);
      } finally {
        btn.disabled = false;
      }
    });

    $('btnConnectSupabase')?.addEventListener('click', async () => {
      if (authState.role !== 'admin') return;
      const url = SB.cleanUrl($('cfgSupabaseUrl')?.value || '');
      const key = ($('cfgSupabaseAnonKey')?.value || '').trim();
      const btn = $('btnConnectSupabase');
      if (!url || !key) {
        setSupabaseConnectMsg('err', '⚠️ Vui lòng nhập đầy đủ Project URL và Anon Key.');
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Đang kiểm tra...';
      try {
        await SB.testConnection(url, key);
        draft.supabaseUrl = url;
        draft.supabaseAnonKey = key;
        dirty.supabase = true;
        draft.updatedAt = Date.now();
        await WS.saveLocalConfig(draft);

        const tok = getEffectiveToken();
        if (tok) {
          const { config: published } = await WS.publishConfigToGitHub(draft, {
            token: tok,
            dirty: { groom: false, bride: false, sheet: false, supabase: true, photoKeys: [], albumIndices: [] }
          });
          draft = published;
          dirty.supabase = false;
        }
        syncSupabaseConnectionUI();
        const existingSess = await SB.ensureValidSession(draft);
        if (existingSess) {
          try { await activateAuthenticatedSession(existingSess); return; } catch (_) {}
        }
        authState.mode = 'login_required';
        authState.session = null;
        authState.profile = null;
        applyRolePermissions();
        await refreshLoginGateMode();
      } catch (err) {
        setSupabaseConnectMsg('err', `⚠️ ${escHtml(err.message)}`);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Kết nối Supabase';
      }
    });

    $('btnDisconnectSupabase')?.addEventListener('click', async () => {
      if (authState.role !== 'admin') return;
      if (!window.confirm('Tắt yêu cầu đăng nhập Supabase trên trang quản lý?')) return;
      await SB.signOut(draft, authState.session);
      draft.supabaseUrl = '';
      draft.supabaseAnonKey = '';
      dirty.supabase = true;
      draft.updatedAt = Date.now();
      await WS.saveLocalConfig(draft);
      const tok = getEffectiveToken();
      if (tok) {
        try {
          const { config: published } = await WS.publishConfigToGitHub(draft, {
            token: tok,
            dirty: { groom: false, bride: false, sheet: false, supabase: true, photoKeys: [], albumIndices: [] }
          });
          draft = published;
          dirty.supabase = false;
        } catch (_) {}
      }
      authState.mode = 'open_admin';
      authState.role = 'admin';
      authState.session = null;
      authState.profile = null;
      syncSupabaseConnectionUI();
      applyRolePermissions();
      showToast('Đã tắt đăng nhập Supabase!');
    });

    $('createUserForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (authState.role !== 'admin' || !authState.session) return;
      const fullName = ($('newUserName')?.value || '').trim();
      const email = ($('newUserEmail')?.value || '').trim().toLowerCase();
      const password = $('newUserPassword')?.value || '';
      const role = $('newUserRole')?.value || 'groom';
      const btn = $('btnCreateUser');
      btn.disabled = true;
      try {
        const res = await SB.signUpStateless(draft, { email, password, fullName, role });
        const newUid = res?.user?.id || res?.id;
        if (!newUid) throw new Error('Supabase không trả về mã người dùng.');
        await new Promise((r) => setTimeout(r, 350));
        await SB.updateUserProfile(draft, authState.session, newUid, { full_name: fullName, role, is_active: true });
        $('createUserForm').reset();
        setUserMgmtMsg('ok', `✅ Đã tạo tài khoản <strong>${escHtml(fullName)}</strong> (<code>${escHtml(email)}</code>)!`);
        await loadUsersList();
      } catch (err) {
        setUserMgmtMsg('err', `⚠️ ${escHtml(err.message)}`);
      } finally {
        btn.disabled = false;
      }
    });

    $('btnRefreshUsers')?.addEventListener('click', () => loadUsersList());
    $('usersListContainer')?.addEventListener('change', async (e) => {
      const sel = e.target.closest('[data-user-role-sel]');
      if (!sel || authState.role !== 'admin' || !authState.session) return;
      sel.disabled = true;
      try {
        await SB.updateUserProfile(draft, authState.session, sel.dataset.userRoleSel, { role: sel.value });
        showToast('Đã cập nhật vai trò!');
        await loadUsersList();
      } catch (err) {
        showToast(`Lỗi: ${err.message}`);
      } finally {
        sel.disabled = false;
      }
    });

    $('usersListContainer')?.addEventListener('click', async (e) => {
      if (authState.role !== 'admin' || !authState.session) return;
      const toggleBtn = e.target.closest('[data-user-toggle-active]');
      if (toggleBtn) {
        const nextActive = toggleBtn.dataset.curActive !== '1';
        toggleBtn.disabled = true;
        try {
          await SB.updateUserProfile(draft, authState.session, toggleBtn.dataset.userToggleActive, { is_active: nextActive });
          await loadUsersList();
        } finally {
          toggleBtn.disabled = false;
        }
        return;
      }
      const delBtn = e.target.closest('[data-user-delete]');
      if (delBtn) {
        if (!window.confirm(`Xóa quyền truy cập của ${delBtn.dataset.userEmail || ''}?`)) return;
        delBtn.disabled = true;
        try {
          await SB.deleteUserProfile(draft, authState.session, delBtn.dataset.userDelete);
          await loadUsersList();
        } finally {
          delBtn.disabled = false;
        }
      }
    });
  }

  /* =========================================================================
     INIT
     ========================================================================= */
  async function init() {
    const setupInfo = consumeSetupHash();

    initPortalTabs();
    populateTimeSelects();
    initLinkGenerator();
    initGuestDatabase();
    initLockPanel();
    bindConfigFormEvents();
    initPhotoUploader();
    initLayoutCustomizer();
    initLetterContentEditor();
    initSaveAndSync();
    initSupabaseAndAuth();

    const savedTok = getSavedToken();
    if (setupInfo.autoConnected) {
      const banner = $('autoConnectBanner');
      if (banner) {
        banner.innerHTML = '🎉 <strong>Đã tự động kết nối đồng bộ lên Web!</strong> Hãy chỉnh sửa ở tab <strong>Nội dung 2 họ</strong> rồi bấm <strong>Lưu &amp; Cập nhật lên Web</strong>.';
        banner.classList.remove('hidden');
      }
      showToast('Đã kết nối sẵn quyền đồng bộ!');
    }

    const [unitsRes, loaded, freshGh] = await Promise.all([
      fetch(`${BASE}/data/vn-units-2cap.json`).then((r) => (r.ok ? r.json() : [])).catch(() => []),
      WS.loadConfig(BASE),
      savedTok ? WS.fetchLatestGitHubConfig(savedTok) : Promise.resolve(null)
    ]);

    if (Array.isArray(unitsRes) && unitsRes.length) vnUnits = unitsRes;
    if (freshGh && (freshGh.updatedAt || 0) >= (loaded.config.updatedAt || 0)) {
      draft = freshGh;
    } else {
      draft = loaded.config;
    }

    if (SB && SB.isConfigured(draft)) {
      const session = await SB.ensureValidSession(draft);
      if (session) {
        try {
          await activateAuthenticatedSession(session, setupInfo.tab);
        } catch (err) {
          authState.mode = 'login_required';
          authState.role = 'groom';
          applyRolePermissions();
          await refreshLoginGateMode();
          setAuthGateMsg('warn', `⚠️ ${escHtml(err.message)}`);
        }
      } else {
        authState.mode = 'login_required';
        authState.role = 'groom';
        applyRolePermissions();
        await refreshLoginGateMode();
      }
    } else {
      authState.mode = 'open_admin';
      authState.role = 'admin';
      applyRolePermissions(setupInfo.tab || 'groom');
    }

    if (setupInfo.tab) {
      setActivePortalTab('CONFIG');
    }

    window.addEventListener('hashchange', () => {
      const next = consumeSetupHash();
      if (next.autoConnected) {
        if ($('ghTokenInput')) $('ghTokenInput').value = getSavedToken();
        updateSyncBadge();
        showToast('Đã kết nối sẵn quyền đồng bộ!');
      }
      if (next.tab && authState.role === 'admin') {
        loadSideToForm(next.tab);
        setActivePortalTab('CONFIG');
      }
    });
  }

  init();
})();
