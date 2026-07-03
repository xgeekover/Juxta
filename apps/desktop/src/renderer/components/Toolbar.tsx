import { fileExtension, type ReportFormat, toReport } from "@juxta/report";
import { translate } from "../i18n";
import { useStore } from "../store";

export function Toolbar() {
  const locale = useStore((s) => s.locale);
  const setLocale = useStore((s) => s.setLocale);
  const run = useStore((s) => s.run);
  const result = useStore((s) => s.result);
  const comparing = useStore((s) => s.comparing);

  const canExport = Boolean(result?.diff);

  const exportReport = async (format: ReportFormat) => {
    const state = useStore.getState();
    if (!state.result?.diff || !window.juxta) return;
    const content = toReport(state.result.diff, format, {
      leftLabel: state.leftName || "left",
      rightLabel: state.rightName || "right",
    });
    await window.juxta.saveReport({
      suggestedName: `juxta-diff.${fileExtension(format)}`,
      content,
    });
  };

  return (
    <header className="flex items-center gap-3 border-gray-200 border-b bg-gray-50 px-4 py-2">
      <span className="font-bold text-base">{translate(locale, "appTitle")}</span>
      <button
        className="rounded bg-blue-600 px-3 py-1 font-medium text-sm text-white hover:bg-blue-700 disabled:opacity-50"
        onClick={() => void run()}
        disabled={comparing}
        type="button"
      >
        {translate(locale, comparing ? "comparing" : "compare")}
      </button>
      <div className="ml-auto flex items-center gap-2">
        <select
          aria-label={translate(locale, "export")}
          className="rounded border border-gray-300 px-2 py-1 text-sm disabled:opacity-40"
          disabled={!canExport}
          value=""
          onChange={(e) => {
            const format = e.target.value as ReportFormat | "";
            if (format) void exportReport(format);
            e.currentTarget.value = "";
          }}
        >
          <option value="">{translate(locale, "export")}</option>
          <option value="html">HTML</option>
          <option value="markdown">Markdown</option>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
        <button
          className="rounded border border-gray-300 px-2 py-1 text-sm hover:bg-gray-100"
          onClick={() => setLocale(locale === "ko" ? "en" : "ko")}
          type="button"
        >
          {locale === "ko" ? "EN" : "KO"}
        </button>
      </div>
    </header>
  );
}
