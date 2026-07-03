import type { CompareResult } from "@juxta/core";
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
  /** 진행 중인 최신 요청 순번 — 오래된 응답을 버린다. */
  runSeq: number;
  filter: FilterChoice;
  locale: Locale;
  setText: (side: Side, text: string, name?: string) => void;
  setFormat: (side: Side, format: FormatChoice) => void;
  setOption: <K extends keyof CompareOptions>(key: K, value: CompareOptions[K]) => void;
  setFilter: (filter: FilterChoice) => void;
  setLocale: (locale: Locale) => void;
  run: () => Promise<void>;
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
      comparing: false,
      runSeq: 0,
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

      run: async () => {
        const s = get();
        // 빈 입력이면 결과를 비운다.
        if (s.leftText.trim() === "" && s.rightText.trim() === "") {
          set({ result: null, comparing: false });
          return;
        }
        const seq = s.runSeq + 1;
        set({ comparing: true, runSeq: seq, filter: "all" });
        const result = await getClient().compare(s.leftText, s.rightText, {
          leftFormat: s.leftFormat === "auto" ? undefined : s.leftFormat,
          rightFormat: s.rightFormat === "auto" ? undefined : s.rightFormat,
          options: s.options,
        });
        // 더 최신 요청이 시작됐다면 이 응답은 버린다.
        if (get().runSeq !== seq) return;
        set({ result, comparing: false });
      },
    }),
    {
      name: "juxta-settings",
      // REQ-040/042: 옵션·언어만 영속한다 (입력 데이터는 저장하지 않음).
      partialize: (s) => ({ options: s.options, locale: s.locale }),
    },
  ),
);
