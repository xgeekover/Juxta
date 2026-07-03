import { fileExtension, type ReportFormat, toReport } from "@juxta/report";
import { translate } from "../i18n";
import { useStore } from "../store";

export function Toolbar() {
  const locale = useStore((s) => s.locale);
  const theme = useStore((s) => s.theme);
  const comparing = useStore((s) => s.comparing);
  const result = useStore((s) => s.result);
  const setLocale = useStore((s) => s.setLocale);
  const setTheme = useStore((s) => s.setTheme);
  const run = useStore((s) => s.run);
  const swap = useStore((s) => s.swap);

  const canExport = Boolean(result?.diff);
  const t = (key: Parameters<typeof translate>[1]) => translate(locale, key);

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
    <header className="jx-header flex items-center gap-3 px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <span
          className="flex h-7 w-7 items-center justify-center rounded-lg font-bold text-white"
          style={{ background: "linear-gradient(135deg, var(--accent), #7c5cff)" }}
        >
          ⇄
        </span>
        <div className="leading-tight">
          <div className="font-semibold text-[15px]">{t("appTitle")}</div>
          <div style={{ color: "var(--text-dim)", fontSize: 11 }}>{t("tagline")}</div>
        </div>
      </div>

      <button
        className="jx-btn jx-btn-primary ml-3"
        onClick={() => void run()}
        disabled={comparing}
        type="button"
      >
        {t(comparing ? "comparing" : "compare")}
      </button>
      <button className="jx-btn" onClick={swap} type="button" title={t("swap")}>
        ⇄ {t("swap")}
      </button>

      <div className="ml-auto flex items-center gap-2">
        <select
          aria-label={t("export")}
          className="jx-select"
          disabled={!canExport}
          value=""
          onChange={(e) => {
            const format = e.target.value as ReportFormat | "";
            if (format) void exportReport(format);
            e.currentTarget.value = "";
          }}
        >
          <option value="">{t("export")}</option>
          <option value="html">HTML</option>
          <option value="markdown">Markdown</option>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
        <button
          className="jx-icon-btn"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          type="button"
          title={t("theme")}
        >
          {theme === "dark" ? "☀" : "☾"}
        </button>
        <button
          className="jx-btn"
          onClick={() => setLocale(locale === "ko" ? "en" : "ko")}
          type="button"
        >
          {locale === "ko" ? "EN" : "KO"}
        </button>
      </div>
    </header>
  );
}
