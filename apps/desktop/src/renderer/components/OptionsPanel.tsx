import type { CompareOptions } from "@juxta/shared";
import { type MessageKey, translate } from "../i18n";
import { useStore } from "../store";

type BoolKey = {
  [K in keyof CompareOptions]: CompareOptions[K] extends boolean ? K : never;
}[keyof CompareOptions];

export function OptionsPanel() {
  const locale = useStore((s) => s.locale);
  const options = useStore((s) => s.options);
  const setOption = useStore((s) => s.setOption);
  const t = (key: MessageKey) => translate(locale, key);

  const Checkbox = ({ name }: { name: BoolKey }) => (
    <label className="flex items-center gap-1">
      <input
        type="checkbox"
        checked={options[name]}
        onChange={(e) => setOption(name, e.target.checked)}
      />
      <span>{t(name as MessageKey)}</span>
    </label>
  );

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-gray-200 border-b bg-white px-4 py-2 text-sm">
      <label className="flex items-center gap-1">
        <span>{t("arrayMode")}</span>
        <select
          className="rounded border border-gray-300 px-1 py-0.5 text-xs"
          value={options.arrayMode}
          onChange={(e) => setOption("arrayMode", e.target.value as CompareOptions["arrayMode"])}
        >
          <option value="ordered">{t("ordered")}</option>
          <option value="multiset">{t("multiset")}</option>
        </select>
      </label>

      <Checkbox name="looseType" />
      <Checkbox name="ignoreCase" />
      <Checkbox name="trimWhitespace" />
      <Checkbox name="ignoreXmlNamespace" />
      <Checkbox name="collapseTextNodes" />
      <Checkbox name="includeUnchanged" />

      <label className="flex items-center gap-1">
        <span>{t("numberEpsilon")}</span>
        <input
          type="number"
          min={0}
          step="any"
          className="w-20 rounded border border-gray-300 px-1 py-0.5 text-xs"
          value={options.numberEpsilon}
          onChange={(e) => setOption("numberEpsilon", Number(e.target.value) || 0)}
        />
      </label>

      <label className="flex items-center gap-1">
        <span>{t("ignorePaths")}</span>
        <input
          type="text"
          placeholder="*.timestamp"
          className="w-48 rounded border border-gray-300 px-1 py-0.5 text-xs"
          value={options.ignorePaths.join("\n")}
          onChange={(e) =>
            setOption(
              "ignorePaths",
              e.target.value.split("\n").map((s) => s.trim()),
            )
          }
        />
      </label>
    </div>
  );
}
