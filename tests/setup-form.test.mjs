// 처음 설정의 폼 연결(src/Setup.gs) 테스트. 구글 시트·폼은 필요한 만큼만 흉내 낸다.
// 다른 계정에서 사본을 만들면 폼은 없고 연결이 끊긴 응답 탭만 남는다(2026-12-25 확인).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const RAW = "폼 응답 원본 Raw responses";
const read = (name) => readFileSync(new URL(`../src/${name}.gs`, import.meta.url), "utf8");

/** tabs: { name, rows, formUrl } 목록. 시트처럼 같은 이름의 탭은 허용하지 않는다. */
function load(tabs, mainForm) {
  const created = [];
  const sheets = [];
  const addSheet = ({ name, rows = 0, formUrl = null }) => {
    const sheet = {
      getName: () => name,
      getLastRow: () => rows,
      getFormUrl: () => formUrl,
      setName(next) {
        if (sheets.some((s) => s !== sheet && s.getName() === next)) throw new Error(`A sheet with the name "${next}" already exists.`);
        name = next;
        return sheet;
      }
    };
    sheets.push(sheet);
  };
  tabs.forEach(addSheet);

  const ss = {
    getId: () => "sheet-id",
    getSheets: () => sheets.slice(),
    getSheetByName: (name) => sheets.find((s) => s.getName() === name) || null,
    getFormUrl: () => mainForm || sheets.map((s) => s.getFormUrl()).find(Boolean) || null,
    deleteSheet: (sheet) => sheets.splice(sheets.indexOf(sheet), 1)
  };
  const chain = () => new Proxy({}, { get: (_, key) => (key === "build" ? () => ({}) : () => chain()) });
  const context = vm.createContext({
    ss_: () => ss,
    readSettings_: () => ({ businessName: "예시 공방" }),
    SpreadsheetApp: { flush() {} },
    FormApp: {
      DestinationType: { SPREADSHEET: "SPREADSHEET" },
      openByUrl: (url) => {
        if (url === "no-access") throw new Error("no access");
        return { url, getId: () => url };
      },
      createTextValidation: chain,
      create(title) {
        const url = `form-${created.length + 1}`;
        created.push(title);
        const items = { addTextItem: chain, addDateItem: chain, addMultipleChoiceItem: chain, addParagraphTextItem: chain };
        return { url, getId: () => url, ...items, setDescription() {}, setDestination: () => addSheet({ name: "설문지 응답 시트1", rows: 1, formUrl: url }) };
      }
    }
  });
  vm.runInContext(read("Config") + "\n" + read("Setup"), context);
  return { run: () => context.ensureForm_(), created, tabs: () => sheets.map((s) => [s.getName(), s.getFormUrl()]) };
}

test("폼이 없는 새 시트: 폼을 만들고 응답 탭 이름을 맞춘다", () => {
  const app = load([{ name: "대장 Requests", rows: 1 }]);
  assert.equal(app.run().url, "form-1");
  assert.deepEqual(app.tabs(), [["대장 Requests", null], [RAW, "form-1"]]);
});

test("폼이 함께 복사된 사본: 있는 폼을 그대로 쓴다", () => {
  const app = load([{ name: RAW, rows: 3, formUrl: "copied" }]);
  assert.equal(app.run().url, "copied");
  assert.equal(app.created.length, 0);
  assert.deepEqual(app.tabs(), [[RAW, "copied"]]);
});

test("다른 계정의 사본: 연결이 끊긴 빈 응답 탭이 있어도 멈추지 않고 탭은 1개만 남는다", () => {
  const app = load([{ name: "대장 Requests", rows: 3 }, { name: RAW, rows: 1 }]);
  assert.equal(app.run().url, "form-1");
  assert.deepEqual(app.tabs(), [["대장 Requests", null], [RAW, "form-1"]]);
});

test("연결이 끊긴 응답 탭에 응답이 있으면 지우지 않고 이름만 바꿔 남긴다", () => {
  const app = load([{ name: RAW + " (이전 1)", rows: 2 }, { name: RAW, rows: 4 }]);
  app.run();
  assert.deepEqual(app.tabs(), [[RAW + " (이전 1)", null], [RAW + " (이전 2)", null], [RAW, "form-1"]]);
});

test("예전 코드로 설정하다 멈춘 사본: 다시 실행하면 폼을 더 만들지 않고 탭 이름을 바로잡는다", () => {
  const app = load([{ name: RAW, rows: 1 }, { name: "설문지 응답 시트1", rows: 2, formUrl: "form-old" }]);
  assert.equal(app.run().url, "form-old");
  assert.equal(app.created.length, 0);
  assert.deepEqual(app.tabs(), [[RAW, "form-old"]]);
});

test("사용자가 응답 탭 이름을 바꿔 쓰는 경우: 다시 설정해도 이름을 건드리지 않는다", () => {
  const app = load([{ name: "내 응답", rows: 5, formUrl: "mine" }]);
  assert.equal(app.run().url, "mine");
  assert.deepEqual(app.tabs(), [["내 응답", "mine"]]);
});

test("폼이 여러 개 연결된 시트: 이 폼의 탭만 이름을 바꾸고 다른 폼의 탭은 그대로 둔다", () => {
  const app = load([{ name: "설문", rows: 9, formUrl: "no-access" }, { name: RAW, rows: 1 }, { name: "설문지 응답 시트2", rows: 2, formUrl: "ours" }], "ours");
  assert.equal(app.run().url, "ours");
  assert.deepEqual(app.tabs(), [["설문", "no-access"], [RAW, "ours"]]);
});
