import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    pool: "threads",
    include: [
      "packages/**/*.test.ts",
      "apps/web/**/*.test.{ts,tsx}",
      "tests/{docs,e2e}/**/*.test.ts",
    ],
    coverage: {
      provider: "v8",
      include: ["packages/core/src/*.ts"],
      reporter: ["text", "json-summary", "html"],
      thresholds: {
        "packages/core/src/guide.ts": { branches: 85 },
        "packages/core/src/semantic.ts": { branches: 85 },
      },
    },
  },
});
