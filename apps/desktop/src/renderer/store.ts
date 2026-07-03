import { type CompareResult, compare } from "@juxta/core";
import {
  type CompareOptions,
  type DiffKind,
  defaultCompareOptions,
  type Format,
} from "@juxta/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Locale } from "./i18n";

export type FormatChoice = Format | "auto";
export type FilterChoice = DiffKind | "all";
type Side = "left" | "right";

interface JuxtaState {
  leftText: string;
  rightText: string;
  leftName: string;
  rightName: string;
  leftFormat: FormatChoice;
  rightFormat: FormatChoice;
  options: CompareOptions;
  result: CompareResult | null;
  filter: FilterChoice;
  locale: Locale;
  setText: (side: Side, text: string, name?: string) => void;
  setFormat: (side: Side, format: FormatChoice) => void;
  setOption: <K extends keyof CompareOptions>(key: K, value: CompareOptions[K]) => void;
  setFilter: (filter: FilterChoice) => void;
  setLocale: (locale: Locale) => void;
  run: () => void;
}

export const useStore = create<JuxtaState>()(
  persist(
    (set, get) => ({
      leftText: "",
      rightText: "",
      leftName: "",
      rightName: "",
      leftFormat: "auto",
      rightFormat: "auto",
      options: defaultCompareOptions,
      result: null,
      filter: "all",
      locale: "ko",

      setText: (side, text, name) =>
        set(
          side === "left"
            ? { leftText: text, leftName: name ?? get().leftName }
            : { rightText: text, rightName: name ?? get().rightName },
        ),

      setFormat: (side, format) =>
        set(side === "left" ? { leftFormat: format } : { rightFormat: format }),

      setOption: (key, value) => set({ options: { ...get().options, [key]: value } }),

      setFilter: (filter) => set({ filter }),

      setLocale: (locale) => set({ locale }),

      run: () => {
        const s = get();
        const result = compare(s.leftText, s.rightText, {
          leftFormat: s.leftFormat === "auto" ? undefined : s.leftFormat,
          rightFormat: s.rightFormat === "auto" ? undefined : s.rightFormat,
          options: s.options,
        });
        set({ result, filter: "all" });
      },
    }),
    {
      name: "juxta-settings",
      // REQ-040/042: 옵션·언어만 영속한다 (입력 데이터는 저장하지 않음).
      partialize: (s) => ({ options: s.options, locale: s.locale }),
    },
  ),
);
