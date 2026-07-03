import type { CompareArgs, CompareResult } from "@juxta/core";
import CompareWorker from "./compare.worker?worker";
import type { CompareRequest, CompareResponse } from "./compare-protocol";

export interface CompareClient {
  compare(leftText: string, rightText: string, args: CompareArgs): Promise<CompareResult>;
  dispose(): void;
}

/** 비교 워커를 감싼 프로미스 기반 클라이언트. 최신 요청만 유효 처리한다. */
export function createCompareClient(): CompareClient {
  const worker = new CompareWorker();
  let nextId = 1;
  const pending = new Map<number, (result: CompareResult) => void>();

  worker.onmessage = (event: MessageEvent<CompareResponse>) => {
    const { id, result } = event.data;
    const resolve = pending.get(id);
    if (resolve) {
      pending.delete(id);
      resolve(result);
    }
  };

  return {
    compare(leftText, rightText, args) {
      const id = nextId++;
      return new Promise<CompareResult>((resolve) => {
        pending.set(id, resolve);
        const request: CompareRequest = { id, leftText, rightText, args };
        worker.postMessage(request);
      });
    },
    dispose() {
      pending.clear();
      worker.terminate();
    },
  };
}
