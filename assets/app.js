/* ==========================================================================
   THIỆP CƯỚI VĂN NAM & KIM TIẾN — LUXURY INDOCHINE EDITORIAL ENGINE
   Supports 3 independent switcher-free URLs synced dynamically with /quan-ly/:
     - /           (mode="both"     — Đầy đủ Nhà Trai & Nhà Gái)
     - /nha-trai/  (mode="nha-trai" — Riêng Nhà Trai)
     - /nha-gai/   (mode="nha-gai"  — Riêng Nhà Gái)
   ========================================================================== */

(() => {
  'use strict';

  const WS = window.WeddingStore;
  const mode = document.body.dataset.mode || 'both';
  const base = document.body.dataset.base || '.';
  const RSVP_ENDPOINT = '';

  const ICONS = {
    camera: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M7 14h5l2.5-3.5h11L28 14h5a2.5 2.5 0 0 1 2.5 2.5v13A2.5 2.5 0 0 1 33 32H7a2.5 2.5 0 0 1-2.5-2.5v-13A2.5 2.5 0 0 1 7 14Z"/><circle cx="20" cy="22.5" r="5.5"/><circle cx="30" cy="18" r="1" fill="currentColor"/></svg>`,
    rings: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><circle cx="15.5" cy="23" r="8"/><circle cx="24.5" cy="23" r="8"/><path d="M15.5 11.5 13 8.5h5l-2.5 3Z"/><path d="M15.5 11.5v3.5"/></svg>`,
    feast: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M8 26h24"/><path d="M10 26a10 10 0 0 1 20 0"/><path d="M20 16v-2.5"/><circle cx="20" cy="12" r="1.5"/><path d="M6 29.5h28"/></svg>`,
    car: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M9 24h22l-2.5-7.5A2 2 0 0 0 26.6 15H13.4a2 2 0 0 0-1.9 1.5L9 24Z"/><path d="M7 24h26v4.5a1.5 1.5 0 0 1-1.5 1.5h-23A1.5 1.5 0 0 1 7 28.5V24Z"/><circle cx="13" cy="27" r="1.4"/><circle cx="27" cy="27" r="1.4"/><path d="M20 11.5c0 0 2.5-2.5 4.2-1 1.4 1.3 0 3.3-4.2 4.5-4.2-1.2-5.6-3.2-4.2-4.5 1.7-1.5 4.2 1 4.2 1Z"/></svg>`,
    music: `<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"><path d="M16 28V12l14-2.5V25"/><circle cx="13" cy="28" r="3"/><circle cx="27" cy="25" r="3"/><path d="M16 16.5 30 14"/></svg>`
  };

  const $ = (id) => document.getElementById(id);
  const escHtml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const params = new URLSearchParams(window.location.search);
  const rawMoiParam = (params.get('moi') || '').trim();
  const decodedMoiGuest = rawMoiParam
    ? rawMoiParam.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
    : '';
  const customGuest = (
    decodedMoiGuest ||
    params.get('khach') ||
    params.get('ten') ||
    params.get('guest') ||
    params.get('to') ||
    ''
  ).trim();
  const gidParam = (params.get('gid') || '').trim();
  const isPreviewMode = params.get('preview') === '1';
  const isNamedGuest = Boolean(customGuest || gidParam);
  const guestDisplay = customGuest || 'Bạn';

  function buildDeterministicGuestId(sideMode, guestName) {
    const slug = String(guestName || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/\s*&\s*/g, ' va ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 36) || 'khach';
    return `K-${sideMode || 'both'}-${slug}`;
  }

  function getOrCreateVisitorId() {
    const key = `thiep_cuoi_vid_${mode}_v1`;
    try {
      let v = localStorage.getItem(key);
      if (!v) {
        v = `V-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
        localStorage.setItem(key, v);
      }
      return v;
    } catch (_) {
      return `V-${Date.now().toString(36)}`;
    }
  }

  // &so=2,3... : khách trùng tên (mã khách riêng, thiệp vẫn hiện đúng tên)
  const dupNo = parseInt(params.get('so') || '0', 10);
  const guestRecordId = isNamedGuest
    ? (gidParam || (buildDeterministicGuestId(mode, customGuest) + (dupNo >= 2 ? `~${dupNo}` : '')))
    : getOrCreateVisitorId();
  // Link có tên nhưng mã kiểm tra không khớp (bị sửa tên) và không thuộc danh sách link cũ -> chặn
  const linkInvalid = !isPreviewMode && isNamedGuest && WS.isGuestLinkValid
    && !WS.isGuestLinkValid(guestRecordId, params.get('ma'));
  const modeSideLabel = mode === 'nha-trai' ? 'Nhà Trai' : (mode === 'nha-gai' ? 'Nhà Gái' : 'Bản chung');

  let activeData = WS.clone(WS.DEFAULT_CONFIG);
  let activeAlbumResolved = [];
  let countdownTargetIso = '2027-01-02T16:30:00+07:00';
  let lbIndex = 0;
  let revealIo = null;
  let visitTracked = false;

  function showToast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => t.classList.add('hidden'), 2400);
  }

  function addHour(timeStr, deltaHours) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(timeStr || '16:30'));
    const h = m ? parseInt(m[1], 10) : 16;
    const mi = m ? parseInt(m[2], 10) : 30;
    const nh = (h + deltaHours + 24) % 24;
    return `${String(nh).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
  }

  function formatLunarPair(partyDate, ceremonyDate) {
    const lp = WS.solarToLunar(partyDate);
    if (!ceremonyDate || ceremonyDate === partyDate) {
      return `(Tức ${lp.text})`;
    }
    const lc = WS.solarToLunar(ceremonyDate);
    if (lp.month === lc.month && lp.year === lc.year) {
      return `(Tức ngày ${lp.dd} – ${lc.dd} tháng ${lp.mm}${lp.leap ? ' nhuận' : ''} năm ${lp.canChi})`;
    }
    return `(Tức ${lp.text})`;
  }

  function formatHeroRange(d1Str, d2Str) {
    const a = WS.parseDateParts(d1Str);
    const b = WS.parseDateParts(d2Str);
    if (d1Str === d2Str) return `${a.dd} . ${a.mm} . ${a.year}`;
    if (a.month === b.month && a.year === b.year) {
      return `${a.dd} – ${b.dd} . ${a.mm} . ${a.year}`;
    }
    return `${a.dd}.${a.mm} – ${b.dd}.${b.mm}.${b.year}`;
  }

  function buildViewModel(cfg) {
    const g = cfg.groom;
    const b = cfg.bride;
    const secCfg = { ...WS.DEFAULT_SECTIONS, ...(cfg.sections || {}) };
    const showCeremony = secCfg.ceremony === true;

    const gParty = WS.parseDateParts(g.partyDate);
    const gCer = WS.parseDateParts(g.ceremonyDate);
    const bParty = WS.parseDateParts(b.partyDate);
    const bCer = WS.parseDateParts(b.ceremonyDate);

    const gFullAddr = WS.formatFullAddress(g);
    const bFullAddr = WS.formatFullAddress(b);

    const venues = {
      groom: {
        title: 'Tư Gia Nhà Trai',
        addr: gFullAddr,
        note: g.venueNote || '',
        mapUrl: WS.venueMapUrl(g, gFullAddr),
        embedUrl: WS.buildMapEmbedUrl(gFullAddr)
      },
      bride: {
        title: 'Tư Gia Nhà Gái',
        addr: bFullAddr,
        note: b.venueNote || '',
        mapUrl: WS.venueMapUrl(b, bFullAddr),
        embedUrl: WS.buildMapEmbedUrl(bFullAddr)
      }
    };

    if (mode === 'nha-trai') {
      const groomEvents = [
        {
          kind: 'party',
          tag: '',
          lead: '',
          timeVal: `${g.partyTime}, ${gParty.weekdayUpper}`,
          month: gParty.monthVi,
          day: gParty.dd,
          year: `NĂM ${gParty.year}`,
          lunar: `(Tức ${WS.solarToLunar(g.partyDate).text})`,
          subNote: ''
        }
      ];
      const groomCeremonies = showCeremony
        ? [
            {
              kind: 'ceremony',
              tag: 'Lễ Thành Hôn',
              lead: 'Được cử hành vào lúc',
              timeVal: `${g.ceremonyTime}, ${gCer.weekdayUpper}`,
              month: gCer.monthVi,
              day: gCer.dd,
              year: `NĂM ${gCer.year}`,
              lunar: `(Tức ${WS.solarToLunar(g.ceremonyDate).text})`,
              subNote: ''
            }
          ]
        : [];
      const groomTimeline = [
        { time: `${g.partyTime} · ${gParty.dd}/${gParty.mm}`, label: 'Đón Khách & Check-in', sub: 'Đón tiếp bạn bè, đồng nghiệp tại Tư gia Nhà Trai', icon: 'camera' },
        { time: `${addHour(g.partyTime, 1)} · ${gParty.dd}/${gParty.mm}`, label: 'Khai Tiệc Thân Mật', sub: 'Nâng ly chúc mừng cùng gia đình Nhà Trai', icon: 'feast' },
        { time: `${addHour(g.partyTime, 3)} · ${gParty.dd}/${gParty.mm}`, label: 'Giao Lưu & Âm Nhạc', sub: 'Lưu giữ khoảnh khắc ấm áp bên người thương', icon: 'music' }
      ];
      if (showCeremony) {
        groomTimeline.push({
          time: `${g.ceremonyTime} · ${gCer.dd}/${gCer.mm}`,
          label: 'Lễ Thành Hôn',
          sub: `Nghi lễ gia tiên & đón tân nương tại ${g.ward || g.detailAddress}`,
          icon: 'rings'
        });
      }
      return {
        isBrideFirst: false,
        showSideSelect: false,
        inviteLeadHtml: 'Tới dự <strong class="invite-lead-highlight">bữa cơm thân mật</strong><br/>cùng gia đình Nhà Trai vào lúc',
        heroDateSub: `${g.partyTime} · ${gParty.dd} . ${gParty.mm} . ${gParty.year}`,
        footerDateSub: showCeremony
          ? formatHeroRange(g.partyDate, g.ceremonyDate)
          : `${gParty.dd} . ${gParty.mm} . ${gParty.year}`,
        countdownTarget: `${g.partyDate}T${g.partyTime}:00+07:00`,
        calMonthDate: g.partyDate,
        calSolidDate: g.partyDate,
        calOutlineDate: showCeremony ? g.ceremonyDate : '',
        calNoteSolid: `♥ ${gParty.dd}/${gParty.mm} · Tiệc cưới (${g.partyTime})`,
        calNoteOutline: showCeremony ? `♡ ${gCer.dd}/${gCer.mm} · Lễ Thành Hôn (${g.ceremonyTime})` : '',
        venueKeys: ['groom'],
        venues,
        events: groomEvents,
        ceremonies: groomCeremonies,
        timeline: groomTimeline
      };
    }

    if (mode === 'nha-gai') {
      const brideEvents = [
        {
          kind: 'party',
          tag: '',
          lead: '',
          timeVal: `${b.partyTime}, ${bParty.weekdayUpper}`,
          month: bParty.monthVi,
          day: bParty.dd,
          year: `NĂM ${bParty.year}`,
          lunar: `(Tức ${WS.solarToLunar(b.partyDate).text})`,
          subNote: ''
        }
      ];
      const brideCeremonies = showCeremony
        ? [
            {
              kind: 'ceremony',
              tag: 'Lễ Vu Quy',
              lead: 'Được cử hành vào lúc',
              timeVal: `${b.ceremonyTime}, ${bCer.weekdayUpper}`,
              month: bCer.monthVi,
              day: bCer.dd,
              year: `NĂM ${bCer.year}`,
              lunar: `(Tức ${WS.solarToLunar(b.ceremonyDate).text})`,
              subNote: ''
            }
          ]
        : [];
      const brideTimeline = [
        { time: `${b.partyTime} · ${bParty.dd}/${bParty.mm}`, label: 'Đón Khách & Check-in', sub: 'Đón tiếp bạn bè & khách quý tại Tư gia Nhà Gái', icon: 'camera' },
        { time: `${addHour(b.partyTime, 1)} · ${bParty.dd}/${bParty.mm}`, label: 'Khai Tiệc Thân Mật', sub: `Chung vui cùng gia đình Nhà Gái tại ${b.ward || b.detailAddress}`, icon: 'feast' }
      ];
      if (showCeremony) {
        brideTimeline.push(
          { time: `${b.ceremonyTime} · ${bCer.dd}/${bCer.mm}`, label: 'Lễ Vu Quy & Xin Dâu', sub: 'Nghi lễ gia tiên trang trọng của gia đình Nhà Gái', icon: 'rings' },
          { time: `${addHour(b.ceremonyTime, 2)} · ${bCer.dd}/${bCer.mm}`, label: 'Lễ Đưa Dâu', sub: 'Đoàn xe hoa đưa tân nương về Nhà Trai', icon: 'car' }
        );
      }
      return {
        isBrideFirst: true,
        showSideSelect: false,
        inviteLeadHtml: 'Tới dự <strong class="invite-lead-highlight">bữa cơm thân mật</strong><br/>cùng gia đình Nhà Gái vào lúc',
        heroDateSub: `${b.partyTime} · ${bParty.dd} . ${bParty.mm} . ${bParty.year}`,
        footerDateSub: showCeremony
          ? formatHeroRange(b.partyDate, b.ceremonyDate)
          : `${bParty.dd} . ${bParty.mm} . ${bParty.year}`,
        countdownTarget: `${b.partyDate}T${b.partyTime}:00+07:00`,
        calMonthDate: b.partyDate,
        calSolidDate: b.partyDate,
        calOutlineDate: showCeremony ? b.ceremonyDate : '',
        calNoteSolid: `♥ ${bParty.dd}/${bParty.mm} · Tiệc cưới (${b.partyTime})`,
        calNoteOutline: showCeremony ? `♡ ${bCer.dd}/${bCer.mm} · Lễ Vu Quy (${b.ceremonyTime})` : '',
        venueKeys: ['bride'],
        venues,
        events: brideEvents,
        ceremonies: brideCeremonies,
        timeline: brideTimeline
      };
    }

    // Default: mode === 'both'
    const earliestParty = g.partyDate <= b.partyDate ? g : b;
    const ep = WS.parseDateParts(earliestParty.partyDate);
    const ec = WS.parseDateParts(g.ceremonyDate);
    const bothPartyDateStr = g.partyDate === b.partyDate
      ? `${ep.dd} . ${ep.mm} . ${ep.year}`
      : formatHeroRange(g.partyDate, b.partyDate);

    const bothEvents = [
      {
        kind: 'party',
        tag: 'Nhà Trai',
        lead: 'Vào lúc',
        timeVal: `${g.partyTime}, ${gParty.weekdayUpper}`,
        month: gParty.monthVi,
        day: gParty.dd,
        year: `NĂM ${gParty.year}`,
        lunar: `(Tức ${WS.solarToLunar(g.partyDate).text})`,
        subNote: ''
      },
      {
        kind: 'party',
        tag: 'Nhà Gái',
        lead: 'Vào lúc',
        timeVal: `${b.partyTime}, ${bParty.weekdayUpper}`,
        month: bParty.monthVi,
        day: bParty.dd,
        year: `NĂM ${bParty.year}`,
        lunar: `(Tức ${WS.solarToLunar(b.partyDate).text})`,
        subNote: ''
      }
    ];
    const bothCeremonies = showCeremony
      ? [
          {
            kind: 'ceremony',
            tag: 'Lễ Vu Quy · Nhà Gái',
            lead: 'Được cử hành vào lúc',
            timeVal: `${b.ceremonyTime}, ${bCer.weekdayUpper}`,
            month: bCer.monthVi,
            day: bCer.dd,
            year: `NĂM ${bCer.year}`,
            lunar: `(Tức ${WS.solarToLunar(b.ceremonyDate).text})`,
            subNote: ''
          },
          {
            kind: 'ceremony',
            tag: 'Lễ Thành Hôn · Nhà Trai',
            lead: 'Được cử hành vào lúc',
            timeVal: `${g.ceremonyTime}, ${gCer.weekdayUpper}`,
            month: gCer.monthVi,
            day: gCer.dd,
            year: `NĂM ${gCer.year}`,
            lunar: `(Tức ${WS.solarToLunar(g.ceremonyDate).text})`,
            subNote: ''
          }
        ]
      : [];

    const bothTimeline = [
      { time: `${g.partyTime} · ${gParty.dd}/${gParty.mm}`, label: 'Đón Khách & Tiệc Cưới', sub: 'Khai tiệc thân mật tại Tư gia Nhà Trai & Nhà Gái', icon: 'feast' }
    ];
    if (showCeremony) {
      bothTimeline.push(
        { time: `${g.ceremonyTime} · ${gCer.dd}/${gCer.mm}`, label: 'Cỗ Sáng & Đón Khách', sub: 'Đón họ hàng, khách quý hai gia đình', icon: 'camera' },
        { time: `${b.ceremonyTime} · ${bCer.dd}/${bCer.mm}`, label: 'Lễ Vu Quy & Xin Dâu', sub: `Nghi lễ gia tiên tại ${[b.detailAddress, b.ward].filter(Boolean).join(', ')}`, icon: 'rings' },
        { time: `${addHour(b.ceremonyTime, 2)} · ${gCer.dd}/${gCer.mm}`, label: 'Lễ Thành Hôn', sub: `Đón tân nương nhập gia tại ${[g.detailAddress, g.ward].filter(Boolean).join(', ')}`, icon: 'car' }
      );
    }

    return {
      isBrideFirst: false,
      showSideSelect: true,
      inviteLeadHtml: 'Tới dự <strong class="invite-lead-highlight">bữa cơm thân mật</strong><br/>chung vui cùng hai gia đình',
      heroDateSub: showCeremony ? formatHeroRange(g.partyDate, g.ceremonyDate) : bothPartyDateStr,
      footerDateSub: showCeremony ? formatHeroRange(g.partyDate, g.ceremonyDate) : bothPartyDateStr,
      countdownTarget: `${earliestParty.partyDate}T${earliestParty.partyTime}:00+07:00`,
      calMonthDate: earliestParty.partyDate,
      calSolidDate: earliestParty.partyDate,
      calOutlineDate: showCeremony ? g.ceremonyDate : '',
      calNoteSolid: `♥ ${ep.dd}/${ep.mm} · Tiệc cưới (${earliestParty.partyTime})`,
      calNoteOutline: showCeremony ? `♡ ${ec.dd}/${ec.mm} · Lễ Thành Hôn & Vu Quy` : '',
      venueKeys: ['groom', 'bride'],
      venues,
      events: bothEvents,
      ceremonies: bothCeremonies,
      timeline: bothTimeline
    };
  }

  /* ===== 1. HYDRATE CONTENT FOR ACTIVE MODE & CONFIG ===== */
  /* ===== THEME (classic / sky) — shared by all 3 invitation links ===== */
  const themeOverride = (() => {
    try {
      const v = new URLSearchParams(window.location.search).get('theme');
      return v ? WS.normalizeTheme(v) : '';
    } catch (_) { return ''; }
  })();

  let activeTemplate = 'classic';

  function applyTemplate(data) {
    let cached = '';
    try { cached = localStorage.getItem(WS.TEMPLATE_CACHE_KEY) || ''; } catch (_) {}
    const fromData = data && (data.updatedAt || isPreviewMode) ? data.template : (cached || (data && data.template));
    // Mẫu thiệp luôn theo cấu hình (data/config.json) — không có tham số đổi mẫu trên link
    const tpl = WS.normalizeTemplate(fromData);
    activeTemplate = tpl;
    document.documentElement.setAttribute('data-template', tpl);
    if (!isPreviewMode && data && data.updatedAt) {
      try { localStorage.setItem(WS.TEMPLATE_CACHE_KEY, tpl); } catch (_) {}
    }
    return tpl;
  }

  function applyTheme(data) {
    let cached = '';
    try { cached = localStorage.getItem(WS.THEME_CACHE_KEY) || ''; } catch (_) {}
    // Before the real config arrives (updatedAt 0) keep the last known theme to avoid a colour flash
    const fromData = data && (data.updatedAt || isPreviewMode) ? data.theme : (cached || (data && data.theme));
    const theme = themeOverride || WS.normalizeTheme(fromData);
    // Tông màu chỉ áp dụng cho Mẫu 1 — Mẫu 2 luôn giữ tông đỏ đô của riêng nó
    document.documentElement.setAttribute('data-theme', activeTemplate === 'letter' ? 'classic' : theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'sky' && activeTemplate === 'classic' ? '#1E4E8C' : '#6E0C17');
    if (!themeOverride && !isPreviewMode && data && data.updatedAt) {
      try { localStorage.setItem(WS.THEME_CACHE_KEY, theme); } catch (_) {}
    }
  }

  function buildTemplateContext(data, vm) {
    return {
      data,
      vm,
      mode,
      base,
      guestDisplay,
      customGuest,
      isNamedGuest,
      isPreviewMode,
      albumItems: WS.getVisibleAlbumItems(data).map((it) => ({ ...it, url: WS.resolveAsset(it.src, base) }))
    };
  }

  function hydrate(data) {
    activeData = data;
    const tpl = applyTemplate(data);
    applyTheme(data);
    const vm = buildViewModel(data);
    countdownTargetIso = vm.countdownTarget;
    try {
      if (tpl === 'letter' && window.LetterTemplate) {
        window.LetterTemplate.render(buildTemplateContext(data, vm));
      } else if (window.LetterTemplate) {
        window.LetterTemplate.destroy();
      }
    } catch (err) {
      console.error('Letter template render failed', err);
    }

    const first = vm.isBrideFirst ? data.brideName : data.groomName;
    const second = vm.isBrideFirst ? data.groomName : data.brideName;

    // Personalized browser tab title & guest lines across the whole invitation
    if (customGuest) {
      document.title = `Kính mời ${customGuest} — Thiệp Cưới ${first} & ${second}`;
    }

    // Door overlay
    $('doorCouple').innerHTML = `${escHtml(first)}<span class="door-amp">&amp;</span>${escHtml(second)}`;
    $('doorGuestLine').textContent = `Kính mời: ${guestDisplay}`;

    // Hero cover
    $('heroCoverImg').src = WS.resolveAsset(data.photos.hero, base);
    $('heroCoupleNames').innerHTML = `<span class="name-line">${escHtml(first)}</span><span class="amp">&amp;</span><span class="name-line">${escHtml(second)}</span>`;
    $('heroDateSub').textContent = vm.heroDateSub;

    // Self-opening envelope letter
    const letterKicker = $('letterKicker');
    if (letterKicker) {
      letterKicker.innerHTML = customGuest
        ? `Trân trọng kính mời <strong style="color:var(--burgundy);">${escHtml(customGuest)}</strong><br/>dự lễ cưới của`
        : `Trân trọng kính mời dự lễ cưới của<br/>You're invited to the wedding of`;
    }
    $('letterNames').innerHTML = `<span class="letter-line">${escHtml(first)}</span><span class="amp-small">&amp;</span><span class="letter-line">${escHtml(second)}</span>`;

    // Interlude photo (removed)
    if ($('interludeImg')) $('interludeImg').src = WS.resolveAsset(data.photos.interlude, base);

    // Formal Two Families (Vietnamese etiquette ordering)
    const gShortHtml = WS.formatShortAddressHtml(data.groom);
    const bShortHtml = WS.formatShortAddressHtml(data.bride);

    if (!vm.isBrideFirst) {
      $('famLeftVi').textContent = 'Nhà Trai';
      $('famLeftEn').textContent = "Groom's Side";
      $('famLeftParent').textContent = data.groom.parent;
      $('famLeftAddr').innerHTML = gShortHtml;
      $('famRightVi').textContent = 'Nhà Gái';
      $('famRightEn').textContent = "Bride's Side";
      $('famRightParent').textContent = data.bride.parent;
      $('famRightAddr').innerHTML = bShortHtml;

      $('polaroid1Img').src = WS.resolveAsset(data.photos.polaroidGroom, base);
      $('polaroid1Role').textContent = 'The Groom';
      $('polaroid1Name').textContent = data.groomName;
      $('polaroid2Img').src = WS.resolveAsset(data.photos.polaroidBride, base);
      $('polaroid2Role').textContent = 'The Bride';
      $('polaroid2Name').textContent = data.brideName;
    } else {
      $('famLeftVi').textContent = 'Nhà Gái';
      $('famLeftEn').textContent = "Bride's Side";
      $('famLeftParent').textContent = data.bride.parent;
      $('famLeftAddr').innerHTML = bShortHtml;
      $('famRightVi').textContent = 'Nhà Trai';
      $('famRightEn').textContent = "Groom's Side";
      $('famRightParent').textContent = data.groom.parent;
      $('famRightAddr').innerHTML = gShortHtml;

      $('polaroid1Img').src = WS.resolveAsset(data.photos.polaroidBride, base);
      $('polaroid1Role').textContent = 'The Bride';
      $('polaroid1Name').textContent = data.brideName;
      $('polaroid2Img').src = WS.resolveAsset(data.photos.polaroidGroom, base);
      $('polaroid2Role').textContent = 'The Groom';
      $('polaroid2Name').textContent = data.groomName;
    }

    // Formal Guest & Seamless Invitation Lead
    if ($('formalGuestName')) $('formalGuestName').textContent = guestDisplay;
    if ($('formalInviteLead')) $('formalInviteLead').innerHTML = vm.inviteLeadHtml || '';
    if ($('formalNameTop')) $('formalNameTop').textContent = first;
    if ($('formalNameBottom')) $('formalNameBottom').textContent = second;

    // Personalized RSVP intro, pre-filled guest name, and Footer quote
    if (customGuest) {
      if ($('rsvpIntro')) {
        $('rsvpIntro').textContent = `Sự hiện diện của ${customGuest} là niềm vinh hạnh lớn lao của gia đình chúng mình. Xin vui lòng xác nhận tham dự để gia đình đón tiếp chu đáo nhất!`;
      }
      if ($('rsvpName') && !$('rsvpName').value) {
        $('rsvpName').value = customGuest;
      }
      if ($('footerQuote')) {
        $('footerQuote').innerHTML = `Cảm ơn <strong>${escHtml(customGuest)}</strong> đã đến dự và chia sẻ niềm vui cùng chúng mình.<br/>Sự có mặt của ${escHtml(customGuest)} là món quà ý nghĩa nhất.`;
      }
    }

    const renderEventCard = (ev, idx) => {
      const kindCls = ev.kind === 'ceremony' ? 'is-ceremony' : 'is-party';
      const tagHtml = ev.tag ? `<p class="fe-tag">${escHtml(ev.tag)}</p>` : '';
      const leadHtml = ev.lead ? `<p class="fe-time-lead">${escHtml(ev.lead)}</p>` : '';
      return `
      <div class="formal-event ${kindCls} reveal" style="--d:${idx * 90}ms;">
        ${tagHtml}
        ${leadHtml}
        <p class="fe-time-val lnum">${escHtml(ev.timeVal)}</p>
        <div class="fe-date-triad lnum">
          <span class="fe-side">${escHtml(ev.month)}</span>
          <span class="fe-day-big">${escHtml(ev.day)}</span>
          <span class="fe-side">${escHtml(ev.year)}</span>
        </div>
        <p class="fe-lunar">${escHtml(ev.lunar)}</p>
        ${ev.subNote ? `<p class="fe-sub-note">${escHtml(ev.subNote)}</p>` : ''}
      </div>`;
    };

    // Formal Party Time Block(s)
    $('formalEventsList').innerHTML = vm.events.map(renderEventCard).join('');

    // Clean Location Cards (flows seamlessly: "... vào lúc ... tại ...")
    const isMultiVenue = vm.venueKeys.length > 1;
    $('formalVenuesList').innerHTML = vm.venueKeys.map((key, idx) => {
      const v = vm.venues[key];
      const btnText = isMultiVenue
        ? (key === 'groom' ? 'Chỉ đường Nhà Trai' : 'Chỉ đường Nhà Gái')
        : 'Xem chỉ đường';
      return `
        <div class="venue-map-card reveal" style="--d:${idx * 100}ms;">
          <p class="fe-venue-kicker">Tại</p>
          <p class="fe-venue-name">${escHtml(v.title)}</p>
          <p class="fe-venue-addr">${escHtml(v.addr)}</p>
          ${v.note ? `<p class="venue-map-note">${escHtml(v.note)}</p>` : ''}
          <a href="${escHtml(v.mapUrl)}" target="_blank" rel="noopener noreferrer" class="fe-map-btn">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${escHtml(btnText)}</span>
          </a>
        </div>
      `;
    }).join('');

    // Optional Ceremony Block(s) below venue (compact Option 3 style)
    const cerListEl = $('formalCeremonyList');
    if (cerListEl) {
      if (Array.isArray(vm.ceremonies) && vm.ceremonies.length) {
        cerListEl.innerHTML = vm.ceremonies.map(renderEventCard).join('');
        cerListEl.classList.remove('hidden');
      } else {
        cerListEl.innerHTML = '';
        cerListEl.classList.add('hidden');
      }
    }

    // Polaroid story bg
    $('storyBgImg').src = WS.resolveAsset(data.photos.storyBg, base);

    // Vertical Timeline
    $('timelineAxis').innerHTML = vm.timeline.map((item, idx) => {
      const iconHtml = `<div class="tl-icon-wrap">${ICONS[item.icon] || ICONS.rings}</div>`;
      const textHtml = `
        <p class="tl-time-str lnum">${escHtml(item.time)}</p>
        <p class="tl-label-str">${escHtml(item.label)}</p>
        <p class="tl-sub-str">${escHtml(item.sub)}</p>
      `;
      const isEven = idx % 2 === 0;
      return `
        <div class="tl-row reveal" style="--d:${idx * 90}ms;">
          <div class="tl-col-left">${isEven ? iconHtml : textHtml}</div>
          <div class="tl-dot" aria-hidden="true"></div>
          <div class="tl-col-right">${isEven ? textHtml : iconHtml}</div>
        </div>
      `;
    }).join('');

    // Vinyl label, Album & Footer
    $('vinylLabelImg').src = WS.resolveAsset(data.photos.vinylLabel, base);
    $('rsvpThanksPhoto').src = WS.resolveAsset(data.photos.rsvpThanks, base);
    $('footerBgImg').src = WS.resolveAsset(data.photos.footerBg, base);
    $('footerBrand').textContent = `${first.toUpperCase()} ♥ ${second.toUpperCase()}`;
    if ($('footerDate')) $('footerDate').textContent = vm.footerDateSub;

    renderAdaptiveAlbum(data);
    applySectionVisibility(data);

    // RSVP side dropdown only needed on dual-family root link
    if (!vm.showSideSelect && $('rsvpSide')) {
      $('rsvpSide').classList.add('hidden');
    }

    // Side-specific Gift Box configuration (respects per-side showGift setting):
    // - /nha-trai/ shows ONLY Nhà Trai gift box & QR (if groom.showGift !== false)
    // - /nha-gai/  shows ONLY Nhà Gái gift box & QR (if bride.showGift !== false)
    // - /          shows whichever sides have showGift enabled
    const secCfg = { ...WS.DEFAULT_SECTIONS, ...(data.sections || {}) };
    const groomGiftOn = secCfg.gift !== false && data.groom?.showGift !== false;
    const brideGiftOn = secCfg.gift !== false && data.bride?.showGift !== false;
    const giftDuo = document.querySelector('#secGift .gift-duo');
    const qrTabsEl = document.querySelector('#giftQrModal .qr-tabs');
    const qrTitleEl = document.querySelector('#giftQrModal .modal-title');
    if (mode === 'nha-trai') {
      $('giftTileGroom')?.classList.toggle('hidden', !groomGiftOn);
      $('giftTileBride')?.classList.add('hidden');
      giftDuo?.classList.add('single-col');
      qrTabsEl?.classList.add('hidden');
      if (qrTitleEl) qrTitleEl.textContent = 'Mã QR Mừng Cưới Nhà Trai';
    } else if (mode === 'nha-gai') {
      $('giftTileGroom')?.classList.add('hidden');
      $('giftTileBride')?.classList.toggle('hidden', !brideGiftOn);
      giftDuo?.classList.add('single-col');
      qrTabsEl?.classList.add('hidden');
      if (qrTitleEl) qrTitleEl.textContent = 'Mã QR Mừng Cưới Nhà Gái';
    } else {
      $('giftTileGroom')?.classList.toggle('hidden', !groomGiftOn);
      $('giftTileBride')?.classList.toggle('hidden', !brideGiftOn);
      const onlyOneGift = (groomGiftOn ? 1 : 0) + (brideGiftOn ? 1 : 0) === 1;
      giftDuo?.classList.toggle('single-col', onlyOneGift);
      qrTabsEl?.classList.toggle('hidden', onlyOneGift);
      if (qrTitleEl) {
        qrTitleEl.textContent = onlyOneGift
          ? (groomGiftOn ? 'Mã QR Mừng Cưới Nhà Trai' : 'Mã QR Mừng Cưới Nhà Gái')
          : 'Mã QR Chú Rể & Cô Dâu';
      }
      if (vm.isBrideFirst) {
        $('giftTileBride').style.order = '1';
        $('giftTileGroom').style.order = '2';
        $('brideQrCard').style.order = '1';
        $('groomQrCard').style.order = '2';
      }
    }

    $('modalGroomName').textContent = data.groomName;
    $('modalBrideName').textContent = data.brideName;
    $('modalGroomBank').textContent = data.groom.bankName;
    $('modalGroomAcc').textContent = data.groom.bankAcc;
    $('modalGroomOwner').textContent = data.groom.bankOwner;
    $('modalBrideBank').textContent = data.bride.bankName;
    $('modalBrideAcc').textContent = data.bride.bankAcc;
    $('modalBrideOwner').textContent = data.bride.bankOwner;

    const gQr = WS.resolveAsset(data.groom.qrImage, base);
    if (gQr) {
      $('groomQrImg').src = gQr;
      $('groomQrImg').classList.remove('hidden');
      $('groomQrSvg').classList.add('hidden');
    } else {
      $('groomQrImg').classList.add('hidden');
      $('groomQrSvg').classList.remove('hidden');
    }

    const bQr = WS.resolveAsset(data.bride.qrImage, base);
    if (bQr) {
      $('brideQrImg').src = bQr;
      $('brideQrImg').classList.remove('hidden');
      $('brideQrSvg').classList.add('hidden');
    } else {
      $('brideQrImg').classList.add('hidden');
      $('brideQrSvg').classList.remove('hidden');
    }

    renderCalendar(vm);
    updateCountdown();
    observeReveals();
  }

  /* ===== 1B. ADAPTIVE ALBUM RENDERER (1..20+ PHOTOS, ZERO ORPHAN GAPS) ===== */
  function renderAdaptiveAlbum(data) {
    const grid = $('albumGrid') || document.querySelector('#secAlbum .album-grid');
    if (!grid) return;

    const items = WS.getVisibleAlbumItems(data);
    activeAlbumResolved = items.map((it) => WS.resolveAsset(it.src, base));

    if (!items.length) {
      grid.innerHTML = '';
      return;
    }

    const plan = WS.buildAlbumLayoutPlan(items.length);
    let cursor = 0;

    const frameHtml = (idx, cls, animCls) => {
      const it = items[idx];
      if (!it) return '';
      const src = activeAlbumResolved[idx];
      const cap = String(it.caption || '').trim();
      const alt = cap || `Ảnh cưới ${idx + 1}`;
      return `
        <div class="al-frame ${cls} reveal ${animCls || ''}" data-album-idx="${idx}">
          <img src="${escHtml(src)}" alt="${escHtml(alt)}" loading="lazy" />
          ${cap ? `<span class="al-caption">${escHtml(cap)}</span>` : ''}
        </div>
      `;
    };

    const htmlParts = [];
    plan.blocks.forEach((blk) => {
      if (blk.type === 'hero1') {
        htmlParts.push(frameHtml(cursor, 'hero-single', ''));
        cursor += 1;
      } else if (blk.type === 'wide') {
        htmlParts.push(frameHtml(cursor, 'wide', ''));
        cursor += 1;
      } else if (blk.type === 'pair') {
        htmlParts.push(`
          <div class="album-row-two">
            ${frameHtml(cursor, 'tall', 'from-left')}
            ${frameHtml(cursor + 1, 'tall', 'from-right')}
          </div>
        `);
        cursor += 2;
      } else if (blk.type === 'pair-sq') {
        htmlParts.push(`
          <div class="album-row-two">
            ${frameHtml(cursor, 'balanced', 'from-left')}
            ${frameHtml(cursor + 1, 'balanced', 'from-right')}
          </div>
        `);
        cursor += 2;
      } else if (blk.type === 'asym') {
        // Classic Indochine 3-photo asym: 2 stacked left (cursor, cursor+2), 1 tall right (cursor+1)
        htmlParts.push(`
          <div class="album-row-asym">
            <div class="album-stack-col">
              ${frameHtml(cursor, 'square', 'from-left')}
              ${frameHtml(cursor + 2, 'square', 'from-left')}
            </div>
            ${frameHtml(cursor + 1, 'fill', 'from-right')}
          </div>
        `);
        cursor += 3;
      } else if (blk.type === 'asym-rev') {
        // Reversed 3-photo asym: 1 tall left (cursor), 2 stacked right (cursor+1, cursor+2)
        htmlParts.push(`
          <div class="album-row-asym rev">
            ${frameHtml(cursor, 'fill', 'from-left')}
            <div class="album-stack-col">
              ${frameHtml(cursor + 1, 'square', 'from-right')}
              ${frameHtml(cursor + 2, 'square', 'from-right')}
            </div>
          </div>
        `);
        cursor += 3;
      }
    });

    grid.innerHTML = htmlParts.join('');
    if (isPreviewMode) {
      grid.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
    }
  }

  /* ===== 1C. SECTION VISIBILITY ENGINE (PER-SIDE ALBUM & GIFT + TIMELINE + SMART FOOTER NAV) ===== */
  function applySectionVisibility(data) {
    const sec = { ...WS.DEFAULT_SECTIONS, ...(data.sections || {}) };
    const visibleAlbumCount = WS.getVisibleAlbumItems(data).length;

    const groomAlbumOn = sec.album !== false && data.groom?.showAlbum !== false;
    const brideAlbumOn = sec.album !== false && data.bride?.showAlbum !== false;
    const groomGiftOn = sec.gift !== false && data.groom?.showGift !== false;
    const brideGiftOn = sec.gift !== false && data.bride?.showGift !== false;

    const sideAllowsAlbum =
      mode === 'nha-trai'
        ? groomAlbumOn
        : mode === 'nha-gai'
          ? brideAlbumOn
          : (groomAlbumOn || brideAlbumOn);

    const sideAllowsGift =
      mode === 'nha-trai'
        ? groomGiftOn
        : mode === 'nha-gai'
          ? brideGiftOn
          : (groomGiftOn || brideGiftOn);

    const showAlbum = sideAllowsAlbum && visibleAlbumCount > 0;
    const showGift = sideAllowsGift;

    const toggleEl = (selector, visible) => {
      document.querySelectorAll(selector).forEach((el) => {
        el.classList.toggle('section-hidden', !visible);
      });
    };

    // Door overlay (skipped in preview mode or when user disabled door)
    const doorEl = $('doorOverlay');
    if (doorEl) {
      const showDoor = !isPreviewMode && sec.door !== false;
      doorEl.classList.toggle('section-hidden', !showDoor);
      if (!showDoor) {
        doorEl.classList.add('opened');
        document.body.classList.add('hero-ready');
      }
    }

    toggleEl('[data-section="envelope"]', sec.envelope !== false);
    toggleEl('[data-ornament-for="envelope"]', sec.envelope !== false);
    toggleEl('[data-section="interlude"]', sec.interlude !== false);
    toggleEl('[data-section="families"]', sec.families !== false);
    toggleEl('[data-ornament-for="families"]', sec.families !== false);
    toggleEl('[data-section="story"]', sec.story !== false);

    // Schedule sub-sections (Calendar, Timeline, Dress code)
    const showCal = sec.calendar !== false;
    const showTimeline = sec.timeline !== false;
    const showDress = sec.dresscode !== false;
    const showScheduleSection = showCal || showTimeline || showDress;
    toggleEl('[data-section="calendar"]', showCal);
    toggleEl('[data-section="timeline"]', showTimeline);
    toggleEl('[data-section="dresscode"]', showDress);
    toggleEl('#secSchedule', showScheduleSection);

    toggleEl('[data-section="vinyl"]', sec.vinyl !== false);
    toggleEl('[data-section="album"]', showAlbum);
    toggleEl('[data-ornament-for="album"]', showAlbum);

    // RSVP & Gift sub-sections inside #secRsvp
    const showRsvp = sec.rsvp !== false;
    const showRsvpWrapper = showRsvp || showGift;
    toggleEl('[data-section="rsvp"]', showRsvp);
    toggleEl('[data-section="gift"]', showGift);
    toggleEl('#secRsvp', showRsvpWrapper);

    toggleEl('[data-section="footer"]', sec.footer !== false);

    // Sync bottom quick-navigation bar: automatically hide Album / Mừng cưới buttons when hidden
    const navVisibility = {
      secInvite: sec.families !== false,
      formalVenuesList: sec.families !== false,
      secAlbum: showAlbum,
      secRsvp: showRsvp,
      secGift: showGift
    };
    let visibleNavCount = 0;
    document.querySelectorAll('#bottomNav [data-target]').forEach((btn) => {
      const target = btn.dataset.target;
      const ok = navVisibility[target] !== false;
      btn.classList.toggle('section-hidden', !ok);
      if (ok) visibleNavCount++;
    });
    const navEl = $('bottomNav');
    if (navEl) navEl.classList.toggle('section-hidden', visibleNavCount === 0);
  }

  /* ===== 2. DYNAMIC MINIMALIST CALENDAR ===== */
  function renderCalendar(vm) {
    const grid = $('calendarDays');
    if (!grid) return;

    const baseDate = WS.parseDateParts(vm.calMonthDate);
    const solid = WS.parseDateParts(vm.calSolidDate);
    const outline = vm.calOutlineDate ? WS.parseDateParts(vm.calOutlineDate) : null;

    if ($('calSubMonth')) {
      $('calSubMonth').textContent = `Tháng ${baseDate.mm} · ${baseDate.monthEn} ${baseDate.year}`;
    }
    if ($('calNotes')) {
      const outlineNoteHtml = vm.calNoteOutline
        ? `<span><strong style="color:var(--gold);">${escHtml(vm.calNoteOutline)}</strong></span>`
        : '';
      $('calNotes').innerHTML = `
        <span><strong style="color:var(--burgundy);">${escHtml(vm.calNoteSolid)}</strong></span>
        ${outlineNoteHtml}
      `;
    }

    grid.innerHTML = '';
    const firstWeekday = new Date(Date.UTC(baseDate.year, baseDate.month - 1, 1)).getUTCDay(); // 0=Sun..6=Sat
    const leadingBlanks = (firstWeekday + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(Date.UTC(baseDate.year, baseDate.month, 0)).getUTCDate();

    for (let i = 0; i < leadingBlanks; i++) grid.appendChild(document.createElement('div'));

    for (let d = 1; d <= daysInMonth; d++) {
      const cell = document.createElement('div');
      const isSolid = solid.year === baseDate.year && solid.month === baseDate.month && solid.day === d;
      const isOutline = Boolean(outline && !isSolid && outline.year === baseDate.year && outline.month === baseDate.month && outline.day === d);

      if (isSolid) {
        cell.className = 'cal-heart-mark solid lnum';
        cell.innerHTML = `
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <path d="M18 31 C18 31 5 22.8 5 13.5 C5 8.8 8.6 5.5 12.8 5.5 C15.4 5.5 17.2 7 18 8.6 C18.8 7 20.6 5.5 23.2 5.5 C27.4 5.5 31 8.8 31 13.5 C31 22.8 18 31 18 31 Z" fill="#6E0C17"/>
          </svg>
          <span>${d}</span>`;
      } else if (isOutline) {
        cell.className = 'cal-heart-mark outline lnum';
        cell.innerHTML = `
          <svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M18 31 C18 31 5 22.8 5 13.5 C5 8.8 8.6 5.5 12.8 5.5 C15.4 5.5 17.2 7 18 8.6 C18.8 7 20.6 5.5 23.2 5.5 C27.4 5.5 31 8.8 31 13.5 C31 22.8 18 31 18 31 Z" fill="rgba(110,12,23,0.08)" stroke="#6E0C17" stroke-width="1.5"/>
          </svg>
          <span>${d}</span>`;
      } else {
        const isSun = (leadingBlanks + d) % 7 === 0;
        cell.className = 'cal-cell lnum' + (isSun ? ' sun' : '');
        cell.textContent = d;
      }
      grid.appendChild(cell);
    }
  }

  /* ===== 3. LIVE COUNTDOWN (INSIDE RISING ENVELOPE CARD) ===== */
  function updateCountdown() {
    const target = new Date(countdownTargetIso).getTime();
    const diff = Math.max(0, (Number.isFinite(target) ? target : Date.now()) - Date.now());
    $('cdDays').textContent = String(Math.floor(diff / 86400000)).padStart(2, '0');
    $('cdHours').textContent = String(Math.floor((diff / 3600000) % 24)).padStart(2, '0');
    $('cdMins').textContent = String(Math.floor((diff / 60000) % 60)).padStart(2, '0');
    $('cdSecs').textContent = String(Math.floor((diff / 1000) % 60)).padStart(2, '0');
  }

  /* ===== 4. SCROLL REVEAL & SELF-OPENING ENVELOPE ===== */
  function observeReveals() {
    const reveals = document.querySelectorAll('.reveal:not(.in-view)');
    if (!('IntersectionObserver' in window)) {
      reveals.forEach((el) => el.classList.add('in-view'));
      return;
    }
    if (!revealIo) {
      revealIo = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('in-view');
              revealIo.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -20px 0px' }
      );
    }
    reveals.forEach((el) => revealIo.observe(el));
  }

  function initEnvelopeObserver() {
    const envScene = $('envScene');
    if (!envScene) return;
    if (!('IntersectionObserver' in window)) {
      envScene.classList.add('is-open');
      return;
    }
    const envIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setTimeout(() => envScene.classList.add('is-open'), 180);
            envIo.unobserve(envScene);
          }
        });
      },
      { threshold: 0.35 }
    );
    envIo.observe(envScene);
    envScene.addEventListener('click', () => envScene.classList.toggle('is-open'));
  }

  /* ===== 5. AUDIO ENGINE ("BEAUTIFUL IN WHITE") SYNCED WITH VINYL & FAB ===== */
  const bgMusic = $('bgMusic');
  const musicBtn = $('musicToggleBtn');
  const vinylSection = $('vinylSection');
  const vinylPlayIcon = $('vinylPlayIcon');
  const MUSIC_TARGET_VOL = 0.65;
  let musicUserPaused = false;
  let musicResumeOnVisible = false;
  let musicFadeRaf = null;

  function syncAudioUI(playing) {
    musicBtn?.classList.toggle('is-playing', playing);
    musicBtn?.setAttribute('aria-pressed', playing ? 'true' : 'false');
    vinylSection?.classList.toggle('is-playing', playing);
    if (vinylPlayIcon) {
      vinylPlayIcon.innerHTML = playing
        ? '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor"/>'
        : '<polygon points="7,4 20,12 7,20" fill="currentColor"/>';
    }
  }

  function cancelFade() {
    if (musicFadeRaf) {
      cancelAnimationFrame(musicFadeRaf);
      musicFadeRaf = null;
    }
  }

  function fadeTo(target, durationMs, done) {
    cancelFade();
    const startVol = bgMusic.volume;
    const t0 = performance.now();
    const tick = (now) => {
      const p = Math.min(1, (now - t0) / Math.max(1, durationMs));
      const eased = 1 - Math.pow(1 - p, 2);
      try { bgMusic.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * eased)); } catch (_) {}
      if (p < 1) {
        musicFadeRaf = requestAnimationFrame(tick);
      } else {
        musicFadeRaf = null;
        if (done) done();
      }
    };
    musicFadeRaf = requestAnimationFrame(tick);
  }

  function startMusic(durationMs = 2400) {
    if (!bgMusic) return;
    cancelFade();
    if (bgMusic.paused) {
      try { bgMusic.volume = 0.02; } catch (_) {}
    }
    const pr = bgMusic.play();
    if (pr && typeof pr.then === 'function') {
      pr.then(() => {
        syncAudioUI(true);
        fadeTo(MUSIC_TARGET_VOL, durationMs);
      }).catch(() => syncAudioUI(false));
    } else {
      syncAudioUI(true);
      fadeTo(MUSIC_TARGET_VOL, durationMs);
    }
  }

  function stopMusic(smooth = true) {
    if (!bgMusic) return;
    cancelFade();
    if (bgMusic.paused) {
      syncAudioUI(false);
      return;
    }
    if (smooth) {
      fadeTo(0, 260, () => {
        bgMusic.pause();
        syncAudioUI(false);
      });
    } else {
      bgMusic.pause();
      syncAudioUI(false);
    }
  }

  function toggleMusic() {
    if (!bgMusic) return;
    if (bgMusic.paused) {
      musicUserPaused = false;
      startMusic(1100);
      showToast('Đang phát: Ngày Đầu Tiên 🎵');
    } else {
      musicUserPaused = true;
      musicResumeOnVisible = false;
      stopMusic(true);
      showToast('Đã tạm dừng nhạc nền');
    }
  }

  if (bgMusic) {
    bgMusic.addEventListener('play', () => syncAudioUI(true));
    bgMusic.addEventListener('pause', () => syncAudioUI(false));
    musicBtn?.addEventListener('click', toggleMusic);
    $('vinylPlayBtn')?.addEventListener('click', toggleMusic);
    $('vinylStage')?.addEventListener('click', toggleMusic);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (!bgMusic.paused) {
          musicResumeOnVisible = true;
          stopMusic(false);
        }
      } else if (musicResumeOnVisible && !musicUserPaused) {
        musicResumeOnVisible = false;
        startMusic(1000);
      }
    });
    window.addEventListener('pagehide', () => {
      if (!bgMusic.paused) {
        musicResumeOnVisible = true;
        stopMusic(false);
      }
    });
  }

  /* ===== 6. IMPERIAL DOUBLE-DOOR OPENING ===== */
  function openDoors(autoScrollDelayMs) {
    const overlay = $('doorOverlay');
    if (!overlay || overlay.classList.contains('opened')) return;
    overlay.classList.add('opened');
    setTimeout(() => document.body.classList.add('hero-ready'), 360);
    if (!musicUserPaused) startMusic(2400);
    scheduleAutoScrollStart(typeof autoScrollDelayMs === 'number' ? autoScrollDelayMs : 1100);
  }
  $('doorStage')?.addEventListener('click', openDoors);

  /* ===== 7. GIFT QR MODAL (SIDE-AWARE) ===== */
  const qrModal = $('giftQrModal');
  function setQrTab(tab) {
    if (mode === 'nha-trai') tab = 'groom';
    else if (mode === 'nha-gai') tab = 'bride';
    document.querySelectorAll('.qr-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.qrTab === tab);
    });
    $('groomQrCard').classList.toggle('hidden', tab === 'bride');
    $('brideQrCard').classList.toggle('hidden', tab === 'groom');
    $('qrGrid').classList.toggle('two-cols', tab === 'both');
  }
  document.querySelectorAll('.btn-open-gift').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetTab = mode === 'nha-trai' ? 'groom' : (mode === 'nha-gai' ? 'bride' : (btn.dataset.qrOpen || 'both'));
      setQrTab(targetTab);
      qrModal.classList.remove('hidden');
    });
  });
  $('btnCloseGift')?.addEventListener('click', () => qrModal.classList.add('hidden'));
  qrModal?.addEventListener('click', (e) => { if (e.target === qrModal) qrModal.classList.add('hidden'); });
  document.querySelectorAll('.qr-tab').forEach((b) => {
    b.addEventListener('click', () => setQrTab(b.dataset.qrTab));
  });
  $('btnCopyGroom')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(String(activeData.groom.bankAcc || '').replace(/\s+/g, '')).then(() => showToast('Đã copy STK Chú Rể!'));
  });
  $('btnCopyBride')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(String(activeData.bride.bankAcc || '').replace(/\s+/g, '')).then(() => showToast('Đã copy STK Cô Dâu!'));
  });
  function saveQr(imgId, svgId, filename) {
    const img = $(imgId);
    if (img && !img.classList.contains('hidden') && img.src) {
      const a = document.createElement('a');
      a.href = img.src;
      a.download = filename + '.png';
      a.click();
      showToast('Đang tải ảnh QR...');
      return;
    }
    const svg = $(svgId);
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename + '.svg';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã lưu ảnh mã QR!');
  }
  $('btnDlGroom')?.addEventListener('click', () => saveQr('groomQrImg', 'groomQrSvg', 'QR-Chu-Re-Van-Nam'));
  $('btnDlBride')?.addEventListener('click', () => saveQr('brideQrImg', 'brideQrSvg', 'QR-Co-Dau-Kim-Tien'));

  /* ===== 8. PHOTO LIGHTBOX ===== */
  const lb = $('photoLightbox');
  const lbImg = $('lightboxImg');
  function openLb(idx, customSrc) {
    if (customSrc) {
      lbImg.src = customSrc;
      $('lbCounter').textContent = `${activeData.groomName} & ${activeData.brideName}`;
      $('btnLbPrev').classList.add('hidden');
      $('btnLbNext').classList.add('hidden');
    } else {
      const list = activeAlbumResolved;
      if (!list.length) return;
      lbIndex = (idx + list.length) % list.length;
      lbImg.src = list[lbIndex];
      $('lbCounter').textContent = `${lbIndex + 1} / ${list.length}`;
      $('btnLbPrev').classList.remove('hidden');
      $('btnLbNext').classList.remove('hidden');
    }
    lb.classList.remove('hidden');
  }
  $('interludePhoto')?.addEventListener('click', () => openLb(0, $('interludeImg').src));
  $('polaroidCard1')?.addEventListener('click', () => openLb(0, $('polaroid1Img').src));
  $('polaroidCard2')?.addEventListener('click', () => openLb(0, $('polaroid2Img').src));
  $('secAlbum')?.addEventListener('click', (e) => {
    const tile = e.target.closest('[data-album-idx]');
    if (tile) openLb(parseInt(tile.dataset.albumIdx, 10));
  });
  $('btnLbPrev')?.addEventListener('click', () => openLb(lbIndex - 1));
  $('btnLbNext')?.addEventListener('click', () => openLb(lbIndex + 1));
  $('btnCloseLb')?.addEventListener('click', () => lb.classList.add('hidden'));
  lb?.addEventListener('click', (e) => { if (e.target === lb) lb.classList.add('hidden'); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      lb?.classList.add('hidden');
      qrModal?.classList.add('hidden');
      $('rsvpThanksModal')?.classList.add('hidden');
    }
    if (lb && !lb.classList.contains('hidden') && !$('btnLbNext').classList.contains('hidden')) {
      if (e.key === 'ArrowRight') openLb(lbIndex + 1);
      if (e.key === 'ArrowLeft') openLb(lbIndex - 1);
    }
  });
  let touchX = 0;
  lb?.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].screenX; }, { passive: true });
  lb?.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].screenX - touchX;
    if (Math.abs(dx) > 40 && !$('btnLbNext').classList.contains('hidden')) {
      openLb(dx < 0 ? lbIndex + 1 : lbIndex - 1);
    }
  }, { passive: true });

  /* ===== 9. RSVP FORM + SLOW UPWARD-SCROLLING WISHES MARQUEE ===== */
  const thanksModal = $('rsvpThanksModal');
  $('btnCloseThanks')?.addEventListener('click', () => thanksModal.classList.add('hidden'));
  thanksModal?.addEventListener('click', (e) => { if (e.target === thanksModal) thanksModal.classList.add('hidden'); });

  let wishesItems = [];
  let wishesOffsetY = 0;
  let wishesLoopHeight = 0;
  let wishesPaused = false;
  let wishesResumeTimer = null;
  let wishesRafStarted = false;
  let wishesLastTs = 0;

  function buildWishCardHtml(item) {
    return `
      <div class="wish-card">
        <div class="wish-top">
          <span class="wish-author">${escHtml(item.name)}</span>
          <span class="wish-tag">${escHtml(item.tag)}</span>
        </div>
        <p class="wish-body">${escHtml(item.msg)}</p>
      </div>
    `;
  }

  function renderWishesMarquee() {
    try { window.dispatchEvent(new CustomEvent('wedding:wishes', { detail: wishesItems.slice() })); } catch (_) {}
    const listEl = $('wishesList');
    const drawerEl = listEl?.closest('.wishes-drawer');
    if (!listEl) return;

    if (!wishesItems.length) {
      listEl.innerHTML = '';
      wishesLoopHeight = 0;
      drawerEl?.classList.add('hidden');
      return;
    }

    drawerEl?.classList.remove('hidden');

    // Duplicate items seamlessly so the upward scroll loops continuously without jump
    const baseCards = wishesItems.map(buildWishCardHtml).join('');
    // If very few wishes (1-2), repeat base set slightly so track fills viewport cleanly
    const singleGroupHtml = wishesItems.length === 1
      ? baseCards + baseCards + baseCards
      : (wishesItems.length === 2 ? baseCards + baseCards : baseCards);

    listEl.innerHTML = `<div id="wishesTrack" class="wishes-track">${singleGroupHtml}${singleGroupHtml}</div>`;
    wishesOffsetY = 0;

    requestAnimationFrame(() => {
      const track = $('wishesTrack');
      if (track) {
        wishesLoopHeight = track.scrollHeight / 2;
      }
    });
  }

  function initWishesMarquee() {
    const listEl = $('wishesList');
    if (!listEl) return;

    renderWishesMarquee();

    listEl.addEventListener('mouseenter', () => { wishesPaused = true; });
    listEl.addEventListener('mouseleave', () => { wishesPaused = false; });
    listEl.addEventListener('touchstart', () => {
      wishesPaused = true;
      clearTimeout(wishesResumeTimer);
    }, { passive: true });
    listEl.addEventListener('touchend', () => {
      clearTimeout(wishesResumeTimer);
      wishesResumeTimer = setTimeout(() => { wishesPaused = false; }, 1200);
    }, { passive: true });

    if (wishesRafStarted) return;
    wishesRafStarted = true;
    const WISHES_SPEED_PX_PER_SEC = 22; // Gentle slow upward scroll

    const tickWishes = (ts) => {
      if (!wishesLastTs) wishesLastTs = ts;
      const dt = Math.min(0.06, Math.max(0, (ts - wishesLastTs) / 1000));
      wishesLastTs = ts;

      const track = $('wishesTrack');
      if (track && !wishesPaused && !document.hidden) {
        if (!wishesLoopHeight || wishesLoopHeight < 40) {
          wishesLoopHeight = track.scrollHeight / 2;
        }
        if (wishesLoopHeight > 40) {
          wishesOffsetY += WISHES_SPEED_PX_PER_SEC * dt;
          if (wishesOffsetY >= wishesLoopHeight) {
            wishesOffsetY -= wishesLoopHeight;
          }
          track.style.transform = `translate3d(0, ${-wishesOffsetY.toFixed(2)}px, 0)`;
        }
      }
      requestAnimationFrame(tickWishes);
    };
    requestAnimationFrame(tickWishes);
  }

  function appendWish(name, tag, msg) {
    wishesItems.unshift({ name: String(name || ''), tag: String(tag || ''), msg: String(msg || '') });
    renderWishesMarquee();
  }

  async function submitRsvp({ name, status, count, side: rawSide, wish: rawWish }) {
    const showSide = mode === 'both';
    const sideSrc = showSide ? String(rawSide || '') : modeSideLabel;
    const side = sideSrc.includes('Gái') ? 'Nhà Gái' : (sideSrc.includes('Trai') ? 'Nhà Trai' : modeSideLabel);
    const wish = String(rawWish || '').trim() || `Chúc ${activeData.groomName} & ${activeData.brideName} trăm năm hạnh phúc!`;
    try {
      await WS.sheetPost(activeData.sheetApiUrl || RSVP_ENDPOINT, {
        action: 'submit_rsvp',
        id: guestRecordId,
        isNamed: isNamedGuest,
        name,
        side,
        status,
        count,
        wish,
        sourceMode: mode,
        link: window.location.href
      });
    } catch (_) {}
    appendWish(name, `${status} · ${count}`, wish);
    thanksModal?.classList.remove('hidden');
  }

  $('rsvpForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('rsvpName').value.trim();
    if (!name) return;
    const submitBtn = $('rsvpSubmitBtn');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Đang gửi...';
    await submitRsvp({
      name,
      status: $('rsvpStatus').value,
      count: $('rsvpCount').value,
      side: mode === 'both' ? $('rsvpSide').value : modeSideLabel,
      wish: $('rsvpWish').value
    });
    submitBtn.disabled = false;
    submitBtn.textContent = 'Send · Xác Nhận';
    $('rsvpForm').reset();
    if (customGuest && $('rsvpName')) $('rsvpName').value = customGuest;
  });

  function trackVisitAndSyncWishes(config) {
    if (visitTracked) return;
    visitTracked = true;

    if (!isPreviewMode) {
      WS.sheetPost(config.sheetApiUrl, {
        action: 'track_open',
        id: guestRecordId,
        isNamed: isNamedGuest,
        name: customGuest,
        side: modeSideLabel,
        sourceMode: mode,
        link: window.location.href
      });
    }

    if (config.sheetApiUrl) {
      const wishSide = mode === 'nha-trai' ? 'groom' : (mode === 'nha-gai' ? 'bride' : 'all');
      WS.listSheetWishes(config.sheetApiUrl, wishSide).then((res) => {
        if (res && res.ok && Array.isArray(res.wishes)) {
          // thiệp nhà nào chỉ hiện lời chúc của khách nhà đó
          const sideName = wishSide === 'groom' ? 'Nhà Trai' : (wishSide === 'bride' ? 'Nhà Gái' : '');
          wishesItems = res.wishes.filter((w) => !sideName || !w.side || w.side === sideName).map((w) => ({
            name: String(w.name || 'Khách mời'),
            tag: String(w.tag || ''),
            msg: String(w.wish || '')
          }));
          renderWishesMarquee();
        }
      }).catch(() => {});
    }
  }

  /* ===== 10. SMOOTH RESUMABLE AUTO-SCROLL ENGINE ===== */
  // Moderate speed (~46 px/s), yields immediately when guest swipes UP or DOWN,
  // and automatically resumes ~1.35s after the guest stops swiping!
  const AUTO_SCROLL_SPEED = 46;
  let autoScrollEnabled = !isPreviewMode;
  let autoScrollStarted = false;
  let autoScrollManualPaused = false;
  let autoScrollTouching = false;
  let autoScrollResumeAt = 0;
  let autoScrollAccY = 0;
  let autoScrollLastProgY = 0;
  let autoScrollLastTs = 0;
  let autoScrollBtn = null;

  function isAnyModalOpen() {
    const modals = [$('giftQrModal'), $('photoLightbox'), $('rsvpThanksModal')];
    return modals.some((m) => m && !m.classList.contains('hidden'));
  }

  function isTypingInForm() {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  function syncAutoScrollBtnUI() {
    if (!autoScrollBtn) return;
    const active = autoScrollEnabled && autoScrollStarted && !autoScrollManualPaused;
    autoScrollBtn.classList.toggle('is-active', active);
    autoScrollBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    autoScrollBtn.title = active ? 'Đang tự cuộn — bấm để tạm dừng' : 'Bật tự động cuộn thiệp';
    autoScrollBtn.innerHTML = active
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/><path d="M7 5l5 5 5-5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  }

  function pauseAutoScrollBriefly(delayMs = 1350) {
    autoScrollResumeAt = Math.max(autoScrollResumeAt, performance.now() + delayMs);
    autoScrollAccY = window.scrollY;
    autoScrollLastProgY = window.scrollY;
  }

  function scheduleAutoScrollStart(delayMs = 1000) {
    if (!autoScrollEnabled || isPreviewMode) return;
    autoScrollStarted = true;
    autoScrollResumeAt = performance.now() + delayMs;
    autoScrollAccY = window.scrollY;
    autoScrollLastProgY = window.scrollY;
    syncAutoScrollBtnUI();
  }

  function initAutoScroll() {
    if (isPreviewMode) return;

    // Inject discreet floating toggle right above the audio button
    const btn = document.createElement('button');
    btn.id = 'autoScrollToggleBtn';
    btn.type = 'button';
    btn.className = 'autoscroll-fab';
    btn.setAttribute('aria-label', 'Bật hoặc tạm dừng hiệu ứng tự cuộn thiệp');
    document.body.appendChild(btn);
    autoScrollBtn = btn;
    syncAutoScrollBtnUI();

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      autoScrollManualPaused = !autoScrollManualPaused;
      if (!autoScrollManualPaused) {
        autoScrollStarted = true;
        autoScrollResumeAt = performance.now() + 250;
        autoScrollAccY = window.scrollY;
        autoScrollLastProgY = window.scrollY;
        showToast('Đang tự động cuộn thiệp...');
      } else {
        showToast('Đã tạm dừng tự cuộn');
      }
      syncAutoScrollBtnUI();
    });

    // Yield immediately on any touch/swipe/wheel/key interaction, then resume once stopped
    window.addEventListener('touchstart', (e) => {
      if (e.target && e.target.closest && e.target.closest('#autoScrollToggleBtn')) return;
      autoScrollTouching = true;
      autoScrollAccY = window.scrollY;
      autoScrollLastProgY = window.scrollY;
    }, { passive: true });

    const onTouchRelease = () => {
      if (!autoScrollTouching) return;
      autoScrollTouching = false;
      pauseAutoScrollBriefly(1350);
    };
    window.addEventListener('touchend', onTouchRelease, { passive: true });
    window.addEventListener('touchcancel', onTouchRelease, { passive: true });

    window.addEventListener('wheel', () => {
      pauseAutoScrollBriefly(1350);
    }, { passive: true });

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) {
        pauseAutoScrollBriefly(1450);
      }
    });

    // Catch iOS momentum scroll after flicking UP/DOWN or clicking bottom nav links
    window.addEventListener('scroll', () => {
      const curY = window.scrollY;
      if (Math.abs(curY - autoScrollLastProgY) > 6) {
        autoScrollAccY = curY;
        autoScrollLastProgY = curY;
        if (!autoScrollTouching) {
          autoScrollResumeAt = performance.now() + 1250;
        }
      }
    }, { passive: true });

    const stepAutoScroll = (ts) => {
      if (!autoScrollLastTs) autoScrollLastTs = ts;
      const dt = Math.min(0.06, Math.max(0, (ts - autoScrollLastTs) / 1000));
      autoScrollLastTs = ts;

      const doorOpen = !$('doorOverlay') || $('doorOverlay').classList.contains('opened') || $('doorOverlay').classList.contains('section-hidden');

      if (
        autoScrollEnabled &&
        autoScrollStarted &&
        !autoScrollManualPaused &&
        !autoScrollTouching &&
        doorOpen &&
        !document.hidden &&
        !isAnyModalOpen() &&
        !isTypingInForm() &&
        ts >= autoScrollResumeAt
      ) {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        if (window.scrollY < maxScroll - 2) {
          if (Math.abs(window.scrollY - autoScrollAccY) > 6) {
            autoScrollAccY = window.scrollY;
          }
          autoScrollAccY = Math.min(maxScroll, autoScrollAccY + AUTO_SCROLL_SPEED * dt);
          const nextIntY = Math.round(autoScrollAccY);
          if (nextIntY !== window.scrollY) {
            autoScrollLastProgY = nextIntY;
            try {
              window.scrollTo({ top: nextIntY, left: 0, behavior: 'instant' });
            } catch (_) {
              window.scrollTo(0, nextIntY);
            }
          }
        }
      }

      requestAnimationFrame(stepAutoScroll);
    };
    requestAnimationFrame(stepAutoScroll);
  }

  /* ===== 11. FIXED FOOTER QUICK-NAVIGATION MENU & SCROLL-SPY ===== */
  function initBottomNav() {
    const navItems = Array.from(document.querySelectorAll('#bottomNav [data-target]'));
    if (!navItems.length) return;

    const setActive = (targetId) => {
      navItems.forEach((btn) => btn.classList.toggle('active', btn.dataset.target === targetId));
    };

    navItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.dataset.target;
        const el = $(targetId);
        if (el) {
          pauseAutoScrollBriefly(1800);
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          setActive(targetId);
        }
      });
    });

    if ('IntersectionObserver' in window) {
      const sections = navItems.map((btn) => $(btn.dataset.target)).filter(Boolean);
      const navIo = new IntersectionObserver(
        (entries) => {
          const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible.length) setActive(visible[0].target.id);
        },
        { rootMargin: '-18% 0px -48% 0px', threshold: [0.05, 0.25, 0.5] }
      );
      sections.forEach((sec) => navIo.observe(sec));
    }
  }

  /* ===== 12. LIVE PREVIEW BRIDGE FOR /quan-ly/ ===== */
  if (isPreviewMode) {
    window.addEventListener('message', (ev) => {
      if (ev.origin !== window.location.origin) return;
      const msg = ev.data;
      if (msg && msg.type === 'WEDDING_PREVIEW_CONFIG' && msg.config) {
        const merged = WS.mergeConfig(msg.config);
        hydrate(merged);
        document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
        if (msg.scrollTo) {
          const map = {
            envelope: '[data-section="envelope"]',
            interlude: '#interludePhoto',
            families: '#secInvite',
            story: '[data-section="story"]',
            calendar: '#secCalendarBlock',
            timeline: '#secTimelineBlock',
            dresscode: '#secDresscodeBlock',
            vinyl: '#vinylSection',
            album: '#secAlbum',
            rsvp: '#secRsvpBlock',
            gift: '#secGift',
            footer: '[data-section="footer"]'
          };
          const target = activeTemplate === 'letter'
            ? document.querySelector(`[data-lsec="${msg.scrollTo}"]`)
            : document.querySelector(map[msg.scrollTo] || '');
          if (target && !target.classList.contains('section-hidden')) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      }
    });
  }

  /* ===== 13. SHARED ENGINE API FOR ALTERNATIVE TEMPLATES (assets/tpl-letter.js) ===== */
  window.WeddingApp = {
    open: openDoors,
    openGift(tab) {
      const targetTab = mode === 'nha-trai' ? 'groom' : (mode === 'nha-gai' ? 'bride' : (tab || 'both'));
      setQrTab(targetTab);
      qrModal?.classList.remove('hidden');
    },
    openLightbox(idx, src) { openLb(idx || 0, src); },
    submitRsvp,
    toggleMusic,
    showToast,
    getCountdownTarget: () => countdownTargetIso,
    getWishes: () => wishesItems.slice(),
    pauseAutoScroll: (ms) => pauseAutoScrollBriefly(ms),
    isGiftOn(side) {
      const secCfg = { ...WS.DEFAULT_SECTIONS, ...(activeData.sections || {}) };
      return secCfg.gift !== false && activeData[side]?.showGift !== false;
    }
  };

  /* ===== LINK LOCK (khóa link thiệp) ===== */
  let lockShown = false;
  function applyLinkLock(config) {
    if (isPreviewMode || !WS.getLockState) return false;
    const st = WS.getLockState(config, mode, isNamedGuest ? guestRecordId : '');
    try { localStorage.setItem(`thiep_lock:${mode}:${isNamedGuest ? guestRecordId : ''}`, st.locked ? '1' : '0'); } catch (_) {}
    const old = document.getElementById('linkLockScreen');
    if (!st.locked) {
      if (old) old.remove();
      document.documentElement.classList.remove('link-locked');
      lockShown = false;
      return false;
    }
    lockShown = true;
    document.documentElement.classList.add('link-locked');
    try { if (bgMusic) { bgMusic.pause(); } } catch (_) {}
    const esc = (t) => String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const groom = String(config.groomName || '').trim().split(/\s+/).pop() || '';
    const bride = String(config.brideName || '').trim().split(/\s+/).pop() || '';
    const custom = String(st.message || '').trim();
    const msg = custom
      ? esc(custom.replace(/\{khach\}/gi, guestDisplay)).replace(/\n/g, '<br>')
      : 'Thiệp mời này hiện đang tạm khóa.<br>Rất mong ' + esc(guestDisplay) + ' thông cảm, vui lòng liên hệ trực tiếp gia đình để biết thêm thông tin.';
    const el = old || document.createElement('div');
    el.id = 'linkLockScreen';
    el.className = 'link-lock';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `
      <div class="link-lock-card">
        <div class="link-lock-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.2"/><path d="M8 10.5V7.6a4 4 0 0 1 8 0v2.9"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor"/></svg>
        </div>
        ${groom && bride ? `<div class="link-lock-names">${esc(groom)} <span>&amp;</span> ${esc(bride)}</div>` : ''}
        <h1 class="link-lock-title">Thiệp mời tạm khóa</h1>
        <p class="link-lock-msg">${msg}</p>
        <div class="link-lock-foot">Trân trọng cảm ơn!</div>
      </div>`;
    if (!old) document.body.appendChild(el);
    return true;
  }
  // Hiện ngay màn khóa nếu lần trước đã bị khóa (tránh nháy nội dung)
  try {
    if (!isPreviewMode && localStorage.getItem(`thiep_lock:${mode}:${isNamedGuest ? guestRecordId : ''}`) === '1') {
      document.documentElement.classList.add('link-locked', 'link-lock-pending');
    }
  } catch (_) {}

  function showInvalidLinkScreen(config) {
    document.documentElement.classList.add('link-locked');
    const esc = (t) => String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const groom = String(config.groomName || '').trim().split(/\s+/).pop() || '';
    const bride = String(config.brideName || '').trim().split(/\s+/).pop() || '';
    const el = document.getElementById('linkLockScreen') || document.createElement('div');
    el.id = 'linkLockScreen';
    el.className = 'link-lock';
    el.setAttribute('role', 'alertdialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `
      <div class="link-lock-card">
        <div class="link-lock-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/><line x1="4" y1="4" x2="20" y2="20"/></svg>
        </div>
        ${groom && bride ? `<div class="link-lock-names">${esc(groom)} <span>&amp;</span> ${esc(bride)}</div>` : ''}
        <h1 class="link-lock-title">Đường link không hợp lệ</h1>
        <p class="link-lock-msg">Đường link thiệp mời này không đúng hoặc đã bị chỉnh sửa.<br>Vui lòng mở lại đúng đường link gia đình đã gửi cho bạn, hoặc liên hệ trực tiếp gia đình.</p>
        <div class="link-lock-foot">Trân trọng cảm ơn!</div>
      </div>`;
    if (!el.parentNode) document.body.appendChild(el);
  }

  if (linkInvalid) {
    // Không hiển thị thiệp; ghi nhận lượt truy cập "Link lạ" vào Google Sheet để admin theo dõi
    try { if (bgMusic) bgMusic.pause(); } catch (_) {}
    showInvalidLinkScreen(WS.DEFAULT_CONFIG);
    WS.loadConfig(base).then(({ config }) => {
      showInvalidLinkScreen(config);
      WS.sheetPost(config.sheetApiUrl, {
        action: 'track_open',
        id: `L-${guestRecordId}`,
        isNamed: false,
        suspect: true,
        name: customGuest || guestRecordId,
        side: modeSideLabel,
        sourceMode: mode,
        link: window.location.href
      });
    }).catch(() => {});
    return;
  }

  /* ===== INIT (SYNCHRONOUS DEFAULT RENDER + ASYNC DYNAMIC CONFIG SYNC) ===== */
  hydrate(WS.clone(WS.DEFAULT_CONFIG));
  initEnvelopeObserver();
  initWishesMarquee();
  initAutoScroll();
  initBottomNav();
  setInterval(updateCountdown, 1000);

  WS.loadConfig(base).then(({ config }) => {
    document.documentElement.classList.remove('link-lock-pending');
    if (applyLinkLock(config)) return;
    hydrate(config);
    if (!isPreviewMode && config.sections && config.sections.door === false) {
      scheduleAutoScrollStart(1200);
    }
    if (isPreviewMode) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
      try { window.parent.postMessage({ type: 'WEDDING_PREVIEW_READY' }, window.location.origin); } catch (_) {}
    }
    trackVisitAndSyncWishes(config);
  }).catch(() => {
    document.documentElement.classList.remove('link-lock-pending');
    trackVisitAndSyncWishes(activeData);
  });
})();
