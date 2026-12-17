/**
 * 모든 작업을 runJob_으로 감싸 실행 로그를 남기고, 실패하면 담당자에게 메일을 보낸다.
 * Every job runs through runJob_: one row in the run log, and an e-mail to the manager on failure.
 */

var RUN_BY = {
  button: '버튼 Button',
  menu: '메뉴 Menu',
  schedule: '예약 Scheduled',
  form: '폼 제출 Form submit'
};

/**
 * @param {string} job 작업 이름
 * @param {string} runBy RUN_BY 값
 * @param {function(): {count:number, message:string}} work
 * @return {boolean} 성공 여부
 */
function runJob_(job, runBy, work) {
  var started = new Date();
  var result = '성공 OK';
  var count = 0;
  var message = '';
  var failure = null;
  try {
    var out = work() || {};
    count = out.count || 0;
    message = out.message || '';
  } catch (err) {
    failure = err;
    result = '실패 FAILED';
    message = errorMessage(err);
  }

  var quota = '';
  try { quota = MailApp.getRemainingDailyQuota(); } catch (ignored) { /* 한도 조회 실패는 기록만 비워 둔다 */ }

  if (failure) {
    var mailed = notifyFailure_(job, runBy, started, failure);
    if (!mailed) message += ' / 실패 알림 메일도 보내지 못함';
  }
  appendLog_([started, job, runBy, result, count, (new Date() - started) / 1000, quota, message]);

  if (runBy === RUN_BY.button || runBy === RUN_BY.menu) {
    if (failure) showAlert_('실패: ' + job, message + '\n\n실행 로그 시트와 담당자 메일을 확인하세요.');
    else toast_(job + ': ' + (message || '완료'));
  }
  return !failure;
}

function appendLog_(row) {
  try {
    var sh = sheet_(SHEET.log);
    sh.appendRow(row);
    sh.getRange(sh.getLastRow(), 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    var trim = rowsToTrim(sh.getLastRow() - 1, LOG_MAX_ROWS);
    if (trim > 0) sh.deleteRows(2, trim);
  } catch (err) {
    // 로그 시트까지 못 쓰면 Apps Script 실행 기록(Executions)에라도 남긴다
    console.error('실행 로그 기록 실패: ' + errorMessage(err) + ' / ' + JSON.stringify(row));
  }
}

/** 실패 알림 메일. 보냈으면 true. */
function notifyFailure_(job, runBy, started, err) {
  try {
    var s = readSettings_();
    var tz = Session.getScriptTimeZone();
    var body = [
      '자동화 작업이 실패했습니다. An automation job failed.',
      '',
      '- 작업 Job: ' + job,
      '- 실행 방식 Run by: ' + runBy,
      '- 시각 Time: ' + Utilities.formatDate(started, tz, 'yyyy-MM-dd HH:mm:ss'),
      '- 오류 Error: ' + errorMessage(err),
      '',
      '할 일 What to do:',
      '1. 시트의 "' + SHEET.log + '"에서 같은 시각의 행을 확인하세요.',
      '2. 흔한 원인과 대처는 설명서 4장(실패 알림을 받았을 때)에 있습니다.',
      '3. 원인을 고친 뒤 메뉴 > 자동화에서 같은 작업을 다시 실행하면 됩니다.',
      '',
      spreadsheetUrl_(),
      '',
      '--- 상세 Stack ---',
      String(err && err.stack || '')
    ].join('\n');
    MailApp.sendEmail(s.managerEmail, '[자동화 실패] ' + job + ' - ' + s.businessName, body);
    return true;
  } catch (mailErr) {
    console.error('실패 알림 메일 발송 실패: ' + errorMessage(mailErr));
    return false;
  }
}

function showAlert_(title, message) {
  try {
    SpreadsheetApp.getUi().alert(title, message, SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (ignored) {
    // 트리거 실행 중에는 화면이 없다
  }
}

function toast_(message) {
  try { ss_().toast(message, '자동화', 5); } catch (ignored) { /* 화면 없음 */ }
}
