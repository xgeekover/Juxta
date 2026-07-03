import { defineConfig } from "@playwright/test";

// Electron e2e. 사전에 test 모드 빌드가 필요하다 (pretest:e2e).
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: "list",
});
