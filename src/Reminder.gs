/**
 * 매일 아침: 희망 날짜가 가까운 진행 중 건을 담당자에게 한 통으로 알린다.
 * Every morning: one summary e-mail to the manager listing open requests whose date is near.
 */

/** 예약 트리거가 부른다. */
function dailyReminder() {
  runJob_('기한 임박 알림 Due-date reminder', RUN_BY.schedule, remindDue_);
}

/** 메뉴에서 지금 바로 실행. */
function dailyReminderNow() {
  runJob_('기한 임박 알림 Due-date reminder', RUN_BY.menu, remindDue_);
}

function remindDue_() {
  var s = readSettings_();
  var today = new Date();
  var due = readLedger_().filter(function (req) { return isDue(req, today, s.daysAhead); });
  if (due.length === 0) return { count: 0, message: '알릴 건 없음' };

  due.sort(function (a, b) { return parseYmd(a.date) - parseYmd(b.date); });
  var lines = due.map(function (req) {
    var left = daysBetween(today, req.date);
    var when = left === 0 ? '오늘' : left + '일 후';
    return '- ' + req.id + ' | ' + formatYmd(req.date) + ' (' + when + ') | ' + req.name + ' | ' + req.type + ' | ' + req.status;
  });
  MailApp.sendEmail(
    s.managerEmail,
    '[' + s.businessName + '] 기한 임박 ' + due.length + '건 (' + formatYmd(today) + ')',
    '희망 날짜까지 ' + s.daysAhead + '일 이하로 남은 진행 중 건입니다.\n\n' + lines.join('\n') + '\n\n' + spreadsheetUrl_()
  );

  var applicantMails = 0;
  due.forEach(function (req) {
    if (s.remindApplicant && daysBetween(today, req.date) === 1 && isValidEmail(req.email) && !isExampleAddress(req.email)) {
      MailApp.sendEmail({
        to: req.email,
        subject: '[' + s.businessName + '] 내일 일정 안내 (' + req.id + ')',
        body: req.name + '님, 내일(' + formatYmd(req.date) + ') ' + req.type + ' 일정이 있어 안내드립니다.\n변경이 필요하시면 이 메일에 답장해 주세요.',
        name: s.businessName,
        replyTo: s.managerEmail
      });
      applicantMails++;
    }
    setLedgerCell_(req.row, 'remindedOn', formatYmd(today));
  });
  return { count: due.length, message: '담당자 알림 1통, 신청자 안내 ' + applicantMails + '통' };
}
