import { defaultCompareOptions } from "@juxta/shared";
import { describe, expect, it } from "vitest";
import { detectFormat } from "./detect";
import { parseJson } from "./json";
import { parseXml } from "./xml";

describe("detectFormat", () => {
  it("'<'로 시작하면 xml", () => {
    expect(detectFormat("<root/>")).toBe("xml");
    expect(detectFormat("  \n <root/>")).toBe("xml");
  });
  it("그 외는 json", () => {
    expect(detectFormat('{"a":1}')).toBe("json");
    expect(detectFormat("[1,2]")).toBe("json");
    expect(detectFormat('"hello"')).toBe("json");
  });
  it("BOM을 무시한다", () => {
    expect(detectFormat("﻿<root/>")).toBe("xml");
  });
});

describe("parseJson", () => {
  it("유효 JSON을 파싱한다", () => {
    const res = parseJson('{"a":1}');
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.node).toEqual({ t: "object", entries: { a: { t: "scalar", v: 1 } } });
  });

  it("유효하지 않으면 오류와 위치를 반환한다", () => {
    const res = parseJson('{"a":}');
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.message.length).toBeGreaterThan(0);
      // 위치가 파싱되면 라인/컬럼이 존재
      if (res.error.line !== undefined) expect(res.error.line).toBeGreaterThanOrEqual(1);
    }
  });

  it("여러 줄 입력의 오류 위치를 라인/컬럼으로 변환한다", () => {
    const res = parseJson('{\n  "a": 1,\n  "b": bad\n}');
    expect(res.ok).toBe(false);
    if (!res.ok && res.error.line !== undefined) {
      expect(res.error.line).toBeGreaterThanOrEqual(2);
    }
  });

  it("위치 정보 없는 오류(빈 입력)도 메시지를 반환한다", () => {
    const res = parseJson("");
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.message.length).toBeGreaterThan(0);
  });
});

describe("parseXml", () => {
  const opts = defaultCompareOptions;

  it("속성/텍스트/중첩을 파싱한다", () => {
    const res = parseXml('<root><a id="1">x</a></root>', opts);
    expect(res.ok).toBe(true);
    if (res.ok && res.node.t === "object") {
      const root = res.node.entries.root;
      expect(root.t).toBe("object");
    }
  });

  it("동일 태그 반복을 배열로 만든다", () => {
    const res = parseXml("<root><item>1</item><item>2</item></root>", opts);
    expect(res.ok).toBe(true);
    if (res.ok && res.node.t === "object") {
      const root = res.node.entries.root;
      if (root.t === "object") expect(root.entries.item.t).toBe("array");
    }
  });

  it("네임스페이스 무시 옵션이 접두사를 제거한다", () => {
    const res = parseXml("<ns:a>1</ns:a>", { ...opts, ignoreXmlNamespace: true });
    expect(res.ok).toBe(true);
    if (res.ok && res.node.t === "object") expect(Object.keys(res.node.entries)).toContain("a");
  });

  it("유효하지 않은 XML은 오류를 반환한다", () => {
    const res = parseXml("<root><a></root>", opts);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.message.length).toBeGreaterThan(0);
  });
});
