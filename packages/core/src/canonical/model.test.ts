import { describe, expect, it } from "vitest";
import { materialize, toCanon, xmlToCanon } from "./model";

describe("toCanon", () => {
  it("스칼라를 변환한다", () => {
    expect(toCanon("a")).toEqual({ t: "scalar", v: "a" });
    expect(toCanon(1)).toEqual({ t: "scalar", v: 1 });
    expect(toCanon(true)).toEqual({ t: "scalar", v: true });
    expect(toCanon(null)).toEqual({ t: "scalar", v: null });
    expect(toCanon(undefined)).toEqual({ t: "scalar", v: null });
  });

  it("배열/객체를 재귀 변환한다", () => {
    expect(toCanon([1, "x"])).toEqual({
      t: "array",
      items: [
        { t: "scalar", v: 1 },
        { t: "scalar", v: "x" },
      ],
    });
    expect(toCanon({ a: 1 })).toEqual({
      t: "object",
      entries: { a: { t: "scalar", v: 1 } },
    });
  });

  it("함수 등 비직렬화 값은 문자열로 강등한다", () => {
    const node = toCanon(() => 1);
    expect(node.t).toBe("scalar");
  });
});

describe("materialize", () => {
  it("정규 모델을 원래 값으로 복원한다 (라운드트립)", () => {
    const value = { a: [1, { b: "x" }], c: null };
    expect(materialize(toCanon(value))).toEqual(value);
  });
});

describe("xmlToCanon", () => {
  it("단일 #text 객체를 스칼라로 축약한다 (collapse=true)", () => {
    expect(xmlToCanon({ "#text": "hi" }, true)).toEqual({ t: "scalar", v: "hi" });
  });

  it("collapse=false면 #text 키를 유지한다", () => {
    expect(xmlToCanon({ "#text": "hi" }, false)).toEqual({
      t: "object",
      entries: { "#text": { t: "scalar", v: "hi" } },
    });
  });

  it("속성/중첩을 변환한다", () => {
    expect(xmlToCanon({ a: { "@id": "1" } }, true)).toEqual({
      t: "object",
      entries: { a: { t: "object", entries: { "@id": { t: "scalar", v: "1" } } } },
    });
  });

  it("배열과 null을 변환한다", () => {
    expect(xmlToCanon([1, "x"], true)).toEqual({
      t: "array",
      items: [
        { t: "scalar", v: 1 },
        { t: "scalar", v: "x" },
      ],
    });
    expect(xmlToCanon(null, true)).toEqual({ t: "scalar", v: null });
  });

  it("비직렬화 스칼라(bigint)는 문자열로 강등", () => {
    expect(xmlToCanon(10n, true)).toEqual({ t: "scalar", v: "10" });
  });
});
