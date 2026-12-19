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

  /* ---------- decorative SVG ---------- */
  const ICONS = {
    arch: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 44V18a14 14 0 0 1 28 0v26"/><path d="M6 44h36"/><path d="M10 20c4 2 6 7 6 13M38 20c-4 2-6 7-6 13"/><circle cx="13" cy="14" r="2.2"/><circle cx="18" cy="9" r="2"/><circle cx="24" cy="7" r="2.4"/><circle cx="30" cy="9" r="2"/><circle cx="35" cy="14" r="2.2"/><path d="M22 40h4"/></svg>',
    rings: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="29" r="10"/><circle cx="30" cy="29" r="10"/><path d="M18 19l-3-4h6z"/><path d="M33 12l1.5 2.5M36 14l-2 1M30 13l1.5 1"/></svg>',
    glasses: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8h9l-1 11a3.5 3.5 0 0 1-7 0z"/><path d="M16.5 22.5V38M12 38h9"/><path d="M27 8h9l-1 11a3.5 3.5 0 0 1-7 0z"/><path d="M31.5 22.5V38M27 38h9"/><path d="M13 13h7M28 13h7"/><path d="M24 4v3M21 5l1.5 2M27 5l-1.5 2"/></svg>',
    feast: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 31h32"/><path d="M11 31a13 13 0 0 1 26 0"/><path d="M24 18v-3"/><circle cx="24" cy="13.5" r="1.6"/><path d="M5 35h38"/></svg>',
    camera: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 16h6l3-4h14l3 4h6a3 3 0 0 1 3 3v16a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V19a3 3 0 0 1 3-3z"/><circle cx="24" cy="27" r="7"/></svg>',
    car: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 29h28l-3-9a2.5 2.5 0 0 0-2.4-1.8H15.4A2.5 2.5 0 0 0 13 20z"/><path d="M8 29h32v5a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z"/><circle cx="15" cy="33" r="1.6"/><circle cx="33" cy="33" r="1.6"/><path d="M24 13.5s3-3 5-1.2c1.7 1.5 0 4-5 5.4-5-1.4-6.7-3.9-5-5.4 2-1.8 5 1.2 5 1.2z"/></svg>',
    music: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 34V14l17-3v19"/><circle cx="15" cy="34" r="4"/><circle cx="32" cy="30" r="4"/></svg>',
    heart: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M24 40S7 29.5 7 18a8.5 8.5 0 0 1 17-2 8.5 8.5 0 0 1 17 2c0 11.5-17 22-17 22z"/></svg>'
  };

  const ORNAMENT = '<svg class="lt-ornament" viewBox="0 0 240 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M8 12h78M154 12h78"/><circle cx="6" cy="12" r="2.2" fill="currentColor"/><circle cx="234" cy="12" r="2.2" fill="currentColor"/><path d="M86 12c8-8 16-8 20 0-4 8-12 8-20 0zM154 12c-8-8-16-8-20 0 4 8 12 8 20 0z"/><path d="M120 2l7 10-7 10-7-10z" fill="currentColor"/><path d="M104 12h4M132 12h4"/><circle cx="111" cy="12" r="1.4" fill="currentColor"/><circle cx="129" cy="12" r="1.4" fill="currentColor"/></svg>';

  const HEART_FILL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.7 1.2 5.4 3.1 1.7-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>';

  const SWANS = `<svg class="lt-swans" viewBox="0 0 160 90" aria-hidden="true">
    <defs><linearGradient id="ltSwanG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset="1" stop-color="#E7DCCB"/></linearGradient></defs>
    <g fill="url(#ltSwanG)" stroke="#9C8B76" stroke-width="1.1" stroke-linejoin="round">
      <path d="M78 74c-12 6-40 6-52-2-6-4-3-11 5-12 7-1 15 2 22 1 8-1 12-6 13-13 1-9-4-17-11-20-6-3-12 0-13 5 0 3 3 3 4 1 1-2 4-3 6-1 5 4 6 12 2 18-4 6-12 6-20 5-11-1-21 1-23 9-2 10 14 18 37 18 13 0 22-3 30-9z"/>
      <path d="M82 74c12 6 40 6 52-2 6-4 3-11-5-12-7-1-15 2-22 1-8-1-12-6-13-13-1-9 4-17 11-20 6-3 12 0 13 5 0 3-3 3-4 1-1-2-4-3-6-1-5 4-6 12-2 18 4 6 12 6 20 5 11-1 21 1 23 9 2 10-14 18-37 18-13 0-22-3-30-9z"/>
    </g>
    <path d="M54 25l-4-2M106 25l4-2" stroke="#7A5A3A" stroke-width="2" stroke-linecap="round"/>
    <circle cx="57" cy="27" r="1" fill="#3A2A22"/><circle cx="103" cy="27" r="1" fill="#3A2A22"/>
    <path d="M40 70c8-4 18-4 26 0M120 70c-8-4-18-4-26 0" fill="none" stroke="#B7A790" stroke-width="0.9"/>
  </svg>`;

  const FLOWERS = `<svg class="lt-flowers" viewBox="0 0 120 260" aria-hidden="true">
    <g fill="none" stroke="#5C6B3C" stroke-width="1.6" stroke-linecap="round">
      <path d="M60 250C58 200 56 150 52 110"/><path d="M58 200c-12-20-14-40-10-60"/><path d="M62 190c14-18 20-40 18-62"/>
      <path d="M40 240c4-30 10-60 14-90" opacity=".7"/>
    </g>
    <g fill="#F7F3EA" stroke="#CFC5B3" stroke-width=".8">
      <path d="M44 60c-10-18-6-40 8-48 10 10 10 34 0 50z"/><path d="M66 70c4-20 18-34 34-32 0 14-14 30-32 34z"/>
      <path d="M30 120c-6-14-2-30 10-34 6 8 4 24-6 34z"/><ellipse cx="84" cy="108" rx="9" ry="13" transform="rotate(25 84 108)"/>
      <circle cx="40" cy="150" r="6"/><circle cx="50" cy="160" r="5"/><circle cx="36" cy="164" r="5"/><circle cx="46" cy="172" r="4"/>
    </g>
    <g fill="#6E0C17" stroke="#4E0710" stroke-width=".8">
      <path d="M60 104c-16-4-26-18-20-30 12-6 26 4 28 20 0 6-3 10-8 10z"/>
      <path d="M70 128c14-6 30 0 32 14-8 10-24 8-32-4-2-4-2-8 0-10z"/>
      <path d="M44 96c-14 2-26-6-26-18 10-8 24-4 30 8 2 4 0 9-4 10z"/>
    </g>
    <g fill="#F3D27A"><circle cx="58" cy="92" r="2.4"/><circle cx="86" cy="138" r="2.2"/><circle cx="34" cy="84" r="2"/></g>
    <g fill="#EDE6D8" stroke="#C9BCA6" stroke-width=".6"><circle cx="72" cy="168" r="3"/><circle cx="76" cy="178" r="2.6"/><circle cx="70" cy="186" r="2.4"/><circle cx="74" cy="196" r="2.2"/><circle cx="68" cy="204" r="2"/></g>
  </svg>`;

  /** Scalloped "lace" polygon: a triangle whose two slanted edges carry scallops. */
  function laceSvg({ width = 400, height = 120, pointing = 'down', color = '#5E0A15', holes = '#7E1424', cls = '' } = {}) {
    const W = width;
    const H = height;
    const apexY = pointing === 'down' ? H - 8 : 8;
    const baseY = pointing === 'down' ? 0 : H;
    const pts = [[0, baseY], [W / 2, apexY], [W, baseY]];
    const circles = [];
    const holesArr = [];
    const steps = 18;
    [[pts[0], pts[1]], [pts[1], pts[2]]].forEach(([a, b]) => {
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t;
        circles.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(W / steps / 3.1).toFixed(1)}"/>`);
        if (i < steps) {
          const dir = pointing === 'down' ? -1 : 1;
          const ix = x + (b[0] - a[0]) / steps / 2;
          const iy = y + (b[1] - a[1]) / steps / 2 + dir * 10;
          holesArr.push(`<circle cx="${ix.toFixed(1)}" cy="${iy.toFixed(1)}" r="2.2"/>`);
        }
      }
    });
    return `<svg class="lt-lace ${cls}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <g fill="${color}">${circles.join('')}<polygon points="${pts.map((p) => p.join(',')).join(' ')}"/></g>
      <g fill="${holes}">${holesArr.join('')}</g>
    </svg>`;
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
        mapUrl: WS.buildMapUrl(addr)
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
    const addMark = (iso) => {
      const p = WS.parseDateParts(iso);
      if (p.month === main.month && p.year === main.year) marks.add(p.day);
    };
    sides.forEach((side) => addMark((side === 'groom' ? g : b).partyDate));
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
  function sectionWrap(key, on, cls, inner) {
    if (!on) return '';
    return `<section class="lt-sec ${cls}" data-lsec="${key}">${inner}</section>`;
  }

  function renderSaveDate(m) {
    return sectionWrap('saveDate', m.sec.saveDate, 'lt-savedate', `
      <h2 class="lt-script lt-savedate-title lt-reveal">Save the Date</h2>
      <figure class="lt-frame lt-reveal"><img src="${esc(m.img.cover)}" alt="Ảnh cưới" /></figure>
      <p class="lt-couple-caps lt-reveal">${esc(m.firstGiven)} &amp; ${esc(m.secondGiven)}</p>
      <p class="lt-date-plain lt-reveal">${esc(m.mainDot)}</p>
      <div class="lt-reveal">${ORNAMENT}</div>
    `);
  }

  function renderAnnounce(m) {
    return sectionWrap('announce', m.sec.announce, 'lt-announce', `
      <div class="lt-reveal lt-swans-wrap">${SWANS}</div>
      <div class="lt-announce-stage lt-reveal">
        <div class="lt-mini-envelope">${laceSvg({ width: 300, height: 70, pointing: 'down', cls: 'lt-mini-lace' })}</div>
        ${FLOWERS}
        <div class="lt-card-shadow">
          <div class="lt-scallop-card">
            <p class="lt-announce-kicker">${nl2br(m.texts.announceTitle)}</p>
            <p class="lt-script lt-announce-name">${esc(m.firstGiven)}</p>
            <div class="lt-announce-rings">${ICONS.rings}</div>
            <p class="lt-script lt-announce-name">${esc(m.secondGiven)}</p>
          </div>
        </div>
      </div>
    `);
  }

  function renderCeremony(m) {
    const blocks = m.ceremonies.map((c, idx) => `
      <div class="lt-ceremony-block lt-reveal">
        <h3 class="lt-caps-title">${m.ceremonies.length > 1 ? esc(c.name) : 'Hôn lễ cử hành'}</h3>
        ${m.ceremonies.length > 1 ? '' : `<p class="lt-caps-sub">${esc(c.name)}</p>`}
        <p class="lt-caps-small">Vào lúc: ${esc(c.time)}</p>
        <div class="lt-weekday-row"><span>${esc(c.weekday)}</span><i></i><span>${esc(c.date)}</span></div>
        <p class="lt-lunar">${esc(c.lunar)}</p>
        <p class="lt-caps-venue">Tại: ${esc(c.venue)}</p>
      </div>
      ${idx < m.ceremonies.length - 1 ? `<div class="lt-reveal">${ORNAMENT}</div>` : ''}
    `).join('');
    return sectionWrap('ceremony', m.sec.ceremony, 'lt-ceremony', blocks);
  }

  function renderWide(m) {
    return sectionWrap('widePhoto', m.sec.widePhoto, 'lt-wide', `
      <img class="lt-wide-img" src="${esc(m.img.wide)}" alt="Ảnh cưới" loading="lazy" data-lt-zoom />
    `);
  }

  function renderFamilies(m) {
    const cols = m.families.map((f) => `
      <div class="lt-family-col">
        <p class="lt-family-label">${esc(f.label)}</p>
        <p class="lt-family-parent">${esc(f.parent)}</p>
        <p class="lt-family-addr">${f.addrHtml}</p>
      </div>`).join('<div class="lt-family-divider" aria-hidden="true"></div>');
    return sectionWrap('families', m.sec.families, 'lt-families', `<div class="lt-family-grid lt-reveal">${cols}</div>`);
  }

  function renderParty(m) {
    const blocks = m.parties.map((p, idx) => `
      <div class="lt-party-block lt-reveal">
        ${m.parties.length > 1 ? `<p class="lt-party-tag">${esc(p.tag)}</p>` : ''}
        <p class="lt-caps-small">Vào lúc</p>
        <p class="lt-party-time">${esc(p.timeLine)}</p>
        <div class="lt-date-triad">
          <span>${esc(p.month)}</span><strong>${esc(p.day)}</strong><span>${esc(p.year)}</span>
        </div>
        <p class="lt-lunar">${esc(p.lunar)}</p>
        <p class="lt-caps-venue">Tại ${esc(p.venue.title)}</p>
        <p class="lt-venue-addr">${esc(p.venue.addr)}</p>
        ${p.venue.note ? `<p class="lt-venue-note">${esc(p.venue.note)}</p>` : ''}
        <div class="lt-pin" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg></div>
        <a class="lt-pill-btn" href="${esc(p.venue.mapUrl)}" target="_blank" rel="noopener noreferrer">Xem chỉ đường</a>
      </div>
      ${idx < m.parties.length - 1 ? `<div class="lt-reveal">${ORNAMENT}</div>` : ''}
    `).join('');
    return sectionWrap('party', m.sec.party, 'lt-party', `
      <div class="lt-party-icon lt-reveal">${ICONS.rings}${ICONS.heart}</div>
      <p class="lt-party-lead lt-reveal">${nl2br(m.texts.partyLead)}</p>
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
      cells.push(`<span class="lt-cal-cell ${marked ? 'is-marked' : ''}">${marked ? `<svg class="lt-cal-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.7 1.2 5.4 3.1 1.7-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>` : ''}<b>${d}</b></span>`);
    }
    return sectionWrap('calendar', m.sec.calendar, 'lt-calendar', `
      ${laceSvg({ width: 400, height: 110, pointing: 'up', cls: 'lt-roof-lace' })}
      <div class="lt-cal-body">
        <h3 class="lt-script lt-cal-month lt-reveal">${esc(main.monthEn)}</h3>
        <div class="lt-cal-grid lt-reveal">
          ${['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map((w) => `<span class="lt-cal-head">${w}</span>`).join('')}
          ${cells.join('')}
        </div>
        <p class="lt-cal-year lt-reveal">${esc(main.year)}</p>
      </div>
    `);
  }

  function renderTimeline(m) {
    const items = m.timeline;
    if (!items.length) return '';
    const W = 300;
    const step = 120;
    const H = items.length * step + 50;
    const pts = items.map((_, i) => [i % 2 === 0 ? W * 0.6 : W * 0.4, 50 + i * step]);
    let d = `M ${W * 0.5} 0 C ${W * 0.5} 22, ${pts[0][0] - 40} ${pts[0][1] - 40}, ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const swing = i % 2 === 1 ? -1 : 1;
      d += ` C ${x0 + swing * -70} ${y0 + 50}, ${x1 + swing * 70} ${y1 - 50}, ${x1} ${y1}`;
    }
    const last = pts[pts.length - 1];
    d += ` C ${last[0] + (items.length % 2 ? -60 : 60)} ${last[1] + 30}, ${W * 0.3} ${H - 10}, ${W * 0.22} ${H - 4}`;

    const rows = items.map((it, i) => {
      const [x, y] = pts[i];
      const top = (y / H) * 100;
      const left = (x / W) * 100;
      const even = i % 2 === 0;
      return `
        <span class="lt-tl-dot" style="top:${top}%;left:${left}%;"></span>
        <div class="lt-tl-text ${even ? 'is-right' : 'is-left'} lt-reveal" style="top:${top}%;${even ? `left:${left + 5}%` : `right:${100 - left + 5}%`};">
          <p class="lt-tl-time">${esc(it.time)}</p>
          <p class="lt-tl-label">${esc(it.label)}</p>
        </div>
        <div class="lt-tl-icon ${even ? 'is-left' : 'is-right'} lt-reveal" style="top:${top}%;">${ICONS[it.icon] || ICONS.heart}</div>
      `;
    }).join('');
    return sectionWrap('timeline', m.sec.timeline, 'lt-timeline', `
      <h3 class="lt-script lt-sec-script lt-reveal">Timeline</h3>
      <div class="lt-tl-stage" style="aspect-ratio:${W}/${H};">
        <svg class="lt-tl-path" viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>
        ${rows}
      </div>
    `);
  }

  function renderLoveStory(m) {
    const pearls = '<svg class="lt-pearls" viewBox="0 0 60 40" aria-hidden="true"><g fill="#F4EEE6">' +
      [[50, 4, 2.6], [44, 8, 2.2], [52, 12, 2], [38, 13, 2.4], [46, 17, 1.8], [30, 18, 2], [40, 22, 1.6], [22, 23, 1.8], [33, 27, 1.4], [14, 28, 1.6], [25, 31, 1.2], [8, 33, 1.3]]
        .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('') + '</g></svg>';
    const pearlLine = `<div class="lt-pearl-line" aria-hidden="true">${'<i></i>'.repeat(22)}</div>`;
    return sectionWrap('loveStory', m.sec.loveStory, 'lt-love', `
      <h3 class="lt-script lt-love-title lt-reveal">Love Story</h3>
      <div class="lt-love-row lt-reveal">
        <figure class="lt-polaroid tilt-left" data-lt-zoom-src="${esc(m.img.groom)}"><img src="${esc(m.img.groom)}" alt="Chú rể" loading="lazy" /></figure>
        <div class="lt-love-caption"><p class="lt-script">Chú Rể</p><p class="lt-caps-light">${esc(m.ctxGroomGiven)}</p></div>
      </div>
      ${pearls}
      <div class="lt-love-row is-reverse lt-reveal">
        <div class="lt-love-caption"><p class="lt-script">Cô Dâu</p><p class="lt-caps-light">${esc(m.ctxBrideGiven)}</p></div>
        <figure class="lt-polaroid tilt-right" data-lt-zoom-src="${esc(m.img.bride)}"><img src="${esc(m.img.bride)}" alt="Cô dâu" loading="lazy" /></figure>
      </div>
      <p class="lt-love-text lt-reveal">${nl2br(m.texts.loveStory)}</p>
      ${pearlLine}
    `);
  }

  function renderCountdown(m) {
    return sectionWrap('countdown', m.sec.countdown, 'lt-countdown', `
      <p class="lt-caps-small lt-reveal">Cùng đếm ngược thời gian</p>
      <h3 class="lt-caps-title lt-reveal">Save the date</h3>
      <div class="lt-cd-heart lt-reveal">${ICONS.heart}</div>
      <div class="lt-cd-grid lt-reveal">
        <div class="lt-cd-box"><b data-cd="d">00</b><span>Ngày</span></div>
        <div class="lt-cd-box"><b data-cd="h">00</b><span>Giờ</span></div>
        <div class="lt-cd-box"><b data-cd="m">00</b><span>Phút</span></div>
        <div class="lt-cd-box"><b data-cd="s">00</b><span>Giây</span></div>
      </div>
      <div class="lt-reveal">${ORNAMENT}</div>
    `);
  }

  function renderAlbum(m) {
    if (!m.album.length) return '';
    const items = m.album.map((it, idx) => `
      <figure class="lt-album-item lt-reveal" data-lt-album="${idx}"><img src="${esc(it.url)}" alt="${esc(it.caption || 'Ảnh cưới')}" loading="lazy" /></figure>
    `).join('');
    return sectionWrap('album', m.sec.album, 'lt-album', `
      <div class="lt-album-head lt-reveal"><h3 class="lt-script">Album hình cưới</h3><i></i>${HEART_FILL}</div>
      <p class="lt-album-intro lt-reveal">${nl2br(m.texts.albumIntro)}</p>
      <div class="lt-album-grid">${items}</div>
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
    const n = 16;
    let html = '';
    for (let i = 0; i < n; i++) {
      const left = Math.round(Math.random() * 100);
      const size = 8 + Math.round(Math.random() * 9);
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

  function observeReveals(isPreview) {
    if (revealIo) revealIo.disconnect();
    const els = root.querySelectorAll('.lt-reveal');
    if (isPreview || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('in'));
      return;
    }
    revealIo = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          revealIo.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((el) => revealIo.observe(el));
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
        if (w && top < pr.height) {
          photo.style.setProperty('--to-left', `${left - pr.left}px`);
          photo.style.setProperty('--to-top', `${top - pr.top}px`);
          photo.style.setProperty('--to-w', `${w}px`);
          photo.classList.add('has-target');
        }
      }
      cover.classList.add('is-opening');
      setTimeout(() => { if (cover) cover.classList.add('is-fading'); }, 1900);
      setTimeout(() => {
        if (cover) cover.classList.add('is-gone');
        window.removeEventListener('resize', onCoverResize);
      }, 2700);
    }
    // Start music right away (needs the tap), start auto-scroll after the envelope animation
    if (window.WeddingApp) window.WeddingApp.open(3200);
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
        ${renderAnnounce(m)}
        ${renderCeremony(m)}
        ${renderWide(m)}
        ${renderFamilies(m)}
        ${renderParty(m)}
        ${renderCalendar(m)}
        ${renderTimeline(m)}
        ${renderLoveStory(m)}
        ${renderCountdown(m)}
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
      layoutCover();
      requestAnimationFrame(layoutCover);
      window.addEventListener('resize', onCoverResize);
      cover.addEventListener('click', openCover);
      cover.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCover(); } });
    } else {
      if (cover && !coverOpened) { cover.remove(); cover = null; }
      document.documentElement.classList.remove('lt-locked');
      if (!coverOpened && !ctx.isPreviewMode && ctx.data.updatedAt) {
        coverOpened = true;
        window.WeddingApp?.open();
      }
    }

    startHearts(m.sec.hearts);
    observeReveals(ctx.isPreviewMode);
    tickCountdown();
    if (!countdownTimer) countdownTimer = setInterval(tickCountdown, 1000);
  }

  function destroy() {
    if (root) { root.remove(); root = null; }
    if (cover) { cover.remove(); cover = null; }
    if (hearts) { hearts.remove(); hearts = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
    if (revealIo) { revealIo.disconnect(); revealIo = null; }
    document.documentElement.classList.remove('lt-locked');
  }

  window.LetterTemplate = { render, destroy };
})();
