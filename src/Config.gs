/**
 * 시트 이름, 열, 설정 항목. 고객 업무에 맞출 때 주로 이 파일만 바꾼다.
 * Sheet names, columns and settings. Customising for a client mostly means editing this file.
 */

var SHEET = {
  ledger: '대장 Requests',
  log: '실행 로그 Run log',
  settings: '설정 Settings',
  raw: '폼 응답 원본 Raw responses'
};

/** 폼 질문 제목. 대장 열과 1:1. Form question titles. */
var FIELD = {
  name: '이름 Name',
  email: '이메일 Email',
  phone: '연락처 Phone',
  date: '희망 날짜 Preferred date',
  type: '신청 항목 Type',
  notes: '요청 사항 Notes'
};

var REQUEST_TYPES = ['상담 Consultation', '원데이 클래스 One-day class', '정규 수업 Regular class'];
var STATUSES = ['접수 New', '확정 Confirmed', '완료 Done', '취소 Cancelled'];

/** 대장 열 순서. Ledger columns, in order. */
var LEDGER_COLUMNS = [
  { key: 'id', title: '접수번호 ID' },
  { key: 'submittedAt', title: '접수 시각 Submitted' },
  { key: 'name', title: FIELD.name },
  { key: 'email', title: FIELD.email },
  { key: 'phone', title: FIELD.phone },
  { key: 'date', title: FIELD.date },
  { key: 'type', title: FIELD.type },
  { key: 'notes', title: FIELD.notes },
  { key: 'status', title: '상태 Status' },
  { key: 'repliedAt', title: '회신 발송 Reply sent' },
  { key: 'remindedOn', title: '기한 알림 Reminded on' },
  { key: 'memo', title: '담당 메모 Memo' }
];

var LOG_COLUMNS = [
  '실행 시각 Started', '작업 Job', '실행 방식 Run by', '결과 Result',
  '처리 건수 Count', '걸린 시간(초) Seconds', '남은 메일 한도 Mail quota left', '메시지 Message'
];
var LOG_MAX_ROWS = 2000;

/** 설정 시트의 행. label은 시트 A열에 그대로 보인다. */
var SETTINGS = [
  { key: 'businessName', label: '상호 Business name', value: '예시 공방 Example Studio',
    help: '메일 제목과 본문에 들어갑니다.' },
  { key: 'managerEmail', label: '담당자 이메일 Manager email', value: '',
    help: '기한 알림과 실패 알림을 받을 주소. 비우면 스크립트를 설치한 계정으로 보냅니다.' },
  { key: 'daysAhead', label: '알림 기준(일 전) Remind N days before', value: 2,
    help: '희망 날짜까지 이 일수 이하로 남은 진행 중 건을 매일 아침 알립니다. 0이면 당일만.' },
  { key: 'reminderHour', label: '알림 시각(시) Reminder hour', value: 8,
    help: '0~23. 바꾼 뒤에는 메뉴 > 처음 설정을 다시 실행하세요. 구글이 이 시각부터 1시간 안에 실행합니다.' },
  { key: 'remindApplicant', label: '신청자에게도 알림 Remind applicant', value: 'Y',
    help: 'Y면 신청자에게도 하루 전 안내 메일을 보냅니다.' },
  { key: 'replySubject', label: '회신 제목 Reply subject', value: '[{상호}] 신청이 접수되었습니다 ({접수번호})',
    help: '쓸 수 있는 자리표시자: {상호} {이름} {희망날짜} {신청항목} {접수번호}' },
  { key: 'replyBody', label: '회신 본문 Reply body',
    value: '{이름}님, 안녕하세요.\n\n{상호}입니다. 아래 내용으로 신청을 받았습니다.\n\n- 접수번호: {접수번호}\n- 신청 항목: {신청항목}\n- 희망 날짜: {희망날짜}\n\n확정되면 다시 연락드리겠습니다. 이 메일은 자동으로 발송되었습니다.',
    help: '줄바꿈은 셀 안에서 Ctrl+Enter.' }
];
