import { describe, expect, it } from "vitest";
import { compare, parseInput } from "./index";

describe("compare — 자동 포맷 감지", () => {
  it("JSON↔JSON을 비교한다", () => {
    const res = compare('{"a":1}', '{"a":2}');
    expect(res.left.ok && res.right.ok).toBe(true);
    expect(res.diff?.summary.changed).toBe(1);
  });

  it("한쪽 파싱 실패 시 diff를 생략한다", () => {
    const res = compare('{"a":1}', "{bad}");
    expect(res.right.ok).toBe(false);
    expect(res.diff).toBeUndefined();
  });
});

describe("compare — 크로스 포맷 (JSON ↔ XML)", () => {
  it("구조가 같으면 값 차이만 잡는다", () => {
    // XML 스칼라는 문자열 → 느슨한 타입으로 JSON 숫자와 대조
    const json = '{"root":{"user":{"@id":"1","name":"kim"}}}';
    const xml = '<root><user id="1"><name>kim</name></user></root>';
    const res = compare(json, xml, { options: { looseType: true } });
    expect(res.left.ok && res.right.ok).toBe(true);
    expect(res.diff?.summary.added).toBe(0);
    expect(res.diff?.summary.removed).toBe(0);
    expect(res.diff?.summary.changed).toBe(0);
    expect(res.diff?.summary.typeChanged).toBe(0);
  });

  it("XML 속성이 JSON @키와 매핑된다", () => {
    const res = compare('{"a":{"@id":"1"}}', '<a id="1"/>', { rightFormat: "xml" });
    // XML 루트가 <a>이므로 좌측도 {a:...} 구조와 대조됨
    expect(res.left.ok && res.right.ok).toBe(true);
  });

  it("값이 다른 크로스 포맷에서 changed를 잡는다", () => {
    const res = compare('{"root":{"name":"kim"}}', "<root><name>lee</name></root>");
    expect(res.diff?.summary.changed).toBe(1);
  });
});

describe("parseInput", () => {
  it("포맷을 명시해 파싱한다", () => {
    expect(parseInput('{"a":1}', "json").ok).toBe(true);
    expect(parseInput("<a/>", "xml").ok).toBe(true);
  });
});
