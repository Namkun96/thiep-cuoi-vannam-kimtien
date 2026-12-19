#!/usr/bin/env node
/* ==========================================================================
   Sinh file assets/theme-sky.css (giao diện "Trắng — Xanh") từ assets/style.css
   --------------------------------------------------------------------------
   Cách chạy (cần Node.js):
     npm i --no-save postcss@8
     node scripts/build-theme-sky.js

   Nguyên tắc: giữ nguyên bố cục, hiệu ứng, chữ của giao diện cổ điển; chỉ đổi
   màu. Mọi màu trong style.css và trong SVG của thiệp được đổi sang họ xanh:
     - Đỏ đô (burgundy)    -> xanh navy / xanh hoàng gia
     - Vàng ánh kim (gold) -> xanh bạc / xanh da trời nhạt
     - Nền kem ấm          -> trắng ánh xanh
   Toàn bộ quy tắc được đặt dưới html[data-theme="sky"] nên giao diện cổ điển
   không bị ảnh hưởng. Phần tinh chỉnh tay nằm ở cuối file (MANUAL_CSS).
   Sau khi sửa style.css hãy chạy lại script này.
   ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const postcss = require('postcss');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'assets/style.css');
const OUT = path.join(ROOT, 'assets/theme-sky.css');
const SVG_SOURCES = ['index.html', 'nha-trai/index.html', 'nha-gai/index.html', 'assets/app.js'];
const SCOPE = 'html[data-theme="sky"]';

/* ---------- colour helpers ---------- */
function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255));
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Map one RGB colour from the burgundy/gold palette into the white–blue palette. */
function mapRgb([r, g, b]) {
  const [h, s, l] = rgbToHsl(r, g, b);
  // Pure greys / black / white stay as they are
  if (s < 0.02 || l > 0.985 || l < 0.03) return [r, g, b];

  const isRed = h < 15 || h >= 330;      // burgundy family
  const isWarm = h >= 15 && h < 70;      // gold, champagne, cream, warm ink
  let nh, ns, nl = l;

  if (isRed) {
    nh = 214;
    ns = clamp(s * 0.85, 0.35, 0.7);
    nl = clamp(l + 0.07, 0, 0.92);        // navy reads darker than burgundy at the same L
  } else if (isWarm) {
    if (l > 0.9) {                       // creams -> airy blue-white
      nh = 210; ns = clamp(s * 1.1, 0.25, 0.6);
    } else if (l < 0.3) {                // warm dark inks -> deep slate
      nh = 216; ns = clamp(s * 1.4, 0.18, 0.45);
    } else {                             // gold / champagne -> silver sky blue
      nh = 208; ns = clamp(s * 0.95, 0.25, 0.55);
    }
  } else {
    nh = 212; ns = s;
  }
  return hslToRgb(nh, ns, nl);
}
const toHex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();

function mapColorsInValue(value) {
  let out = value.replace(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, (m) => toHex(mapRgb(hexToRgb(m))));
  out = out.replace(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(,\s*[\d.]+\s*)?\)/g, (m, r, g, b, a) => {
    const [nr, ng, nb] = mapRgb([+r, +g, +b]);
    return a ? `rgba(${nr}, ${ng}, ${nb}${a.replace(/\s+/g, ' ')})` : `rgb(${nr}, ${ng}, ${nb})`;
  });
  // url-encoded colours inside SVG data URIs (%23RRGGBB)
  out = out.replace(/%23([0-9a-fA-F]{6})/g, (m, hex) => '%23' + toHex(mapRgb(hexToRgb('#' + hex))).slice(1));
  return out;
}
const hasColor = (v) => /#[0-9a-fA-F]{3,6}\b|rgba?\(|%23[0-9a-fA-F]{6}/.test(v);

function scopeSelector(sel) {
  return sel.split(',').map((part) => {
    const p = part.trim();
    if (p === ':root' || p === 'html') return SCOPE;
    if (p.startsWith('html')) return SCOPE + p.slice(4);
    return `${SCOPE} ${p}`;
  }).join(',\n');
}

/* ---------- build ---------- */
const css = fs.readFileSync(SRC, 'utf8');
const root = postcss.parse(css);
const out = postcss.root();
const renamedKeyframes = new Map();

root.walkAtRules('keyframes', (at) => {
  let colored = false;
  at.walkDecls((d) => { if (hasColor(d.value)) colored = true; });
  if (!colored) return;
  const newName = `${at.params}--sky`;
  renamedKeyframes.set(at.params, newName);
  const clone = at.clone({ params: newName });
  clone.walkDecls((d) => { d.value = mapColorsInValue(d.value); });
  out.append(clone);
});

function containerFor(rule) {
  // Rebuild @media / @supports wrappers for the rule
  const chain = [];
  let p = rule.parent;
  while (p && p.type === 'atrule') { chain.unshift(p); p = p.parent; }
  let target = out;
  chain.forEach((at) => {
    let found = target.nodes && target.nodes.find((n) => n.type === 'atrule' && n.name === at.name && n.params === at.params && n.__sky);
    if (!found) {
      found = postcss.atRule({ name: at.name, params: at.params });
      found.__sky = true;
      target.append(found);
    }
    target = found;
  });
  return target;
}

root.walkRules((rule) => {
  if (rule.parent && rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
  const decls = [];
  rule.each((d) => {
    if (d.type !== 'decl') return;
    if (hasColor(d.value)) {
      decls.push(postcss.decl({ prop: d.prop, value: mapColorsInValue(d.value), important: d.important }));
    }
    if ((d.prop === 'animation' || d.prop === 'animation-name')) {
      let v = d.value;
      let changed = false;
      renamedKeyframes.forEach((nn, on) => {
        const re = new RegExp(`(^|[\\s,])${on.replace(/[-]/g, '\\-')}(?=$|[\\s,])`, 'g');
        if (re.test(v)) { v = v.replace(re, `$1${nn}`); changed = true; }
      });
      if (changed) decls.push(postcss.decl({ prop: d.prop, value: v, important: d.important }));
    }
  });
  if (!decls.length) return;
  const r = postcss.rule({ selector: scopeSelector(rule.selector) });
  decls.forEach((d) => r.append(d));
  containerFor(rule).append(r);
});

/* ---------- inline SVG presentation attributes in the HTML/JS ---------- */
const svgColors = new Map(); // attr -> Set(hex)
SVG_SOURCES.forEach((rel) => {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) return;
  const txt = fs.readFileSync(file, 'utf8');
  const re = /\b(fill|stroke|stop-color)="(#[0-9a-fA-F]{3,6})"/g;
  let m;
  while ((m = re.exec(txt))) {
    if (!svgColors.has(m[1])) svgColors.set(m[1], new Set());
    svgColors.get(m[1]).add(m[2]);
  }
});
const svgRules = [];
svgColors.forEach((set, attr) => {
  [...set].sort().forEach((hex) => {
    const mapped = toHex(mapRgb(hexToRgb(hex)));
    if (mapped.toUpperCase() === toHex(hexToRgb(hex))) return;
    svgRules.push(`${SCOPE} svg[${attr}="${hex}" i], ${SCOPE} svg [${attr}="${hex}" i] { ${attr}: ${mapped}; }`);
  });
});

/* ---------- hand-tuned touches ---------- */
const MANUAL_CSS = `
/* ===== Tinh chỉnh tay cho giao diện Trắng — Xanh ===== */
${SCOPE} body {
  background: radial-gradient(circle at 50% 0%, #EAF2FB 0%, #D5E4F4 60%, #C3D6EC 100%);
}
${SCOPE} .shell {
  box-shadow: 0 28px 90px rgba(30, 78, 140, 0.22);
}
`;

const header = `/* ==========================================================================
   GIAO DIỆN "TRẮNG — XANH" (data-theme="sky")
   FILE TỰ SINH bởi scripts/build-theme-sky.js từ assets/style.css — đừng sửa tay,
   hãy sửa script rồi chạy lại: node scripts/build-theme-sky.js
   ========================================================================== */
`;
const body = out.toString() + '\n\n/* ===== SVG trang trí trong thiệp ===== */\n' + svgRules.join('\n') + '\n' + MANUAL_CSS;
fs.writeFileSync(OUT, header + body);
console.log(`Đã ghi ${path.relative(ROOT, OUT)} (${(header + body).length} bytes, ${svgRules.length} quy tắc SVG)`);
