import type { CompareOptions, DiffResult, Format, ParseResult } from "@juxta/shared";
import { parseCompareOptions } from "@juxta/shared";
import { diff } from "./diff/diff";
import { parseCsv } from "./parse/csv";
import { detectFormat } from "./parse/detect";
import { parseJson } from "./parse/json";
import { parseXml } from "./parse/xml";

export type {
  CanonNode,
  CompareOptions,
  DiffEntry,
  DiffKind,
  DiffResult,
  DiffSummary,
  Format,
  ParseResult,
} from "@juxta/shared";
export {
  CompareOptionsSchema,
  defaultCompareOptions,
  FormatSchema,
  parseCompareOptions,
} from "@juxta/shared";
export { materialize, toCanon, xmlToCanon } from "./canonical/model";
export { diff, nodesEqual } from "./diff/diff";
export { globToRegExp, makeIgnoreMatcher } from "./diff/glob";
export { locatePath, type SourceSpan } from "./locate/locate";
export { type PathSeg, parsePath } from "./locate/path";
export { parseCsv, parseCsvRows } from "./parse/csv";
export { detectFormat } from "./parse/detect";
export { parseJson } from "./parse/json";
export { parseXml } from "./parse/xml";
export {
  type ConvertResult,
  convert,
  serialize,
  toCsvString,
  toJsonString,
  toXmlString,
} from "./serialize/serialize";

/** 단일 입력을 지정 포맷으로 파싱한다. */
export function parseInput(
  text: string,
  format: Format,
  options?: Partial<CompareOptions>,
): ParseResult {
  const opts = parseCompareOptions(options);
  if (format === "xml") return parseXml(text, opts);
  if (format === "csv") return parseCsv(text, opts);
  return parseJson(text);
}

export interface CompareResult {
  readonly left: ParseResult;
  readonly right: ParseResult;
  /** 양쪽 파싱 성공 시에만 존재. */
  readonly diff?: DiffResult;
}

export interface CompareArgs {
  leftFormat?: Format;
  rightFormat?: Format;
  options?: Partial<CompareOptions>;
}

/**
 * 좌/우 텍스트를 파싱·비교한다. 포맷 미지정 시 자동 감지한다.
 * 양쪽이 모두 파싱되면 `diff`를 포함해 반환한다.
 */
export function compare(
  leftText: string,
  rightText: string,
  args: CompareArgs = {},
): CompareResult {
  const options = parseCompareOptions(args.options);
  const leftFormat = args.leftFormat ?? detectFormat(leftText);
  const rightFormat = args.rightFormat ?? detectFormat(rightText);
  const left = parseInput(leftText, leftFormat, options);
  const right = parseInput(rightText, rightFormat, options);
  if (left.ok && right.ok) {
    return { left, right, diff: diff(left.node, right.node, options) };
  }
  return { left, right };
}
