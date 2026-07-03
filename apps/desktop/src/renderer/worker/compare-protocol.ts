import type { CompareArgs, CompareResult } from "@juxta/core";

/** 렌더러 → 워커 비교 요청. id로 응답을 매칭한다. */
export interface CompareRequest {
  readonly id: number;
  readonly leftText: string;
  readonly rightText: string;
  readonly args: CompareArgs;
}

/** 워커 → 렌더러 비교 응답. */
export interface CompareResponse {
  readonly id: number;
  readonly result: CompareResult;
}
