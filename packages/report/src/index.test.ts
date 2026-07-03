import type { DiffResult } from "@juxta/shared";
import { describe, expect, it } from "vitest";
import { fileExtension, mimeType, toReport } from "./index";

const result: DiffResult = {
  entries: [
    { path: "a", kind: "changed", left: 1, right: 2, leftType: "scalar", rightType: "scalar" },
    { path: "b", kind: "added", right: "x", leftType: "absent", rightType: "scalar" },
    { path: "c,d", kind: "removed", left: true, leftType: "scalar", rightType: "absent" },
    {
      path: "e",
      kind: "type-changed",
      left: "<1>",
      right: { n: 1 },
      leftType: "scalar",
      rightType: "object",
    },
  ],
  summary: { added: 1, removed: 1, changed: 1, typeChanged: 1, unchanged: 0 },
};

describe("toReport — json", () => {
  it("파싱 가능한 JSON에 summary/entries 포함", () => {
    const parsed = JSON.parse(toReport(result, "json"));
    expect(parsed.summary.changed).toBe(1);
    expect(parsed.entries).toHaveLength(4);
  });
});

describe("toReport — csv", () => {
  const csv = toReport(result, "csv");
  it("헤더와 행을 만든다", () => {
    expect(csv.split("\n")[0]).toBe("path,kind,left,right");
    expect(csv.split("\n")).toHaveLength(5);
  });
  it("쉼표가 포함된 경로를 따옴표로 감싼다", () => {
    expect(csv).toContain('"c,d"');
  });
  it("객체 값을 JSON 문자열로 직렬화", () => {
    expect(csv).toContain('{""n"":1}');
  });
});

describe("toReport — markdown", () => {
  const md = toReport(result, "markdown", { leftLabel: "L", rightLabel: "R" });
  it("표와 요약을 포함", () => {
    expect(md).toContain("| path | kind | left | right |");
    expect(md).toContain("`a`");
    expect(md).toContain("**L** ↔ **R**");
  });
});

describe("toReport — html", () => {
  const html = toReport(result, "html");
  it("표를 만들고 특수문자를 이스케이프", () => {
    expect(html).toContain("<table>");
    expect(html).toContain("&lt;1&gt;"); // "<1>" escaped
    expect(html).toContain("type-changed");
  });
});

describe("메타 헬퍼", () => {
  it("확장자/마임", () => {
    expect(fileExtension("markdown")).toBe("md");
    expect(fileExtension("html")).toBe("html");
    expect(mimeType("csv")).toBe("text/csv");
    expect(mimeType("json")).toBe("application/json");
  });
});
