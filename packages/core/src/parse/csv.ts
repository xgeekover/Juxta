import type { CanonNode, CompareOptions, ParseResult } from "@juxta/shared";

/** 구분자를 첫 줄에서 추정한다 (콤마 우선, 없으면 탭/세미콜론). */
function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  if (firstLine.includes(",")) return ",";
  if (firstLine.includes("\t")) return "\t";
  if (firstLine.includes(";")) return ";";
  return ",";
}

/** RFC 4180 스타일 CSV를 행/열 문자열 2차원 배열로 파싱한다. */
export function parseCsvRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  const n = text.length;

  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
  };

  while (i < n) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === delimiter) {
      pushField();
      i++;
      continue;
    }
    if (c === "\n") {
      pushRow();
      i++;
      continue;
    }
    if (c === "\r") {
      // \r\n 또는 단독 \r 모두 줄바꿈으로 처리
      pushRow();
      i += text[i + 1] === "\n" ? 2 : 1;
      continue;
    }
    field += c;
    i++;
  }
  // 마지막 필드/행 (파일이 개행으로 안 끝난 경우)
  if (field !== "" || row.length > 0) pushRow();
  return rows;
}

export function parseCsv(text: string, options: CompareOptions): ParseResult {
  if (text.trim() === "") {
    return { ok: false, format: "csv", error: { message: "빈 CSV 입력" } };
  }
  const delimiter = detectDelimiter(text);
  const rows = parseCsvRows(text, delimiter);
  if (rows.length === 0) {
    return { ok: false, format: "csv", error: { message: "행이 없습니다" } };
  }

  let node: CanonNode;
  if (options.csvHasHeader) {
    const header = rows[0];
    const items: CanonNode[] = rows.slice(1).map((cols) => {
      const entries: Record<string, CanonNode> = {};
      header.forEach((key, idx) => {
        entries[key] = { t: "scalar", v: cols[idx] ?? "" };
      });
      return { t: "object", entries };
    });
    node = { t: "array", items };
  } else {
    const items: CanonNode[] = rows.map((cols) => ({
      t: "array",
      items: cols.map((v) => ({ t: "scalar", v }) as CanonNode),
    }));
    node = { t: "array", items };
  }

  return { ok: true, format: "csv", node };
}
