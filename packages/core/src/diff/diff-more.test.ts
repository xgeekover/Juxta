import { type CompareOptions, parseCompareOptions } from "@juxta/shared";
import { describe, expect, it } from "vitest";
import { toCanon } from "../canonical/model";
import { diff, nodesEqual } from "./diff";

function d(a: unknown, b: unknown, opts?: Partial<CompareOptions>) {
  return diff(toCanon(a), toCanon(b), parseCompareOptions(opts));
}

describe("diff — multiset 심화 (nodesEqual)", () => {
  it("객체 원소를 값 기준(키 순서 무시)으로 매칭", () => {
    const res = d([{ id: 1, n: "a" }, { id: 2 }], [{ id: 2 }, { n: "a", id: 1 }], {
      arrayMode: "multiset",
    });
    expect(res.summary.unchanged).toBe(2);
    expect(res.summary.added + res.summary.removed).toBe(0);
  });

  it("중첩 배열 원소를 매칭", () => {
    const res = d([[1, 2], [3]], [[3], [1, 2]], { arrayMode: "multiset" });
    expect(res.summary.unchanged).toBe(2);
  });

  it("객체 원소 키 개수가 다르면 매칭 실패 → added/removed", () => {
    const res = d([{ a: 1 }], [{ a: 1, b: 2 }], { arrayMode: "multiset" });
    expect(res.summary.removed).toBe(1);
    expect(res.summary.added).toBe(1);
  });
});

describe("nodesEqual — 직접", () => {
  const opts = parseCompareOptions({});
  it("타입이 다르면 false", () => {
    expect(nodesEqual(toCanon(1), toCanon("1"), opts)).toBe(false);
    expect(nodesEqual(toCanon({ a: 1 }), toCanon([1]), opts)).toBe(false);
  });
  it("배열 길이가 다르면 false", () => {
    expect(nodesEqual(toCanon([1, 2]), toCanon([1]), opts)).toBe(false);
  });
  it("동일 구조는 true", () => {
    expect(nodesEqual(toCanon({ a: [1] }), toCanon({ a: [1] }), opts)).toBe(true);
  });
});

describe("diff — 스칼라 타입/느슨한 비교 경계", () => {
  it("number vs null은 type-changed", () => {
    expect(d({ a: 1 }, { a: null }).summary.typeChanged).toBe(1);
  });
  it("looseType에서 null↔'null' 문자열은 동등", () => {
    expect(d({ a: null }, { a: "null" }, { looseType: true }).summary.unchanged).toBe(1);
  });
  it("looseType + ignoreCase 문자열 대조", () => {
    expect(
      d({ a: "ABC" }, { a: "abc" }, { looseType: true, ignoreCase: true }).summary.unchanged,
    ).toBe(1);
  });
  it("looseType에서 숫자 문자열이 아니면 changed", () => {
    expect(d({ a: "x" }, { a: "y" }, { looseType: true }).summary.changed).toBe(1);
  });
  it("looseType + numberEpsilon: 숫자 문자열 허용오차", () => {
    expect(
      d({ a: "1.0" }, { a: 1.02 }, { looseType: true, numberEpsilon: 0.05 }).summary.unchanged,
    ).toBe(1);
  });
});
