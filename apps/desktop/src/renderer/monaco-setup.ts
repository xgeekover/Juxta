import { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import editorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import jsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";

// Monaco 워커를 로컬 번들에서 로드한다 (Vite ?worker). XML은 전용 워커가 없어 기본 에디터 워커 사용.
self.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    if (label === "json") return new jsonWorker();
    return new editorWorker();
  },
};

// CDN 대신 번들된 monaco를 사용한다 (오프라인 · CSP 준수).
loader.config({ monaco });
