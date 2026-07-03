import type { Format } from "@juxta/shared";
import { type PathSeg, parsePath } from "./path";

/** 1-based 소스 위치 범위 (에디터 하이라이트용). */
export interface SourceSpan {
  readonly offset: number;
  readonly length: number;
  readonly line: number;
  readonly column: number;
  readonly endLine: number;
  readonly endColumn: number;
}

/**
 * 키 경로가 원문에서 위치하는 곳을 찾는다.
 * JSON은 위치추적 스캐너로 정확히, XML은 토큰 탐색으로 best-effort(중첩/인덱스 근사).
 */
export function locatePath(text: string, format: Format, path: string): SourceSpan | null {
  const segs = parsePath(path);
  return format === "xml" ? locateXml(text, segs) : locateJson(text, segs);
}

function lineCol(text: string, offset: number): { line: number; column: number } {
  let line = 1;
  let column = 1;
  const end = Math.min(offset, text.length);
  for (let i = 0; i < end; i++) {
    if (text[i] === "\n") {
      line++;
      column = 1;
    } else {
      column++;
    }
  }
  return { line, column };
}

function toSpan(text: string, start: number, end: number): SourceSpan {
  const s = lineCol(text, start);
  const e = lineCol(text, end);
  return {
    offset: start,
    length: Math.max(0, end - start),
    line: s.line,
    column: s.column,
    endLine: e.line,
    endColumn: e.column,
  };
}

/* ───────────────────────── JSON (정확) ───────────────────────── */

class JsonScanner {
  i = 0;
  constructor(readonly t: string) {}

  ws(): void {
    while (this.i < this.t.length && " \t\n\r".includes(this.t[this.i] ?? "")) this.i++;
  }

  navigate(segs: PathSeg[]): [number, number] | null {
    this.ws();
    const start = this.i;
    const ch = this.t[this.i];
    if (segs.length === 0) {
      this.skipValue();
      return [start, this.i];
    }
    const seg = segs[0];
    if (ch === "{" && seg.type === "key") return this.navObject(seg.key, segs.slice(1));
    if (ch === "[" && seg.type === "index") return this.navArray(seg.index, segs.slice(1));
    return null;
  }

  navObject(key: string, rest: PathSeg[]): [number, number] | null {
    this.i++; // {
    while (this.i < this.t.length) {
      this.ws();
      if (this.t[this.i] === "}") return null;
      if (this.t[this.i] !== '"') return null;
      const k = this.readString();
      this.ws();
      if (this.t[this.i] !== ":") return null;
      this.i++; // :
      if (k === key) return this.navigate(rest);
      this.skipValue();
      this.ws();
      if (this.t[this.i] === ",") {
        this.i++;
        continue;
      }
      return null;
    }
    return null;
  }

  navArray(index: number, rest: PathSeg[]): [number, number] | null {
    this.i++; // [
    let idx = 0;
    while (this.i < this.t.length) {
      this.ws();
      if (this.t[this.i] === "]") return null;
      if (idx === index) return this.navigate(rest);
      this.skipValue();
      this.ws();
      if (this.t[this.i] === ",") {
        this.i++;
        idx++;
        continue;
      }
      return null;
    }
    return null;
  }

  skipValue(): void {
    this.ws();
    const ch = this.t[this.i];
    if (ch === '"') {
      this.readString();
      return;
    }
    if (ch === "{") {
      this.skipContainer("{", "}");
      return;
    }
    if (ch === "[") {
      this.skipContainer("[", "]");
      return;
    }
    while (this.i < this.t.length && !",}] \t\n\r".includes(this.t[this.i] ?? "")) this.i++;
  }

  skipContainer(open: string, close: string): void {
    let depth = 0;
    while (this.i < this.t.length) {
      const c = this.t[this.i];
      if (c === '"') {
        this.readString();
        continue;
      }
      if (c === open) depth++;
      else if (c === close) {
        depth--;
        this.i++;
        if (depth === 0) return;
        continue;
      }
      this.i++;
    }
  }

  readString(): string {
    this.i++; // opening quote
    let out = "";
    while (this.i < this.t.length) {
      const c = this.t[this.i] ?? "";
      if (c === "\\") {
        out += this.t[this.i + 1] ?? "";
        this.i += 2;
        continue;
      }
      if (c === '"') {
        this.i++;
        return out;
      }
      out += c;
      this.i++;
    }
    return out;
  }
}

function locateJson(text: string, segs: PathSeg[]): SourceSpan | null {
  const scanner = new JsonScanner(text);
  const span = scanner.navigate(segs);
  return span ? toSpan(text, span[0], span[1]) : null;
}

/* ───────────────────────── XML (best-effort) ───────────────────────── */

function escapeReg(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function findTag(text: string, name: string, from: number): number {
  const re = new RegExp(`<(?:[\\w.-]+:)?${escapeReg(name)}\\b`);
  const rel = text.slice(from).search(re);
  return rel < 0 ? -1 : from + rel;
}

function locateXml(text: string, segs: PathSeg[]): SourceSpan | null {
  let cursor = 0;
  let lastOpen = -1;
  for (let s = 0; s < segs.length; s++) {
    const seg = segs[s];
    if (seg.type === "index") continue; // 배열 인덱스는 근사(무시)
    const key = seg.key;
    const isLast = s === segs.length - 1;

    if (key === "#text") {
      const gt = text.indexOf(">", lastOpen < 0 ? 0 : lastOpen);
      if (gt < 0) return null;
      return toSpan(text, gt + 1, Math.min(gt + 2, text.length));
    }
    if (key.startsWith("@")) {
      const attr = key.slice(1);
      const tagEnd = text.indexOf(">", lastOpen < 0 ? 0 : lastOpen);
      const region = text.slice(lastOpen < 0 ? 0 : lastOpen, tagEnd < 0 ? text.length : tagEnd);
      const rel = region.search(new RegExp(`\\b${escapeReg(attr)}\\s*=`));
      if (rel < 0) return null;
      const off = (lastOpen < 0 ? 0 : lastOpen) + rel;
      return toSpan(text, off, off + attr.length);
    }

    const idx = findTag(text, key, cursor);
    if (idx < 0) return null;
    lastOpen = idx;
    cursor = idx + 1;
    if (isLast) return toSpan(text, idx, idx + 1 + key.length);
  }
  return lastOpen >= 0 ? toSpan(text, lastOpen, lastOpen + 1) : null;
}
