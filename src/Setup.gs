/**
 * 처음 설정: 시트·폼·트리거를 만든다. 여러 번 실행해도 안전하다(있는 것은 그대로 두고 트리거만 다시 만든다).
 * First-time setup: sheets, form and triggers. Safe to re-run.
 */

function setup() {
  runJob_('처음 설정 Setup', RUN_BY.menu, function () {
    ss_().setSpreadsheetTimeZone(Session.getScriptTimeZone()); // 시트 시각을 스크립트 시간대(Asia/Seoul)에 맞춤
    ensureSheets_();
    var form = ensureForm_();
    tidySheets_();
    var s = readSettings_();
    var triggers = installTriggers_(form, s.reminderHour);
    return {
      count: triggers,
      message: '폼 연결됨, 매일 ' + s.reminderHour + '시 알림 트리거 설치'
    };
  });
}

function ensureSheets_() {
  var ss = ss_();

  var settings = ss.getSheetByName(SHEET.settings) || ss.insertSheet(SHEET.settings);
  if (settings.getLastRow() === 0) {
    var rows = [['항목 Item', '값 Value', '설명 Help']].concat(SETTINGS.map(function (it) {
      return [it.label, it.value, it.help];
    }));
    settings.getRange(1, 1, rows.length, 3).setValues(rows).setVerticalAlignment('top').setWrap(true);
    styleHeader_(settings, 3);
    settings.setColumnWidth(1, 220).setColumnWidth(2, 360).setColumnWidth(3, 360);
  }

  var ledger = ss.getSheetByName(SHEET.ledger) || ss.insertSheet(SHEET.ledger, 0);
  if (ledger.getLastRow() === 0) {
    ledger.getRange(1, 1, 1, LEDGER_COLUMNS.length).setValues([LEDGER_COLUMNS.map(function (c) { return c.title; })]);
    styleHeader_(ledger, LEDGER_COLUMNS.length);
    ledger.getRange(2, ledgerCol_('submittedAt'), ledger.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    ledger.getRange(2, ledgerCol_('date'), ledger.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd');
    ledger.getRange(2, ledgerCol_('repliedAt'), ledger.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    ledger.getRange(2, ledgerCol_('remindedOn'), ledger.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd');
    var statusRule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build();
    ledger.getRange(2, ledgerCol_('status'), ledger.getMaxRows() - 1, 1).setDataValidation(statusRule);
  }

  var log = ss.getSheetByName(SHEET.log) || ss.insertSheet(SHEET.log);
  if (log.getLastRow() === 0) {
    log.getRange(1, 1, 1, LOG_COLUMNS.length).setValues([LOG_COLUMNS]);
    styleHeader_(log, LOG_COLUMNS.length);
    log.getRange(2, 1, log.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    var failed = SpreadsheetApp.newConditionalFormatRule()
      .whenFormulaSatisfied('=LEFT($D2,2)="실패"')
      .setBackground('#fde2e1').setFontColor('#a50e0e')
      .setRanges([log.getRange(2, 1, log.getMaxRows() - 1, LOG_COLUMNS.length)])
      .build();
    log.setConditionalFormatRules([failed]);
  }
}

/** 탭 순서를 대장 → 실행 로그 → 설정 → 폼 응답 원본으로, 새 파일의 빈 기본 시트("시트1")는 지운다. */
function tidySheets_() {
  var ss = ss_();
  [SHEET.ledger, SHEET.log, SHEET.settings, SHEET.raw].forEach(function (name, i) {
    var sh = ss.getSheetByName(name);
    if (sh) { ss.setActiveSheet(sh); ss.moveActiveSheet(i + 1); }
  });
  var known = [SHEET.ledger, SHEET.log, SHEET.settings, SHEET.raw];
  ss.getSheets().forEach(function (sh) {
    if (known.indexOf(sh.getName()) === -1 && sh.getLastRow() === 0 && !sh.getFormUrl() && ss.getSheets().length > 1) {
      ss.deleteSheet(sh);
    }
  });
  var ledger = ss.getSheetByName(SHEET.ledger);
  ensureResendButton_(ledger);
  [90, 130, 110, 190, 120, 110, 160, 200, 120, 130, 110, 160].forEach(function (w, i) { ledger.setColumnWidth(i + 1, w); });
  var log = ss.getSheetByName(SHEET.log);
  [150, 210, 110, 90, 80, 90, 110, 420].forEach(function (w, i) { log.setColumnWidth(i + 1, w); });
  ss.setActiveSheet(ledger);
}

/** 대장 오른쪽에 "회신 다시 보내기" 버튼을 하나 둔다(이미 있으면 그대로). */
function ensureResendButton_(ledger) {
  var exists = ledger.getImages().some(function (img) { return img.getScript() === 'resendSelected'; });
  if (exists) return;
  var blob = Utilities.newBlob(Utilities.base64Decode(RESEND_BUTTON_PNG), 'image/png', 'resend-button.png');
  ledger.insertImage(blob, LEDGER_COLUMNS.length + 1, 2, 12, 4)
    .setWidth(240).setHeight(44)
    .assignScript('resendSelected')
    .setAltTextTitle('회신 다시 보내기 Resend reply');
}

function styleHeader_(sh, width) {
  sh.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#13294b').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

/**
 * 연결된 폼이 있으면 그것을, 없으면 새로 만들어 이 시트에 연결한다.
 * 원본과 같은 계정에서 사본을 만들면 폼도 함께 복사되지만, 다른 계정에서는 복사되지 않아 여기서 만든다.
 */
function ensureForm_() {
  var ss = ss_();
  var url = ss.getFormUrl();
  if (url) {
    var linkedForm = FormApp.openByUrl(url);
    if (ss.getSheetByName(SHEET.raw)) nameRawSheet_(linkedForm); // 끊긴 탭이 남았을 때만. 사용자가 바꾼 탭 이름은 그대로 둔다
    return linkedForm;
  }

  var s = readSettings_();
  var form = FormApp.create(s.businessName + ' 예약·신청 Booking request');
  form.setDescription('신청을 남겨 주시면 접수 확인 메일을 바로 보내 드립니다. (예시 양식 Example form)');
  form.addTextItem().setTitle(FIELD.name).setRequired(true);
  form.addTextItem().setTitle(FIELD.email).setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  form.addTextItem().setTitle(FIELD.phone);
  form.addDateItem().setTitle(FIELD.date).setRequired(true);
  form.addMultipleChoiceItem().setTitle(FIELD.type).setChoiceValues(REQUEST_TYPES).setRequired(true);
  form.addParagraphTextItem().setTitle(FIELD.notes);
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  SpreadsheetApp.flush();
  nameRawSheet_(form);
  return form;
}

/**
 * 이 폼의 응답이 쌓이는 탭의 이름을 SHEET.raw로 맞춘다. 다른 폼이 연결된 탭은 건드리지 않는다.
 * 다른 계정에서 만든 사본에는 폼 연결이 끊긴 같은 이름의 탭이 남아 있다. 제목 줄뿐이면 지우고, 응답이 있으면 이름을 바꿔 남긴다.
 */
function nameRawSheet_(form) {
  var ss = ss_();
  var linked = ss.getSheets().filter(function (sh) {
    if (!sh.getFormUrl()) return false;
    try { return FormApp.openByUrl(sh.getFormUrl()).getId() === form.getId(); } catch (err) { return false; }
  })[0];
  var old = ss.getSheetByName(SHEET.raw);
  if (!linked || (old && old.getFormUrl())) return;
  if (old && old.getLastRow() <= 1) {
    ss.deleteSheet(old);
  } else if (old) {
    var n = 1;
    while (ss.getSheetByName(SHEET.raw + ' (이전 ' + n + ')')) n++;
    old.setName(SHEET.raw + ' (이전 ' + n + ')');
  }
  linked.setName(SHEET.raw);
}

/** 이 프로젝트의 트리거를 모두 지우고 2개를 다시 만든다. */
function installTriggers_(form, hour) {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onRequestSubmitted').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('dailyReminder').timeBased().everyDays(1).atHour(hour).create();
  return ScriptApp.getProjectTriggers().length;
}

/** 메뉴: 실패 알림이 실제로 오는지 시험. 일부러 오류를 낸다. */
function testFailureAlert() {
  runJob_('실패 알림 시험 Failure alert test', RUN_BY.menu, function () {
    throw new Error('일부러 낸 시험 오류입니다. This is a deliberate test error.');
  });
}

/** 예시 행. 주소는 모두 example.com이라 메일이 나가지 않는다. */
var SAMPLE_ROWS = [
  { id: 'R-0001', submittedAt: '2026-12-15 10:12', name: '박민준', email: 'minjun@example.com', phone: '010-1234-5678',
    date: '2026-12-22', type: REQUEST_TYPES[0], notes: '주차 가능한가요?', status: STATUSES[1], repliedAt: '2026-12-15 10:12', memo: '전화로 확정 안내' },
  { id: 'R-0002', submittedAt: '2026-12-16 15:40', name: '최유나', email: 'yuna@example.com', phone: '010-2345-6789',
    date: '2026-12-28', type: REQUEST_TYPES[2], notes: '평일 저녁 희망', status: STATUSES[0], repliedAt: '2026-12-16 15:40', memo: '' }
];

/** 메뉴: 대장·로그·폼 응답을 지우고 예시 행 2개로 되돌린다. 템플릿을 처음 상태로 돌릴 때. */
function resetToSample() {
  var ui = SpreadsheetApp.getUi();
  var answer = ui.alert('예시 데이터로 초기화 Reset to sample data',
    '대장, 실행 로그, 폼 응답을 모두 지우고 예시 행 2개만 남깁니다. 되돌릴 수 없습니다. 계속할까요?', ui.ButtonSet.YES_NO);
  if (answer !== ui.Button.YES) return;

  var ss = ss_();
  [SHEET.ledger, SHEET.log, SHEET.raw].forEach(function (name) {
    var sh = ss.getSheetByName(name);
    if (sh && sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, sh.getMaxColumns()).clearContent();
  });
  if (ss.getFormUrl()) FormApp.openByUrl(ss.getFormUrl()).deleteAllResponses();

  var ledger = sheet_(SHEET.ledger);
  var rows = SAMPLE_ROWS.map(function (r) {
    return LEDGER_COLUMNS.map(function (col) {
      var v = r[col.key] || '';
      if (col.key === 'date') return parseYmd(v);
      if (col.key === 'submittedAt' || col.key === 'repliedAt') return v ? new Date(v.replace(' ', 'T') + ':00') : '';
      return v;
    });
  });
  ledger.getRange(2, 1, rows.length, LEDGER_COLUMNS.length).setValues(rows);
  ledger.getRange(2, ledgerCol_('submittedAt'), rows.length, 1).setNumberFormat('yyyy-mm-dd hh:mm');
  ledger.getRange(2, ledgerCol_('date'), rows.length, 1).setNumberFormat('yyyy-mm-dd');
  ledger.getRange(2, ledgerCol_('repliedAt'), rows.length, 1).setNumberFormat('yyyy-mm-dd hh:mm');
  ss.setActiveSheet(ledger);
  toast_('예시 데이터로 초기화했습니다.');
}
