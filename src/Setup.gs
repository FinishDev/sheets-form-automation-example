/**
 * 처음 설정: 시트·폼·트리거를 만든다. 여러 번 실행해도 안전하다(있는 것은 그대로 두고 트리거만 다시 만든다).
 * First-time setup: sheets, form and triggers. Safe to re-run.
 */

function setup() {
  runJob_('처음 설정 Setup', RUN_BY.menu, function () {
    ensureSheets_();
    var form = ensureForm_();
    var s = readSettings_();
    var triggers = installTriggers_(form, s.reminderHour);
    toast_('설정 완료: 트리거 ' + triggers + '개');
    return {
      count: triggers,
      message: '폼 ' + form.getPublishedUrl() + ' / 매일 ' + s.reminderHour + '시 알림, 담당자 ' + s.managerEmail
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

function styleHeader_(sh, width) {
  sh.getRange(1, 1, 1, width).setFontWeight('bold').setBackground('#13294b').setFontColor('#ffffff');
  sh.setFrozenRows(1);
}

/** 연결된 폼이 있으면 그것을, 없으면 새로 만들어 이 시트에 연결한다. "사본 만들기"를 하면 폼도 함께 복사된다. */
function ensureForm_() {
  var ss = ss_();
  var url = ss.getFormUrl();
  if (url) return FormApp.openByUrl(url);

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
  ss.getSheets().forEach(function (sh) {
    if (sh.getFormUrl() && sh.getName() !== SHEET.raw) sh.setName(SHEET.raw);
  });
  return form;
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
