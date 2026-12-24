/**
 * 폼 제출 → 대장 기록 → 신청자 자동 회신.
 * Form submit → ledger row → automatic reply to the applicant.
 */

/** 폼 제출 트리거가 부른다. Installed by setup(). */
function onRequestSubmitted(e) {
  runJob_('접수 기록·자동 회신 Intake + reply', RUN_BY.form, function () {
    if (!e || !e.response) throw new Error('폼 응답 정보가 없습니다. 이 함수는 폼 제출 트리거로만 실행됩니다.');
    var answers = {};
    e.response.getItemResponses().forEach(function (ir) {
      answers[ir.getItem().getTitle()] = ir.getResponse();
    });

    var lock = LockService.getScriptLock();
    lock.waitLock(30000); // 동시에 두 건이 들어와도 접수번호가 겹치지 않게
    var req;
    try {
      req = appendRequest_(answers, e.response.getTimestamp());
      SpreadsheetApp.flush(); // 잠금을 풀기 전에 시트에 반영해야 다음 접수가 이 번호를 본다
    } finally {
      lock.releaseLock();
    }

    var sent = sendReply_(req);
    return { count: 1, message: req.id + ' 접수, ' + sent };
  });
}

/** 대장 맨 아래에 한 행을 추가하고 그 행 객체를 돌려준다. */
function appendRequest_(answers, submittedAt) {
  var existing = readLedger_().map(function (r) { return r.id; });
  var req = {
    id: nextRequestId(existing),
    submittedAt: submittedAt || new Date(),
    name: answers[FIELD.name] || '',
    email: String(answers[FIELD.email] || '').trim(),
    phone: answers[FIELD.phone] || '',
    date: parseYmd(answers[FIELD.date]) || answers[FIELD.date] || '',
    type: answers[FIELD.type] || '',
    notes: answers[FIELD.notes] || '',
    status: STATUSES[0],
    repliedAt: '',
    remindedOn: '',
    memo: ''
  };
  var sh = sheet_(SHEET.ledger);
  // 신청자가 쓴 글은 글자로 저장한다. 그대로 넣으면 전화번호 앞 0이 빠지고 =로 시작하는 글이 수식으로 실행된다
  sh.appendRow(LEDGER_COLUMNS.map(function (col) { return FIELD[col.key] ? asText(req[col.key]) : req[col.key]; }));
  req.row = sh.getLastRow();
  // appendRow는 날짜 칸 서식을 지역 기본값으로 덮어써서 다시 맞춘다
  sh.getRange(req.row, ledgerCol_('submittedAt')).setNumberFormat('yyyy-mm-dd hh:mm');
  sh.getRange(req.row, ledgerCol_('date')).setNumberFormat('yyyy-mm-dd');
  return req;
}

/** 신청자에게 회신 메일. 결과를 한 줄로 돌려준다(발송/생략). 실패하면 예외. */
function sendReply_(req) {
  if (!isValidEmail(req.email)) throw new Error(req.id + ': 이메일 주소가 올바르지 않습니다 (' + req.email + ')');
  if (isExampleAddress(req.email)) return '예시 주소라 회신 생략';

  var s = readSettings_();
  var vars = {
    '상호': s.businessName,
    '이름': req.name,
    '희망날짜': formatYmd(req.date) || String(req.date),
    '신청항목': req.type,
    '접수번호': req.id
  };
  MailApp.sendEmail({
    to: req.email,
    subject: fillTemplate(s.replySubject, vars),
    body: fillTemplate(s.replyBody, vars),
    name: s.businessName,
    replyTo: s.managerEmail
  });
  var now = new Date();
  setLedgerCell_(req.row, 'repliedAt', now);
  return '회신 발송';
}

/** 시트 버튼·메뉴: 선택한 행에 회신을 다시 보낸다. */
function resendSelected() {
  runJob_('선택 건 회신 재발송 Resend reply', RUN_BY.button, function () {
    var sh = ss_().getActiveSheet();
    if (sh.getName() !== SHEET.ledger) throw new Error('"' + SHEET.ledger + '" 시트에서 다시 보낼 행을 선택한 뒤 누르세요.');
    var ranges = sh.getActiveRangeList() ? sh.getActiveRangeList().getRanges() : [sh.getActiveRange()];
    var rows = {};
    ranges.forEach(function (r) {
      for (var i = r.getRow(); i <= r.getLastRow(); i++) if (i >= 2) rows[i] = true;
    });
    var byRow = {};
    readLedger_().forEach(function (req) { byRow[req.row] = req; });

    var done = [];
    Object.keys(rows).forEach(function (rowNumber) {
      var req = byRow[rowNumber];
      if (!req) return;
      done.push(req.id + ' ' + sendReply_(req));
    });
    if (done.length === 0) throw new Error('선택한 행에 접수 건이 없습니다.');
    return { count: done.length, message: done.join(', ') };
  });
}
