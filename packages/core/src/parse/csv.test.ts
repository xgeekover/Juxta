import { defaultCompareOptions } from "@juxta/shared";
import { describe, expect, it } from "vitest";
import { compare } from "../index";
import { parseCsv, parseCsvRows } from "./csv";
import { detectFormat } from "./detect";

describe("parseCsvRows", () => {
  it("따옴표·이스케이프·개행을 처리한다", () => {
    const rows = parseCsvRows('a,b\n"x,y","he said ""hi"""\n', ",");
    expect(rows).toEqual([
      ["a", "b"],
      ["x,y", 'he said "hi"'],
    ]);
  });

  it("따옴표 안의 개행을 유지한다", () => {
    const rows = parseCsvRows('a\n"line1\nline2"', ",");
    expect(rows).toEqual([["a"], ["line1\nline2"]]);
  });
});

describe("parseCsv", () => {
  const opts = defaultCompareOptions;

  it("헤더 기준 행 객체 배열을 만든다", () => {
    const res = parseCsv("id,name\n1,kim\n2,lee", opts);
    expect(res.ok).toBe(true);
    if (res.ok && res.node.t === "array") {
      expect(res.node.items).toHaveLength(2);
      const first = res.node.items[0];
      if (first.t === "object") {
        expect(first.entries.id).toEqual({ t: "scalar", v: "1" });
        expect(first.entries.name).toEqual({ t: "scalar", v: "kim" });
      }
    }
  });

  it("탭 구분자를 자동 감지한다", () => {
    const res = parseCsv("id\tname\n1\tkim", opts);
    expect(res.ok).toBe(true);
  });

  it("헤더 없음 옵션은 배열의 배열", () => {
    const res = parseCsv("1,2\n3,4", { ...opts, csvHasHeader: false });
    if (res.ok && res.node.t === "array") {
      expect(res.node.items[0]).toEqual({
        t: "array",
        items: [
          { t: "scalar", v: "1" },
          { t: "scalar", v: "2" },
        ],
      });
    }
  });

  it("빈 입력은 오류", () => {
    expect(parseCsv("   ", opts).ok).toBe(false);
  });
});

describe("detectFormat — csv", () => {
  it("구분자가 있는 여러 줄은 csv", () => {
    expect(detectFormat("id,name\n1,kim")).toBe("csv");
    expect(detectFormat("a\tb\n1\t2")).toBe("csv");
  });
  it("JSON/XML은 여전히 구분된다", () => {
    expect(detectFormat('{"a":1}')).toBe("json");
    expect(detectFormat("<a/>")).toBe("xml");
    expect(detectFormat("42")).toBe("json");
  });
});

describe("compare — CSV ↔ JSON 크로스", () => {
  it("CSV 행 객체 배열을 JSON 배열과 비교(느슨한 타입)", () => {
    const csv = "id,name\n1,kim\n2,lee";
    const json = '[{"id":1,"name":"kim"},{"id":2,"name":"park"}]';
    const res = compare(csv, json, { leftFormat: "csv", options: { looseType: true } });
    expect(res.left.ok && res.right.ok).toBe(true);
    // [1].name 만 다름 (lee vs park)
    expect(res.diff?.summary.changed).toBe(1);
  });
});
