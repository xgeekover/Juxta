import { resolve } from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, externalizeDepsPlugin } from "electron-vite";

// @juxta/* 워크스페이스 패키지는 순수 TS 소스이므로 번들에 포함시킨다(외부화 제외).
const bundleWorkspace = { exclude: ["@juxta/shared", "@juxta/core", "@juxta/report"] };

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin(bundleWorkspace)],
  },
  preload: {
    plugins: [externalizeDepsPlugin(bundleWorkspace)],
  },
  renderer: {
    resolve: {
      alias: { "@": resolve("src/renderer") },
    },
    plugins: [react(), tailwindcss()],
  },
});
