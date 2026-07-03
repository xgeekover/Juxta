import type { Format } from "@juxta/shared";

/**
 * 입력 포맷을 추정한다.
 * '<' → xml, '{'/'['/'"'/JSON 스칼라 → json, 첫 줄에 구분자가 있으면 → csv.
 */
export function detectFormat(text: string): Format {
  let s = text;
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  s = s.trimStart();
  if (s === "") return "json";
  if (s.startsWith("<")) return "xml";
  if (s.startsWith("{") || s.startsWith("[") || s.startsWith('"')) return "json";

  const firstLine = s.split(/\r?\n/, 1)[0] ?? "";
  const looksTabular = /[,\t;]/.test(firstLine);
  // JSON 스칼라(숫자/불리언/null)이면서 구분자가 없으면 json
  if (!looksTabular && /^(true|false|null|-?\d)/.test(s)) return "json";
  return looksTabular ? "csv" : "json";
}
