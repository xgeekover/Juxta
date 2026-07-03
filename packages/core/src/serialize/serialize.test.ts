import { describe, expect, it } from "vitest";
import { toCanon } from "../canonical/model";
import { compare } from "../index";
import { convert, toXmlString } from "./serialize";

describe("convert — JSON → XML", () => {
  it("단일 루트 객체를 루트 요소로", () => {
    const r = convert('{"user":{"name":"kim","age":30}}', "json", "xml");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.text).toContain("<user>");
      expect(r.text).toContain("<name>kim</name>");
      expect(r.text).toContain("<age>30</age>");
    }
  });

  it("@속성과 #text를 복원한다", () => {
    const r = convert('{"a":{"@id":"1","#text":"hi"}}', "json", "xml");
    if (r.ok) expect(r.text).toContain('<a id="1">');
  });

  it("특수문자를 이스케이프한다", () => {
    const r = convert('{"x":"a<b&c"}', "json", "xml");
    if (r.ok) expect(r.text).toContain("a&lt;b&amp;c");
  });

  it("JSON→XML 왕복이 의미상 동일(loose)", () => {
    const json = '{"order":{"@id":"A1","item":["사과","바나나"]}}';
    const r = convert(json, "json", "xml");
    expect(r.ok).toBe(true);
    if (r.ok) {
      const round = compare(json, r.text, {
        leftFormat: "json",
        rightFormat: "xml",
        options: { looseType: true },
      });
      expect(round.diff?.summary.added).toBe(0);
      expect(round.diff?.summary.removed).toBe(0);
      expect(round.diff?.summary.changed).toBe(0);
    }
  });
});

describe("convert — CSV → JSON", () => {
  it("행 객체 배열 JSON을 만든다", () => {
    const r = convert("id,name\n1,kim\n2,lee", "csv", "json");
    expect(r.ok).toBe(true);
    if (r.ok) {
      const parsed = JSON.parse(r.text);
      expect(parsed).toEqual([
        { id: "1", name: "kim" },
        { id: "2", name: "lee" },
      ]);
    }
  });
});

describe("convert — 기타 조합", () => {
  it("XML → JSON", () => {
    const r = convert("<user><name>kim</name></user>", "xml", "json");
    if (r.ok) expect(JSON.parse(r.text)).toEqual({ user: { name: "kim" } });
  });

  it("JSON 배열 → CSV", () => {
    const r = convert('[{"id":1,"name":"kim"},{"id":2,"name":"lee"}]', "json", "csv");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.text).toBe("id,name\n1,kim\n2,lee");
  });

  it("객체를 CSV로 변환하면 오류", () => {
    const r = convert('{"a":1}', "json", "csv");
    expect(r.ok).toBe(false);
  });

  it("배열의 배열 → CSV (헤더 없음)", () => {
    const r = convert("[[1,2],[3,4]]", "json", "csv");
    if (r.ok) expect(r.text).toBe("1,2\n3,4");
  });

  it("빈 값/null은 self-close, 속성만 있으면 self-close", () => {
    const empty = convert('{"a":null}', "json", "xml");
    if (empty.ok) expect(empty.text).toContain("<a/>");
    const attrOnly = convert('{"a":{"@id":"1"}}', "json", "xml");
    if (attrOnly.ok) expect(attrOnly.text).toContain('<a id="1"/>');
  });

  it("CSV 셀에 쉼표가 있으면 따옴표로 감싼다", () => {
    const r = convert('[{"v":"a,b"}]', "json", "csv");
    if (r.ok) expect(r.text).toContain('"a,b"');
  });

  it("파싱 실패 시 오류를 반환", () => {
    const r = convert("{bad}", "json", "xml");
    expect(r.ok).toBe(false);
  });
});

describe("toXmlString — 루트 형태", () => {
  it("최상위 배열은 <root><item> 래핑", () => {
    const xml = toXmlString(toCanon([1, 2]));
    expect(xml).toContain("<root>");
    expect(xml).toContain("<item>1</item>");
  });
  it("단일 키+배열 값은 root로 감싼다", () => {
    const xml = toXmlString(toCanon({ rows: [{ a: 1 }, { a: 2 }] }));
    expect(xml).toContain("<root>");
    expect(xml).toContain("<rows>");
  });
});
