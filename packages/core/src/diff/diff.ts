import type {
  CanonNode,
  CompareOptions,
  DiffEntry,
  DiffKind,
  DiffResult,
  DiffSummary,
} from "@juxta/shared";
import { materialize } from "../canonical/model";
import { makeIgnoreMatcher } from "./glob";

type Scalar = string | number | boolean | null;
type Emit = (entry: DiffEntry) => void;
type Ignore = (path: string) => boolean;

/**
 * 두 정규 모델을 키 경로 기준으로 비교해 DiffEntry 목록과 요약을 산출한다.
 * 동일 입력·옵션 → 동일 출력 (결정적): 객체 키는 정렬 순서로 순회한다.
 */
export function diff(left: CanonNode, right: CanonNode, options: CompareOptions): DiffResult {
  const entries: DiffEntry[] = [];
  const summary: DiffSummary = { added: 0, removed: 0, changed: 0, typeChanged: 0, unchanged: 0 };
  const ignored = makeIgnoreMatcher(options.ignorePaths);

  const emit: Emit = (entry) => {
    bump(summary, entry.kind);
    if (entry.kind === "unchanged" && !options.includeUnchanged) return;
    entries.push(entry);
  };

  walk("", left, right, options, ignored, emit);
  return { entries, summary };
}

function bump(summary: DiffSummary, kind: DiffKind): void {
  if (kind === "added") summary.added++;
  else if (kind === "removed") summary.removed++;
  else if (kind === "changed") summary.changed++;
  else if (kind === "type-changed") summary.typeChanged++;
  else summary.unchanged++;
}

function walk(
  path: string,
  left: CanonNode,
  right: CanonNode,
  opts: CompareOptions,
  ignored: Ignore,
  emit: Emit,
): void {
  if (path !== "" && ignored(path)) return;

  if (left.t === "object" && right.t === "object") {
    walkObject(path, left.entries, right.entries, opts, ignored, emit);
    return;
  }
  if (left.t === "array" && right.t === "array") {
    walkArray(path, left.items, right.items, opts, ignored, emit);
    return;
  }
  if (left.t === "scalar" && right.t === "scalar") {
    emit(compareScalar(path, left.v, right.v, opts));
    return;
  }
  // 구조 타입이 다름 (스칼라 vs 컨테이너, 객체 vs 배열) → type-changed
  emit({
    path,
    kind: "type-changed",
    left: materialize(left),
    right: materialize(right),
    leftType: left.t,
    rightType: right.t,
  });
}

function compareScalar(path: string, a: Scalar, b: Scalar, opts: CompareOptions): DiffEntry {
  const base = { path, left: a, right: b, leftType: "scalar", rightType: "scalar" } as const;
  if (scalarEqual(a, b, opts)) return { ...base, kind: "unchanged" };
  if (!opts.looseType && jsType(a) !== jsType(b)) return { ...base, kind: "type-changed" };
  return { ...base, kind: "changed" };
}

function walkObject(
  path: string,
  left: Record<string, CanonNode>,
  right: Record<string, CanonNode>,
  opts: CompareOptions,
  ignored: Ignore,
  emit: Emit,
): void {
  const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
  for (const key of keys) {
    const childPath = joinKey(path, key);
    if (ignored(childPath)) continue;
    const hasL = Object.hasOwn(left, key);
    const hasR = Object.hasOwn(right, key);
    if (!hasL) emitPresence(childPath, "added", right[key], emit);
    else if (!hasR) emitPresence(childPath, "removed", left[key], emit);
    else walk(childPath, left[key], right[key], opts, ignored, emit);
  }
}

function walkArray(
  path: string,
  left: CanonNode[],
  right: CanonNode[],
  opts: CompareOptions,
  ignored: Ignore,
  emit: Emit,
): void {
  if (opts.arrayMode === "multiset") {
    walkArrayMultiset(path, left, right, opts, emit);
    return;
  }
  const max = Math.max(left.length, right.length);
  for (let i = 0; i < max; i++) {
    const childPath = `${path}[${i}]`;
    if (ignored(childPath)) continue;
    const l = i < left.length ? left[i] : undefined;
    const r = i < right.length ? right[i] : undefined;
    if (l === undefined) emitPresence(childPath, "added", r as CanonNode, emit);
    else if (r === undefined) emitPresence(childPath, "removed", l, emit);
    else walk(childPath, l, r, opts, ignored, emit);
  }
}

function walkArrayMultiset(
  path: string,
  left: CanonNode[],
  right: CanonNode[],
  opts: CompareOptions,
  emit: Emit,
): void {
  const used = new Array<boolean>(right.length).fill(false);
  for (let i = 0; i < left.length; i++) {
    const l = left[i];
    let match = -1;
    for (let j = 0; j < right.length; j++) {
      if (!used[j] && nodesEqual(l, right[j], opts)) {
        match = j;
        break;
      }
    }
    if (match >= 0) {
      used[match] = true;
      emit({ path: `${path}[${i}]`, kind: "unchanged", leftType: l.t, rightType: l.t });
    } else {
      emitPresence(`${path}[${i}]`, "removed", l, emit);
    }
  }
  for (let j = 0; j < right.length; j++) {
    if (!used[j]) emitPresence(`${path}[${j}]`, "added", right[j], emit);
  }
}

function emitPresence(path: string, kind: "added" | "removed", node: CanonNode, emit: Emit): void {
  const value = materialize(node);
  if (kind === "added") {
    emit({ path, kind, right: value, leftType: "absent", rightType: node.t });
  } else {
    emit({ path, kind, left: value, leftType: node.t, rightType: "absent" });
  }
}

/* ───────────────────────── 스칼라/노드 동등성 ───────────────────────── */

function scalarEqual(a: Scalar, b: Scalar, opts: CompareOptions): boolean {
  if (a === b) return true;
  if (typeof a === "number" && typeof b === "number") {
    if (opts.numberEpsilon > 0 && Math.abs(a - b) <= opts.numberEpsilon) return true;
  }
  if (opts.ignoreCase && typeof a === "string" && typeof b === "string") {
    if (a.toLowerCase() === b.toLowerCase()) return true;
  }
  if (opts.looseType) return looseEqual(a, b, opts);
  return false;
}

function looseEqual(a: Scalar, b: Scalar, opts: CompareOptions): boolean {
  const an = toNumber(a);
  const bn = toNumber(b);
  if (an !== null && bn !== null) {
    if (an === bn) return true;
    if (opts.numberEpsilon > 0 && Math.abs(an - bn) <= opts.numberEpsilon) return true;
  }
  let as = a === null ? "null" : String(a);
  let bs = b === null ? "null" : String(b);
  if (opts.ignoreCase) {
    as = as.toLowerCase();
    bs = bs.toLowerCase();
  }
  return as === bs;
}

function toNumber(v: Scalar): number | null {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v))) return Number(v);
  return null;
}

function jsType(v: Scalar): string {
  return v === null ? "null" : typeof v;
}

/** 옵션을 반영한 노드 깊은 동등성 (다중집합 매칭에 사용). */
export function nodesEqual(a: CanonNode, b: CanonNode, opts: CompareOptions): boolean {
  if (a.t === "scalar" && b.t === "scalar") return scalarEqual(a.v, b.v, opts);
  if (a.t === "array" && b.t === "array") {
    if (a.items.length !== b.items.length) return false;
    if (opts.arrayMode === "multiset") return multisetEqual(a.items, b.items, opts);
    return a.items.every((x, i) => nodesEqual(x, b.items[i], opts));
  }
  if (a.t === "object" && b.t === "object") {
    const ak = Object.keys(a.entries);
    const bk = Object.keys(b.entries);
    if (ak.length !== bk.length) return false;
    return ak.every(
      (k) => Object.hasOwn(b.entries, k) && nodesEqual(a.entries[k], b.entries[k], opts),
    );
  }
  return false;
}

function multisetEqual(a: CanonNode[], b: CanonNode[], opts: CompareOptions): boolean {
  const used = new Array<boolean>(b.length).fill(false);
  for (const x of a) {
    let found = -1;
    for (let j = 0; j < b.length; j++) {
      if (!used[j] && nodesEqual(x, b[j], opts)) {
        found = j;
        break;
      }
    }
    if (found < 0) return false;
    used[found] = true;
  }
  return true;
}

function joinKey(parent: string, key: string): string {
  return parent === "" ? key : `${parent}.${key}`;
}
