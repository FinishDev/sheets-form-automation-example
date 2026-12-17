/**
 * 시트 읽기·쓰기 도우미. Sheet helpers.
 */

function ss_() {
  return SpreadsheetApp.getActiveSpreadsheet();
}

function sheet_(name) {
  var sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('시트가 없습니다: "' + name + '". 메뉴 > 자동화 > 처음 설정을 실행하세요.');
  return sh;
}

/** 설정 시트 → { businessName: ..., managerEmail: ..., ... } */
function readSettings_() {
  var values = sheet_(SHEET.settings).getDataRange().getValues();
  var byLabel = {};
  values.slice(1).forEach(function (row) { byLabel[String(row[0]).trim()] = row[1]; });
  var s = {};
  SETTINGS.forEach(function (item) {
    var v = byLabel.hasOwnProperty(item.label) ? byLabel[item.label] : item.value;
    s[item.key] = (v === '' || v === null) ? item.value : v;
  });
  s.daysAhead = Math.max(0, Math.floor(Number(s.daysAhead) || 0));
  s.reminderHour = Math.min(23, Math.max(0, Math.floor(Number(s.reminderHour) || 0)));
  s.remindApplicant = String(s.remindApplicant).trim().toUpperCase() === 'Y';
  if (!isValidEmail(s.managerEmail)) s.managerEmail = Session.getEffectiveUser().getEmail();
  return s;
}

/** 대장 열 key → 열 번호(1부터). */
function ledgerCol_(key) {
  for (var i = 0; i < LEDGER_COLUMNS.length; i++) {
    if (LEDGER_COLUMNS[i].key === key) return i + 1;
  }
  throw new Error('대장 열 이름 오류: ' + key);
}

/** 대장 한 행(배열) → 객체. */
function rowToRequest_(row, rowNumber) {
  var req = { row: rowNumber };
  LEDGER_COLUMNS.forEach(function (col, i) { req[col.key] = row[i]; });
  return req;
}

/** 대장 전체 → 객체 배열 (빈 행 제외). */
function readLedger_() {
  var sh = sheet_(SHEET.ledger);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var values = sh.getRange(2, 1, last - 1, LEDGER_COLUMNS.length).getValues();
  var list = [];
  values.forEach(function (row, i) {
    if (String(row[0]).trim() !== '') list.push(rowToRequest_(row, i + 2));
  });
  return list;
}

function setLedgerCell_(rowNumber, key, value) {
  sheet_(SHEET.ledger).getRange(rowNumber, ledgerCol_(key)).setValue(value);
}

function spreadsheetUrl_() {
  return ss_().getUrl();
}
