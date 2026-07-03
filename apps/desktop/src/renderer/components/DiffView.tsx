import { type DiffEntry, detectFormat, locatePath } from "@juxta/core";
import type { DiffKind, DiffSummary, ParseResult } from "@juxta/shared";
import { revealSpan } from "../editor-registry";
import { type MessageKey, translate } from "../i18n";
import { type FilterChoice, useStore } from "../store";

const KIND_CLASS: Record<DiffKind, string> = {
  added: "k-added",
  removed: "k-removed",
  changed: "k-changed",
  "type-changed": "k-type-changed",
  unchanged: "k-unchanged",
};

const KIND_KEY: Record<DiffKind, MessageKey> = {
  added: "added",
  removed: "removed",
  changed: "changed",
  "type-changed": "typeChanged",
  unchanged: "unchanged",
};

const KIND_ORDER: DiffKind[] = ["added", "removed", "changed", "type-changed", "unchanged"];

function countOf(s: DiffSummary, kind: DiffKind): number {
  if (kind === "added") return s.added;
  if (kind === "removed") return s.removed;
  if (kind === "changed") return s.changed;
  if (kind === "type-changed") return s.typeChanged;
  return s.unchanged;
}

function valueToString(v: unknown): string {
  if (v === undefined) return "—";
  if (typeof v === "string") return v;
  return JSON.stringify(v);
}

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

function ErrorBanner({ side, parse }: { side: string; parse: ParseResult }) {
  if (parse.ok) return null;
  const loc =
    parse.error.line !== undefined ? ` (${parse.error.line}:${parse.error.column ?? 0})` : "";
  return (
    <div
      className="px-4 py-2 text-xs"
      style={{
        color: "var(--k-removed)",
        background: "color-mix(in srgb, var(--k-removed) 12%, transparent)",
      }}
    >
      <strong>{side}</strong> — {parse.error.message}
      {loc}
    </div>
  );
}

function Chip({
  active,
  kindClass,
  onClick,
  label,
  count,
}: {
  active: boolean;
  kindClass?: string;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      className={`jx-chip ${kindClass ?? ""}`}
      data-active={active}
      onClick={onClick}
    >
      {kindClass && <span className="jx-dot" />}
      {label}
      <span className="jx-chip-count">{count}</span>
    </button>
  );
}

export function DiffView() {
  const locale = useStore((s) => s.locale);
  const result = useStore((s) => s.result);
  const filter = useStore((s) => s.filter);
  const setFilter = useStore((s) => s.setFilter);
  const t = (key: MessageKey) => translate(locale, key);

  if (!result) {
    return (
      <div
        className="flex h-full flex-col items-center justify-center gap-2"
        style={{ color: "var(--text-faint)" }}
      >
        <div className="text-3xl">⇄</div>
        <div className="text-sm">{t("noResult")}</div>
      </div>
    );
  }

  const diff = result.diff;
  const summary = diff?.summary;
  const entries = diff?.entries ?? [];
  const shown =
    filter === "all"
      ? entries.filter((e) => e.kind !== "unchanged")
      : entries.filter((e) => e.kind === filter);
  const diffTotal = summary
    ? summary.added + summary.removed + summary.changed + summary.typeChanged
    : 0;
  const identical = diff !== undefined && diffTotal === 0;

  return (
    <div className="flex h-full flex-col">
      <ErrorBanner side={t("left")} parse={result.left} />
      <ErrorBanner side={t("right")} parse={result.right} />

      {summary && (
        <div className="jx-bar flex flex-wrap items-center gap-2 px-4 py-2">
          <Chip
            active={filter === "all"}
            onClick={() => setFilter("all")}
            label={t("all")}
            count={diffTotal}
          />
          {KIND_ORDER.map((kind) => (
            <Chip
              key={kind}
              active={filter === kind}
              kindClass={KIND_CLASS[kind]}
              onClick={() => setFilter(kind as FilterChoice)}
              label={t(KIND_KEY[kind])}
              count={countOf(summary, kind)}
            />
          ))}
        </div>
      )}

      {identical && (
        <div
          className="flex items-center gap-2 px-4 py-3 text-sm"
          style={{ color: "var(--k-added)" }}
        >
          <span>✓</span>
          {t("identical")}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto">
        {shown.map((e) => (
          <button
            type="button"
            key={`${e.kind}:${e.path}`}
            className={`jx-row ${KIND_CLASS[e.kind]}`}
            onClick={() => jumpToEntry(e)}
            title={t("jump")}
          >
            <div className="flex items-center gap-2">
              <span className="jx-badge">{t(KIND_KEY[e.kind])}</span>
              <span className="jx-val jx-path">{e.path || "(root)"}</span>
            </div>
            {e.kind !== "unchanged" && (
              <div className="mt-1 flex flex-wrap items-center gap-x-2 jx-val">
                {e.left !== undefined && <span className="jx-val-l">{valueToString(e.left)}</span>}
                {e.left !== undefined && e.right !== undefined && (
                  <span className="jx-arrow">→</span>
                )}
                {e.right !== undefined && (
                  <span className="jx-val-r">{valueToString(e.right)}</span>
                )}
              </div>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
