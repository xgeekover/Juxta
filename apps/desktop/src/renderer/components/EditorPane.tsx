import { detectFormat } from "@juxta/core";
import Editor from "@monaco-editor/react";
import { registerEditor } from "../editor-registry";
import { translate } from "../i18n";
import { type FormatChoice, useStore } from "../store";

export function EditorPane({ side }: { side: "left" | "right" }) {
  const locale = useStore((s) => s.locale);
  const text = useStore((s) => (side === "left" ? s.leftText : s.rightText));
  const name = useStore((s) => (side === "left" ? s.leftName : s.rightName));
  const format = useStore((s) => (side === "left" ? s.leftFormat : s.rightFormat));
  const setText = useStore((s) => s.setText);
  const setFormat = useStore((s) => s.setFormat);

  const effective = format === "auto" ? (text.trim() ? detectFormat(text) : "json") : format;
  const language = effective === "xml" ? "xml" : "json";

  const openFile = async () => {
    if (!window.juxta) return;
    const opened = await window.juxta.openFile();
    if (opened) setText(side, opened.content, opened.name);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-gray-200 border-b px-3 py-1.5 text-sm">
        <span className="font-semibold">{translate(locale, side)}</span>
        {name && <span className="max-w-40 truncate text-gray-500">{name}</span>}
        <span className="ml-auto flex items-center gap-1">
          <select
            aria-label={translate(locale, "format")}
            className="rounded border border-gray-300 px-1 py-0.5 text-xs"
            value={format}
            onChange={(e) => setFormat(side, e.target.value as FormatChoice)}
          >
            <option value="auto">
              {translate(locale, "auto")} · {effective.toUpperCase()}
            </option>
            <option value="json">JSON</option>
            <option value="xml">XML</option>
          </select>
          <button
            className="rounded border border-gray-300 px-2 py-0.5 text-xs hover:bg-gray-100"
            onClick={openFile}
            type="button"
          >
            {translate(locale, "open")}
          </button>
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          language={language}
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
          }}
        />
      </div>
    </div>
  );
}
