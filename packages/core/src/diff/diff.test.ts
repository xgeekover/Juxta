import { type CompareOptions, parseCompareOptions } from "@juxta/shared";
import { describe, expect, it } from "vitest";
import { toCanon } from "../canonical/model";
import { diff } from "./diff";

function d(a: unknown, b: unknown, opts?: Partial<CompareOptions>) {
  return diff(toCanon(a), toCanon(b), parseCompareOptions(opts));
}
function kindOf(res: ReturnType<typeof d>, path: string) {
  return res.entries.find((e) => e.path === path)?.kind;
}

describe("diff — 객체", () => {
  it("added / removed / changed / unchanged를 분류한다", () => {
    const res = d({ keep: 1, gone: 2, mod: 3 }, { keep: 1, add: 9, mod: 4 });
    expect(kindOf(res, "add")).toBe("added");
    expect(kindOf(res, "gone")).toBe("removed");
    expect(kindOf(res, "mod")).toBe("changed");
    expect(res.summary).toMatchObject({ added: 1, removed: 1, changed: 1, unchanged: 1 });
  });

  it("키 순서를 무시한다", () => {
    const res = d({ a: 1, b: 2 }, { b: 2, a: 1 });
    expect(res.summary.changed).toBe(0);
    expect(res.summary.unchanged).toBe(2);
  });

  it("타입이 다르면 type-changed", () => {
    const res = d({ a: 1 }, { a: "1" });
    expect(kindOf(res, "a")).toBe("type-changed");
    expect(res.summary.typeChanged).toBe(1);
  });

  it("스칼라 vs 컨테이너는 type-changed", () => {
    const res = d({ a: 1 }, { a: { b: 2 } });
    expect(kindOf(res, "a")).toBe("type-changed");
  });

  it("중첩 경로를 점 표기로 만든다", () => {
    const res = d({ a: { b: { c: 1 } } }, { a: { b: { c: 2 } } });
    expect(kindOf(res, "a.b.c")).toBe("changed");
  });

  it("includeUnchanged=false면 unchanged 항목을 생략하지만 요약엔 집계", () => {
    const res = d({ a: 1 }, { a: 1 });
    expect(res.entries).toHaveLength(0);
    expect(res.summary.unchanged).toBe(1);
  });

  it("includeUnchanged=true면 unchanged 항목을 포함", () => {
    const res = d({ a: 1 }, { a: 1 }, { includeUnchanged: true });
    expect(res.entries).toHaveLength(1);
    expect(res.entries[0].kind).toBe("unchanged");
  });
});

describe("diff — 배열 (ordered)", () => {
  it("인덱스별 비교 + 길이 차이를 added/removed로", () => {
    const res = d([1, 2], [1, 9, 3]);
    expect(kindOf(res, "[1]")).toBe("changed");
    expect(kindOf(res, "[2]")).toBe("added");
  });
  it("좌측이 더 길면 removed", () => {
    const res = d([1, 2, 3], [1]);
    expect(kindOf(res, "[1]")).toBe("removed");
    expect(kindOf(res, "[2]")).toBe("removed");
  });
});

describe("diff — 배열 (multiset)", () => {
  it("순서를 무시하고 값 기준으로 매칭한다", () => {
    const res = d([1, 2, 3], [3, 2, 1], { arrayMode: "multiset" });
    expect(res.summary.added).toBe(0);
    expect(res.summary.removed).toBe(0);
    expect(res.summary.unchanged).toBe(3);
  });
  it("빠진/추가된 원소를 잡아낸다", () => {
    const res = d([1, 2], [2, 9], { arrayMode: "multiset" });
    expect(res.summary.removed).toBe(1);
    expect(res.summary.added).toBe(1);
  });
});

describe("diff — 옵션", () => {
  it("looseType: '123'과 123을 동등 취급", () => {
    expect(d({ a: "123" }, { a: 123 }).summary.typeChanged).toBe(1);
    expect(d({ a: "123" }, { a: 123 }, { looseType: true }).summary.unchanged).toBe(1);
  });

  it("numberEpsilon: 허용오차 내 숫자를 동등 취급", () => {
    expect(d({ a: 1.0 }, { a: 1.02 }).summary.changed).toBe(1);
    expect(d({ a: 1.0 }, { a: 1.02 }, { numberEpsilon: 0.05 }).summary.unchanged).toBe(1);
  });

  it("ignoreCase: 대소문자 무시", () => {
    expect(d({ a: "Hi" }, { a: "hi" }).summary.changed).toBe(1);
    expect(d({ a: "Hi" }, { a: "hi" }, { ignoreCase: true }).summary.unchanged).toBe(1);
  });

  it("ignorePaths: glob 매칭 경로를 제외", () => {
    const res = d(
      { id: 1, meta: { ts: "a" } },
      { id: 2, meta: { ts: "b" } },
      {
        ignorePaths: ["id", "*.ts"],
      },
    );
    expect(kindOf(res, "id")).toBeUndefined();
    expect(kindOf(res, "meta.ts")).toBeUndefined();
    expect(res.summary.changed).toBe(0);
  });
});
