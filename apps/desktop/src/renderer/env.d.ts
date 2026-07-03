/// <reference types="vite/client" />
import type { JuxtaBridge } from "@juxta/shared";

declare global {
  interface Window {
    juxta: JuxtaBridge;
  }
  // Monaco 워커 환경 (monaco-setup.ts에서 설정)
  var MonacoEnvironment: import("monaco-editor").Environment | undefined;
}
