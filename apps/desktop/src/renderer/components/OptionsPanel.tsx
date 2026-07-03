import type { CompareOptions } from "@juxta/shared";
import { type MessageKey, translate } from "../i18n";
import { useStore } from "../store";

type BoolKey = {
  [K in keyof CompareOptions]: CompareOptions[K] extends boolean ? K : never;
}[keyof CompareOptions];

const TOGGLES: BoolKey[] = [
  "looseType",
  "ignoreCase",
  "trimWhitespace",
  "ignoreXmlNamespace",
  "collapseTextNodes",
  "csvHasHeader",
  "includeUnchanged",
];

export function OptionsPanel() {
  const locale = useStore((s) => s.locale);
  const options = useStore((s) => s.options);
  const setOption = useStore((s) => s.setOption);
  const t = (key: MessageKey) => translate(locale, key);

  return (
    <div className="jx-bar flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-xs">
      <div className="jx-segment">
        <button
          type="button"
          data-active={options.arrayMode === "ordered"}
          onClick={() => setOption("arrayMode", "ordered")}
        >
          {t("ordered")}
        </button>
        <button
          type="button"
          data-active={options.arrayMode === "multiset"}
          onClick={() => setOption("arrayMode", "multiset")}
        >
          {t("multiset")}
        </button>
      </div>

      {TOGGLES.map((name) => (
        <label key={name} className="jx-toggle">
          <input
            type="checkbox"
            checked={options[name]}
            onChange={(e) => setOption(name, e.target.checked)}
          />
          <span>{t(name as MessageKey)}</span>
        </label>
      ))}

      <label className="jx-toggle">
        <span>{t("numberEpsilon")}</span>
        <input
          type="number"
          min={0}
          step="any"
          className="jx-input w-16"
          value={options.numberEpsilon}
          onChange={(e) => setOption("numberEpsilon", Number(e.target.value) || 0)}
        />
      </label>

      <label className="jx-toggle">
        <span>{t("ignorePaths")}</span>
        <input
          type="text"
          placeholder="*.timestamp"
          className="jx-input w-44"
          value={options.ignorePaths.join(", ")}
          onChange={(e) =>
            setOption(
              "ignorePaths",
              e.target.value
                .split(/[,\n]/)
                .map((s) => s.trim())
                .filter((s) => s !== ""),
            )
          }
        />
      </label>
    </div>
  );
}
