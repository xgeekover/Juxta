import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/index.ts"],
      thresholds: {
        // NFR-QUAL-01: 비교 엔진 커버리지 ≥ 90%
        lines: 90,
        functions: 90,
        statements: 90,
      },
    },
  },
});
