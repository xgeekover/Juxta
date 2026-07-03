import { describe, expect, it } from "vitest";
import { locatePath } from "./locate";
import { parsePath } from "./path";

describe("parsePath", () => {
  it("키/인덱스/속성을 분해한다", () => {
    expect(parsePath("a.items[0].@id")).toEqual([
      { type: "key", key: "a" },
      { type: "key", key: "items" },
      { type: "index", index: 0 },
      { type: "key", key: "@id" },
    ]);
    expect(parsePath("")).toEqual([]);
    expect(parsePath("[2]")).toEqual([{ type: "index", index: 2 }]);
    expect(parsePath("body.#text")).toEqual([
      { type: "key", key: "body" },
      { type: "key", key: "#text" },
    ]);
  });
});

describe("locatePath — JSON (정확)", () => {
  const json = '{\n  "user": {\n    "name": "kim",\n    "tags": ["a", "b"]\n  }\n}';

  it("중첩 키 위치를 찾는다", () => {
    const span = locatePath(json, "json", "user.name");
    expect(span).not.toBeNull();
    // "name" 값 "kim"은 3번째 줄
    expect(span?.line).toBe(3);
  });

  it("배열 인덱스 위치를 찾는다", () => {
    const span = locatePath(json, "json", "user.tags[1]");
    expect(span).not.toBeNull();
    expect(span?.line).toBe(4);
    // 값 "b"의 오프셋에서 잘라내면 "b"로 시작
    expect(json.slice(span?.offset).startsWith('"b"')).toBe(true);
  });

  it("루트 경로는 전체 값 범위", () => {
    const span = locatePath(json, "json", "");
    expect(span?.offset).toBe(0);
  });

  it("없는 경로는 null", () => {
    expect(locatePath(json, "json", "user.missing")).toBeNull();
    expect(locatePath(json, "json", "user.tags[9]")).toBeNull();
  });

  it("타입 불일치 경로(스칼라에 키 진입)는 null", () => {
    expect(locatePath('{"a":1}', "json", "a.b")).toBeNull();
  });
});

describe("locatePath — XML (best-effort)", () => {
  const xml = '<root>\n  <user id="1">\n    <name>kim</name>\n  </user>\n</root>';

  it("요소 위치를 찾는다", () => {
    const span = locatePath(xml, "xml", "root.user.name");
    expect(span).not.toBeNull();
    expect(span?.line).toBe(3);
  });

  it("속성 위치를 찾는다", () => {
    const span = locatePath(xml, "xml", "root.user.@id");
    expect(span).not.toBeNull();
    expect(xml.slice(span?.offset, (span?.offset ?? 0) + 2)).toBe("id");
  });

  it("네임스페이스 접두사 태그도 찾는다", () => {
    const span = locatePath("<ns:root><a>1</a></ns:root>", "xml", "root.a");
    expect(span).not.toBeNull();
  });

  it("없는 요소는 null", () => {
    expect(locatePath(xml, "xml", "root.nope")).toBeNull();
  });
});
