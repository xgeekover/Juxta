import "./monaco-setup";
import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { useStore } from "./store";

// e2e 테스트 시드 seam: test 모드 빌드에서만 store를 노출한다 (프로덕션 표면 오염 없음).
if (import.meta.env.MODE === "test") {
  (window as unknown as { juxtaStore: typeof useStore }).juxtaStore = useStore;
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
