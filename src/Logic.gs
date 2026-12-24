/**
 * 순수 함수 모음 (Google 서비스를 부르지 않는다).
 * Pure helpers with no Google services, so they can be unit-tested in Node (tests/logic.test.mjs).
 */

/** 진행 중으로 보는 상태. Statuses that still need attention. */
var OPEN_STATUSES = ['접수 New', '확정 Confirmed'];

/** 'YYYY-MM-DD' 또는 Date → 그날 0시 Date. Returns null when it cannot be read. */
function parseYmd(value) {
  if (value instanceof Date) {
    if (isNaN(value.getTime())) return null;
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(value || '').trim());
  if (!m) return null;
  var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  if (d.getMonth() !== Number(m[2]) - 1) return null; // 2026-02-30 같은 날짜
  return d;
}

/** Date → 'YYYY-MM-DD'. */
function formatYmd(date) {
  var d = parseYmd(date);
  if (!d) return '';
  var mm = ('0' + (d.getMonth() + 1)).slice(-2);
  var dd = ('0' + d.getDate()).slice(-2);
  return d.getFullYear() + '-' + mm + '-' + dd;
}

/** from 날짜에서 to 날짜까지 달력 기준 일수 (서머타임과 무관). */
function daysBetween(from, to) {
  var a = parseYmd(from);
  var b = parseYmd(to);
  if (!a || !b) return null;
  var utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  var utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

/**
 * 기한 알림 대상인가.
 * Due = still open, preferred date is today..today+daysAhead, and not reminded today yet.
 * @param {{status:string, date:(string|Date), remindedOn:(string|Date)}} req
 */
function isDue(req, today, daysAhead) {
  if (OPEN_STATUSES.indexOf(String(req.status || '').trim()) === -1) return false;
  var left = daysBetween(today, req.date);
  if (left === null || left < 0 || left > daysAhead) return false;
  return formatYmd(req.remindedOn) !== formatYmd(today);
}

/** '{이름}님' 같은 자리표시자를 채운다. 모르는 자리표시자는 그대로 둔다. */
function fillTemplate(template, vars) {
  return String(template || '').replace(/\{([^{}]+)\}/g, function (whole, key) {
    return Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : whole;
  });
}

/** 접수번호: R-0001 형식. */
function makeRequestId(seq) {
  var n = Math.max(1, Math.floor(Number(seq) || 0));
  return 'R-' + ('000' + n).slice(-Math.max(4, String(n).length));
}

/** 대장에 이미 있는 접수번호들 → 다음 번호. */
function nextRequestId(existingIds) {
  var max = 0;
  (existingIds || []).forEach(function (id) {
    var m = /^R-(\d+)$/.exec(String(id || '').trim());
    if (m) max = Math.max(max, Number(m[1]));
  });
  return makeRequestId(max + 1);
}

/** 시트가 숫자나 수식으로 바꾸지 않게 앞에 '를 붙인다(셀에는 보이지 않는다). 날짜와 빈 값은 그대로.
 * 보통의 이메일 주소에도 붙이지 않는다. 시트가 바꾸지 않는 값이고, 서식에 따라 '가 남으면 메일이 반송된다. */
function asText(value) {
  if (typeof value !== 'string' || value === '') return value;
  return isValidEmail(value) && !/^[=+\-@']/.test(value) ? value : "'" + value;
}

/** 이메일 형식 검사 (폼에서도 검사하지만 손으로 넣은 행 대비). */
function isValidEmail(address) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(address || '').trim());
}

/** 예시 주소(example.com 등)는 메일을 보내지 않는다. 사본의 샘플 행이 반송되지 않게. */
function isExampleAddress(address) {
  return /@(example\.(com|org|net)|[a-z0-9-]+\.example)$/i.test(String(address || '').trim());
}

/** 실행 로그용: 오류 → 한 줄 메시지. */
function errorMessage(err) {
  if (!err) return '';
  var msg = err.message || String(err);
  return msg.length > 500 ? msg.slice(0, 497) + '...' : msg;
}

/** 실행 로그가 maxRows를 넘으면 지울 오래된 행 수. */
function rowsToTrim(dataRows, maxRows) {
  return dataRows > maxRows ? dataRows - maxRows : 0;
}

// Node 테스트에서 불러갈 수 있게 (Apps Script에서는 module이 없어 무시됨)
if (typeof module !== 'undefined') {
  module.exports = {
    OPEN_STATUSES: OPEN_STATUSES, parseYmd: parseYmd, formatYmd: formatYmd, daysBetween: daysBetween,
    isDue: isDue, fillTemplate: fillTemplate, makeRequestId: makeRequestId, nextRequestId: nextRequestId,
    asText: asText, isValidEmail: isValidEmail, isExampleAddress: isExampleAddress, errorMessage: errorMessage, rowsToTrim: rowsToTrim
  };
}
