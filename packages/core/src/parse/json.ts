import type { ParseError, ParseResult } from "@juxta/shared";
import { toCanon } from "../canonical/model";

export function parseJson(text: string): ParseResult {
  try {
    const value = JSON.parse(text);
    return { ok: true, format: "json", node: toCanon(value) };
  } catch (err) {
    return { ok: false, format: "json", error: toParseError(text, err) };
  }
}

function toParseError(text: string, err: unknown): ParseError {
  const message = err instanceof Error ? err.message : String(err);
  const posMatch = message.match(/position (\d+)/i);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const { line, column } = offsetToLineCol(text, pos);
    return { message, line, column };
  }
  return { message };
}

function offsetToLineCol(text: string, offset: number): { line: number; column: number } {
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
