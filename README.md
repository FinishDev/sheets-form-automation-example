# Google Form → Sheets automation with run log and failure alerts

**[한국어 안내는 아래에 있습니다](#한국어)**

A worked example of the **Google Sheets automation** I deliver: a booking-request form that fills a ledger,
replies to the applicant, reminds you before the date, **logs every run and e-mails you when something fails**.
Plain Apps Script — no paid tools, nothing to host.

> This is **an example built on a made-up workflow** (a small studio taking booking requests), not a client project.
> Names, addresses and the business are example values.

![Form submitted → new ledger row → reminder run → run log → deliberate failure → alert](docs/demo.gif)

*Silent demo: a booking is submitted, lands in the ledger as R-0003, the due-date reminder picks it up, every run is logged, and a deliberate failure turns red and triggers an alert. The demo uses an `example.com` address, so the reply to the applicant is skipped on purpose (see the log).*

E-mails that actually arrived in the test account (replies, reminders, day-before note, failure alerts):

![Inbox of the test account](docs/inbox.png)

**Try it:** [Make a copy of the sheet](https://docs.google.com/spreadsheets/d/1LEt-dGjHRPVsO8MREok6q0LKusQxLmVGNnM1M83lfNU/copy), then **Automation menu > Setup**. Setup creates the booking form in your Drive if your copy came without one.

| Path | What's inside |
|---|---|
| [`report/`](report) | **The deliverable**: handover guide — [English (md)](report/handover-guide.en.md) · [PDF](report/handover-guide.en.pdf) / [한국어 (md)](report/handover-guide.ko.md) · [PDF](report/handover-guide.ko.pdf) |
| [`src/Intake.gs`](src/Intake.gs) | Form submit → ledger row with ID → templated reply. The on-sheet **Resend reply** button |
| [`src/Reminder.gs`](src/Reminder.gs) | Daily trigger: one summary e-mail of requests due within N days; day-before note to applicants; never twice a day |
| [`src/RunLog.gs`](src/RunLog.gs) | Every job runs through `runJob_`: one row in the run log (result, count, seconds, mail quota left) and a failure e-mail with what to do |
| [`src/Setup.gs`](src/Setup.gs) | Idempotent setup: sheets, linked form, 2 triggers, the on-sheet button. Menu items to test the failure alert and to reset to sample data |
| [`src/Config.gs`](src/Config.gs) | Sheet names, columns, settings. Adapting to a client mostly means editing this file |
| [`src/Logic.gs`](src/Logic.gs) + [`tests/`](tests) | Pure functions (date math, who is due, IDs, e-mail checks). Node tests cover these and the form linking in setup |
| [`src/appsscript.json`](src/appsscript.json) | Explicit, narrow OAuth scopes: this spreadsheet only, no Gmail reading, no Drive-wide access |

## What makes it different

| Common gig | This example |
|---|---|
| A script that works on delivery day | **Run log sheet**: every run, its result and how many e-mails are left today |
| Failures discovered by the customer | **Failure e-mail** to the manager, with the three usual causes and fixes in the guide |
| Code only | **Handover guide** a non-developer can run the system with (KO/EN, md + PDF) |
| Settings in code | A **Settings sheet**: business name, manager e-mail, reminder days/hour, reply template |

## Run the tests (no Google account needed)

```bash
npm test          # 14 tests: src/Logic.gs and form linking in src/Setup.gs (Node 18+)
```

Deploy from the command line instead of the copy link (optional): install [clasp](https://github.com/google/clasp),
copy `.clasp.json.example` to `.clasp.json` with your script ID, then `clasp push`.
Rebuild the guide PDFs (needs Edge or Chrome): `npm install`, then `npm run report:pdf`.

## Work with me

I'm a backend developer (6 years, Java/Spring). Basic package: one button or trigger plus a run log.
Standard: 2–3 automations, schedules, Gmail/Forms integration and failure e-mails — like this example.

- Kmong (Korean): [구글시트 반복 업무 자동화와 실패 알림 설정](https://kmong.com/gig/947991)
- Fiverr (English): [Google Sheets automation](https://www.fiverr.com/finishdev/automate-google-sheets-with-apps-script-gmail-and-forms)

---

## 한국어

**구글 시트 자동화 예제**입니다. 구글 폼으로 받은 예약·신청을 시트 대장에 쌓고, 신청자에게 자동으로 회신하고, 희망 날짜가 다가오면 알려 줍니다. **모든 실행을 로그로 남기고, 실패하면 담당자에게 메일을 보냅니다.** Apps Script만 써서 추가 비용이 없습니다.

> 고객 프로젝트가 아니라 **예시 업무(소규모 공방의 예약·신청 접수)로 만든 예제**입니다. 상호·이름·이메일은 예시 값입니다.

![시연 GIF](docs/demo.gif)

시연 GIF는 신청자 주소를 example.com으로 넣어 회신 발송을 일부러 건너뜁니다(로그에 "예시 주소라 회신 생략"). 실제 계정에서 받은 메일은 [받은편지함 캡처](docs/inbox.png)에 있습니다.

**직접 써 보기:** [시트 사본 만들기](https://docs.google.com/spreadsheets/d/1LEt-dGjHRPVsO8MREok6q0LKusQxLmVGNnM1M83lfNU/copy) → **자동화 메뉴 > 처음 설정**. 사본에 신청 폼이 없으면 처음 설정이 내 드라이브에 새로 만듭니다.

| 경로 | 내용 |
|---|---|
| [`report/`](report) | **납품물 견본**: 인수인계 설명서 — [한국어(md)](report/handover-guide.ko.md) · [PDF](report/handover-guide.ko.pdf) |
| `src/Intake.gs` | 폼 제출 → 대장 기록(접수번호) → 자동 회신. 시트의 **회신 다시 보내기** 버튼 |
| `src/Reminder.gs` | 매일 아침 기한 임박 건을 담당자에게 1통으로. 하루 전 신청자 안내. 같은 날 두 번 알리지 않음 |
| `src/RunLog.gs` | 모든 작업을 감싸 실행 로그(결과·건수·시간·남은 메일 한도)를 남기고, 실패하면 할 일을 적은 메일 발송 |
| `src/Setup.gs` | 여러 번 실행해도 안전한 처음 설정(시트·폼·트리거 2개·버튼). 실패 알림 시험, 예시 데이터로 초기화 메뉴 |
| `src/Config.gs` | 시트 이름·열·설정. 고객 업무에 맞출 때 주로 이 파일만 바꿉니다 |
| `src/Logic.gs`, `tests/` | 날짜 계산·알림 대상·접수번호·이메일 검사 순수 함수. 테스트 14개(순수 함수 7개, 처음 설정의 폼 연결 7개) |
| `src/appsscript.json` | 권한을 좁게 명시: 이 스프레드시트만, Gmail 읽기·드라이브 전체 접근 없음 |

**다른 판매글과 다른 점**: 납품하는 날만 돌아가는 스크립트가 아니라, **실행 로그**로 매일 돌았는지 보이고, **실패하면 담당자에게 메일**이 가고, 비개발자가 혼자 운영할 수 있는 **인수인계 설명서**(실패 알림을 받았을 때 할 일 포함)를 함께 드립니다.

크몽 기본 패키지(3만 원)는 버튼 또는 트리거 1개와 실행 로그, 표준 패키지(10만 원)는 이 예제처럼 자동화 2~3개·예약 실행·Gmail·폼 연동·오류 메일 알림입니다.
