import { detectFormat, type Format } from "@juxta/core";
import Editor from "@monaco-editor/react";
import { registerEditor } from "../editor-registry";
import { translate } from "../i18n";
import { type FormatChoice, useStore } from "../store";

const MONACO_LANG: Record<Format, string> = { json: "json", xml: "xml", csv: "plaintext" };

function formatFromName(name: string): FormatChoice | null {
  const ext = name.toLowerCase().split(".").pop();
  if (ext === "json") return "json";
  if (ext === "xml") return "xml";
  if (ext === "csv" || ext === "tsv") return "csv";
  return null;
}

export function EditorPane({ side }: { side: "left" | "right" }) {
  const locale = useStore((s) => s.locale);
  const text = useStore((s) => (side === "left" ? s.leftText : s.rightText));
  const name = useStore((s) => (side === "left" ? s.leftName : s.rightName));
  const format = useStore((s) => (side === "left" ? s.leftFormat : s.rightFormat));
  const setText = useStore((s) => s.setText);
  const setFormat = useStore((s) => s.setFormat);
  const convertTo = useStore((s) => s.convertTo);

  const effective: Format =
    format === "auto" ? (text.trim() ? detectFormat(text) : "json") : format;

  const openFile = async () => {
    if (!window.juxta) return;
    const opened = await window.juxta.openFile();
    if (!opened) return;
    setText(side, opened.content, opened.name);
    const detected = formatFromName(opened.name);
    if (detected) setFormat(side, detected);
  };

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="jx-editor-head flex items-center gap-2 px-3 py-1.5">
        <span className="jx-dot" style={{ background: "var(--accent)" }} />
        <span className="font-semibold text-[13px]">{translate(locale, side)}</span>
        {name && (
          <span className="max-w-40 truncate text-[11px]" style={{ color: "var(--text-dim)" }}>
            {name}
          </span>
        )}
        <span className="ml-auto flex items-center gap-1.5">
          <select
            aria-label={translate(locale, "format")}
            className="jx-select"
            value={format}
            onChange={(e) => setFormat(side, e.target.value as FormatChoice)}
          >
            <option value="auto">
              {translate(locale, "auto")} · {effective.toUpperCase()}
            </option>
            <option value="json">JSON</option>
            <option value="xml">XML</option>
            <option value="csv">CSV</option>
          </select>
          <button className="jx-btn px-2 py-0.5 text-xs" onClick={openFile} type="button">
            {translate(locale, "open")}
          </button>
          <select
            aria-label={translate(locale, "convert")}
            title={translate(locale, "convertTitle")}
            className="jx-select"
            value=""
            onChange={(e) => {
              const target = e.target.value as Format | "";
              if (target) convertTo(side, target);
              e.currentTarget.value = "";
            }}
          >
            <option value="">{translate(locale, "convert")} →</option>
            <option value="json">→ JSON</option>
            <option value="xml">→ XML</option>
            <option value="csv">→ CSV</option>
          </select>
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          language={MONACO_LANG[effective]}
          theme="vs-dark"
          value={text}
          onChange={(value) => setText(side, value ?? "")}
          onMount={(instance) => registerEditor(side, instance)}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            scrollBeyondLastLine: false,
            automaticLayout: true,
            wordWrap: "on",
            tabSize: 2,
            padding: { top: 8 },
          }}
        />
      </div>
    </div>
  );
}
