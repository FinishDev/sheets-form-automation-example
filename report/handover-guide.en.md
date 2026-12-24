# Automation Handover Guide (Sample)

> This is a sample of the handover guide delivered with **finishdev's "Google Sheets & workflow automation" Basic / Standard packages ($35 / $50 on Fiverr)**.
> It is **an example built around a made-up workflow** (booking requests for a small studio), not a real client job. Business name, people and e-mail addresses are example values.
> Real deliveries use the same outline and format.

| Item | Details |
|---|---|
| Workflow | Google Form booking request → row in a Sheets ledger → automatic reply to the applicant → reminders when the date is near |
| Tools | Google Sheets, Google Forms, Apps Script (no extra cost) |
| Automations | 1 form-submit trigger, 1 daily scheduled trigger, 1 on-sheet button, 5 menu items |
| Always included | Run log sheet, failure e-mail to the manager |
| Delivered | 2026-12-19 |
| Built by | finishdev (backend developer, 6 years) |

> The sheet labels are bilingual (Korean first, then English), so one sheet serves both markets.

---

## 1. What was automated

### Before and after

| Step | Before (by hand) | After (automatic) |
|---|---|---|
| Intake | Open the form-response sheet, copy each answer into the ledger | A ledger row is added the moment the form is submitted, with an ID (R-0001) |
| Confirmation | Write a confirmation e-mail to each applicant | A templated reply goes out immediately; the send time is recorded |
| Keeping track of dates | Scan the ledger every morning | One "N requests due soon" e-mail every morning (8–9 am). Applicants get a note the day before |
| Re-sending | Find and rewrite the e-mail | Select the row and press **Resend reply** |
| When something breaks | Nobody notices until an applicant says "I never got an e-mail" | A red row in the run log + a failure e-mail to the manager |

### Time saved (estimate)

At 5 requests a day, 3 minutes each for copying and replying, plus 5 minutes of morning checks: **about 20 minutes a day, about 7 hours a month (22 working days)**. It grows with volume. **[estimate]** I recalculate it with your real numbers.

---

## 2. Buttons and triggers

| Name | When it runs | What it does | "Run by" in the log |
|---|---|---|---|
| Intake + reply | Every form submission (form-submit trigger) | Adds the ledger row → replies to the applicant → records the reply time | Form submit |
| Due-date reminder | Every morning (the "Reminder hour" setting, default 8; Google runs it within that hour) | One e-mail to the manager listing New/Confirmed requests whose date is within N days (default 2). Applicants whose date is tomorrow also get a note | Scheduled |
| Resend reply (button) | When you select rows in the ledger and press the button | Sends the reply again to the selected applicants | Button |
| Menu > Run reminder now | When pressed | Runs the reminder now (skips requests already reminded today) | Menu |
| Menu > Setup | Once at the start, and after changing the reminder hour | Creates the sheets and form if missing, reinstalls the 2 triggers | Menu |
| Menu > Test failure alert | When pressed | Throws a deliberate error so you can see the failure e-mail arrive | Menu |
| Menu > Reset to sample data | When pressed (asks to confirm) | Clears the ledger, run log and form responses and restores 2 example rows. Use it after trying things out | — |

**What you can change in the Settings sheet** (no code changes needed)

| Setting | Default | Notes |
|---|---|---|
| Business name | Example Studio | Used in subjects, bodies and the sender name |
| Manager email | (empty = the installing account) | Receives reminders and failure alerts. Applicants' replies go here too |
| Remind N days before | 2 | 0 = same day only |
| Reminder hour | 8 | Run **Menu > Setup** again after changing it |
| Remind applicant | Y | N = manager only |
| Reply subject / body | Example text | Placeholders: `{상호}` business, `{이름}` name, `{희망날짜}` date, `{신청항목}` type, `{접수번호}` ID |

The ledger's **Status** column is a dropdown (New, Confirmed, Done, Cancelled). Done and Cancelled requests are no longer reminded.

---

## 3. Reading the run log

Every automatic run adds one row to the **Run log** sheet. Failed rows are red.

| Column | Meaning | Example |
|---|---|---|
| Started | Start time | 2026-12-19 08:12:03 |
| Job | What ran | Due-date reminder |
| Run by | Form submit / Scheduled / Button / Menu | Scheduled |
| Result | OK / FAILED | OK |
| Count | Requests handled | 3 |
| Seconds | Duration | 1.8 |
| Mail quota left | E-mails you can still send today (section 5) | 94 |
| Message | IDs, e-mails sent, or the failure reason | 1 manager e-mail, 1 applicant note |

**Once a week, check:**

1. Any red rows? → section 4.
2. One "Scheduled" row every day? → A missing day means the scheduled trigger stopped. Run **Menu > Setup** again.
3. Did "Mail quota left" drop below 20 on any day? → section 5.

The log keeps the latest 2,000 rows and deletes older ones automatically.

---

## 4. When you get a failure e-mail

The manager receives an e-mail titled **`[자동화 실패] <job> - <business>`** ("automation failed") with the job, time, error and a link to the sheet. The same failure is a red row in the run log.

### The three usual causes

| Error text in the e-mail / log | Cause | What to do |
|---|---|---|
| `이메일 주소가 올바르지 않습니다` (invalid e-mail address) | The applicant mistyped it, or it was edited by hand in the ledger | Fix the address in the ledger, select the row, press **Resend reply**. The ledger row is already saved |
| `Service invoked too many times for one day: email` | The daily e-mail quota is used up (section 5) | It frees up 24 hours after the first send of that day. Then select the rows with an empty "Reply sent" cell and press **Resend reply** |
| `Authorization is required` or other permission errors | The installing account changed its password, revoked access, or the owner changed | Open the sheet, run **Menu > Setup**, approve the permissions again |

For anything else, forward me the e-mail as is. It contains the details (stack) needed to find the cause.

### When the alert itself cannot be sent

The failure alert is an e-mail too, so it cannot go out once the e-mail quota is used up. The run log still records `실패 알림 메일도 보내지 못함` ("could not send the failure e-mail either"). That is why section 3 recommends a weekly look at the log.

### Test it yourself

**Menu > Test failure alert** throws a deliberate error. If the e-mail arrives within a minute and a red row appears in the log, alerts work.

---

## 5. Google usage limits

Apps Script is free, but each account type has daily limits. Values below are Google's published numbers as of December 2026 and can change ([official quota table](https://developers.google.com/apps-script/guides/services/quotas)).

| Limit | Personal Gmail account | Google Workspace account | In this automation |
|---|---|---|---|
| E-mail recipients / day | 100 | 1,500 | 1 request = 1 reply. Above ~80 requests a day, use Workspace |
| Total trigger runtime / day | 90 min | 6 hr | A few seconds per run. Not a concern |
| Runtime per execution | 6 min | 6 min | Fine up to thousands of ledger rows |

The run log's **Mail quota left** column shows what is left for the day.

---

## 6. What you do, and what is out of scope

### One-time steps for you

1. **File > Make a copy** into your own Google account. The booking form may not be copied with it; step 2 creates one if it is missing.
2. Open the copy and press **Automation menu > Setup**. Only one person should run it: if two accounts do, e-mails go out twice. Approve the permissions Google asks for (table below). If you see "Google hasn't verified this app", choose **Advanced > Go to (unsafe)**: this appears because it is your own script in your own account.
3. Change the business name, manager e-mail and reply text in **Settings**. Applicants also see the form's title: change it in the form editor.
4. Submit the form once with your own address from the form preview and check that the reply arrives.
5. Delete the example rows in the ledger if you like.

### Permissions requested, and why

| Permission | Why |
|---|---|
| See and edit this spreadsheet only | Ledger and run log |
| See and edit Google Forms | Find the linked form; create it during setup |
| Send e-mail as you | Replies, reminders, failure alerts |
| Manage triggers | Install the form-submit and daily triggers |
| Show menus and dialogs in the sheet | Automation menu and button |
| See your e-mail address | Default manager address when the setting is empty |

It does not ask to read Gmail or access all of Drive.

### Not included in this package

- SMS / messenger notifications (need a paid third-party service; quoted separately in Standard / Premium)
- Payments, calendar booking, other external systems
- Bulk sending beyond the daily e-mail quota
- Form styling, privacy-policy text
- Problems caused by later Google policy changes (covered during the free revision period)

---

## Appendix. Verification record

Checked in a real account before delivery.

| # | Check | How | Result |
|---|---|---|---|
| 1 | Unit tests | `npm test` (date math, reminder rules, IDs, e-mail checks: 8; setup: 8; form intake: 4) | ✅ 20 passed |
| 2 | Setup | Menu > Setup on an empty sheet, then twice more | ✅ 4 sheets, form, 2 triggers and the button created. Re-running adds no duplicate sheets or buttons and keeps exactly 2 triggers |
| 3 | Form submit → ledger + reply | Submit the form | ✅ R-0001 in the ledger, reply received, 2.6 s |
| 4 | Resend button | Select a row, press the button | ✅ Reply re-sent, "Reply sent" time updated |
| 5 | Due-date reminder | A request dated tomorrow, then Menu > Run reminder now | ✅ 1 manager e-mail and 1 day-before note to the applicant received |
| 6 | No duplicate reminder the same day | Run it again right after #5 | ✅ "Nothing to remind", 0 e-mails |
| 7 | Failure alert | Menu > Test failure alert | ✅ Red log row, `[자동화 실패]` e-mail received, dialog shown |
| 8 | Invalid address | Break an address in the ledger, then resend | ✅ Nothing sent, logged as FAILED with the reason |
| 9 | Scheduled trigger | Set the reminder hour to 19 temporarily, run Setup, check the run log, set it back to 8 | ✅ Ran at 19:07 as a "Scheduled" row (within the hour). Reinstalled at 8 |
