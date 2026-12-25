/* ==========================================================================
   MẪU 2 · THIỆP THƯ REN ĐỎ ĐÔ (template "letter")
   Lớp hiển thị riêng, dùng chung bộ máy của assets/app.js qua window.WeddingApp:
   nhạc nền, tự cuộn, form RSVP -> Google Sheet, hộp QR mừng cưới, lightbox.
   Bố cục: Phong bì ren & dấu sáp -> Save the Date -> Báo tin lễ thành hôn ->
   Hôn lễ cử hành -> Ảnh ngang -> 2 họ -> Bữa cơm thân mật -> Lịch tháng ->
   Timeline -> Love Story -> Đếm ngược -> Album -> RSVP -> Thank you.
   ========================================================================== */

(() => {
  'use strict';

  const WS = window.WeddingStore;
  let root = null;
  let cover = null;
  let hearts = null;
  let countdownTimer = null;
  let revealIo = null;
  let coverOpened = false;
  let lastCtx = null;

  const esc = (str) => String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  const nl2br = (str) => esc(str).replace(/\n/g, '<br/>');

  /* ---------- small helpers ---------- */
  function givenName(full) {
    const words = String(full || '').trim().split(/\s+/).filter(Boolean);
    if (words.length <= 2) return words.join(' ');
    const two = words.slice(-2);
    if (/^(thị|thi)$/i.test(two[0])) return two[1];
    return two.join(' ');
  }
  function dotDate(iso) {
    const p = WS.parseDateParts(iso);
    return `${p.dd}.${p.mm}.${p.year}`;
  }
  function timeWords(t) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || ''));
    if (!m) return String(t || '');
    return `${m[1].padStart(2, '0')} GIỜ ${m[2]}`;
  }
  function timeShort(t) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || ''));
    if (!m) return String(t || '');
    return `${parseInt(m[1], 10)}h${m[2]}`;
  }
  function addMinutes(t, mins) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '16:30'));
    const total = (m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : 990) + mins;
    const h = Math.floor(((total % 1440) + 1440) % 1440 / 60);
    const mi = ((total % 60) + 60) % 60;
    return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
  }
  function lunarLine(iso) {
    const l = WS.solarToLunar(iso);
    const text = l.text.charAt(0).toUpperCase() + l.text.slice(1);
    return `(Tức ${text.replace(/^Ngày/, 'Ngày')})`;
  }

  /* ---------- decorative assets ---------- */
  const r1 = (n) => Math.round(n * 10) / 10;
  // Ảnh cắt từ mẫu gốc (đã tách nền): assets/letter/*.webp
  const artSrc = (name) => WS.resolveAsset(`assets/letter/${name}.webp?v=20261221b`, (lastCtx && lastCtx.base) || '.');
  const IMG_ICONS = { arch: 'tl-arch', rings: 'tl-rings', glasses: 'tl-glasses' };

  /* ---------- icon timeline nét chì xám, vẽ chi tiết ---------- */
  const S = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
  const rose = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="3.4" fill="#fff"/><path d="M-1.6 .4a1.8 1.8 0 1 1 2.6 1.2M-.4-1a1 1 0 1 1 .2 1.6M-3.2 1.2C-2 3.4 2 3.6 3.3 1" stroke-width=".7"/></g>`;
  const leaf = (x, y, r) => `<path d="M${x} ${y}c2-3 6-3 8 0c-2 3-6 3-8 0z" transform="rotate(${r} ${x} ${y})" stroke-width=".7"/>`;
  const spark = (x, y, s = 1) => `<path d="M${x} ${y - 3 * s}v${6 * s}M${x - 3 * s} ${y}h${6 * s}M${x - 1.5 * s} ${y - 1.5 * s}l${3 * s} ${3 * s}M${x + 1.5 * s} ${y - 1.5 * s}l${-3 * s} ${3 * s}" stroke-width=".6"/>`;

  // elliptical band (outer + inner ellipse, rotated) for perspective rings
  const ell = (cx, cy, rx, ry, rot) => {
    const a = rot * Math.PI / 180;
    const pt = (t) => [cx + rx * Math.cos(t) * Math.cos(a) - ry * Math.sin(t) * Math.sin(a), cy + rx * Math.cos(t) * Math.sin(a) + ry * Math.sin(t) * Math.cos(a)];
    const p0 = pt(0);
    const p1 = pt(Math.PI);
    return `M${r1(p0[0])} ${r1(p0[1])}A${rx} ${ry} ${rot} 1 1 ${r1(p1[0])} ${r1(p1[1])}A${rx} ${ry} ${rot} 1 1 ${r1(p0[0])} ${r1(p0[1])}Z`;
  };
  const ring = (cx, cy, rx, ry, rot, w) => ell(cx, cy, rx, ry, rot) + ell(cx, cy, rx - w, ry - w, rot);
  const arcOf = (cx, cy, rx, ry, rot, t0, t1) => {
    const a = rot * Math.PI / 180;
    const pt = (t) => [cx + rx * Math.cos(t) * Math.cos(a) - ry * Math.sin(t) * Math.sin(a), cy + rx * Math.cos(t) * Math.sin(a) + ry * Math.sin(t) * Math.cos(a)];
    const p0 = pt(t0);
    const p1 = pt(t1);
    return `M${r1(p0[0])} ${r1(p0[1])}A${rx} ${ry} ${rot} 0 1 ${r1(p1[0])} ${r1(p1[1])}`;
  };

  const ICONS = {
    arch: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <path d="M4 59h56"/><path d="M11 12v47M13.5 12v47M50.5 12v47M53 12v47"/>
      <path d="M8 9h48M8 12h48M8 9v3M56 9v3"/>
      <path d="M13.5 12c4 6 7 12 6.5 18-.3 4-3 6-6.5 7"/><path d="M13.5 12c6 3 10 8 10.5 14 .4 4-1.5 8-5 10"/>
      <path d="M50.5 12c-4 6-7 12-6.5 18 .3 4 3 6 6.5 7"/><path d="M50.5 12c-6 3-10 8-10.5 14-.4 4 1.5 8 5 10"/>
      <path d="M13.5 12c6 8 13 10 18.5 10s12.5-2 18.5-10"/><path d="M18 15c4 4 9 5 14 5s10-1 14-5" stroke-width=".6"/>
      <path d="M16 37c1 5 0 12-2.5 22M19 36c2 6 2 14 1 23M48 37c-1 5 0 12 2.5 22M45 36c-2 6-2 14-1 23" stroke-width=".7"/>
      <ellipse cx="16.5" cy="36.5" rx="2.6" ry="1.4"/><ellipse cx="47.5" cy="36.5" rx="2.6" ry="1.4"/>
      ${rose(10, 9, 1)}${rose(15, 6.5, .8)}${rose(6, 13, .75)}${rose(54, 9, 1)}${rose(49, 6.5, .8)}${rose(58, 13, .75)}
      ${leaf(17, 9, -20)}${leaf(2, 16, 30)}${leaf(46, 9, 200)}${leaf(60, 17, 150)}
      ${rose(52, 55, .85)}${rose(56, 52, .7)}${leaf(46, 56, 200)}${rose(12, 56, .75)}${leaf(16, 57, -10)}
    </svg>`,
    rings: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <path fill-rule="evenodd" fill="#fff" d="${ring(41, 33, 11.5, 15.5, 22, 3.2)}"/>
      <path fill-rule="evenodd" fill="#fff" d="${ring(23, 42, 17, 9.5, -8, 3.4)}"/>
      <path d="${arcOf(41, 33, 11.5, 15.5, 22, 1.95, 2.75)}" stroke-width="3.6" stroke="#fff"/>
      <path d="${arcOf(41, 33, 11.5, 15.5, 22, 1.95, 2.75)}"/>
      <path d="${arcOf(41, 33, 8.3, 12.3, 22, 1.95, 2.75)}"/>
      <path d="M38 37.5c1.6 3 4.6 5 8 5.2M16 40c3-2.6 8-3.6 13-3" stroke-width=".55" opacity=".7"/>
      <path d="M41.4 14.2l2.4-4h6.4l2.4 4-5.6 6.8z" fill="#fff"/>
      <path d="M41.4 14.2h11.2M43.8 10.2l1.5 4 1.7 6.8M50.2 10.2l-1.5 4-1.7 6.8M45.3 14.2l1.7-4 1.7 4" stroke-width=".55"/>
      <path d="M44 19.4l-.8 1.8M50 19.4l.8 1.8" stroke-width=".6"/>
      ${spark(58, 9, 1.1)}${spark(10, 26, .8)}${spark(60, 24, .6)}
    </svg>`,
    glasses: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <g transform="rotate(-9 22 34)">
        <path d="M15 6h12l-.8 21c-.2 4-3 6.4-5.2 6.4S16 31 15.8 27z" fill="#fff"/>
        <path d="M15.4 13h11.2" stroke-width=".7"/><circle cx="20" cy="18" r=".8"/><circle cx="23" cy="22" r=".7"/><circle cx="19.5" cy="25" r=".6"/><circle cx="22.4" cy="16" r=".5"/>
        <path d="M21 33.4V52"/><ellipse cx="21" cy="54" rx="6.4" ry="1.8" fill="#fff"/>
        <path d="M21 40c-4-3-8-2-7.4 1 .5 2.4 4.6 1.6 7.4-1zM21 40c4-3 8-2 7.4 1-.5 2.4-4.6 1.6-7.4-1zM21 40l-3.5 6.5M21 40l3.6 6.2" stroke-width=".8"/>
      </g>
      <g transform="rotate(9 42 34)">
        <path d="M37 6h12l-.8 21c-.2 4-3 6.4-5.2 6.4S38 31 37.8 27z" fill="#fff"/>
        <path d="M37.4 13h11.2" stroke-width=".7"/><circle cx="42" cy="19" r=".8"/><circle cx="45" cy="23" r=".7"/><circle cx="41.5" cy="26" r=".6"/><circle cx="44.6" cy="16" r=".5"/>
        <path d="M43 33.4V52"/><ellipse cx="43" cy="54" rx="6.4" ry="1.8" fill="#fff"/>
        <path d="M43 40c-4-3-8-2-7.4 1 .5 2.4 4.6 1.6 7.4-1zM43 40c4-3 8-2 7.4 1-.5 2.4-4.6 1.6-7.4-1zM43 40l-3.5 6.5M43 40l3.6 6.2" stroke-width=".8"/>
      </g>
      ${spark(32, 4, 1.1)}${spark(56, 10, .8)}${spark(8, 12, .7)}
    </svg>`,
    feast: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <path d="M6 44h52M9 48h46"/><path d="M12 44a20 20 0 0 1 40 0" fill="#fff"/><path d="M18 40a14 14 0 0 1 10-12" stroke-width=".6"/>
      <path d="M32 24v-4"/><circle cx="32" cy="17.6" r="2.6" fill="#fff"/>
      ${spark(50, 18, .9)}${spark(14, 22, .7)}
    </svg>`,
    camera: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <path d="M10 22h9l4-6h18l4 6h9a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4z" fill="#fff"/>
      <circle cx="32" cy="37" r="10"/><circle cx="32" cy="37" r="6.4"/><path d="M28.6 33.6a4.4 4.4 0 0 1 4-1.6" stroke-width=".7"/>
      <rect x="46" y="26" width="6" height="3" rx="1"/>${spark(56, 14, .8)}
    </svg>`,
    car: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <path d="M12 40h40l-4-12a3 3 0 0 0-3-2H19a3 3 0 0 0-3 2z" fill="#fff"/>
      <path d="M9 40h46v7a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="#fff"/>
      <circle cx="19" cy="50" r="4.4" fill="#fff"/><circle cx="45" cy="50" r="4.4" fill="#fff"/>
      <path d="M32 19s4-4 6.6-1.6c2.2 2-.2 5.2-6.6 7-6.4-1.8-8.8-5-6.6-7C28 15 32 19 32 19z"/>
      <path d="M8 44c-3 1-4 4-2 6M56 44c3 1 4 4 2 6" stroke-width=".7"/>
    </svg>`,
    music: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <path d="M25 46V18l24-5v27"/><path d="M25 24l24-5" stroke-width=".7"/>
      <ellipse cx="20" cy="46" rx="5.4" ry="4.2" fill="#fff"/><ellipse cx="44" cy="40" rx="5.4" ry="4.2" fill="#fff"/>
      ${spark(12, 18, .8)}${spark(56, 50, .7)}
    </svg>`,
    heart: `<svg viewBox="0 0 64 64" ${S} stroke-width=".95">
      <path d="M32 54S10 40 10 24a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 16-22 30-22 30z" fill="#fff"/>
      <path d="M18 22a6 6 0 0 1 6-5" stroke-width=".7"/>${spark(54, 12, .8)}
    </svg>`
  };

  /* nhẫn cưới nét đỏ đô cho thẻ báo tin (giống mẫu: 2 nhẫn lồng + kim cương) */
  const CARD_RINGS = `<svg viewBox="0 0 64 56" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="23.5" cy="36" r="15"/><circle cx="23.5" cy="36" r="11.8"/>
    <circle cx="40.5" cy="36" r="15"/><circle cx="40.5" cy="36" r="11.8"/>
    <path d="M34.6 16.6l2.6-4.4h6.6l2.6 4.4-5.9 5.8z"/><path d="M34.6 16.6h11.8M37.2 12.2l1.7 4.4 1.6 5.8M43.8 12.2l-1.7 4.4-1.6 5.8" stroke-width="1"/>
  </svg>`;

  /* trái tim vẽ tay khoanh ngày cưới (nét có đuôi chéo) */
  const HAND_HEART = `<svg class="lt-cal-heart" viewBox="0 0 60 56" aria-hidden="true"><path pathLength="100" d="M31 13C28 4 14 1 8 10 1 21 13 35 30 50 44 37 56 25 53 13 50 3 37 2 32 11 31 14 30 17 27 20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;


  const ORNAMENT = '<svg class="lt-ornament" viewBox="0 0 240 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M8 12h78M154 12h78"/><circle cx="6" cy="12" r="2.4" fill="currentColor"/><circle cx="234" cy="12" r="2.4" fill="currentColor"/><path d="M86 12c8-8 16-8 20 0-4 8-12 8-20 0zM154 12c-8-8-16-8-20 0 4 8 12 8 20 0z" fill="currentColor"/><path d="M120 1l7 11-7 11-7-11z" fill="currentColor"/><path d="M104 12h4M132 12h4"/><circle cx="111" cy="12" r="1.6" fill="currentColor"/><circle cx="129" cy="12" r="1.6" fill="currentColor"/></svg>';

  const HEART_FILL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.7 1.2 5.4 3.1 1.7-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>';

  const PEARL = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#ltPearl)"/>`;
  const PEARL_DEFS = '<defs><radialGradient id="ltPearl" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#E9E1D8"/><stop offset="1" stop-color="#A99C92"/></radialGradient></defs>';

  function iconHtml(key) {
    if (IMG_ICONS[key]) return `<img src="${artSrc(IMG_ICONS[key])}" alt="" />`;
    return ICONS[key] || ICONS.heart;
  }

  /* ---------- data shaping per link (/, /nha-trai/, /nha-gai/) ---------- */
  function buildModel(ctx) {
    const { data, mode, vm } = ctx;
    const L = WS.normalizeLetter(data.letter);
    const g = data.groom;
    const b = data.bride;
    const brideFirst = mode === 'nha-gai';
    const firstFull = brideFirst ? data.brideName : data.groomName;
    const secondFull = brideFirst ? data.groomName : data.brideName;

    const mainSide = mode === 'nha-gai' ? b : (mode === 'nha-trai' ? g : (g.partyDate <= b.partyDate ? g : b));
    const mainDate = mainSide.partyDate;

    const venueOf = (side) => {
      const s = side === 'groom' ? g : b;
      const addr = WS.formatFullAddress(s);
      return {
        title: side === 'groom' ? 'Tư gia Nhà Trai' : 'Tư gia Nhà Gái',
        addr,
        note: s.venueNote || '',
        mapUrl: WS.venueMapUrl(s, addr)
      };
    };

    const ceremonyOf = (side) => {
      const s = side === 'groom' ? g : b;
      const p = WS.parseDateParts(s.ceremonyDate);
      return {
        side,
        name: side === 'groom' ? 'Lễ Thành Hôn' : 'Lễ Vu Quy',
        time: timeWords(s.ceremonyTime),
        weekday: p.weekdayUpper,
        date: dotDate(s.ceremonyDate),
        lunar: lunarLine(s.ceremonyDate),
        venue: side === 'groom' ? 'Tư gia Nhà Trai' : 'Tư gia Nhà Gái'
      };
    };

    const partyOf = (side) => {
      const s = side === 'groom' ? g : b;
      const p = WS.parseDateParts(s.partyDate);
      return {
        side,
        tag: side === 'groom' ? 'Nhà Trai' : 'Nhà Gái',
        timeLine: `${timeWords(s.partyTime)} - ${p.weekdayUpper}`,
        month: `THÁNG ${p.mm}`,
        day: p.dd,
        year: `NĂM ${p.year}`,
        lunar: lunarLine(s.partyDate),
        venue: venueOf(side)
      };
    };

    const sides = mode === 'nha-trai' ? ['groom'] : (mode === 'nha-gai' ? ['bride'] : ['groom', 'bride']);
    const ceremonySides = mode === 'both' ? ['bride', 'groom'] : sides;

    // Timeline: custom list from admin, or auto-built from the real times
    let timeline = L.timeline.filter((it) => it.time || it.label);
    if (!timeline.length) {
      const items = [];
      const withDate = mode === 'both' || L.sections.ceremony;
      const stamp = (date, time) => `${date}T${time}`;
      sides.forEach((side) => {
        const s = side === 'groom' ? g : b;
        const pd = WS.parseDateParts(s.partyDate);
        const suffix = withDate ? ` · ${pd.dd}/${pd.mm}` : '';
        const who = mode === 'both' ? (side === 'groom' ? ' Nhà Trai' : ' Nhà Gái') : '';
        items.push({ key: stamp(s.partyDate, s.partyTime), time: `${timeShort(s.partyTime)}${suffix}`, label: `Đón khách${who}`, icon: 'arch' });
        items.push({ key: stamp(s.partyDate, addMinutes(s.partyTime, 30)), time: `${timeShort(addMinutes(s.partyTime, 30))}${suffix}`, label: `Khai tiệc${who}`, icon: 'glasses' });
      });
      if (L.sections.ceremony) {
        ceremonySides.forEach((side) => {
          const s = side === 'groom' ? g : b;
          const cd = WS.parseDateParts(s.ceremonyDate);
          items.push({ key: stamp(s.ceremonyDate, s.ceremonyTime), time: `${timeShort(s.ceremonyTime)} · ${cd.dd}/${cd.mm}`, label: side === 'groom' ? 'Lễ thành hôn' : 'Lễ vu quy', icon: 'rings' });
          if (side === 'bride' && mode === 'nha-gai') {
            items.push({ key: stamp(s.ceremonyDate, addMinutes(s.ceremonyTime, 90)), time: `${timeShort(addMinutes(s.ceremonyTime, 90))} · ${cd.dd}/${cd.mm}`, label: 'Đưa dâu', icon: 'car' });
          }
        });
      }
      items.sort((x, y) => (x.key < y.key ? -1 : 1));
      timeline = items;
    }

    // Calendar marks (party dates + ceremony dates, same month as main date)
    const main = WS.parseDateParts(mainDate);
    const marks = new Set();
    const partyMarks = new Set();
    const addMark = (iso, set) => {
      const p = WS.parseDateParts(iso);
      if (p.month === main.month && p.year === main.year) { marks.add(p.day); if (set) set.add(p.day); }
    };
    sides.forEach((side) => addMark((side === 'groom' ? g : b).partyDate, partyMarks));
    if (L.sections.ceremony) ceremonySides.forEach((side) => addMark((side === 'groom' ? g : b).ceremonyDate));

    const sideAlbumOn = mode === 'nha-trai' ? g.showAlbum !== false : (mode === 'nha-gai' ? b.showAlbum !== false : (g.showAlbum !== false || b.showAlbum !== false));
    const giftSides = sides.filter((side) => window.WeddingApp && window.WeddingApp.isGiftOn(side));

    const photos = data.photos || {};
    const album = ctx.albumItems || [];
    const res = (src) => WS.resolveAsset(src, ctx.base);

    return {
      L,
      sec: L.sections,
      texts: L.texts,
      announceTitle: mode === 'nha-gai'
        ? String(L.texts.announceTitle || '').replace(/l[ễe]\s+th[àa]nh\s+h[ôo]n/i, 'Lễ Vu Quy')
        : L.texts.announceTitle,
      guest: ctx.guestDisplay || 'Bạn',
      firstFull,
      secondFull,
      firstGiven: givenName(firstFull),
      secondGiven: givenName(secondFull),
      mainDate,
      mainDot: dotDate(mainDate),
      main,
      families: (brideFirst ? ['bride', 'groom'] : ['groom', 'bride']).map((side) => {
        const s = side === 'groom' ? g : b;
        return { label: side === 'groom' ? 'Nhà Trai' : 'Nhà Gái', parent: s.parent || '', addrHtml: WS.formatShortAddressHtml(s) };
      }),
      ceremonies: ceremonySides.map(ceremonyOf),
      parties: sides.map(partyOf),
      timeline,
      marks,
      partyMarks,
      album: sideAlbumOn ? album : [],
      giftSides,
      countdownTarget: vm.countdownTarget,
      img: {
        cover: res(photos.letterCover || photos.hero),
        wide: res(photos.letterWide || (album[1] && album[1].src) || photos.hero),
        groom: res(photos.polaroidGroom),
        bride: res(photos.polaroidBride),
        thanks: res(photos.letterThanks || photos.rsvpThanks || photos.hero)
      }
    };
  }

  /* ---------- section renderers ---------- */
  const ANIMATED_SECTIONS = new Set(['announce', 'loveStory']);

  function sectionWrap(key, on, cls, inner) {
    if (!on) return '';
    // Chỉ bao thư + Love Story có hiệu ứng viết chữ; giờ/ngày bữa cơm + trái tim lịch có hiệu ứng gây chú ý; còn lại hiện ngay
    const live = ANIMATED_SECTIONS.has(key);
    return `<section class="lt-sec ${cls}${live ? '' : ' lt-static'}" data-lsec="${key}">${inner}</section>`;
  }

  function renderSaveDate(m) {
    return sectionWrap('saveDate', m.sec.saveDate, 'lt-savedate', `
      <h2 class="lt-script lt-savedate-title fx fx-write fx-solo">Save the Date</h2>
      <figure class="lt-frame"><img src="${esc(m.img.cover)}" alt="Ảnh cưới" /></figure>
      <div class="lt-group">
        <p class="lt-couple-caps fx fx-blur" style="--d:150ms">${esc(m.firstGiven)} &amp; ${esc(m.secondGiven)}</p>
        <p class="lt-date-plain fx fx-blur" style="--d:450ms">${esc(m.mainDot)}</p>
        <div class="fx fx-line" style="--d:750ms">${ORNAMENT}</div>
      </div>
    `);
  }

  function renderAnnounce(m) {
    return sectionWrap('announce', m.sec.announce, 'lt-announce lt-static', `
      <div class="lt-swans-wrap fx fx-swan fx-solo"><img src="${artSrc('swans')}" alt="" /></div>
      <div class="lt-ann lt-group">
        <img class="lt-ann-bg fx fx-rise" src="${artSrc('announce')}" alt="" />
        <div class="lt-ann-card">
          <p class="lt-ann-kicker fx fx-write" style="--d:700ms">${nl2br(m.announceTitle)}</p>
          <p class="lt-ann-name is-first fx fx-write" style="--d:1150ms">${esc(m.firstGiven)}</p>
          <div class="lt-ann-rings fx fx-zoom" style="--d:1900ms">${CARD_RINGS}</div>
          <p class="lt-ann-name is-second fx fx-write" style="--d:2300ms">${esc(m.secondGiven)}</p>
        </div>
      </div>
    `);
  }

  function renderCeremony(m) {
    const blocks = m.ceremonies.map((c, idx) => `
      <div class="lt-ceremony-block lt-group">
        <h3 class="lt-caps-title fx fx-blur">${m.ceremonies.length > 1 ? esc(c.name) : 'Hôn lễ cử hành'}</h3>
        ${m.ceremonies.length > 1 ? '' : `<p class="lt-caps-sub fx fx-blur" style="--d:200ms">${esc(c.name)}</p>`}
        <p class="lt-caps-small fx fx-blur" style="--d:350ms">Vào lúc: ${esc(c.time)}</p>
        <div class="lt-weekday-row">
          <b class="lt-hline is-top fx fx-line" style="--d:600ms"></b>
          <span class="fx fx-left" style="--d:1100ms">${esc(c.weekday)}</span>
          <i class="fx fx-vline" style="--d:800ms"></i>
          <span class="fx fx-right" style="--d:1100ms">${esc(c.date)}</span>
          <b class="lt-hline is-bottom fx fx-line" style="--d:600ms"></b>
        </div>
        <p class="lt-lunar fx fx-blur" style="--d:1450ms">${esc(c.lunar)}</p>
        <p class="lt-caps-venue fx fx-blur" style="--d:1750ms">Tại: ${esc(c.venue)}</p>
      </div>
      ${idx < m.ceremonies.length - 1 ? `<div class="fx fx-line fx-solo lt-sep">${ORNAMENT}</div>` : ''}
    `).join('');
    return sectionWrap('ceremony', m.sec.ceremony, 'lt-ceremony', blocks);
  }

  function petals(n) {
    let html = '';
    for (let i = 0; i < n; i++) {
      const left = (i * 97) % 100;
      const size = 7 + ((i * 37) % 7);
      const dur = 6 + ((i * 53) % 50) / 10;
      const delay = -((i * 71) % 90) / 10;
      const rot = (i * 47) % 360;
      html += `<span style="left:${left}%;width:${size}px;height:${Math.round(size * 0.7)}px;animation-duration:${dur}s;animation-delay:${delay}s;--rot:${rot}deg"></span>`;
    }
    return `<div class="lt-petals" aria-hidden="true">${html}</div>`;
  }

  function renderWide(m) {
    return sectionWrap('widePhoto', m.sec.widePhoto, 'lt-wide', `
      <div class="lt-wide-box lt-group">
        <img class="lt-wide-img fx fx-kenburns" src="${esc(m.img.wide)}" alt="Ảnh cưới" loading="lazy" data-lt-zoom />
        ${petals(18)}
      </div>
    `);
  }

  // Chỉ cho xuống dòng ở dấu phẩy: "Thôn Cát Động, / Xã Thanh Oai" chứ không tách "Oai" ra riêng
  function keepParts(html) {
    return String(html).split('<br/>').map((line) => line.split(', ')
      .map((part) => `<span class="lt-nowrap">${part}</span>`).join(', ')).join('<br/>');
  }

  function renderFamilies(m) {
    const cols = m.families.map((f, i) => `
      <div class="lt-family-col">
        <p class="lt-family-label fx fx-blur" style="--d:${200 + i * 250}ms">${esc(f.label)}</p>
        <p class="lt-family-parent fx fx-blur" style="--d:${450 + i * 250}ms">${nl2br(f.parent)}</p>
        <b class="lt-family-rule fx fx-line" style="--d:${700 + i * 250}ms"></b>
        <p class="lt-family-addr fx fx-blur" style="--d:${850 + i * 250}ms">${keepParts(f.addrHtml)}</p>
      </div>`).join('<div class="lt-family-divider fx fx-vline" aria-hidden="true"></div>');
    return sectionWrap('families', m.sec.families, 'lt-families', `<div class="lt-family-grid lt-group">${cols}</div>`);
  }

  function renderParty(m) {
    const blocks = m.parties.map((p, idx) => `
      <div class="lt-party-block lt-group">
        ${m.parties.length > 1 ? `<p class="lt-party-tag fx fx-zoom">${esc(p.tag)}</p>` : ''}
        <p class="lt-caps-small fx fx-blur" style="--d:150ms">Vào lúc</p>
        <p class="lt-party-time fx fx-keep fx-attn" style="--d:250ms">${esc(p.timeLine)}</p>
        <div class="lt-date-triad fx fx-keep fx-attn" style="--d:650ms">
          <span class="fx fx-left" style="--d:900ms"><b class="lt-hline is-top fx fx-line" style="--d:600ms"></b>${esc(p.month)}<b class="lt-hline is-bottom fx fx-line" style="--d:600ms"></b></span>
          <strong class="fx fx-bigblur" style="--d:550ms">${esc(p.day)}</strong>
          <span class="fx fx-right" style="--d:900ms"><b class="lt-hline is-top fx fx-line" style="--d:600ms"></b>${esc(p.year)}<b class="lt-hline is-bottom fx fx-line" style="--d:600ms"></b></span>
        </div>
        <p class="lt-lunar fx fx-blur" style="--d:1200ms">${esc(p.lunar)}</p>
        <p class="lt-caps-venue fx fx-blur" style="--d:1450ms">Tại ${esc(p.venue.title)}</p>
        <p class="lt-venue-addr fx fx-blur" style="--d:1650ms">${esc(p.venue.addr)}</p>
        ${p.venue.note ? `<p class="lt-venue-note fx fx-blur" style="--d:1750ms">${esc(p.venue.note)}</p>` : ''}
        <div class="lt-pin fx fx-drop" style="--d:1900ms" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 1.5a7 7 0 0 0-7 7c0 5.2 7 12.5 7 12.5s7-7.3 7-12.5a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z"/><path d="M6.5 19.5c-1.6.5-2.5 1.1-2.5 1.8C4 22.8 7.6 24 12 24s8-1.2 8-2.7c0-.7-.9-1.3-2.5-1.8l-.6 1c1 .3 1.6.6 1.6.9 0 .7-2.9 1.4-6.5 1.4s-6.5-.7-6.5-1.4c0-.3.6-.6 1.6-.9z"/></svg></div>
        <a class="lt-pill-btn fx fx-zoom" style="--d:2050ms" href="${esc(p.venue.mapUrl)}" target="_blank" rel="noopener noreferrer">Xem Chỉ Đường</a>
      </div>
      ${idx < m.parties.length - 1 ? `<div class="fx fx-line fx-solo lt-sep">${ORNAMENT}</div>` : ''}
    `).join('');
    return sectionWrap('party', m.sec.party, 'lt-party', `
      <div class="lt-group">
        <img class="lt-couple-img fx fx-draw" src="${artSrc('couple')}" alt="" />
        <p class="lt-party-invite">Trân trọng kính mời</p>
        <p class="lt-party-guest">${esc(m.guest)}</p>
        <p class="lt-party-lead">${nl2br(m.texts.partyLead)}</p>
      </div>
      ${blocks}
    `);
  }

  function renderCalendar(m) {
    const { main } = m;
    const first = new Date(main.year, main.month - 1, 1);
    const days = new Date(main.year, main.month, 0).getDate();
    const offset = (first.getDay() + 6) % 7; // Monday first
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push('<span class="lt-cal-cell is-empty"></span>');
    for (let d = 1; d <= days; d++) {
      const marked = m.marks.has(d);
      cells.push(`<span class="lt-cal-cell fx fx-pop ${marked ? 'is-marked' : ''} ${m.partyMarks.has(d) ? 'is-party' : ''}" style="--d:${500 + (d + offset) * 22}ms">${marked ? HAND_HEART : ''}<b>${d}</b></span>`);
    }
    return sectionWrap('calendar', m.sec.calendar, 'lt-calendar', `
      <img class="lt-roof fx fx-rise fx-solo" src="${artSrc('cal-roof')}" alt="" />
      <div class="lt-cal-body lt-group">
        <h3 class="lt-sig lt-cal-month fx fx-write">${esc(main.monthEn)}</h3>
        <div class="lt-cal-grid">
          ${['MON', 'TUE', 'WED', 'THUR', 'FRI', 'SAT', 'SUN'].map((w, i) => `<span class="lt-cal-head fx fx-blur" style="--d:${300 + i * 60}ms">${w}</span>`).join('')}
          ${cells.join('')}
        </div>
      </div>
    `);
  }

  function renderTimeline(m) {
    const items = m.timeline;
    if (!items.length) return '';
    const W = 300;
    const step = 118;
    const H = items.length * step + 60;
    const pts = items.map((_, i) => [i % 2 === 0 ? W * 0.58 : W * 0.4, 62 + i * step]);
    let d = `M ${W * 0.47} 0 C ${W * 0.5} 26, ${pts[0][0] + 6} ${pts[0][1] - 40}, ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      // đường cong mềm dạng chữ S: lượn ra ngoài rồi vào chấm kế tiếp (giống mẫu)
      const out = i % 2 === 1 ? 1 : -1;
      d += ` C ${x0 + out * 70} ${y0 + step * 0.42}, ${x1 + out * 70} ${y1 - step * 0.62}, ${x1} ${y1}`;
    }
    const last = pts[pts.length - 1];
    const ld = items.length % 2 ? -1 : 1;
    d += ` C ${last[0] - ld * 70} ${last[1] + 30}, ${W * 0.36} ${H - 34}, ${W * 0.3} ${H - 2}`;

    const rows = items.map((it, i) => {
      const [x, y] = pts[i];
      const top = (y / H) * 100;
      const left = (x / W) * 100;
      const even = i % 2 === 0;
      const t = 500 + i * 700;
      return `
        <span class="lt-tl-dot fx fx-pop" style="top:${top}%;left:${left}%;--d:${t}ms"></span>
        <div class="lt-tl-text ${even ? 'is-right' : 'is-left'} fx fx-blur" style="top:${top}%;${even ? `left:${left + 6}%` : `right:${100 - left + 6}%`};--d:${t + 200}ms">
          <p class="lt-tl-time">${esc(it.time)}</p>
          <p class="lt-tl-label">${esc(it.label)}</p>
        </div>
        <div class="lt-tl-icon ${even ? 'is-left' : 'is-right'} fx fx-blur" style="top:${top}%;--d:${t + 350}ms">${iconHtml(it.icon)}</div>
      `;
    }).join('');
    return sectionWrap('timeline', m.sec.timeline, 'lt-timeline', `
      <h3 class="lt-sig lt-sec-sig fx fx-write fx-solo">Timeline</h3>
      <div class="lt-tl-stage lt-group" style="aspect-ratio:${W}/${H};--tl-dur:${1200 + items.length * 700}ms">
        <svg class="lt-tl-path" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path pathLength="1" d="${d}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        ${rows}
      </div>
    `);
  }

  function renderLoveStory(m) {
    const pearlsTop = `<svg class="lt-pearls-top fx fx-blur" style="--d:600ms" viewBox="0 0 40 60" aria-hidden="true">${PEARL_DEFS}${[[22, 4, 2.6], [32, 6, 2.4], [14, 12, 2.6], [26, 14, 2.8], [36, 18, 2.4], [8, 22, 2.2], [20, 24, 2.6], [30, 28, 2.6], [12, 32, 2.2], [24, 36, 2.4], [34, 40, 2], [18, 44, 2], [28, 50, 1.8]].map(([x, y, r]) => PEARL(x, y, r)).join('')}</svg>`;
    let strand = '';
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      strand += PEARL(r1(8 + t * 92), r1(44 - t * 36 + Math.sin(t * 6) * 3), r1(4.2 - t * 2.4));
      if (i % 2 === 0) strand += PEARL(r1(14 + t * 84), r1(50 - t * 34), r1(2.6 - t * 1.4));
    }
    const pearlLine = `<svg class="lt-pearl-line" viewBox="0 0 220 12" aria-hidden="true">${PEARL_DEFS}<path d="M4 6h212" stroke="#C9BDB2" stroke-width=".8"/>${Array.from({ length: 23 }, (_, i) => PEARL(10 + i * 9, 6, i % 2 ? 2.2 : 3.4)).join('')}</svg>`;
    return sectionWrap('loveStory', m.sec.loveStory, 'lt-love', `
      <div class="lt-love-head lt-group"><h3 class="lt-script lt-love-title fx fx-write">Love Story</h3>${pearlsTop}</div>
      <div class="lt-love-row lt-group">
        <div class="lt-polaroid-wrap fx fx-fly-l"><figure class="lt-polaroid tilt-left" data-lt-zoom-src="${esc(m.img.groom)}"><img src="${esc(m.img.groom)}" alt="Chú rể" loading="lazy" /></figure></div>
        <div class="lt-love-caption is-right"><p class="lt-script fx fx-write" style="--d:500ms">Chú Rể</p><p class="lt-caps-light fx fx-blur" style="--d:800ms">${esc(m.ctxGroomGiven)}</p></div>
      </div>
      <div class="lt-love-row is-reverse lt-group">
        <div class="lt-love-caption is-left"><p class="lt-script fx fx-write" style="--d:500ms">Cô Dâu</p><p class="lt-caps-light fx fx-blur" style="--d:800ms">${esc(m.ctxBrideGiven)}</p>
          <svg class="lt-pearl-strand fx fx-blur" style="--d:1100ms" viewBox="0 0 110 56" aria-hidden="true">${PEARL_DEFS}${strand}</svg></div>
        <div class="lt-polaroid-wrap fx fx-fly-r"><figure class="lt-polaroid tilt-right" data-lt-zoom-src="${esc(m.img.bride)}"><img src="${esc(m.img.bride)}" alt="Cô dâu" loading="lazy" /></figure></div>
      </div>
      <div class="lt-group"><p class="lt-love-text" data-lt-write-lines>${nl2br(m.texts.loveStory)}</p>
      <div class="fx fx-line" style="--d:900ms">${pearlLine}</div></div>
    `);
  }

  function renderCountdown(m) {
    return sectionWrap('countdown', m.sec.countdown, 'lt-countdown', `
      <div class="lt-group">
        <p class="lt-caps-small fx fx-blur">Cùng đếm ngược thời gian</p>
        <div class="lt-cd-heart fx fx-zoom" style="--d:500ms"><svg viewBox="0 0 64 58" aria-hidden="true"><path d="M32 53S6 37 6 20A13 13 0 0 1 32 15a13 13 0 0 1 26 5c0 17-26 33-26 33z" fill="#fff" stroke="currentColor" stroke-width="6" stroke-linejoin="round"/></svg></div>
        <div class="lt-cd-grid">
          <div class="lt-cd-box fx fx-pop" style="--d:700ms"><b data-cd="d">00</b><span>Ngày</span></div>
          <div class="lt-cd-box fx fx-pop" style="--d:820ms"><b data-cd="h">00</b><span>Giờ</span></div>
          <div class="lt-cd-box fx fx-pop" style="--d:940ms"><b data-cd="m">00</b><span>Phút</span></div>
          <div class="lt-cd-box fx fx-pop" style="--d:1060ms"><b data-cd="s">00</b><span>Giây</span></div>
        </div>
        <div class="lt-cd-orn fx fx-line" style="--d:1250ms"><svg viewBox="0 0 200 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M30 12c-8-8-20-6-20 0s10 6 12 0M170 12c8-8 20-6 20 0s-10 6-12 0M30 12h52M118 12h52"/><path d="M100 18s-7-4.5-7-9a3.6 3.6 0 0 1 7-1 3.6 3.6 0 0 1 7 1c0 4.5-7 9-7 9z" fill="currentColor"/><path d="M88 13s-4-2.6-4-5.2a2 2 0 0 1 4-.6 2 2 0 0 1 4 .6c0 2.6-4 5.2-4 5.2zM112 13s-4-2.6-4-5.2a2 2 0 0 1 4-.6 2 2 0 0 1 4 .6c0 2.6-4 5.2-4 5.2z"/></svg></div>
      </div>
    `);
  }

  function renderAlbum(m) {
    if (!m.album.length) return '';
    const items = m.album.map((it, idx) => `
      <figure class="lt-a3d-item" data-lt-a3d-idx="${idx}"><img src="${esc(it.url)}" alt="${esc(it.caption || 'Ảnh cưới')}" loading="${idx < 4 || idx > m.album.length - 3 ? 'eager' : 'lazy'}" draggable="false" /></figure>
    `).join('');
    const dots = m.album.length > 1 && m.album.length <= 24
      ? `<div class="lt-a3d-dots">${m.album.map((_, i) => `<i data-lt-a3d-dot="${i}"></i>`).join('')}</div>` : '';
    return sectionWrap('album', m.sec.album, 'lt-album', `
      <div class="lt-album-head lt-group"><h3 class="lt-sig fx fx-write">Album hình cưới</h3><i class="fx fx-line" style="--d:500ms"></i><span class="fx fx-zoom" style="--d:900ms">${HEART_FILL}</span></div>
      <p class="lt-album-intro lt-reveal">${nl2br(m.texts.albumIntro)}</p>
      <div class="lt-a3d" data-lt-a3d>
        <div class="lt-a3d-stage">${items}</div>
        ${dots}
        <p class="lt-a3d-hint">Vuốt ngang để xem ảnh · Chạm để phóng to</p>
      </div>
    `);
  }

  function renderRsvp(m, ctx) {
    const giftBtn = m.sec.gift && m.giftSides.length
      ? '<button type="button" class="lt-solid-btn is-soft" data-lt-gift>Gửi mừng cưới</button>'
      : '';
    if (!m.sec.rsvp) {
      return giftBtn ? sectionWrap('gift', true, 'lt-rsvp', `<div class="lt-rsvp-form">${giftBtn}</div>`) : '';
    }
    const sideSelect = ctx.mode === 'both'
      ? `<select class="lt-input" name="side" aria-label="Bạn là khách của">
          <option value="Khách Nhà Trai">Khách mời Nhà Trai</option>
          <option value="Khách Nhà Gái">Khách mời Nhà Gái</option>
        </select>`
      : '';
    return sectionWrap('rsvp', true, 'lt-rsvp', `
      <p class="lt-rsvp-intro lt-reveal">${nl2br(m.texts.rsvpIntro)}</p>
      <form class="lt-rsvp-form lt-reveal" data-lt-rsvp novalidate>
        <input class="lt-input" name="name" type="text" required placeholder="Tên của bạn là gì?" value="${esc(ctx.customGuest || '')}" />
        <input class="lt-input" name="wish" type="text" placeholder="Gửi lời chúc đến Dâu Rể nhé!" />
        <select class="lt-input" name="status" aria-label="Bạn có tham dự không?">
          <option value="" disabled selected>Bạn có tham dự không?</option>
          <option value="Sẽ tham dự">Mình chắc chắn sẽ đến chung vui</option>
          <option value="Rất tiếc bận">Rất tiếc mình không thể tham dự</option>
        </select>
        <select class="lt-input" name="count" aria-label="Số người tham dự">
          <option value="1 người">Đi 1 người</option>
          <option value="2 người">Đi 2 người</option>
          <option value="3-4 người">Đi 3 – 4 người (Gia đình)</option>
        </select>
        ${sideSelect}
        <button type="submit" class="lt-solid-btn">Gửi lời chúc &amp; xác nhận</button>
        ${giftBtn}
      </form>
      <div class="lt-wishes" data-lt-wishes hidden>
        <div class="lt-wish-view" data-lt-wish-view><div class="lt-wish-track" data-lt-wish-track></div></div>
      </div>
    `);
  }

  function renderThanks(m) {
    return sectionWrap('thanks', m.sec.thanks, 'lt-thanks', `
      <div class="lt-thanks-photo">
        <img src="${esc(m.img.thanks)}" alt="Cảm ơn" loading="lazy" />
        <div class="lt-thanks-veil">
          <p class="lt-script lt-thanks-title">Thank you!</p>
          <p class="lt-thanks-text">${nl2br(m.texts.thanks)}</p>
        </div>
      </div>
      <div class="lt-footer-bar">
        <span>${esc(m.firstFull)} ♥ ${esc(m.secondFull)}</span>
        <span>${esc(m.mainDot)}</span>
      </div>
    `);
  }

  /* ---------- cover envelope (bìa thiệp) ----------
     Bố cục theo tỷ lệ của mẫu gốc, tính theo kích thước thật của màn hình:
     nắp phong bì (chữ + ren + dấu sáp) ở trên, thân phong bì (nếp gấp + lời mời) ở dưới. */
  function renderCover(m, ctx) {
    return `
      <div class="lt-cover" data-lsec="cover" role="button" tabindex="0" aria-label="Mở thiệp">
        <div class="lt-cover-paper">
          <div class="lt-env-inside"></div>
          <figure class="lt-env-photo"><img src="${esc(m.img.cover)}" alt="" /></figure>
          <div class="lt-env-body">
            <svg class="lt-env-body-svg" aria-hidden="true"></svg>
            <p class="lt-env-click">Click to open...</p>
            <p class="lt-env-invite">Trân Trọng Kính Mời</p>
            <p class="lt-script lt-env-guest">${esc(ctx.guestDisplay)}</p>
            <span class="lt-env-dots"></span>
          </div>
          <div class="lt-env-flap">
            <svg class="lt-env-flap-svg" aria-hidden="true"></svg>
            <p class="lt-script lt-env-title">${esc(m.texts.coverTitle)}</p>
            <p class="lt-env-names">${esc(m.firstGiven)} &amp; ${esc(m.secondGiven)}</p>
            <p class="lt-env-date">${esc(m.mainDot)}</p>
            <span class="lt-env-seal" aria-hidden="true"></span>
          </div>
        </div>
      </div>
    `;
  }

  // Deterministic wobbly wax-seal outline + embossed floral pattern
  function sealSvg() {
    const pts = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const r = 47 + 1.4 * Math.sin(a * 5 + 0.7) + 1.1 * Math.sin(a * 9 + 2.1) + 0.9 * Math.sin(a * 17);
      pts.push(`${(50 + r * Math.cos(a)).toFixed(2)},${(50 + r * Math.sin(a)).toFixed(2)}`);
    }
    // dense floral relief: vines with leaves spread over the seal face
    const vines = [
      'M24 62c8-6 14-16 26-18s20 4 26-2', 'M28 34c8 4 12 12 22 12s16-8 22-6', 'M36 76c2-10 8-18 14-22s12-12 12-22',
      'M64 76c-4-8-10-12-12-20', 'M22 48c6 0 10 4 12 10', 'M78 52c-6 0-10 4-12 10', 'M42 22c2 6 0 12-4 16', 'M58 22c-2 6 0 12 4 16'
    ];
    const leaves = [
      [34, 56, 20], [44, 46, -30], [58, 44, 30], [68, 40, -20], [40, 36, 60], [60, 34, -60], [30, 42, 10], [70, 60, -10],
      [46, 64, 70], [56, 60, -70], [50, 30, 0], [38, 70, 40], [62, 70, -40], [26, 54, -20], [74, 46, 20], [50, 52, 90]
    ];
    const leafPaths = leaves.map(([x, y, r]) => `M${x - 4} ${y}c2-3 6-3 8 0c-2 3-6 3-8 0z`.replace(/^/, '') + '|' + `rotate(${r} ${x} ${y})`);
    const relief = (stroke, w, dx) => vines.map((v) => `<path d="${v}" stroke="${stroke}" stroke-width="${w}" transform="translate(${dx} ${dx})"/>`).join('') +
      leafPaths.map((lp) => { const [dd, tr] = lp.split('|'); return `<path d="${dd}" stroke="${stroke}" stroke-width="${w * 0.8}" transform="translate(${dx} ${dx}) ${tr}"/>`; }).join('');
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id="ltWax" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#FFFDF7"/><stop offset=".55" stop-color="#EFE6D4"/><stop offset="1" stop-color="#CDBC9C"/></radialGradient>
        <radialGradient id="ltWaxIn" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#F4ECDD"/><stop offset="1" stop-color="#E2D5BC"/></radialGradient>
      </defs>
      <polygon points="${pts.join(' ')}" fill="url(#ltWax)" stroke="#BFAE8C" stroke-width=".6"/>
      <circle cx="50" cy="50" r="36" fill="url(#ltWaxIn)" stroke="#C9B998" stroke-width="1.4"/>
      <circle cx="50" cy="50" r="36" fill="none" stroke="#FFFBF2" stroke-width=".7" transform="translate(-.6 -.6)"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        ${relief('#FFFCF4', 1.5, -0.5)}
        ${relief('#B9A682', 1.05, 0)}
      </g>
    </svg>`;
  }

  // Openwork lace trim hanging below one straight edge (from A to B), drawn in px
  function laceEdge(A, B, band) {
    const dx = B[0] - A[0];
    const dy = B[1] - A[1];
    const len = Math.hypot(dx, dy);
    const d = [dx / len, dy / len];
    let n = [-d[1], d[0]];
    if (n[1] < 0) n = [-n[0], -n[1]];
    const at = (t, off) => [A[0] + d[0] * t + n[0] * off, A[1] + d[1] * t + n[1] * off];
    const f = (p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    const step = band * 0.62;
    const net = [];
    const arches = [];
    const innerArches = [];
    const fills = [];
    const picots = [];
    const flowers = [];
    const holes = [];
    // fine crosshatch net in the upper half of the band
    const ns = band * 0.16;
    for (let t = -ns; t < len + ns; t += ns) {
      net.push(`M${f(at(t, band * 0.08))}L${f(at(t + ns * 2.2, band * 0.5))}`);
      net.push(`M${f(at(t + ns * 2.2, band * 0.08))}L${f(at(t, band * 0.5))}`);
    }
    const lastArch = Math.floor((len - step * 0.35) / step);
    for (let i = -1; i <= lastArch; i++) {
      const t0 = i * step;
      const t1 = t0 + step;
      const p0 = at(t0, band * 0.46);
      const p1 = at(t1, band * 0.46);
      const c1 = at(t0 - step * 0.05, band * 1.05);
      const c2 = at(t1 + step * 0.05, band * 1.05);
      arches.push(`M${f(p0)}C${f(c1)} ${f(c2)} ${f(p1)}`);
      fills.push(`M${f(p0)}C${f(c1)} ${f(c2)} ${f(p1)}Z`);
      const q0 = at(t0 + step * 0.16, band * 0.48);
      const q1 = at(t1 - step * 0.16, band * 0.48);
      innerArches.push(`M${f(q0)}C${f(at(t0 + step * 0.12, band * 0.86))} ${f(at(t1 - step * 0.12, band * 0.86))} ${f(q1)}`);
      // picots along the outer arch
      for (let k = 1; k < 8; k++) {
        const tt = k / 8;
        const mt = 1 - tt;
        const x = mt * mt * mt * p0[0] + 3 * mt * mt * tt * c1[0] + 3 * mt * tt * tt * c2[0] + tt * tt * tt * p1[0];
        const y = mt * mt * mt * p0[1] + 3 * mt * mt * tt * c1[1] + 3 * mt * tt * tt * c2[1] + tt * tt * tt * p1[1];
        picots.push(`<circle cx="${(x + n[0] * 2.4).toFixed(1)}" cy="${(y + n[1] * 2.4).toFixed(1)}" r="1.25"/>`);
      }
      // flower in each arch
      const fc = at(t0 + step / 2, band * 0.66);
      const pr = band * 0.09;
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const px = fc[0] + Math.cos(ang) * pr;
        const py = fc[1] + Math.sin(ang) * pr;
        flowers.push(`<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="${(pr * 0.75).toFixed(1)}" ry="${(pr * 0.42).toFixed(1)}" transform="rotate(${(ang * 180 / Math.PI).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})"/>`);
      }
      holes.push(`<circle cx="${fc[0].toFixed(1)}" cy="${fc[1].toFixed(1)}" r="${(pr * 0.45).toFixed(1)}"/>`);
      // little leaf scrolls between arches
      const lc = at(t0, band * 0.36);
      holes.push(`<circle cx="${lc[0].toFixed(1)}" cy="${lc[1].toFixed(1)}" r="${(band * 0.035).toFixed(1)}"/>`);
    }
    const strip = `M${f(at(-step, 0))}L${f(at(len + step, 0))}L${f(at(len + step, band * 0.5))}L${f(at(-step, band * 0.5))}Z`;
    return `
      <g class="lt-lace-trim" filter="url(#ltLaceShadow)">
        <path d="${strip}" fill="#6A2229" opacity=".55"/>
        <path d="${fills.join('')}" fill="#6A2229" opacity=".5"/>
        <path d="${net.join('')}" fill="none" stroke="#86393F" stroke-width=".7" opacity=".85"/>
        <path d="${arches.join('')}" fill="none" stroke="#8E3F46" stroke-width="1.5"/>
        <path d="${innerArches.join('')}" fill="none" stroke="#7C3037" stroke-width=".9"/>
        <g fill="none" stroke="#93454C" stroke-width=".9">${flowers.join('')}</g>
        <g fill="#8E3F46">${picots.join('')}</g>
        <g fill="#3A1013">${holes.join('')}</g>
        <path d="M${f(at(-step, 0))}L${f(at(len + step, 0))}M${f(at(-step, band * 0.07))}L${f(at(len + step, band * 0.07))}M${f(at(-step, band * 0.48))}L${f(at(len + step, band * 0.48))}" stroke="#93454C" stroke-width="1.1" fill="none"/>
      </g>`;
  }

  function layoutCover() {
    if (!cover) return;
    const paper = cover.querySelector('.lt-cover-paper');
    const W = paper.clientWidth;
    const H = paper.clientHeight;
    if (!W || !H) return;
    const u = Math.min(W / 400, H / 720);
    const apexY = H * 0.56;
    const sideY = apexY - (W / 2) * 0.78;
    const band = Math.max(34, W * 0.15);
    const sealD = Math.min(W * 0.3, H * 0.17);
    const foldY = Math.min(H * 0.745, apexY + sealD * 0.5 + H * 0.17);

    paper.style.setProperty('--u', `${u}px`);
    paper.style.setProperty('--apex', `${apexY}px`);
    paper.style.setProperty('--seal', `${sealD}px`);
    paper.style.setProperty('--fold', `${foldY}px`);

    const defs = `<defs>
      <filter id="ltLaceShadow" x="-5%" y="-5%" width="110%" height="120%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#1A0206" flood-opacity=".45"/></filter>
      <linearGradient id="ltFlapG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E1519"/><stop offset=".7" stop-color="#5A1A20"/><stop offset="1" stop-color="#521719"/></linearGradient>
      <filter id="ltGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" stitchTiles="stitch" result="t"/><feColorMatrix in="t" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 -.35" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in"/></filter>
      <linearGradient id="ltBottomG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4C161A"/><stop offset="1" stop-color="#441316"/></linearGradient>
    </defs>`;

    // Flap: top rectangle + V, with lace hanging from both slanted edges
    const flapSvg = cover.querySelector('.lt-env-flap-svg');
    flapSvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    flapSvg.innerHTML = `${defs}
      <polygon points="0,0 ${W},0 ${W},${sideY} ${W / 2},${apexY} 0,${sideY}" fill="url(#ltFlapG)"/>
      <polygon points="0,0 ${W},0 ${W},${sideY} ${W / 2},${apexY} 0,${sideY}" fill="#000" filter="url(#ltGrain)" opacity=".09"/>
      ${laceEdge([-band * 1.4, sideY - band * 1.1], [W / 2, apexY], band)}
      ${laceEdge([W / 2, apexY], [W + band * 1.4, sideY - band * 1.1], band)}`;

    // Body: side flaps meeting under the seal + bottom flap fold lines
    const bodySvg = cover.querySelector('.lt-env-body-svg');
    bodySvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    bodySvg.innerHTML = `${defs}
      <polygon points="0,${sideY} ${W / 2},${apexY} ${W},${sideY} ${W},${H} 0,${H}" fill="#521719"/>
      <polygon points="0,${foldY} ${W / 2},${apexY + sealD * 0.35} ${W},${foldY} ${W},${H} 0,${H}" fill="url(#ltBottomG)"/>
      <polygon points="0,${sideY} ${W / 2},${apexY} ${W},${sideY} ${W},${H} 0,${H}" fill="#000" filter="url(#ltGrain)" opacity=".09"/>
      <path d="M0 ${foldY} L${W / 2} ${apexY + sealD * 0.35} L${W} ${foldY}" fill="none" stroke="#2E0A0C" stroke-width="1.4" opacity=".75"/>
      <path d="M0 ${foldY + 1.5} L${W / 2} ${apexY + sealD * 0.35 + 1.5} L${W} ${foldY + 1.5}" fill="none" stroke="#6E2A2E" stroke-width=".8" opacity=".6"/>`;

    const seal = cover.querySelector('.lt-env-seal');
    if (!seal.firstChild) seal.innerHTML = sealSvg();
  }

  let coverResizeTimer = null;
  function onCoverResize() {
    clearTimeout(coverResizeTimer);
    coverResizeTimer = setTimeout(layoutCover, 80);
  }

  /* ---------- behaviours ---------- */
  function startHearts(on) {
    if (!on || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (hearts) hearts.innerHTML = '';
      return;
    }
    if (!hearts) {
      hearts = document.createElement('div');
      hearts.className = 'lt-hearts';
      hearts.setAttribute('aria-hidden', 'true');
      document.body.appendChild(hearts);
    }
    if (hearts.childElementCount) return;
    const n = 20;
    let html = '';
    for (let i = 0; i < n; i++) {
      const left = Math.round(Math.random() * 100);
      // to nhỏ đan xen: phần lớn tim nhỏ, xen vài tim to
      const size = i % 4 === 0 ? 18 + Math.round(Math.random() * 10) : 7 + Math.round(Math.random() * 8);
      const dur = (8 + Math.random() * 8).toFixed(1);
      const delay = (-Math.random() * 16).toFixed(1);
      const sway = (Math.random() * 60 - 30).toFixed(0);
      const op = (0.55 + Math.random() * 0.4).toFixed(2);
      html += `<span style="left:${left}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s;--sway:${sway}px;opacity:${op};">${HEART_FILL}</span>`;
    }
    hearts.innerHTML = html;
  }

  function tickCountdown() {
    if (!root || !lastCtx) return;
    const target = new Date(lastCtx.vm.countdownTarget).getTime();
    let diff = Math.max(0, target - Date.now());
    const d = Math.floor(diff / 86400000); diff -= d * 86400000;
    const h = Math.floor(diff / 3600000); diff -= h * 3600000;
    const mi = Math.floor(diff / 60000); diff -= mi * 60000;
    const s = Math.floor(diff / 1000);
    const set = (k, v) => { const el = root.querySelector(`[data-cd="${k}"]`); if (el) el.textContent = String(v).padStart(2, '0'); };
    set('d', d); set('h', h); set('m', mi); set('s', s);
  }

  let revealPending = false;
  let bottomBound = false;
  function revealAll() {
    if (!root) return;
    root.querySelectorAll('.lt-reveal, .lt-group, .fx-solo').forEach((el) => el.classList.add('in'));
  }
  function onScrollBottom() {
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 6) revealAll();
  }
  // Tách đoạn văn thành từng dòng hiển thị để "viết" lần lượt từng dòng
  function splitWriteLines() {
    if (!root) return;
    root.querySelectorAll('[data-lt-write-lines]').forEach((el) => {
      if (el.dataset.raw == null) el.dataset.raw = el.innerHTML;
      const raw = el.dataset.raw;
      el.innerHTML = raw.split(/<br\s*\/?>/i)
        .map((part) => part.split(/\s+/).filter(Boolean).map((w) => `<span class="lt-w">${w}</span>`).join(' '))
        .join('<br/>');
      const lines = [];
      let top = null;
      el.querySelectorAll('.lt-w').forEach((w) => {
        if (top === null || Math.abs(w.offsetTop - top) > 4) { lines.push([]); top = w.offsetTop; }
        lines[lines.length - 1].push(w.innerHTML);
      });
      el.innerHTML = lines.map((ws, i) => `<span class="lt-wline fx fx-write" style="--d:${150 + i * 2400}ms">${ws.join(' ')}</span>`).join('');
    });
  }
  let splitTimer = null;
  function onSplitResize() { clearTimeout(splitTimer); splitTimer = setTimeout(() => { splitWriteLines(); if (a3d && a3d.onResize) a3d.onResize(); if (wishCtl && wishCtl.onResize) wishCtl.onResize(); }, 150); }

  let revealIoLate = null;
  function observeReveals(isPreview) {
    if (revealIo) revealIo.disconnect();
    if (!bottomBound) { bottomBound = true; window.addEventListener('scroll', onScrollBottom, { passive: true }); }
    const els = root.querySelectorAll('.lt-reveal, .lt-group, .fx-solo');
    if (isPreview || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    // Phần tử đang bị clip-path che kín không "giao" với màn hình -> theo dõi qua phần tử cha
    const targets = new Map();
    els.forEach((el) => {
      const watch = el.classList.contains('fx-solo') ? el.parentElement : el;
      if (!targets.has(watch)) targets.set(watch, []);
      targets.get(watch).push(el);
    });
    const onHit = (io) => (entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        (targets.get(en.target) || []).forEach((el) => el.classList.add('in'));
        io.unobserve(en.target);
      });
    };
    revealIo = new IntersectionObserver((entries) => onHit(revealIo)(entries), { rootMargin: '0px 0px -12% 0px', threshold: 0 });
    // bao thư: chờ thiệp cuộn lên gần giữa màn hình rồi mới "viết" chữ, khớp nhịp cuộn tự động
    if (revealIoLate) revealIoLate.disconnect();
    revealIoLate = new IntersectionObserver((entries) => onHit(revealIoLate)(entries), { rootMargin: '0px 0px -42% 0px', threshold: 0 });
    targets.forEach((_, el) => (el.classList.contains('lt-late') ? revealIoLate : revealIo).observe(el));
  }


  const FRAME_START = 0.64;
  function startFrameZoom() {
    if (!root || !root.classList.contains('lt-await-open')) return;
    root.classList.remove('lt-await-open');
    root.classList.add('lt-zooming');
    setTimeout(() => { if (root) root.classList.remove('lt-zooming'); }, 3800);
  }

  function openCover() {
    if (coverOpened) return;
    coverOpened = true;
    document.documentElement.classList.remove('lt-locked');
    if (cover) {
      // Fly the envelope photo exactly onto the "Save the Date" frame of the page
      const photo = cover.querySelector('.lt-env-photo');
      const frame = root && root.querySelector('.lt-frame');
      const paper = cover.querySelector('.lt-cover-paper');
      if (photo && frame && paper) {
        window.scrollTo(0, 0);
        // layout position (ignores the reveal transform still running on the frame)
        let top = 0;
        let left = 0;
        for (let el = frame; el && el !== document.body; el = el.offsetParent) {
          top += el.offsetTop;
          left += el.offsetLeft;
        }
        const pr = paper.getBoundingClientRect();
        const w = frame.offsetWidth;
        const h = frame.offsetHeight;
        const k = FRAME_START; // khung ảnh bắt đầu nhỏ rồi phóng to ra
        if (w && top < pr.height) {
          photo.style.setProperty('--to-left', `${left + w * (1 - k) / 2 - pr.left}px`);
          photo.style.setProperty('--to-top', `${top + h * (1 - k) / 2 - pr.top}px`);
          photo.style.setProperty('--to-w', `${w * k}px`);
          photo.classList.add('has-target');
        }
      }
      cover.classList.add('is-opening');
      setTimeout(() => {
        if (cover) cover.classList.add('is-fading');
        startFrameZoom();
        if (revealPending) { revealPending = false; observeReveals(false); }
      }, 1900);
      setTimeout(() => {
        if (cover) cover.classList.add('is-gone');
        window.removeEventListener('resize', onCoverResize);
      }, 2700);
    }
    // Start music right away (needs the tap), start auto-scroll after the envelope animation
    if (!cover) startFrameZoom();
    if (window.WeddingApp) window.WeddingApp.open(4200);
  }

  function bindRoot(ctx) {
    root.addEventListener('click', (e) => {
      const albumItem = e.target.closest('[data-lt-album]');
      if (albumItem) {
        window.WeddingApp?.openLightbox(parseInt(albumItem.dataset.ltAlbum, 10) || 0);
        return;
      }
      const zoom = e.target.closest('[data-lt-zoom-src]');
      if (zoom) {
        window.WeddingApp?.openLightbox(0, zoom.dataset.ltZoomSrc);
        return;
      }
      if (e.target.closest('[data-lt-zoom]')) {
        window.WeddingApp?.openLightbox(0, e.target.src);
        return;
      }
      if (e.target.closest('[data-lt-gift]')) {
        const sides = lastModel ? lastModel.giftSides : [];
        window.WeddingApp?.openGift(sides.length === 1 ? sides[0] : 'both');
      }
    });
    root.addEventListener('submit', async (e) => {
      const form = e.target.closest('[data-lt-rsvp]');
      if (!form) return;
      e.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      if (!name) {
        window.WeddingApp?.showToast('Bạn nhập tên giúp chúng mình nhé!');
        form.elements.name.focus();
        return;
      }
      const status = String(fd.get('status') || '');
      if (!status) {
        window.WeddingApp?.showToast('Bạn chọn có tham dự hay không nhé!');
        form.elements.status.focus();
        return;
      }
      const btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      const old = btn.textContent;
      btn.textContent = 'Đang gửi...';
      try { localStorage.setItem(noteDoneKey(), '1'); } catch (_) {}
      if (noteEl) noteEl.classList.add('is-closed');
      await window.WeddingApp?.submitRsvp({
        name,
        wish: String(fd.get('wish') || ''),
        status,
        count: status === 'Rất tiếc bận' ? '0 người' : String(fd.get('count') || '1 người'),
        side: String(fd.get('side') || '')
      });
      btn.disabled = false;
      btn.textContent = old;
      form.reset();
      if (ctx.customGuest) form.elements.name.value = ctx.customGuest;
    });
  }

  let lastModel = null;

  function render(ctx) {
    lastCtx = ctx;
    const m = buildModel(ctx);
    m.ctxGroomGiven = givenName(ctx.data.groomName);
    m.ctxBrideGiven = givenName(ctx.data.brideName);
    lastModel = m;

    if (!root) {
      root = document.createElement('div');
      root.id = 'letterRoot';
      root.className = 'lt-root';
      const shell = document.querySelector('main.shell');
      document.body.insertBefore(root, shell || document.body.firstChild);
      bindRoot(ctx);
    }

    root.innerHTML = `
      <main class="lt-page">
        ${renderSaveDate(m)}
        ${renderCountdown(m)}
        ${renderAnnounce(m)}
        ${renderCeremony(m)}
        ${renderWide(m)}
        ${renderFamilies(m)}
        ${renderParty(m)}
        ${renderCalendar(m)}
        ${renderTimeline(m)}
        ${renderLoveStory(m)}
        ${renderAlbum(m)}
        ${renderRsvp(m, ctx)}
        ${renderThanks(m)}
      </main>
    `;

    // Cover / envelope (rendered once per page load, skipped in admin preview)
    const wantCover = m.sec.cover && !ctx.isPreviewMode && !coverOpened;
    if (wantCover) {
      if (cover) cover.remove();
      const tmp = document.createElement('div');
      tmp.innerHTML = renderCover(m, ctx).trim();
      cover = tmp.firstChild;
      document.body.appendChild(cover);
      document.documentElement.classList.add('lt-locked');
      root.classList.add('lt-await-open');
      layoutCover();
      requestAnimationFrame(layoutCover);
      window.addEventListener('resize', onCoverResize);
      cover.addEventListener('click', openCover);
      cover.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCover(); } });
    } else {
      if (cover && !coverOpened) { cover.remove(); cover = null; }
      if (!coverOpened) root.classList.remove('lt-await-open');
      document.documentElement.classList.remove('lt-locked');
      if (!coverOpened && !ctx.isPreviewMode && ctx.data.updatedAt) {
        coverOpened = true;
        window.WeddingApp?.open();
      }
    }

    startHearts(m.sec.hearts);
    initAlbum3d();
    initWishes();
    buildNav(m, ctx);
    buildNote(m, ctx);
    splitWriteLines();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(splitWriteLines);
    window.removeEventListener('resize', onSplitResize);
    window.addEventListener('resize', onSplitResize);
    // Có bìa thiệp: chờ mở thiệp xong mới bắt đầu hiệu ứng chữ/ảnh (giống mẫu gốc)
    if (wantCover) revealPending = true;
    else { revealPending = false; observeReveals(ctx.isPreviewMode); }
    tickCountdown();
    if (!countdownTimer) countdownTimer = setInterval(tickCountdown, 1000);
  }

  /* ---------- album 3D: ảnh xếp vòng cung, tự xoay, vuốt ngang để chuyển, chạm để phóng to ---------- */
  let a3d = null;
  function stopAlbum3d() {
    if (!a3d) return;
    cancelAnimationFrame(a3d.raf); clearTimeout(a3d.autoT); clearTimeout(a3d.resumeT);
    if (a3d.io) a3d.io.disconnect();
    a3d = null;
  }
  function initAlbum3d() {
    stopAlbum3d();
    const box = root && root.querySelector('[data-lt-a3d]');
    if (!box) return;
    const stage = box.querySelector('.lt-a3d-stage');
    const items = [...stage.querySelectorAll('.lt-a3d-item')];
    const dots = [...box.querySelectorAll('[data-lt-a3d-dot]')];
    const N = items.length;
    if (!N) return;
    const st = a3d = { pos: 0, target: 0, raf: 0, autoT: 0, resumeT: 0, visible: false, drag: null, io: null, lastDot: -1 };
    const wrap = (v) => { v %= N; if (v > N / 2) v -= N; if (v < -N / 2) v += N; return v; };
    const draw = () => {
      const w = stage.clientWidth;
      const spread = Math.min(w * 0.36, 170);
      items.forEach((el, i) => {
        const o = N > 1 ? wrap(i - st.pos) : 0;
        const a = Math.abs(o);
        if (a > 3.2) { el.style.visibility = 'hidden'; return; }
        el.style.visibility = '';
        const x = Math.sign(o) * (a < 1 ? a * spread : spread + (a - 1) * spread * 0.42);
        const rot = Math.max(-62, Math.min(62, -o * 42));
        const z = -Math.min(a, 3) * 140;
        el.style.transform = `translate(-50%, 0) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rot.toFixed(1)}deg)`;
        el.style.zIndex = String(100 - Math.round(a * 10));
        el.style.opacity = String(Math.max(0, Math.min(1, 1.35 - a * 0.38)));
        el.style.filter = a > 0.5 ? `brightness(${(1 - Math.min(a, 3) * 0.12).toFixed(2)})` : '';
      });
      const cur = ((Math.round(st.pos) % N) + N) % N;
      if (cur !== st.lastDot) { dots.forEach((d, i) => d.classList.toggle('is-on', i === cur)); st.lastDot = cur; }
    };
    const loop = () => {
      st.raf = 0;
      if (st.drag) return;
      const d = st.target - st.pos;
      if (Math.abs(d) < 0.002) { st.pos = st.target; draw(); return; }
      st.pos += d * 0.09;
      draw();
      st.raf = requestAnimationFrame(loop);
    };
    const kick = () => { if (!st.raf) st.raf = requestAnimationFrame(loop); };
    const schedule = (ms) => {
      clearTimeout(st.autoT);
      if (N < 2) return;
      st.autoT = setTimeout(() => {
        if (st.visible && !st.drag && !document.hidden) { st.target = Math.round(st.target) + 1; kick(); }
        schedule(2800);
      }, ms);
    };
    const pauseAuto = () => { clearTimeout(st.autoT); clearTimeout(st.resumeT); st.resumeT = setTimeout(() => schedule(600), 4500); };

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      cancelAnimationFrame(st.raf); st.raf = 0;
      st.drag = { x: e.clientX, y: e.clientY, p0: st.pos, moved: 0, t: performance.now(), lastX: e.clientX, v: 0, id: e.pointerId };
      pauseAuto();
    });
    stage.addEventListener('pointermove', (e) => {
      const dg = st.drag; if (!dg || dg.id !== e.pointerId) return;
      const dx = e.clientX - dg.x;
      dg.moved = Math.max(dg.moved, Math.abs(dx), Math.abs(e.clientY - dg.y));
      const now = performance.now();
      dg.v = (e.clientX - dg.lastX) / Math.max(1, now - dg.t); dg.lastX = e.clientX; dg.t = now;
      if (Math.abs(dx) > 6) {
        if (!dg.captured) { try { stage.setPointerCapture(e.pointerId); } catch (_) {} dg.captured = true; }
        st.pos = dg.p0 - dx / Math.max(120, stage.clientWidth * 0.42);
        draw();
      }
    });
    const end = (e, cancelled) => {
      const dg = st.drag; if (!dg || dg.id !== e.pointerId) return;
      st.drag = null;
      if (!cancelled && dg.moved < 8) {
        const el = e.target.closest('.lt-a3d-item');
        if (el) {
          const idx = parseInt(el.dataset.ltA3dIdx, 10) || 0;
          if (Math.abs(wrap(idx - st.pos)) < 0.5) window.WeddingApp?.openLightbox(idx);
          else st.target = st.pos + wrap(idx - st.pos);
        }
      } else {
        const fling = Math.max(-2, Math.min(2, -dg.v * 2.2));
        st.target = Math.round(st.pos + fling);
      }
      kick();
    };
    stage.addEventListener('pointerup', (e) => end(e, false));
    stage.addEventListener('pointercancel', (e) => end(e, true));
    dots.forEach((d) => d.addEventListener('click', () => {
      const i = parseInt(d.dataset.ltA3dDot, 10) || 0;
      st.target = st.pos + wrap(i - st.pos); pauseAuto(); kick();
    }));
    if ('IntersectionObserver' in window) {
      st.io = new IntersectionObserver((en) => { st.visible = en[0].isIntersecting; }, { threshold: 0.25 });
      st.io.observe(box);
    } else st.visible = true;
    st.onResize = draw;
    draw();
    schedule(2200);
  }

  /* ---------- lời chúc gần đây: tự động hiện & chuyển lần lượt ---------- */
  let wishCtl = null;
  function stopWishes() {
    if (!wishCtl) return;
    cancelAnimationFrame(wishCtl.raf); clearTimeout(wishCtl.resume);
    window.removeEventListener('wedding:wishes', wishCtl.onData);
    wishCtl = null;
  }
  function initWishes() {
    stopWishes();
    const box = root && root.querySelector('[data-lt-wishes]');
    if (!box) return;
    const view = box.querySelector('[data-lt-wish-view]');
    const track = box.querySelector('[data-lt-wish-track]');
    const st = wishCtl = { list: [], onData: null, paused: false, x: 0, loop: 0, raf: 0, last: 0, resume: 0 };
    const card = (w) => `<div class="lt-wish-card"><p class="lt-wish-from">${esc(w.name)}</p><p class="lt-wish-msg">${esc(w.msg)}</p></div>`;
    const build = () => {
      const n = st.list.length;
      box.hidden = !n;
      if (!n) { track.innerHTML = ''; st.loop = 0; return; }
      const one = st.list.map(card).join('');
      // nhân bản 2 lần để chạy vòng liên tục không bị hở
      track.innerHTML = `<div class="lt-wish-set">${one}</div><div class="lt-wish-set" aria-hidden="true">${one}</div>`;
      st.loop = track.firstElementChild.offsetWidth;
      st.x = 0; track.style.transform = '';
    };
    const SPEED = 38; // px/giây, chạy ngang chậm rãi
    const tick = (ts) => {
      st.raf = requestAnimationFrame(tick);
      const dt = st.last ? Math.min(0.06, (ts - st.last) / 1000) : 0; st.last = ts;
      if (!st.loop || st.paused || document.hidden) return;
      st.x += SPEED * dt;
      if (st.x >= st.loop) st.x -= st.loop;
      track.style.transform = `translate3d(${-st.x.toFixed(1)}px, 0, 0)`;
    };
    // chỉ lấy 5 lời chúc gần nhất (danh sách đã xếp mới nhất lên đầu)
    st.onData = (e) => { st.list = (e.detail || []).filter((w) => w && String(w.msg || '').trim()).slice(0, 5); build(); };
    window.addEventListener('wedding:wishes', st.onData);
    view.addEventListener('touchstart', () => { st.paused = true; clearTimeout(st.resume); }, { passive: true });
    view.addEventListener('touchend', () => { clearTimeout(st.resume); st.resume = setTimeout(() => { st.paused = false; }, 1500); }, { passive: true });
    st.onResize = build;
    st.onData({ detail: window.WeddingApp?.getWishes ? window.WeddingApp.getWishes() : [] });
    st.raf = requestAnimationFrame(tick);
  }

  /* ---------- thanh menu cố định dưới cùng ---------- */
  let navEl = null;
  let navIo = null;
  const NAV_ICONS = {
    invite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    rsvp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>',
    album: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5L5 20"/></svg>',
    gift: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>'
  };
  function buildNav(m, ctx) {
    if (navIo) { navIo.disconnect(); navIo = null; }
    if (!navEl) {
      navEl = document.createElement('nav');
      navEl.className = 'lt-nav';
      navEl.setAttribute('aria-label', 'Điều hướng nhanh');
      document.body.appendChild(navEl);
      navEl.addEventListener('click', onNavClick);
    }
    const items = [];
    if (root.querySelector('[data-lsec="party"]')) items.push(['invite', 'party', 'Lời mời']);
    if (root.querySelector('[data-lsec="rsvp"], [data-lsec="gift"]')) items.push(['rsvp', root.querySelector('[data-lsec="rsvp"]') ? 'rsvp' : 'gift', 'Xác nhận']);
    if (root.querySelector('[data-lsec="album"]')) items.push(['album', 'album', 'Album']);
    // thiệp nhà gái không có mục Mừng cưới
    if (ctx.mode !== 'nha-gai' && m.sec.gift && m.giftSides.length) items.push(['gift', '', 'Mừng cưới']);
    navEl.innerHTML = items.map(([icon, sec, label]) =>
      `<button type="button" class="lt-nav-item" ${sec ? `data-lt-nav="${sec}"` : 'data-lt-nav-gift'}>${NAV_ICONS[icon]}<span>${label}</span></button>`).join('');
    navEl.hidden = !items.length;
    document.documentElement.classList.toggle('lt-has-nav', items.length > 0);
    if ('IntersectionObserver' in window) {
      navIo = new IntersectionObserver((entries) => {
        entries.forEach((en) => {
          const btn = navEl.querySelector(`[data-lt-nav="${en.target.dataset.lsec}"]`);
          if (btn) btn.classList.toggle('is-active', en.isIntersecting);
        });
      }, { rootMargin: '-35% 0px -45% 0px' });
      items.forEach(([, sec]) => { const el = sec && root.querySelector(`[data-lsec="${sec}"]`); if (el) navIo.observe(el); });
    }
  }
  function onNavClick(e) {
    const btn = e.target.closest('.lt-nav-item');
    if (!btn) return;
    if (btn.hasAttribute('data-lt-nav-gift')) {
      const sides = lastModel ? lastModel.giftSides : [];
      window.WeddingApp?.openGift(sides.length === 1 ? sides[0] : 'both');
      return;
    }
    scrollToSection(btn.dataset.ltNav);
  }
  function scrollToSection(key) {
    const sec = root && root.querySelector(`[data-lsec="${key}"]`);
    if (!sec) return;
    const app = window.WeddingApp;
    app?.pauseAutoScroll?.(3200);
    // phần đích hiện ngay, không chờ hiệu ứng
    sec.querySelectorAll('.lt-reveal, .lt-group, .fx-solo').forEach((el) => el.classList.add('in'));
    const y = sec.getBoundingClientRect().top + window.scrollY - 8;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    // đồng bộ lại vị trí cho chế độ tự cuộn sau khi cuộn xong
    setTimeout(() => app?.pauseAutoScroll?.(2200), 1100);
  }

  /* ---------- dòng nhắc "Xác nhận tham dự" (nổi, có hiệu ứng) ---------- */
  let noteEl = null;
  let noteIo = null;
  let noteTimer = 0;
  const noteDoneKey = () => `lt_rsvp_done:${location.pathname}:${lastCtx && lastCtx.customGuest ? lastCtx.customGuest : ''}`;
  function hideNoteFor(reason) {
    if (!noteEl) return;
    noteEl.classList.toggle(`is-${reason}`, true);
  }
  function buildNote(m, ctx) {
    if (noteIo) { noteIo.disconnect(); noteIo = null; }
    clearTimeout(noteTimer);
    const want = m.sec.rsvpNote !== false && m.sec.rsvp && String(m.texts.rsvpNote || '').trim();
    let done = false;
    try { done = localStorage.getItem(noteDoneKey()) === '1' || sessionStorage.getItem('lt_rsvp_note_closed') === '1'; } catch (_) {}
    if (!want || done || !root.querySelector('[data-lsec="rsvp"]')) {
      if (noteEl) { noteEl.remove(); noteEl = null; }
      document.documentElement.classList.remove('lt-has-note');
      return;
    }
    if (!noteEl) {
      noteEl = document.createElement('div');
      noteEl.className = 'lt-note';
      noteEl.setAttribute('role', 'status');
      document.body.appendChild(noteEl);
      noteEl.addEventListener('click', (e) => {
        if (e.target.closest('[data-lt-note-close]')) {
          noteEl.classList.add('is-closed');
          try { sessionStorage.setItem('lt_rsvp_note_closed', '1'); } catch (_) {}
          return;
        }
        scrollToSection('rsvp');
        setTimeout(() => root?.querySelector('[data-lt-rsvp] [name="name"]')?.focus({ preventScroll: true }), 1300);
      });
    }
    const guest = ctx.guestDisplay || 'Bạn';
    const text = String(m.texts.rsvpNote).replace(/\{khach\}/gi, guest);
    noteEl.dataset.pos = m.L && m.L.rsvpNotePos === 'top' ? 'top' : 'bottom';
    noteEl.innerHTML = `
      <span class="lt-note-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="m3.5 7.5 8.5 6 8.5-6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 4.6s-2.2-1.5-2.2-2.9a1.2 1.2 0 0 1 2.2-.6 1.2 1.2 0 0 1 2.2.6c0 1.4-2.2 2.9-2.2 2.9z" fill="currentColor"/></svg></span>
      <span class="lt-note-text">${esc(text)}</span>
      <span class="lt-note-btn">Xác nhận</span>
      <button type="button" class="lt-note-close" data-lt-note-close aria-label="Đóng nhắc nhở">×</button>`;
    document.documentElement.classList.add('lt-has-note');
    // hiện sau khi khách mở thiệp & xem một chút; ẩn khi đang ở ngay phần xác nhận
    noteEl.classList.remove('is-ready');
    noteTimer = setTimeout(() => noteEl && noteEl.classList.add('is-ready'), ctx.isPreviewMode ? 300 : 6000);
    if ('IntersectionObserver' in window) {
      noteIo = new IntersectionObserver((en) => { if (noteEl) noteEl.classList.toggle('is-near', en[0].isIntersecting); }, { rootMargin: '0px 0px -20% 0px' });
      noteIo.observe(root.querySelector('[data-lsec="rsvp"]'));
    }
  }

  function destroy() {
    if (noteIo) { noteIo.disconnect(); noteIo = null; }
    if (noteEl) { noteEl.remove(); noteEl = null; }
    document.documentElement.classList.remove('lt-has-note');
    if (navIo) { navIo.disconnect(); navIo = null; }
    if (navEl) { navEl.remove(); navEl = null; }
    document.documentElement.classList.remove('lt-has-nav');
    stopWishes();
    stopAlbum3d();
    if (root) { root.remove(); root = null; }
    if (cover) { cover.remove(); cover = null; }
    if (hearts) { hearts.remove(); hearts = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (revealIo) { revealIo.disconnect(); revealIo = null; }
    if (revealIoLate) { revealIoLate.disconnect(); revealIoLate = null; }
    document.documentElement.classList.remove('lt-locked');
  }

  window.LetterTemplate = { render, destroy };
})();
