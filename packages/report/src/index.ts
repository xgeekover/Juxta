import type { DiffEntry, DiffResult } from "@juxta/shared";

export type ReportFormat = "html" | "markdown" | "csv" | "json";

export interface ReportMeta {
  readonly leftLabel?: string;
  readonly rightLabel?: string;
  readonly generatedAt?: string;
}

const EXT: Record<ReportFormat, string> = {
  html: "html",
  markdown: "md",
  csv: "csv",
  json: "json",
};

const MIME: Record<ReportFormat, string> = {
  html: "text/html",
  markdown: "text/markdown",
  csv: "text/csv",
  json: "application/json",
};

export function fileExtension(format: ReportFormat): string {
  return EXT[format];
}

export function mimeType(format: ReportFormat): string {
  return MIME[format];
}

/** diff 결과를 선택한 포맷의 문자열로 직렬화한다. */
export function toReport(result: DiffResult, format: ReportFormat, meta: ReportMeta = {}): string {
  switch (format) {
    case "json":
      return toJson(result, meta);
    case "csv":
      return toCsv(result);
    case "markdown":
      return toMarkdown(result, meta);
    case "html":
      return toHtml(result, meta);
  }
}

function valueToString(v: unknown): string {
  if (v === undefined) return "";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

function toJson(result: DiffResult, meta: ReportMeta): string {
  return JSON.stringify({ meta, summary: result.summary, entries: result.entries }, null, 2);
}

function csvEscape(s: string): string {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function toCsv(result: DiffResult): string {
  const rows = ["path,kind,left,right"];
  for (const e of result.entries) {
    rows.push(
      [e.path, e.kind, valueToString(e.left), valueToString(e.right)].map(csvEscape).join(","),
    );
  }
  return rows.join("\n");
}

function summaryLine(result: DiffResult): string {
  const s = result.summary;
  return `added ${s.added} · removed ${s.removed} · changed ${s.changed} · type-changed ${s.typeChanged} · unchanged ${s.unchanged}`;
}

function toMarkdown(result: DiffResult, meta: ReportMeta): string {
  const lines: string[] = ["# Juxta diff report", ""];
  if (meta.leftLabel || meta.rightLabel) {
    lines.push(`**${meta.leftLabel ?? "left"}** ↔ **${meta.rightLabel ?? "right"}**`, "");
  }
  lines.push(
    `> ${summaryLine(result)}`,
    "",
    "| path | kind | left | right |",
    "| --- | --- | --- | --- |",
  );
  for (const e of result.entries) {
    lines.push(`| \`${e.path}\` | ${e.kind} | ${mdCell(e.left)} | ${mdCell(e.right)} |`);
  }
  return `${lines.join("\n")}\n`;
}

function mdCell(v: unknown): string {
  const s = valueToString(v).replace(/\|/g, "\\|").replace(/\n/g, " ");
  return s === "" ? "" : `\`${s}\``;
}

function htmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const KIND_COLOR: Record<DiffEntry["kind"], string> = {
  added: "#16a34a",
  removed: "#dc2626",
  changed: "#d97706",
  "type-changed": "#7c3aed",
  unchanged: "#6b7280",
};

function toHtml(result: DiffResult, meta: ReportMeta): string {
  const rows = result.entries
    .map((e) => {
      const color = KIND_COLOR[e.kind];
      return `<tr>
  <td class="path">${htmlEscape(e.path)}</td>
  <td><span class="kind" style="background:${color}">${e.kind}</span></td>
  <td class="val">${htmlEscape(valueToString(e.left))}</td>
  <td class="val">${htmlEscape(valueToString(e.right))}</td>
</tr>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<title>Juxta diff report</title>
<style>
  body { font: 14px -apple-system, system-ui, sans-serif; margin: 24px; color: #111827; }
  h1 { font-size: 18px; }
  .summary { color: #374151; margin: 8px 0 16px; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border: 1px solid #e5e7eb; padding: 6px 10px; text-align: left; vertical-align: top; }
  th { background: #f9fafb; }
  .path { font-family: ui-monospace, monospace; white-space: nowrap; }
  .val { font-family: ui-monospace, monospace; word-break: break-all; }
  .kind { color: #fff; border-radius: 4px; padding: 1px 8px; font-size: 12px; }
</style>
</head>
<body>
<h1>Juxta diff report</h1>
<div class="summary">${htmlEscape(`${meta.leftLabel ?? "left"} ↔ ${meta.rightLabel ?? "right"}`)} — ${htmlEscape(summaryLine(result))}</div>
<table>
<thead><tr><th>path</th><th>kind</th><th>left</th><th>right</th></tr></thead>
<tbody>
${rows}
</tbody>
</table>
</body>
</html>
`;
}
