import { describe, expect, it } from "vitest";
import { globToRegExp, makeIgnoreMatcher } from "./glob";

describe("globToRegExp", () => {
  it("*는 임의 문자열(구분자 포함)에 매칭", () => {
    expect(globToRegExp("*.timestamp").test("a.timestamp")).toBe(true);
    expect(globToRegExp("*.timestamp").test("a.b.timestamp")).toBe(true);
    expect(globToRegExp("*.timestamp").test("a.time")).toBe(false);
  });
  it("특수문자를 이스케이프하고 배열 인덱스에 매칭", () => {
    expect(globToRegExp("items[*].id").test("items[3].id")).toBe(true);
    expect(globToRegExp("items[*].id").test("items[3].name")).toBe(false);
  });
  it("?는 한 문자에 매칭", () => {
    expect(globToRegExp("a?c").test("abc")).toBe(true);
    expect(globToRegExp("a?c").test("ac")).toBe(false);
  });
});

describe("makeIgnoreMatcher", () => {
  it("빈 목록은 항상 false", () => {
    const m = makeIgnoreMatcher([]);
    expect(m("anything")).toBe(false);
  });
  it("공백 패턴은 무시하고 유효 패턴만 적용", () => {
    const m = makeIgnoreMatcher(["  ", "*.id"]);
    expect(m("user.id")).toBe(true);
    expect(m("user.name")).toBe(false);
  });
});
