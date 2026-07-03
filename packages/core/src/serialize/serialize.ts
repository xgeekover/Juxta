import type { CanonNode, CompareOptions, Format } from "@juxta/shared";
import { parseCompareOptions } from "@juxta/shared";
import { materialize } from "../canonical/model";
import { parseCsv } from "../parse/csv";
import { parseJson } from "../parse/json";
import { parseXml } from "../parse/xml";

export type ConvertResult = { ok: true; text: string } | { ok: false; error: string };

/* ───────────────────────── JSON ───────────────────────── */

export function toJsonString(node: CanonNode): string {
  return JSON.stringify(materialize(node), null, 2);
}

/* ───────────────────────── XML ───────────────────────── */

function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeAttr(s: string): string {
  return escapeText(s).replace(/"/g, "&quot;");
}

function renderElement(tag: string, node: CanonNode, depth: number): string {
  const pad = "  ".repeat(depth);
  if (node.t === "array") {
    // 배열은 같은 태그를 반복한다.
    return node.items.map((item) => renderElement(tag, item, depth)).join("\n");
  }
  if (node.t === "scalar") {
    if (node.v === null || node.v === "") return `${pad}<${tag}/>`;
    return `${pad}<${tag}>${escapeText(String(node.v))}</${tag}>`;
  }
  // object
  let attrs = "";
  let text: string | null = null;
  const children: string[] = [];
  for (const key of Object.keys(node.entries)) {
    const child = node.entries[key];
    if (key.startsWith("@") && child.t === "scalar") {
      attrs += ` ${key.slice(1)}="${escapeAttr(String(child.v ?? ""))}"`;
    } else if (key === "#text" && child.t === "scalar") {
      text = escapeText(String(child.v ?? ""));
    } else {
      children.push(renderElement(key, child, depth + 1));
    }
  }
  if (children.length === 0) {
    if (text === null) return `${pad}<${tag}${attrs}/>`;
    return `${pad}<${tag}${attrs}>${text}</${tag}>`;
  }
  const textLine = text !== null ? `\n${"  ".repeat(depth + 1)}${text}` : "";
  return `${pad}<${tag}${attrs}>${textLine}\n${children.join("\n")}\n${pad}</${tag}>`;
}

export function toXmlString(node: CanonNode): string {
  const decl = '<?xml version="1.0" encoding="UTF-8"?>\n';
  if (node.t === "object") {
    const keys = Object.keys(node.entries);
    // 단일 키 + 비배열이면 그 키를 루트 요소로 쓴다.
    if (keys.length === 1 && node.entries[keys[0]].t !== "array") {
      return decl + renderElement(keys[0], node.entries[keys[0]], 0);
    }
    return decl + renderElement("root", node, 0);
  }
  if (node.t === "array") {
    const items = node.items.map((it) => renderElement("item", it, 1)).join("\n");
    return `${decl}<root>\n${items}\n</root>`;
  }
  return decl + renderElement("root", node, 0);
}

/* ───────────────────────── CSV ───────────────────────── */

function csvEscape(s: string): string {
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}
function cellOf(node: CanonNode | undefined): string {
  if (node === undefined) return "";
  if (node.t === "scalar") return node.v === null ? "" : String(node.v);
  return JSON.stringify(materialize(node));
}

export function toCsvString(node: CanonNode): ConvertResult {
  if (node.t !== "array") {
    return { ok: false, error: "CSV로 변환하려면 최상위가 배열이어야 합니다." };
  }
  const items = node.items;
  if (items.length > 0 && items.every((i) => i.t === "object")) {
    const header: string[] = [];
    for (const item of items) {
      if (item.t === "object") {
        for (const key of Object.keys(item.entries)) {
          if (!header.includes(key)) header.push(key);
        }
      }
    }
    const lines = [header.map(csvEscape).join(",")];
    for (const item of items) {
      if (item.t === "object") {
        lines.push(header.map((k) => csvEscape(cellOf(item.entries[k]))).join(","));
      }
    }
    return { ok: true, text: lines.join("\n") };
  }
  if (items.every((i) => i.t === "array")) {
    const lines = items.map((row) =>
      row.t === "array" ? row.items.map((c) => csvEscape(cellOf(c))).join(",") : "",
    );
    return { ok: true, text: lines.join("\n") };
  }
  return { ok: false, error: "CSV 변환은 객체 배열 또는 배열의 배열만 지원합니다." };
}

/* ───────────────────────── 통합 ───────────────────────── */

export function serialize(node: CanonNode, format: Format): ConvertResult {
  if (format === "json") return { ok: true, text: toJsonString(node) };
  if (format === "xml") return { ok: true, text: toXmlString(node) };
  return toCsvString(node);
}

/** 한 포맷의 텍스트를 다른 포맷 텍스트로 변환한다 (정규 모델 경유). */
export function convert(
  text: string,
  from: Format,
  to: Format,
  options?: Partial<CompareOptions>,
): ConvertResult {
  const opts = parseCompareOptions(options);
  const parsed =
    from === "xml" ? parseXml(text, opts) : from === "csv" ? parseCsv(text, opts) : parseJson(text);
  if (!parsed.ok) return { ok: false, error: parsed.error.message };
  return serialize(parsed.node, to);
}
