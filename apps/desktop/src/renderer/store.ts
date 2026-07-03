import { type CompareResult, convert, detectFormat } from "@juxta/core";
import {
  type CompareOptions,
  type DiffKind,
  defaultCompareOptions,
  type Format,
} from "@juxta/shared";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Locale } from "./i18n";
import { type CompareClient, createCompareClient } from "./worker/compare-client";

export type FormatChoice = Format | "auto";
export type FilterChoice = DiffKind | "all";
type Side = "left" | "right";

// 비교 워커 클라이언트는 렌더러에서 지연 생성한다 (테스트/비-워커 환경 회피).
let client: CompareClient | null = null;
function getClient(): CompareClient {
  if (!client) client = createCompareClient();
  return client;
}

interface JuxtaState {
  leftText: string;
  rightText: string;
  leftName: string;
  rightName: string;
  leftFormat: FormatChoice;
  rightFormat: FormatChoice;
  options: CompareOptions;
  result: CompareResult | null;
  comparing: boolean;
  runSeq: number;
  filter: FilterChoice;
  locale: Locale;
  convertError: string | null;
  setText: (side: Side, text: string, name?: string) => void;
  setFormat: (side: Side, format: FormatChoice) => void;
  setOption: <K extends keyof CompareOptions>(key: K, value: CompareOptions[K]) => void;
  setFilter: (filter: FilterChoice) => void;
  setLocale: (locale: Locale) => void;
  swap: () => void;
  convertTo: (side: Side, target: Format) => void;
  run: () => Promise<void>;
}

export const useStore = create<JuxtaState>()(
  persist(
    (set, get) => {
      // 이미 결과가 있으면 옵션/포맷 변경 시 자동 재비교한다 (라이브).
      const rerunIfResult = () => {
        if (get().result) void get().run();
      };

      return {
        leftText: "",
        rightText: "",
        leftName: "",
        rightName: "",
        leftFormat: "auto",
        rightFormat: "auto",
        options: defaultCompareOptions,
        result: null,
        comparing: false,
        runSeq: 0,
        filter: "all",
        locale: "ko",
        convertError: null,

        setText: (side, text, name) =>
          set(
            side === "left"
              ? { leftText: text, leftName: name ?? get().leftName }
              : { rightText: text, rightName: name ?? get().rightName },
          ),

        setFormat: (side, format) => {
          set(side === "left" ? { leftFormat: format } : { rightFormat: format });
          rerunIfResult();
        },

        setOption: (key, value) => {
          const options = { ...get().options, [key]: value };
          // 'unchanged 포함'을 끄면서 unchanged를 보고 있었으면 전체로 되돌린다.
          const filter =
            key === "includeUnchanged" && value === false && get().filter === "unchanged"
              ? "all"
              : get().filter;
          set({ options, filter });
          rerunIfResult();
        },

        setFilter: (filter) => {
          // '동일'은 기본적으로 결과에 포함되지 않으므로, 선택 시 옵션을 켜고 재비교한다.
          if (filter === "unchanged" && !get().options.includeUnchanged) {
            set({ options: { ...get().options, includeUnchanged: true }, filter });
            void get().run();
            return;
          }
          set({ filter });
        },

        setLocale: (locale) => set({ locale }),

        swap: () => {
          const s = get();
          set({
            leftText: s.rightText,
            rightText: s.leftText,
            leftName: s.rightName,
            rightName: s.leftName,
            leftFormat: s.rightFormat,
            rightFormat: s.leftFormat,
          });
          rerunIfResult();
        },

        // 이 패널의 내용을 target 포맷으로 변환해 반대편 패널에 넣고 비교한다.
        convertTo: (side, target) => {
          const s = get();
          const text = side === "left" ? s.leftText : s.rightText;
          const fmt = side === "left" ? s.leftFormat : s.rightFormat;
          const from = fmt === "auto" ? detectFormat(text) : fmt;
          const res = convert(text, from, target, s.options);
          if (!res.ok) {
            set({ convertError: res.error });
            return;
          }
          if (side === "left") {
            set({ rightText: res.text, rightFormat: target, rightName: "", convertError: null });
          } else {
            set({ leftText: res.text, leftFormat: target, leftName: "", convertError: null });
          }
          void get().run();
        },

        run: async () => {
          const s = get();
          if (s.leftText.trim() === "" && s.rightText.trim() === "") {
            set({ result: null, comparing: false });
            return;
          }
          const seq = s.runSeq + 1;
          set({ comparing: true, runSeq: seq, convertError: null });
          const result = await getClient().compare(s.leftText, s.rightText, {
            leftFormat: s.leftFormat === "auto" ? undefined : s.leftFormat,
            rightFormat: s.rightFormat === "auto" ? undefined : s.rightFormat,
            options: s.options,
          });
          if (get().runSeq !== seq) return; // 더 최신 요청이 있으면 폐기
          set({ result, comparing: false });
        },
      };
    },
    {
      name: "juxta-settings",
      // REQ-040/042: 옵션·언어만 영속 (입력 데이터는 저장하지 않음).
      partialize: (s) => ({ options: s.options, locale: s.locale }),
    },
  ),
);
