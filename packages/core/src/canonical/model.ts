import type { CanonNode } from "@juxta/shared";

/** JSON 값을 정규 모델로 변환한다 (JSON은 자연 대응). */
export function toCanon(value: unknown): CanonNode {
  if (value === null || value === undefined) return { t: "scalar", v: null };
  if (Array.isArray(value)) return { t: "array", items: value.map(toCanon) };
  if (typeof value === "object") {
    const src = value as Record<string, unknown>;
    const entries: Record<string, CanonNode> = {};
    for (const key of Object.keys(src)) entries[key] = toCanon(src[key]);
    return { t: "object", entries };
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return { t: "scalar", v: value };
  }
  // 함수/심볼/bigint 등은 문자열로 강등
  return { t: "scalar", v: String(value) };
}

/**
 * XML 파서(fast-xml-parser) 출력을 정규 모델로 변환한다.
 * collapse=true면 단일 `#text` 키만 가진 객체를 스칼라로 축약한다.
 */
export function xmlToCanon(value: unknown, collapse: boolean): CanonNode {
  if (value === null || value === undefined) return { t: "scalar", v: null };
  if (Array.isArray(value)) {
    return { t: "array", items: value.map((v) => xmlToCanon(v, collapse)) };
  }
  if (typeof value === "object") {
    const src = value as Record<string, unknown>;
    const keys = Object.keys(src);
    if (collapse && keys.length === 1 && keys[0] === "#text") {
      return xmlToCanon(src["#text"], collapse);
    }
    const entries: Record<string, CanonNode> = {};
    for (const key of keys) entries[key] = xmlToCanon(src[key], collapse);
    return { t: "object", entries };
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return { t: "scalar", v: value };
  }
  return { t: "scalar", v: String(value) };
}

/** 정규 모델을 일반 JS 값으로 복원한다 (표시/리포트용). */
export function materialize(node: CanonNode): unknown {
  switch (node.t) {
    case "scalar":
      return node.v;
    case "array":
      return node.items.map(materialize);
    case "object": {
      const out: Record<string, unknown> = {};
      for (const key of Object.keys(node.entries)) out[key] = materialize(node.entries[key]);
      return out;
    }
  }
}
