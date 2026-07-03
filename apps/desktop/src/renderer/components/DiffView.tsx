import { type DiffEntry, detectFormat, locatePath } from "@juxta/core";
import type { DiffKind, DiffSummary, ParseResult } from "@juxta/shared";
import { revealSpan } from "../editor-registry";
import { type MessageKey, translate } from "../i18n";
import { type FilterChoice, useStore } from "../store";

/** diff 항목 클릭 → 해당 경로를 좌/우 원문 에디터에서 하이라이트 (REQ-032). */
function jumpToEntry(entry: DiffEntry): void {
  const st = useStore.getState();
  const leftFmt = st.leftFormat === "auto" ? detectFormat(st.leftText) : st.leftFormat;
  const rightFmt = st.rightFormat === "auto" ? detectFormat(st.rightText) : st.rightFormat;
  if (entry.kind !== "added") {
    const span = locatePath(st.leftText, leftFmt, entry.path);
    if (span) revealSpan("left", span);
  }
  if (entry.kind !== "removed") {
    const span = locatePath(st.rightText, rightFmt, entry.path);
    if (span) revealSpan("right", span);
  }
}

const KIND_ROW: Record<DiffKind, string> = {
  added: "border-l-green-500 bg-green-50",
  removed: "border-l-red-500 bg-red-50",
  changed: "border-l-amber-500 bg-amber-50",
  "type-changed": "border-l-violet-500 bg-violet-50",
  unchanged: "border-l-gray-300 bg-gray-50",
};

const KIND_KEY: Record<DiffKind, MessageKey> = {
  added: "added",
  removed: "removed",
  changed: "changed",
  "type-changed": "typeChanged",
  unchanged: "unchanged",
};

const CHIPS: { kind: DiffKind; count: (s: DiffSummary) => number }[] = [
  { kind: "added", count: (s) => s.added },
  { kind: "removed", count: (s) => s.removed },
  { kind: "changed", count: (s) => s.changed },
  { kind: "type-changed", count: (s) => s.typeChanged },
  { kind: "unchanged", count: (s) => s.unchanged },
];

function valueToString(v: unknown): string {
  if (v === undefined) return "—";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

function ErrorBanner({ side, parse }: { side: string; parse: ParseResult }) {
  if (parse.ok) return null;
  const loc =
    parse.error.line !== undefined ? ` (${parse.error.line}:${parse.error.column ?? 0})` : "";
  return (
    <div className="border-red-300 border-b bg-red-50 px-4 py-2 text-red-800 text-sm">
      <strong>{side}</strong> — {parse.error.message}
      {loc}
    </div>
  );
}

export function DiffView() {
  const locale = useStore((s) => s.locale);
  const result = useStore((s) => s.result);
  const filter = useStore((s) => s.filter);
  const setFilter = useStore((s) => s.setFilter);
  const t = (key: MessageKey) => translate(locale, key);

  if (!result) {
    return <div className="p-6 text-center text-gray-400 text-sm">{t("noResult")}</div>;
  }

  const diff = result.diff;
  const summary = diff?.summary;
  const entries = diff?.entries ?? [];
  const shown = filter === "all" ? entries : entries.filter((e) => e.kind === filter);
  const identical =
    diff !== undefined &&
    entries.length === 0 &&
    summary !== undefined &&
    summary.added + summary.removed + summary.changed + summary.typeChanged === 0;

  return (
    <div className="flex h-full flex-col">
      <ErrorBanner side={t("left")} parse={result.left} />
      <ErrorBanner side={t("right")} parse={result.right} />

      {summary && (
        <div className="flex flex-wrap items-center gap-2 border-gray-200 border-b bg-white px-4 py-2">
          <Chip
            active={filter === "all"}
            onClick={() => setFilter("all")}
            label={t("all")}
            count={entries.length}
          />
          {CHIPS.map(({ kind, count }) => (
            <Chip
              key={kind}
              active={filter === kind}
              onClick={() => setFilter(kind as FilterChoice)}
              label={t(KIND_KEY[kind])}
              count={count(summary)}
            />
          ))}
        </div>
      )}

      {identical && (
        <div className="p-6 text-center text-green-700 text-sm">✓ {t("identical")}</div>
      )}

      <div className="min-h-0 flex-1 overflow-auto">
        {shown.map((e) => (
          <button
            type="button"
            key={`${e.kind}:${e.path}`}
            onClick={() => jumpToEntry(e)}
            title={t("jump")}
            className={`block w-full border-l-4 px-4 py-1.5 text-left font-mono text-xs hover:brightness-95 ${KIND_ROW[e.kind]}`}
          >
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[11px] text-gray-500 uppercase">
                {t(KIND_KEY[e.kind])}
              </span>
              <span className="text-gray-900">{e.path || "(root)"}</span>
            </div>
            {e.kind !== "unchanged" && (
              <div className="mt-0.5 flex gap-4 text-gray-600">
                <span className="truncate">L: {valueToString(e.left)}</span>
                <span className="truncate">R: {valueToString(e.right)}</span>
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-0.5 text-xs ${
        active
          ? "border-blue-500 bg-blue-50 text-blue-700"
          : "border-gray-300 text-gray-600 hover:bg-gray-100"
      }`}
    >
      {label} <span className="font-semibold">{count}</span>
    </button>
  );
}
