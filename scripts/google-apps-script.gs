/**
 * GOOGLE APPS SCRIPT WEB APP — DATABASE KHÁCH MỜI THIỆP CƯỚI VĂN NAM & KIM TIẾN
 * Spreadsheet: Quản Lý Khách Mời Thiệp Cưới — Văn Nam & Kim Tiến
 * ID: 1TAM_jS1z_ugR0zEztDiA2hwzTsZK034Fkw1nUW6jzvY
 *
 * HƯỚNG DẪN TRIỂN KHAI (1 LẦN DUY NHẤT - 30 GIÂY):
 * 1. Mở Google Sheet -> Tiện ích mở rộng (Extensions) -> Apps Script
 * 2. Xóa toàn bộ mã cũ, dán toàn bộ file này vào và bấm Lưu (Ctrl+S)
 * 3. Bấm Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment)
 *    - Loại (Type): Ứng dụng web (Web app)
 *    - Thực thi với tư cách (Execute as): Tôi (Me)
 *    - Người có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 4. Bấm Triển khai -> Cấp quyền -> Copy URL (https://script.google.com/macros/s/.../exec)
 *    rồi dán vào mục "Kết nối Google Sheet" trên trang https://thiepcuoi-vannam-kimtien.com/quan-ly/
 *
 * CẬP NHẬT MÃ MÀ VẪN GIỮ NGUYÊN LINK /exec:
 *    Dán mã mới -> Lưu -> Triển khai -> Quản lý các bản triển khai (Manage deployments)
 *    -> bấm biểu tượng bút chì -> Phiên bản (Version): "Phiên bản mới" -> Triển khai.
 *
 * CẤU TRÚC SHEET (tự tạo):
 *    - Cột "GhiChu" (cạnh TenKhach): ghi chú nội bộ nhập ở trang quản lý, KHÔNG hiện trên thiệp (v3)
 *    - Cột "TrangThaiMoi" (cạnh GhiChu): Đã mời / Chưa mời / Gọi không nghe máy / Khác: ... — chọn ở danh sách khách trên trang quản lý (v5)
 *    - Cột "NgayTao" (cuối bảng): thời điểm tạo link / ghi nhận khách lần đầu (v6)
 *    - Tab "Nhà Trai": khách của nhà trai (link /nha-trai/ hoặc chọn Nhà Trai ở link chung)
 *    - Tab "Nhà Gái" : khách của nhà gái (link /nha-gai/ hoặc chọn Nhà Gái ở link chung)
 *    - Tab "Bản chung": chỉ dùng cho khách mở link chung mà chưa chọn bên nào (tự tạo khi cần)
 *    Dữ liệu cũ ở tab "KhachMoi" được tự động chuyển sang các tab trên ở lần chạy đầu tiên.
 */

var SHEET_ID = '1TAM_jS1z_ugR0zEztDiA2hwzTsZK034Fkw1nUW6jzvY';
var TAB_LEGACY = 'KhachMoi';
var TAB_GROOM = 'Nhà Trai';
var TAB_BRIDE = 'Nhà Gái';
var TAB_BOTH = 'Bản chung';
var ALL_TABS = [TAB_GROOM, TAB_BRIDE, TAB_BOTH];

// Xác thực quyền xoá khách mời qua tài khoản đăng nhập trang quản lý (Supabase)
var SUPABASE_URL = 'https://olifxshrpxadfuxesgow.supabase.co';
var SUPABASE_ANON_KEY = 'sb_publishable_U92f2Yjuy8oBaKOAMBbNuw_K8N_0f2c';

// v11: TrangThaiRSVP = trạng thái chung (ưu tiên khách tự xác nhận trên thiệp, nếu khách chưa phản hồi thì lấy trạng thái tự chọn)
//      RSVPTuChon = trạng thái bạn tự chọn trên trang quản lý, RSVPKhach = trạng thái khách tự tích trên thiệp
var HEADERS = [
  'ID', 'PhanLoai', 'Nha', 'TenKhach', 'GhiChu', 'TrangThaiRSVP', 'DiChuyen',
  'RSVPTuChon', 'RSVPKhach', 'TrangThaiMoi', 'LinkThiep',
  'DaXem', 'SoLanMo', 'LanMoCuoi',
  'SoNguoi', 'LoiChuc', 'NguonLink', 'CapNhatCuoi', 'NgayTao'
];
// Bố cục cột trước v11 (để chuyển dữ liệu sang bố cục mới)
var HEADERS_V6 = [
  'ID', 'PhanLoai', 'Nha', 'TenKhach', 'GhiChu', 'TrangThaiMoi', 'LinkThiep',
  'DaXem', 'SoLanMo', 'LanMoCuoi', 'TrangThaiRSVP',
  'SoNguoi', 'LoiChuc', 'NguonLink', 'CapNhatCuoi', 'NgayTao'
];
function col_(name) { return HEADERS.indexOf(name) + 1; }
function combineRsvp_(guest, manual) {
  var g = String(guest || '').trim();
  if (g && g !== 'Chưa phản hồi') return g;
  return String(manual || '').trim() || 'Chưa phản hồi';
}

var SS_CACHE_ = null;
var UPGRADED_ = {};
var LOCK_HELD_ = false;
function getSpreadsheet_() {
  if (!SS_CACHE_) SS_CACHE_ = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(SHEET_ID);
  return SS_CACHE_;
}

function ensureHeaders_(sh) {
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sh.setFrozenRows(1);
  } else if (!UPGRADED_[sh.getName()]) {
    var w = Math.max(sh.getLastColumn ? sh.getLastColumn() : HEADERS.length, 1);
    var h = sh.getRange(1, 1, 1, w).getValues()[0].map(function(v) { return String(v || ''); });
    if (h.indexOf('RSVPKhach') === -1) {
      upgradeNoteColumn_(sh);
      upgradeLayoutV11_(sh);
    } else if (h[5] === 'TrangThaiMoi' && h[6] === 'TrangThaiRSVP') {
      repairShiftedV11_(sh);
    }
    UPGRADED_[sh.getName()] = true;
  }
  return sh;
}

// Nâng cấp tab cũ: chèn cột "GhiChu" (v3) và "TrangThaiMoi" (v4) ngay sau cột "TenKhach", giữ nguyên dữ liệu
function upgradeNoteColumn_(sh) {
  var width = Math.max(sh.getLastColumn ? sh.getLastColumn() : HEADERS.length, 6);
  var head = sh.getRange(1, 1, 1, width).getValues()[0].map(function(v) { return String(v || ''); });
  if (head[3] !== 'TenKhach') return;
  if (head[4] !== 'GhiChu') {
    sh.insertColumnAfter(4);
    sh.getRange(1, 5).setValue('GhiChu').setFontWeight('bold');
    head.splice(4, 0, 'GhiChu');
  }
  if (head[5] !== 'TrangThaiMoi') {
    sh.insertColumnAfter(5);
    sh.getRange(1, 6).setValue('TrangThaiMoi').setFontWeight('bold');
    head.splice(5, 0, 'TrangThaiMoi');
  }
  // v6: cột "NgayTao" ở cuối. Dòng cũ chưa có ngày tạo -> lấy mốc sớm nhất đã biết (lần mở đầu / cập nhật)
  if (head[15] !== 'NgayTao') {
    sh.getRange(1, 16).setValue('NgayTao').setFontWeight('bold');
    var last = sh.getLastRow();
    if (last >= 2) {
      var vals = sh.getRange(2, 1, last - 1, 16).getValues();
      var fill = vals.map(function(r) {
        if (r[15]) return [r[15]];
        var a = fmtTime_(r[9]), b = fmtTime_(r[14]);
        if (a && b) return [timeKey_(a) <= timeKey_(b) ? a : b];
        return [a || b || ''];
      });
      sh.getRange(2, 16, fill.length, 1).setValues(fill);
    }
  }
}

// v11: sắp xếp lại cột (TenKhach, GhiChu, TrangThaiRSVP, DiChuyen cạnh nhau) và thêm cột mới, giữ nguyên dữ liệu
function upgradeLayoutV11_(sh) {
  var last = sh.getLastRow();
  var oldW = HEADERS_V6.length;
  var head = sh.getRange(1, 1, 1, oldW).getValues()[0].map(function(v) { return String(v || ''); });
  if (head.join('|') !== HEADERS_V6.join('|')) return;
  var data = last >= 2 ? sh.getRange(2, 1, last - 1, oldW).getValues() : [];
  var out = data.map(function(r) {
    var o = {};
    HEADERS_V6.forEach(function(h, i) { o[h] = r[i]; });
    o.RSVPKhach = o.TrangThaiRSVP || 'Chưa phản hồi';
    o.RSVPTuChon = '';
    o.DiChuyen = '';
    o.TrangThaiRSVP = combineRsvp_(o.RSVPKhach, '');
    return HEADERS.map(function(h) { return o[h] === undefined ? '' : o[h]; });
  });
  // Bố cục mới rộng hơn bố cục cũ và cùng số dòng -> ghi đè thẳng, không cần xoá trước (an toàn dữ liệu)
  if (out.length) sh.getRange(2, 1, out.length, HEADERS.length).setValues(out);
  var hr = sh.getRange(1, 1, 1, HEADERS.length);
  hr.setValues([HEADERS]);
  hr.setFontWeight('bold');
}

// v12: sửa lỗi lệch cột. Khi cập nhật bản 11, bản 10 cũ còn chạy song song vài phút đã chèn thêm 1 cột
// ở vị trí 6 (tiêu đề "TrangThaiMoi") làm các cột phía sau lệch 1. Hàm này đưa dữ liệu về đúng cột.
function repairShiftedV11_(sh) {
  var lock = LOCK_HELD_ ? null : LockService.getScriptLock();
  if (lock) lock.waitLock(20000);
  try {
    var width = sh.getLastColumn();
    var head = sh.getRange(1, 1, 1, width).getValues()[0].map(function(v) { return String(v || ''); });
    if (!(head[5] === 'TrangThaiMoi' && head[6] === 'TrangThaiRSVP')) return;
    var last = sh.getLastRow();
    var W = Math.max(width, 20);
    var data = last >= 2 ? sh.getRange(2, 1, last - 1, W).getValues() : [];
    var isInv = function(v) { v = String(v || ''); return v === 'Đã mời' || v === 'Chưa mời' || v === 'Gọi không nghe máy' || v.indexOf('Khác') === 0; };
    var isRsvp = function(v) { v = String(v || ''); return v === 'Sẽ tham dự' || v === 'Rất tiếc bận' || v === 'Chưa phản hồi'; };
    var isYesNo = function(v) { v = String(v || ''); return v === 'Sẽ tham dự' || v === 'Rất tiếc bận'; };
    var isTravel = function(v) { v = String(v || ''); return v === 'Tự di chuyển' || v === 'Đi chung xe'; };
    var isMode = function(v) { v = String(v || ''); return v === 'nha-trai' || v === 'nha-gai' || v === 'both'; };
    var modeFromId = function(id) { id = String(id || ''); return id.indexOf('nha-trai') !== -1 ? 'nha-trai' : (id.indexOf('nha-gai') !== -1 ? 'nha-gai' : 'both'); };
    var cleanCount = function(v) { v = String(v || '').trim(); return /người/.test(v) || /^\d+$/.test(v) ? v : ''; };
    var out = data.map(function(r) {
      var o = {};
      if (!r[0] && !r[3]) return null;
      if (isInv(r[9]) && !isInv(r[10])) {
        // dòng mới ghi sau khi lệch (đã đúng bố cục v11)
        HEADERS.forEach(function(hh, i) { o[hh] = r[i]; });
        return HEADERS.map(function(hh) { return o[hh] === undefined ? '' : o[hh]; });
      }
      o.ID = r[0]; o.PhanLoai = r[1]; o.Nha = r[2]; o.TenKhach = r[3]; o.GhiChu = r[4];
      o.TrangThaiMoi = isInv(r[5]) ? r[5] : (isInv(r[9]) ? r[9] : (r[10] || 'Chưa mời'));
      o.DiChuyen = isTravel(r[7]) ? r[7] : (isTravel(r[6]) ? r[6] : '');
      o.RSVPTuChon = isYesNo(r[8]) && String(r[11]) !== 'Đã xem' ? r[8] : (isYesNo(r[7]) ? r[7] : '');
      var guest = isRsvp(r[9]) ? r[9] : (isRsvp(r[6]) ? r[6] : 'Chưa phản hồi');
      o.NgayTao = r[19];
      o.LinkThiep = r[11];
      if (String(r[11]) === 'Đã xem') {
        // dòng bị bản 11 ghi đè khi đang lệch (khách mở thiệp / xác nhận)
        o.LinkThiep = '';
        o.DaXem = 'Đã xem';
        o.SoLanMo = Number(r[12]) || 1;
        o.CapNhatCuoi = r[17];
        o.NguonLink = modeFromId(r[0]);
        if (isYesNo(r[8])) {
          guest = r[8]; o.SoNguoi = r[14]; o.LoiChuc = r[15]; o.LanMoCuoi = r[17];
          o.SoLanMo = Math.max(1, Number(r[13]) || 0);
        } else {
          o.LanMoCuoi = r[13]; o.SoNguoi = cleanCount(r[15]); o.LoiChuc = isMode(r[16]) ? '' : r[16];
        }
      } else {
        o.DaXem = r[12]; o.SoLanMo = r[13]; o.LanMoCuoi = r[14];
        o.SoNguoi = cleanCount(r[15]); o.LoiChuc = r[16];
        o.NguonLink = isMode(r[17]) ? r[17] : modeFromId(r[0]);
        o.CapNhatCuoi = r[18];
      }
      o.RSVPKhach = guest;
      o.TrangThaiRSVP = combineRsvp_(guest, o.RSVPTuChon);
      return HEADERS.map(function(hh) { return o[hh] === undefined ? '' : o[hh]; });
    }).filter(function(x) { return x; });
    if (out.length) sh.getRange(2, 1, out.length, HEADERS.length).setValues(out);
    if (last - 1 > out.length) sh.getRange(2 + out.length, 1, last - 1 - out.length, W).clearContent();
    var hr = sh.getRange(1, 1, 1, HEADERS.length);
    hr.setValues([HEADERS]);
    hr.setFontWeight('bold');
    if (W > HEADERS.length) sh.getRange(1, HEADERS.length + 1, Math.max(last, 1), W - HEADERS.length).clearContent();
  } finally {
    if (lock) lock.releaseLock();
  }
}

function getTab_(name, create) {
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    if (create === false) return null;
    sh = ss.insertSheet(name);
  }
  return ensureHeaders_(sh);
}

function tabForSide_(side) {
  if (side === 'Nhà Trai') return TAB_GROOM;
  if (side === 'Nhà Gái') return TAB_BRIDE;
  return TAB_BOTH;
}

// Chuyển dữ liệu từ tab cũ "KhachMoi" sang 2 tab Nhà Trai / Nhà Gái (chạy 1 lần)
function migrateLegacy_() {
  var ss = getSpreadsheet_();
  var old = ss.getSheetByName(TAB_LEGACY);
  getTab_(TAB_GROOM);
  getTab_(TAB_BRIDE);
  if (!old) return;
  upgradeNoteColumn_(old);
  var last = old.getLastRow();
  if (last >= 2) {
    var values = old.getRange(2, 1, last - 1, HEADERS_V6.length).getValues().map(function(r) {
      var o = {};
      HEADERS_V6.forEach(function(h, i) { o[h] = r[i]; });
      o.RSVPKhach = o.TrangThaiRSVP || 'Chưa phản hồi';
      o.TrangThaiRSVP = combineRsvp_(o.RSVPKhach, '');
      return HEADERS.map(function(h) { return o[h] === undefined ? '' : o[h]; });
    });
    var buckets = {};
    for (var i = 0; i < values.length; i++) {
      var r = values[i];
      if (!r[0] && !r[3]) continue;
      var tab = tabForSide_(String(r[2] || 'Bản chung'));
      (buckets[tab] = buckets[tab] || []).push(r);
    }
    for (var t in buckets) {
      var sh = getTab_(t);
      sh.getRange(sh.getLastRow() + 1, 1, buckets[t].length, HEADERS.length).setValues(buckets[t]);
    }
  }
  old.setName(TAB_LEGACY + ' (cũ - đã chuyển)');
}

function getGuestSheet_() {
  migrateLegacy_();
  return getTab_(TAB_GROOM);
}

function nowVn_() {
  return Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
}

function normVi_(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

function normalizeSide_(raw, mode) {
  var s = normVi_(raw);
  if (s.indexOf('trai') !== -1 || s === 'groom' || s === 'nha-trai') return 'Nhà Trai';
  if (s.indexOf('gai') !== -1 || s === 'bride' || s === 'nha-gai') return 'Nhà Gái';
  if (s.indexOf('chung') !== -1 || s === 'both') return 'Bản chung';
  if (mode === 'nha-trai') return 'Nhà Trai';
  if (mode === 'nha-gai') return 'Nhà Gái';
  return 'Bản chung';
}

function parseHeadcount_(str) {
  var s = String(str || '');
  if (s.indexOf('3') !== -1 || s.indexOf('4') !== -1) return 4;
  var m = /(\d+)/.exec(s);
  return m ? Math.max(1, parseInt(m[1], 10)) : 1;
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Google Sheet tự đổi "21/12/2026 06:34" thành kiểu ngày giờ -> đọc ra lại đúng định dạng giờ Việt Nam
function fmtTime_(v) {
  if (v instanceof Date && !isNaN(v.getTime())) return Utilities.formatDate(v, 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm');
  return String(v || '');
}

function readTabRows_(tabName) {
  var sh = getTab_(tabName, false);
  if (!sh) return [];
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return [];
  var values = sh.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
  var out = [];
  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    if (!r[0] && !r[3]) continue;
    var c = function(name) { return r[HEADERS.indexOf(name)]; };
    var rsvpGuest = String(c('RSVPKhach') || '').trim() || 'Chưa phản hồi';
    var rsvpManual = String(c('RSVPTuChon') || '').trim();
    out.push({
      tab: tabName,
      rowIndex: i + 2,
      seq: i,
      id: String(c('ID') || ''),
      type: String(c('PhanLoai') || 'Vãng lai'),
      side: String(c('Nha') || 'Bản chung'),
      name: String(c('TenKhach') || ''),
      note: String(c('GhiChu') || ''),
      invited: String(c('TrangThaiMoi') || '').trim() || 'Chưa mời',
      link: String(c('LinkThiep') || ''),
      viewed: String(c('DaXem') || 'Chưa xem'),
      openCount: Number(c('SoLanMo')) || 0,
      lastOpen: fmtTime_(c('LanMoCuoi')),
      rsvpGuest: rsvpGuest,
      rsvpManual: rsvpManual,
      rsvpStatus: combineRsvp_(rsvpGuest, rsvpManual),
      travel: String(c('DiChuyen') || '').trim(),
      guestCount: String(c('SoNguoi') || ''),
      wish: String(c('LoiChuc') || ''),
      sourceMode: String(c('NguonLink') || ''),
      updatedAt: fmtTime_(c('CapNhatCuoi')),
      createdAt: fmtTime_(c('NgayTao'))
    });
  }
  return out;
}

// "dd/MM/yyyy HH:mm" -> số để sắp xếp mới nhất lên đầu
function timeKey_(str) {
  var m = /(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})/.exec(String(str || ''));
  if (!m) return 0;
  return Number(m[3]) * 1e8 + Number(m[2]) * 1e6 + Number(m[1]) * 1e4 + Number(m[4]) * 100 + Number(m[5]);
}

// Đọc các tab (mặc định tất cả), mới nhất lên đầu
function readAllRows_(tabs) {
  migrateLegacy_();
  var list = tabs || ALL_TABS;
  var out = [];
  for (var i = 0; i < list.length; i++) out = out.concat(readTabRows_(list[i]));
  out.sort(function(a, b) {
    var d = timeKey_(b.updatedAt) - timeKey_(a.updatedAt);
    return d !== 0 ? d : (b.seq - a.seq);
  });
  return out;
}

function writeRow_(o) {
  var wantTab = tabForSide_(o.side);
  if (o.tab && o.rowIndex && o.tab === wantTab) {
    getTab_(o.tab).getRange(o.rowIndex, 1, 1, HEADERS.length).setValues([rowObjToArray_(o)]);
    return;
  }
  // khách đổi bên (VD: mở link chung rồi chọn Nhà Gái) -> chuyển sang đúng tab
  if (o.tab && o.rowIndex) getTab_(o.tab).deleteRow(o.rowIndex);
  getTab_(wantTab).appendRow(rowObjToArray_(o));
}

function rowObjToArray_(o) {
  var guest = o.rsvpGuest !== undefined ? o.rsvpGuest : (o.rsvpStatus || 'Chưa phản hồi');
  var v = {
    ID: o.id, PhanLoai: o.type, Nha: o.side, TenKhach: o.name, GhiChu: o.note || '',
    TrangThaiRSVP: combineRsvp_(guest, o.rsvpManual), DiChuyen: o.travel || '',
    RSVPTuChon: o.rsvpManual || '', RSVPKhach: guest || 'Chưa phản hồi',
    TrangThaiMoi: o.invited || 'Chưa mời', LinkThiep: o.link,
    DaXem: o.viewed, SoLanMo: o.openCount, LanMoCuoi: o.lastOpen,
    SoNguoi: o.guestCount, LoiChuc: o.wish, NguonLink: o.sourceMode,
    CapNhatCuoi: o.updatedAt, NgayTao: o.createdAt || o.updatedAt || ''
  };
  return HEADERS.map(function(h) { return v[h] === undefined ? '' : v[h]; });
}

function findMatchingRow_(rows, id, name, side, type) {
  if (id) {
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === id) return rows[i];
    }
  }
  // Khách trùng tên có mã riêng (VD: K-nha-trai-ban-hai~2): chỉ khớp đúng mã, không gộp theo tên
  if (String(id || '').indexOf('~') !== -1) return null;
  var nName = normVi_(name);
  if (nName && type === 'Link riêng') {
    for (var j = 0; j < rows.length; j++) {
      if (
        rows[j].type === 'Link riêng' &&
        String(rows[j].id).indexOf('~') === -1 &&
        normVi_(rows[j].name) === nName &&
        (!side || rows[j].side === side)
      ) {
        return rows[j];
      }
    }
  }
  return null;
}

function handleWriteAction_(payload) {
  var lock = LockService.getScriptLock();
  lock.waitLock(12000);
  LOCK_HELD_ = true;
  try {
    var rows = readAllRows_();
    var action = String(payload.action || '');
    if (action === 'delete_guests') return handleDeleteGuests_(payload, rows);
    if (action === 'set_note') {
      // Sửa ghi chú khách từ danh sách trên trang quản lý -> cột GhiChu
      var noteId = String(payload.id || '');
      var noteVal = String(payload.note || '').trim().slice(0, 500);
      var target0 = null;
      rows.forEach(function(r) { if (r.id === noteId) target0 = r; });
      if (!target0) return { ok: false, error: 'Không tìm thấy khách trên Google Sheet' };
      getTab_(target0.tab).getRange(target0.rowIndex, col_('GhiChu')).setValue(noteVal);
      return { ok: true, id: noteId, note: noteVal };
    }
    if (action === 'set_fields') {
      // Trang quản lý: trạng thái tham dự tự chọn (RSVPTuChon) và cách di chuyển (DiChuyen)
      var fId = String(payload.id || '');
      var fRow = null;
      rows.forEach(function(r) { if (r.id === fId) fRow = r; });
      if (!fRow) return { ok: false, error: 'Không tìm thấy khách trên Google Sheet' };
      var fSh = getTab_(fRow.tab);
      if (payload.rsvpManual !== undefined) {
        var m = String(payload.rsvpManual || '').trim();
        if (m !== 'Sẽ tham dự' && m !== 'Rất tiếc bận') m = '';
        fRow.rsvpManual = m;
        fSh.getRange(fRow.rowIndex, col_('RSVPTuChon')).setValue(m);
        fSh.getRange(fRow.rowIndex, col_('TrangThaiRSVP')).setValue(combineRsvp_(fRow.rsvpGuest, m));
      }
      if (payload.travel !== undefined) {
        var t = String(payload.travel || '').trim();
        if (t !== 'Tự di chuyển' && t !== 'Đi chung xe') t = '';
        fRow.travel = t;
        fSh.getRange(fRow.rowIndex, col_('DiChuyen')).setValue(t);
      }
      return { ok: true, id: fId, rsvpManual: fRow.rsvpManual, travel: fRow.travel, rsvpStatus: combineRsvp_(fRow.rsvpGuest, fRow.rsvpManual) };
    }
    if (action === 'set_invited') {
      // Tích "Đã mời" trên trang quản lý -> cập nhật cột TrangThaiMoi (không đổi CapNhatCuoi để giữ thứ tự danh sách)
      var invIds = {};
      (Array.isArray(payload.ids) ? payload.ids : [payload.id]).forEach(function(x) { if (x) invIds[String(x)] = true; });
      var invVal = normInvited_(payload.status !== undefined ? payload.status : payload.invited);
      var changed = 0;
      rows.forEach(function(r) {
        if (!invIds[r.id]) return;
        r.invited = invVal;
        getTab_(r.tab).getRange(r.rowIndex, col_('TrangThaiMoi')).setValue(invVal);
        changed++;
      });
      return { ok: changed > 0, updated: changed, invited: invVal, error: changed ? '' : 'Không tìm thấy khách trên Google Sheet' };
    }
    var ts = nowVn_();

    if (action === 'register_guest') {
      var name = String(payload.name || '').trim();
      if (!name) return { ok: false, error: 'Thiếu tên khách mời' };
      var side = normalizeSide_(payload.side, payload.sourceMode);
      var id = String(payload.id || ('K-' + Date.now()));
      var link = String(payload.link || '');
      var sourceMode = String(payload.sourceMode || (side === 'Nhà Trai' ? 'nha-trai' : (side === 'Nhà Gái' ? 'nha-gai' : 'both')));

      var note = String(payload.note || '').trim().slice(0, 500);
      var existing = findMatchingRow_(rows, id, name, side, 'Link riêng');
      if (existing && existing.type === 'Link riêng' && String(existing.name).normalize('NFC').toLowerCase().trim() !== name.normalize('NFC').toLowerCase().trim()) {
        // Cùng mã nhưng khác tên (VD "Bạn Dung" và "Bạn Dũng"): không ghi đè khách cũ
        return { ok: false, error: 'Mã khách ' + id + ' đang thuộc về "' + existing.name + '". Hãy tải lại trang quản lý rồi tạo lại.' };
      }
      if (existing) {
        if (note) existing.note = note;
        existing.link = link || existing.link;
        existing.sourceMode = sourceMode || existing.sourceMode;
        existing.updatedAt = ts;
        writeRow_(existing);
        return { ok: true, id: existing.id, created: false };
      }

      var newRow = {
        id: id,
        type: 'Link riêng',
        side: side,
        name: name,
        note: note,
        link: link,
        viewed: 'Chưa xem',
        openCount: 0,
        lastOpen: '',
        rsvpStatus: 'Chưa phản hồi',
        guestCount: '',
        wish: '',
        sourceMode: sourceMode,
        updatedAt: ts,
        createdAt: ts
      };
      writeRow_(newRow);
      return { ok: true, id: id, created: true };
    }

    if (action === 'track_open') {
      var isNamed = Boolean(payload.isNamed);
      var mode = String(payload.sourceMode || 'both');
      var sideOpen = normalizeSide_(payload.side, mode);
      var openName = String(payload.name || '').trim();
      var openId = String(payload.id || '').trim();
      var openLink = String(payload.link || '');
      // suspect = link bị sửa tên (mã kiểm tra không khớp) -> ghi riêng loại "Link lạ"
      var isSuspect = payload.suspect === true || payload.suspect === 'true';
      var guestType = isSuspect ? 'Link lạ' : (isNamed ? 'Link riêng' : 'Vãng lai');

      var match = findMatchingRow_(rows, openId, openName, sideOpen, guestType);
      if (match) {
        match.viewed = 'Đã xem';
        match.openCount = (Number(match.openCount) || 0) + 1;
        match.lastOpen = ts;
        match.updatedAt = ts;
        if (openLink && !match.link) match.link = openLink;
        if (mode) match.sourceMode = mode;
        if (isNamed && openName && match.name.indexOf('Khách vãng lai') === 0) {
          match.name = openName;
          match.type = 'Link riêng';
        }
        writeRow_(match);
        return { ok: true, id: match.id, openCount: match.openCount };
      }

      var createdId = openId || ((isNamed ? 'K-' : 'V-') + Date.now());
      var insertRow = {
        id: createdId,
        type: guestType,
        side: sideOpen,
        name: openName || 'Khách vãng lai (chưa nhập tên)',
        link: openLink,
        viewed: 'Đã xem',
        openCount: 1,
        lastOpen: ts,
        rsvpStatus: 'Chưa phản hồi',
        guestCount: '',
        wish: '',
        sourceMode: mode,
        updatedAt: ts,
        createdAt: ts
      };
      writeRow_(insertRow);
      return { ok: true, id: createdId, openCount: 1 };
    }

    if (action === 'submit_rsvp') {
      var rName = String(payload.name || '').trim();
      if (!rName) return { ok: false, error: 'Thiếu tên khách mời' };
      var rMode = String(payload.sourceMode || 'both');
      var rSide = normalizeSide_(payload.side, rMode);
      var rIsNamed = Boolean(payload.isNamed);
      var rId = String(payload.id || '').trim();
      var rStatus = String(payload.status || 'Sẽ tham dự');
      var rCount = String(payload.count || '1 người');
      var rWish = String(payload.wish || '').trim();
      var rLink = String(payload.link || '');

      var target = findMatchingRow_(rows, rId, rName, rSide, rIsNamed ? 'Link riêng' : 'Vãng lai');
      if (target) {
        if (target.type === 'Vãng lai' || !target.name || target.name.indexOf('Khách vãng lai') === 0) {
          target.name = rName;
        }
        if (rSide !== 'Bản chung' || target.side === 'Bản chung') {
          target.side = rSide;
        }
        target.viewed = 'Đã xem';
        target.openCount = Math.max(1, Number(target.openCount) || 0);
        if (!target.lastOpen) target.lastOpen = ts;
        target.rsvpGuest = rStatus;
        target.guestCount = rCount;
        target.wish = rWish;
        target.sourceMode = rMode || target.sourceMode;
        target.updatedAt = ts;
        writeRow_(target);
        return { ok: true, id: target.id, updated: true };
      }

      var newRsvpId = rId || ((rIsNamed ? 'K-' : 'V-') + Date.now());
      var rsvpRow = {
        id: newRsvpId,
        type: rIsNamed ? 'Link riêng' : 'Vãng lai',
        side: rSide,
        name: rName,
        link: rLink,
        viewed: 'Đã xem',
        openCount: 1,
        lastOpen: ts,
        rsvpStatus: rStatus,
        guestCount: rCount,
        wish: rWish,
        sourceMode: rMode,
        updatedAt: ts,
        createdAt: ts
      };
      writeRow_(rsvpRow);
      return { ok: true, id: newRsvpId, updated: false };
    }

    return { ok: false, error: 'Action không hợp lệ: ' + action };
  } finally {
    LOCK_HELD_ = false;
    lock.releaseLock();
  }
}

function handleListGuests_(params) {
  var rawRows = readAllRows_(); // Mới nhất lên đầu
  var roleScope = String(params.scope || 'all');

  var allRows = rawRows.filter(function(item) {
    if (roleScope === 'groom') return item.side === 'Nhà Trai' || item.side === 'Bản chung';
    if (roleScope === 'bride_only') return item.side === 'Nhà Gái';
    if (roleScope === 'bride') return item.side === 'Nhà Gái' || item.side === 'Bản chung';
    return true;
  });

  var stats = {
    total: allRows.length,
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

  for (var i = 0; i < allRows.length; i++) {
    var r = allRows[i];
    if (r.side === 'Nhà Trai') stats.groom++;
    else if (r.side === 'Nhà Gái') stats.bride++;
    else stats.both++;

    if (r.type === 'Link riêng') stats.named++;
    else stats.walkin++;

    if (r.viewed === 'Đã xem') stats.viewed++;
    else stats.unviewed++;

    if (r.rsvpStatus === 'Sẽ tham dự') {
      stats.attending++;
      stats.estPeople += parseHeadcount_(r.guestCount);
    } else if (r.rsvpStatus === 'Rất tiếc bận') {
      stats.declined++;
    } else {
      stats.pending++;
    }
  }

  var sideFilter = String(params.side || 'all');
  var typeFilter = String(params.type || 'all');
  var rsvpFilter = String(params.rsvp || 'all');
  var viewedFilter = String(params.viewed || 'all');
  var invitedFilter = String(params.invited || 'all');
  var q = normVi_(params.q || '');

  var filtered = allRows.filter(function(item) {
    if (sideFilter === 'groom' && item.side !== 'Nhà Trai') return false;
    if (sideFilter === 'bride' && item.side !== 'Nhà Gái') return false;
    if (sideFilter === 'both' && item.side !== 'Bản chung') return false;
    if (sideFilter === 'groom_both' && item.side !== 'Nhà Trai' && item.side !== 'Bản chung') return false;
    if (sideFilter === 'bride_both' && item.side !== 'Nhà Gái' && item.side !== 'Bản chung') return false;

    if (typeFilter === 'named' && item.type !== 'Link riêng') return false;
    if (typeFilter === 'walkin' && item.type !== 'Vãng lai') return false;
    if (typeFilter === 'suspect' && item.type !== 'Link lạ') return false;

    if (viewedFilter === 'yes' && item.viewed !== 'Đã xem') return false;
    if (viewedFilter === 'no' && item.viewed !== 'Chưa xem') return false;

    if (rsvpFilter === 'attending' && item.rsvpStatus !== 'Sẽ tham dự') return false;
    if (rsvpFilter === 'declined' && item.rsvpStatus !== 'Rất tiếc bận') return false;
    if (rsvpFilter === 'pending' && item.rsvpStatus !== 'Chưa phản hồi') return false;

    if (invitedFilter !== 'all' && invitedKey_(item.invited) !== invitedFilter) return false;

    if (q) {
      var hay = normVi_(item.name + ' ' + (item.note || '') + ' ' + item.wish + ' ' + item.side + ' ' + item.id);
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });

  var pageSize = Math.max(1, Math.min(5000, parseInt(params.pageSize, 10) || 10));
  var totalFiltered = filtered.length;
  var totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  var page = Math.max(1, Math.min(totalPages, parseInt(params.page, 10) || 1));
  var start = (page - 1) * pageSize;
  var items = filtered.slice(start, start + pageSize);

  return {
    ok: true,
    scopeApplied: true,
    stats: stats,
    page: page,
    pageSize: pageSize,
    totalFiltered: totalFiltered,
    totalPages: totalPages,
    items: items
  };
}

// side: groom -> chỉ tab Nhà Trai, bride -> chỉ tab Nhà Gái, còn lại -> tất cả
function handleListWishes_(params) {
  var side = String((params && params.side) || 'all');
  var tabs = side === 'groom' ? [TAB_GROOM] : (side === 'bride' ? [TAB_BRIDE] : null);
  var rows = readAllRows_(tabs);
  var wishes = [];
  for (var i = 0; i < rows.length && wishes.length < 20; i++) {
    var r = rows[i];
    if (r.wish && r.name && r.name.indexOf('Khách vãng lai') !== 0) {
      wishes.push({
        name: r.name,
        side: r.side,
        tag: r.rsvpStatus + (r.guestCount ? ' · ' + r.guestCount : ''),
        wish: r.wish
      });
    }
  }
  return { ok: true, wishes: wishes };
}

// Lấy quyền của người đang đăng nhập trang quản lý từ Supabase (admin | groom | bride)
// Trạng thái mời: Đã mời / Chưa mời / Gọi không nghe máy / Khác: <chi tiết>
function normInvited_(v) {
  if (v === true || v === 'true') return 'Đã mời';
  if (v === false || v === 'false' || v === undefined || v === null) return 'Chưa mời';
  var s = String(v).trim();
  var n = normVi_(s);
  if (n === 'da moi') return 'Đã mời';
  if (n === 'chua moi' || !n) return 'Chưa mời';
  if (n === 'goi khong nghe may') return 'Gọi không nghe máy';
  if (n.indexOf('khac') === 0) {
    var detail = s.replace(/^khác\s*:?\s*/i, '').trim().slice(0, 200);
    return detail ? 'Khác: ' + detail : 'Khác';
  }
  return ('Khác: ' + s).slice(0, 210);
}

function invitedKey_(v) {
  var n = normVi_(v);
  if (n === 'da moi') return 'yes';
  if (n === 'goi khong nghe may') return 'missed';
  if (n.indexOf('khac') === 0) return 'other';
  return 'no';
}

// Khách link riêng đã mời thì không cho xoá (khách vãng lai xoá bình thường)
function isDeletable_(r) {
  return !(r.type === 'Link riêng' && invitedKey_(r.invited) === 'yes');
}

function getCallerRole_(accessToken) {
  var tok = String(accessToken || '').trim();
  if (!tok) return '';
  // Nhớ quyền theo phiên đăng nhập 10 phút để xoá nhanh hơn (không phải gọi Supabase mỗi lần)
  var cache = null, ckey = '';
  try {
    cache = CacheService.getScriptCache();
    ckey = 'role_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, tok)).slice(0, 40);
    var hit = cache.get(ckey);
    if (hit) return hit;
  } catch (e) { cache = null; }
  var role = fetchCallerRole_(tok);
  if (cache && role) { try { cache.put(ckey, role, 600); } catch (e2) {} }
  return role;
}

function fetchCallerRole_(tok) {
  var headers = { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + tok };
  var u = UrlFetchApp.fetch(SUPABASE_URL + '/auth/v1/user', { headers: headers, muteHttpExceptions: true });
  if (u.getResponseCode() !== 200) return '';
  var uid = JSON.parse(u.getContentText()).id;
  if (!uid) return '';
  var p = UrlFetchApp.fetch(SUPABASE_URL + '/rest/v1/user_profiles?id=eq.' + encodeURIComponent(uid) + '&select=role,is_active', { headers: headers, muteHttpExceptions: true });
  if (p.getResponseCode() !== 200) return '';
  var arr = JSON.parse(p.getContentText());
  if (!arr.length || arr[0].is_active === false) return '';
  return String(arr[0].role || '');
}

// Xoá khách mời: theo danh sách ID, hoặc xoá tất cả trong 1 nhóm (side)
// Admin: xoá mọi nhóm · Cô dâu: chỉ xoá khách Nhà Gái · Chú rể: không có quyền xoá
function handleDeleteGuests_(payload, rows) {
  var role = getCallerRole_(payload.accessToken);
  if (role !== 'admin' && role !== 'bride') {
    return { ok: false, error: role ? 'Tài khoản của bạn không có quyền xoá khách mời.' : 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Hãy đăng nhập lại trang quản lý.' };
  }
  var allowed = function(r) { return (role === 'admin' || r.side === 'Nhà Gái') && isDeletable_(r); };
  var targets = [];
  if (payload.all === true || payload.all === 'true') {
    var side = String(payload.side || 'all');
    targets = rows.filter(function(r) {
      if (side === 'groom' && r.side !== 'Nhà Trai') return false;
      if (side === 'bride' && r.side !== 'Nhà Gái') return false;
      if (side === 'both' && r.side !== 'Bản chung') return false;
      if (side === 'groom_both' && r.side !== 'Nhà Trai' && r.side !== 'Bản chung') return false;
      return allowed(r);
    });
  } else {
    var ids = payload.ids;
    if (typeof ids === 'string') ids = ids.split(',');
    var want = {};
    (ids || []).forEach(function(id) { if (id) want[String(id)] = true; });
    targets = rows.filter(function(r) { return want[r.id] && allowed(r); });
  }
  // xoá từ dưới lên để chỉ số dòng không bị lệch
  var byTab = {};
  targets.forEach(function(r) { (byTab[r.tab] = byTab[r.tab] || []).push(r.rowIndex); });
  for (var t in byTab) {
    var sh = getTab_(t);
    var idx = byTab[t].sort(function(a, b) { return b - a; });
    if (idx.length <= 3) {
      for (var i = 0; i < idx.length; i++) sh.deleteRow(idx[i]);
      continue;
    }
    // Xoá nhiều dòng: ghi lại cả bảng 1 lần thay vì xoá từng dòng (nhanh hơn nhiều)
    var last = sh.getLastRow();
    var rng = sh.getRange(2, 1, last - 1, HEADERS.length);
    var drop = {};
    idx.forEach(function(n) { drop[n] = true; });
    var keep = rng.getValues().filter(function(row, k) { return !drop[k + 2]; });
    rng.clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, HEADERS.length).setValues(keep);
  }
  return { ok: true, deleted: targets.length };
}

function doGet(e) {
  try {
    var params = (e && e.parameter) ? e.parameter : {};
    var action = String(params.action || 'ping');

    if (action === 'ping') {
      var sh = getGuestSheet_();
      return jsonOut_({
        ok: true,
        version: 12,
        sheetTitle: sh.getParent().getName(),
        rowCount: readAllRows_().length
      });
    }
    if (action === 'list_guests') {
      return jsonOut_(handleListGuests_(params));
    }
    if (action === 'list_wishes') {
      return jsonOut_(handleListWishes_(params));
    }
    if (action === 'track_open' || action === 'register_guest' || action === 'submit_rsvp') {
      return jsonOut_(handleWriteAction_(params));
    }
    return jsonOut_({ ok: false, error: 'Action không được hỗ trợ: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  try {
    var raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(raw);
    return jsonOut_(handleWriteAction_(payload));
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}
