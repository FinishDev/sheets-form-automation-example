// src/Logic.gs의 순수 함수 테스트. Google 계정 없이 `npm test`로 돈다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
require.extensions[".gs"] = require.extensions[".js"];
const L = require("../src/Logic.gs");

test("parseYmd: 문자열과 Date를 그날 0시로", () => {
  assert.equal(L.formatYmd(L.parseYmd("2026-12-24")), "2026-12-24");
  assert.equal(L.formatYmd(L.parseYmd("2026-1-5")), "2026-01-05");
  assert.equal(L.formatYmd(new Date(2026, 11, 24, 23, 59)), "2026-12-24");
  assert.equal(L.parseYmd("2026-02-30"), null);
  assert.equal(L.parseYmd("24/12/2026"), null);
  assert.equal(L.parseYmd(""), null);
  assert.equal(L.parseYmd(new Date("invalid")), null);
});

test("daysBetween: 달력 기준, 시각 무시", () => {
  assert.equal(L.daysBetween(new Date(2026, 11, 22, 23, 0), "2026-12-24"), 2);
  assert.equal(L.daysBetween("2026-12-31", "2027-01-01"), 1);
  assert.equal(L.daysBetween("2026-12-24", "2026-12-22"), -2);
  assert.equal(L.daysBetween("bad", "2026-12-24"), null);
});

test("isDue: 진행 중 + 기한 안 + 오늘 아직 안 알림", () => {
  const today = new Date(2026, 11, 22, 8, 0);
  const base = { status: "접수 New", date: "2026-12-24", remindedOn: "" };
  assert.equal(L.isDue(base, today, 2), true);
  assert.equal(L.isDue({ ...base, date: "2026-12-22" }, today, 0), true, "당일");
  assert.equal(L.isDue({ ...base, date: "2026-12-25" }, today, 2), false, "3일 후는 아직");
  assert.equal(L.isDue({ ...base, date: "2026-12-21" }, today, 2), false, "지난 날짜");
  assert.equal(L.isDue({ ...base, status: "완료 Done" }, today, 2), false);
  assert.equal(L.isDue({ ...base, status: "취소 Cancelled" }, today, 2), false);
  assert.equal(L.isDue({ ...base, status: "확정 Confirmed" }, today, 2), true);
  assert.equal(L.isDue({ ...base, remindedOn: "2026-12-22" }, today, 2), false, "오늘 이미 알림");
  assert.equal(L.isDue({ ...base, remindedOn: new Date(2026, 11, 21) }, today, 2), true, "어제 알림은 다시");
  assert.equal(L.isDue({ ...base, date: "" }, today, 2), false, "날짜 없음");
});

test("fillTemplate: 아는 자리표시자만 채움", () => {
  assert.equal(L.fillTemplate("{이름}님 {접수번호} {모름}", { 이름: "홍길동", 접수번호: "R-0001" }), "홍길동님 R-0001 {모름}");
  assert.equal(L.fillTemplate("", {}), "");
});

test("nextRequestId: 가장 큰 번호 + 1, 이상한 값 무시", () => {
  assert.equal(L.nextRequestId([]), "R-0001");
  assert.equal(L.nextRequestId(["R-0001", "R-0009", "메모", ""]), "R-0010");
  assert.equal(L.nextRequestId(["R-9999"]), "R-10000");
});

test("이메일: 형식 검사와 예시 주소 거르기", () => {
  assert.equal(L.isValidEmail("someone@example.com"), true);
  assert.equal(L.isValidEmail("no-at-sign"), false);
  assert.equal(L.isValidEmail(" a@b.co "), true);
  assert.equal(L.isExampleAddress("kim@example.com"), true);
  assert.equal(L.isExampleAddress("kim@studio.example"), true);
  assert.equal(L.isExampleAddress("kim@gmail.com"), false);
});

test("asText: 시트가 바꿀 수 있는 글에만 글자 표시를 붙임", () => {
  assert.equal(L.asText("01012345678"), "'01012345678");
  assert.equal(L.asText("=1+1"), "'=1+1");
  assert.equal(L.asText("hong@studio.test"), "hong@studio.test");
  assert.equal(L.asText("=A1&hong@studio.test"), "'=A1&hong@studio.test");
  assert.equal(L.asText(""), "");
  const day = new Date(2026, 11, 25);
  assert.equal(L.asText(day), day);
});

test("errorMessage·rowsToTrim", () => {
  assert.equal(L.errorMessage(new Error("x")), "x");
  assert.equal(L.errorMessage("plain"), "plain");
  assert.equal(L.errorMessage(new Error("a".repeat(600))).length, 500);
  assert.equal(L.rowsToTrim(2001, 2000), 1);
  assert.equal(L.rowsToTrim(10, 2000), 0);
});
