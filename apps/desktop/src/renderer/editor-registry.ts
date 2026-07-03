import type { SourceSpan } from "@juxta/core";
import type { editor } from "monaco-editor";

type Side = "left" | "right";

const editors: Partial<Record<Side, editor.IStandaloneCodeEditor>> = {};
const decorations: Partial<Record<Side, string[]>> = {};

export function registerEditor(side: Side, instance: editor.IStandaloneCodeEditor): void {
  editors[side] = instance;
}

/** 지정 side 에디터에서 소스 범위로 스크롤·선택·하이라이트한다 (REQ-032). */
export function revealSpan(side: Side, span: SourceSpan): void {
  const ed = editors[side];
  if (!ed) return;
  const range = {
    startLineNumber: span.line,
    startColumn: span.column,
    endLineNumber: span.endLine,
    endColumn: Math.max(span.endColumn, span.column + 1),
  };
  ed.revealRangeInCenter(range);
  ed.setSelection(range);
  decorations[side] = ed.deltaDecorations(decorations[side] ?? [], [
    { range, options: { inlineClassName: "juxta-hl-inline" } },
  ]);
  ed.focus();
}
