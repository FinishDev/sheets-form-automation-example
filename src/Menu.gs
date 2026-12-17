/**
 * 시트를 열면 "자동화" 메뉴를 만든다. 시트 위의 버튼(그림)에는 resendSelected를 연결한다.
 * Adds the "Automation" menu. The on-sheet button (a drawing) is assigned to resendSelected.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('자동화 Automation')
    .addItem('선택한 행에 회신 다시 보내기 Resend reply', 'resendSelected')
    .addItem('기한 임박 알림 지금 실행 Run reminder now', 'dailyReminderNow')
    .addSeparator()
    .addItem('처음 설정 (트리거 설치) Setup', 'setup')
    .addItem('실패 알림 시험 Test failure alert', 'testFailureAlert')
    .addItem('예시 데이터로 초기화 Reset to sample data', 'resetToSample')
    .addToUi();
}
