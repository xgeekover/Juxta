import type { Format } from "@juxta/shared";

/** 앞선 BOM/공백을 제거한 뒤 '<'로 시작하면 XML, 아니면 JSON으로 추정한다. */
export function detectFormat(text: string): Format {
  let s = text;
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  return s.trimStart().startsWith("<") ? "xml" : "json";
}
