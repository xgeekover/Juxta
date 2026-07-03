import { compare } from "@juxta/core";
import type { CompareRequest, CompareResponse } from "./compare-protocol";

// NFR-PERF-02: 파싱·diff를 UI와 별도 스레드에서 수행해 창을 반응 상태로 유지한다.
// (DOM lib과의 전역 충돌을 피하려 webworker lib 대신 최소 인터페이스로 self를 다룬다.)
interface WorkerContext {
  onmessage: ((event: MessageEvent<CompareRequest>) => void) | null;
  postMessage(data: CompareResponse): void;
}

const ctx = self as unknown as WorkerContext;

ctx.onmessage = (event) => {
  const { id, leftText, rightText, args } = event.data;
  const result = compare(leftText, rightText, args);
  ctx.postMessage({ id, result });
};
