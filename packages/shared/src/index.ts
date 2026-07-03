import { z } from "zod";

/* ───────────────────────── 정규 모델 (Canonical Model) ───────────────────────── */

export type CanonScalar = { readonly t: "scalar"; readonly v: string | number | boolean | null };
export type CanonArray = { readonly t: "array"; readonly items: CanonNode[] };
export type CanonObject = { readonly t: "object"; readonly entries: Record<string, CanonNode> };
export type CanonNode = CanonScalar | CanonArray | CanonObject;
export type NodeKind = CanonNode["t"];

/* ───────────────────────── 포맷 ───────────────────────── */

export const FormatSchema = z.enum(["json", "xml", "csv"]);
export type Format = z.infer<typeof FormatSchema>;

/* ───────────────────────── 비교 옵션 ───────────────────────── */

export const ArrayModeSchema = z.enum(["ordered", "multiset"]);
export type ArrayMode = z.infer<typeof ArrayModeSchema>;

export const CompareOptionsSchema = z.object({
  /** 배열 비교: 순서 유지(ordered) vs 값 기준 다중집합(multiset). */
  arrayMode: ArrayModeSchema.default("ordered"),
  /** 느슨한 타입: "123"과 123을 동등 취급. */
  looseType: z.boolean().default(false),
  /** 문자열 대소문자 무시. */
  ignoreCase: z.boolean().default(false),
  /** 숫자 허용오차 ε (|a-b| ≤ ε → 동등). */
  numberEpsilon: z.number().min(0).default(0),
  /** XML 텍스트 공백 트림. */
  trimWhitespace: z.boolean().default(true),
  /** XML 네임스페이스 접두사 제거. */
  ignoreXmlNamespace: z.boolean().default(false),
  /** 단일 #text 요소를 스칼라로 축약. */
  collapseTextNodes: z.boolean().default(true),
  /** CSV 첫 행을 헤더로 사용해 행 객체 배열로 만든다. */
  csvHasHeader: z.boolean().default(true),
  /** 무시할 경로 glob 패턴 (예: "*.timestamp"). */
  ignorePaths: z.array(z.string()).default([]),
  /** 변화 없는 경로도 결과에 포함. */
  includeUnchanged: z.boolean().default(false),
});
export type CompareOptions = z.infer<typeof CompareOptionsSchema>;

export const defaultCompareOptions: CompareOptions = CompareOptionsSchema.parse({});

export function parseCompareOptions(input: unknown): CompareOptions {
  return CompareOptionsSchema.parse(input ?? {});
}

/* ───────────────────────── 파싱 결과 ───────────────────────── */

export interface ParseError {
  readonly message: string;
  readonly line?: number;
  readonly column?: number;
}

export type ParseResult =
  | { readonly ok: true; readonly format: Format; readonly node: CanonNode }
  | { readonly ok: false; readonly format: Format; readonly error: ParseError };

/* ───────────────────────── Diff ───────────────────────── */

export const DIFF_KINDS = ["added", "removed", "changed", "type-changed", "unchanged"] as const;
export type DiffKind = (typeof DIFF_KINDS)[number];

export interface DiffEntry {
  readonly path: string;
  readonly kind: DiffKind;
  readonly left?: unknown;
  readonly right?: unknown;
  readonly leftType?: NodeKind | "absent";
  readonly rightType?: NodeKind | "absent";
}

export interface DiffSummary {
  added: number;
  removed: number;
  changed: number;
  typeChanged: number;
  unchanged: number;
}

export interface DiffResult {
  readonly entries: DiffEntry[];
  readonly summary: DiffSummary;
}

/* ───────────────────────── IPC 계약 (renderer ↔ main) ───────────────────────── */

export const OpenedFileSchema = z.object({
  path: z.string(),
  name: z.string(),
  content: z.string(),
});
export type OpenedFile = z.infer<typeof OpenedFileSchema>;

export const SaveReportRequestSchema = z.object({
  suggestedName: z.string().min(1),
  content: z.string(),
});
export type SaveReportRequest = z.infer<typeof SaveReportRequestSchema>;

export const SaveReportResultSchema = z.object({
  saved: z.boolean(),
  path: z.string().optional(),
});
export type SaveReportResult = z.infer<typeof SaveReportResultSchema>;

/** preload가 contextBridge로 노출하는 최소 API 표면. */
export interface JuxtaBridge {
  openFile(): Promise<OpenedFile | null>;
  saveReport(req: SaveReportRequest): Promise<SaveReportResult>;
}

export const IPC = {
  openFile: "juxta:open-file",
  saveReport: "juxta:save-report",
} as const;
