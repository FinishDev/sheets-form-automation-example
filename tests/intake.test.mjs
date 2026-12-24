// 폼 접수 기록(src/Intake.gs)과 탭 정리(src/Setup.gs) 테스트. 시트가 값을 바꾸는 방식만 흉내 낸다.
// 2026-12-25 실제 시트에서 01012345678이 1012345678로, =1+1이 2로 저장되는 것을 확인하고 고쳤다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const read = (name) => readFileSync(new URL(`../src/${name}.gs`, import.meta.url), "utf8");

/** 시트가 문자열을 저장하는 방식: 앞의 '는 글자 표시라 사라지고, =은 수식, 숫자 모양은 숫자가 된다. */
function stored(value) {
  if (typeof value !== "string") return value;
  if (value.startsWith("'")) return value.slice(1);
  if (value.startsWith("=")) return "수식 결과";
  return /^\+?\d+$/.test(value) ? Number(value) : value;
}

function submit(answers) {
  const steps = [];
  const rows = [];
  const mails = [];
  const ledger = {
    appendRow(row) { rows.push(row.map(stored)); steps.push("기록"); },
    getLastRow: () => rows.length + 1,
    getRange: () => ({ setNumberFormat() {}, setValue() {} })
  };
  const context = vm.createContext({
    SpreadsheetApp: { flush: () => steps.push("반영") },
    LockService: { getScriptLock: () => ({ waitLock: () => steps.push("잠금"), releaseLock: () => steps.push("해제") }) },
    MailApp: { sendEmail: (mail) => mails.push(mail) },
    RUN_BY: { form: "form" },
    runJob_: (job, runBy, work) => work()
  });
  vm.runInContext(["Config", "Logic", "Sheets", "Intake"].map(read).join("\n"), context);
  context.sheet_ = () => ledger;
  context.readLedger_ = () => [];
  context.readSettings_ = () => ({ businessName: "예시", managerEmail: "m@studio.test", replySubject: "{이름}", replyBody: "{신청항목}" });
  const response = Object.entries(answers).map(([title, value]) => ({ getItem: () => ({ getTitle: () => title }), getResponse: () => value }));
  context.onRequestSubmitted({ response: { getItemResponses: () => response, getTimestamp: () => new Date(2026, 11, 25) } });
  const columns = vm.runInContext("LEDGER_COLUMNS.map(function (c) { return c.key; })", context);
  return { row: Object.fromEntries(columns.map((key, i) => [key, rows[0][i]])), steps, mails };
}

const answers = {
  "이름 Name": "=1+1", "이메일 Email": "hong@studio.test", "연락처 Phone": "01012345678",
  "희망 날짜 Preferred date": "2027-01-05", "신청 항목 Type": "상담 Consultation", "요청 사항 Notes": "+82 문의"
};

test("신청자가 쓴 글은 대장에 쓴 그대로 남는다(앞자리 0, 수식 모양)", () => {
  const { row } = submit(answers);
  assert.equal(row.phone, "01012345678");
  assert.equal(row.name, "=1+1");
  assert.equal(row.notes, "+82 문의");
  assert.equal(row.email, "hong@studio.test");
  assert.equal(Object.prototype.toString.call(row.date), "[object Date]", "날짜는 날짜로 남아 기한 계산에 쓴다");
});

test("비워 둔 칸은 빈칸으로 남는다", () => {
  const { row } = submit({ ...answers, "연락처 Phone": "", "요청 사항 Notes": undefined });
  assert.equal(row.phone, "");
  assert.equal(row.notes, "");
});

test("회신 메일에는 글자 표시(')가 섞이지 않는다", () => {
  const { mails } = submit(answers);
  assert.equal(mails[0].subject, "=1+1");
  assert.equal(mails[0].body, "상담 Consultation");
});

test("잠금을 풀기 전에 시트에 반영한다(동시 접수의 접수번호 중복 방지)", () => {
  assert.deepEqual(submit(answers).steps.slice(0, 4), ["잠금", "기록", "반영", "해제"]);
});

test("탭 정리: 새 파일의 빈 기본 시트만 지우고 사용자가 만든 빈 탭은 남긴다", () => {
  for (const [name, kept] of [["시트1", false], ["Sheet1", false], ["내 메모", true], ["시트12", true]]) {
    const names = ["대장 Requests", name];
    const sheet = (n) => ({
      getName: () => n, getLastRow: () => 0, getFormUrl: () => null, setColumnWidth() {}
    });
    const ss = {
      getSheets: () => names.map(sheet), getSheetByName: (n) => (names.includes(n) || n.includes("Run log") ? sheet(n) : null),
      setActiveSheet() {}, moveActiveSheet() {}, deleteSheet: (sh) => names.splice(names.indexOf(sh.getName()), 1)
    };
    const context = vm.createContext({ ss_: () => ss });
    vm.runInContext(read("Config") + "\n" + read("Setup"), context);
    context.ensureResendButton_ = () => {};
    context.tidySheets_();
    assert.equal(names.includes(name), kept, name);
  }
});
