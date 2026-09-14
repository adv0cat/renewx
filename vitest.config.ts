import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  root: import.meta.dirname,
  resolve: {
    alias: {
      "@renewx/core": fileURLToPath(
        new URL("./packages/core/index.ts", import.meta.url),
      ),
      "@renewx/logger": fileURLToPath(
        new URL("./packages/logger/index.ts", import.meta.url),
      ),
      "@renewx/vue3": fileURLToPath(
        new URL("./packages/vue3/index.ts", import.meta.url),
      ),
    },
  },
  test: {
    projects: ["core", "logger", "vue3"].map((name) => ({
      extends: true,
      test: {
        name,
        environment: "node",
        include: [`packages/${name}/tests/**/*.test.ts`],
      },
    })),
    coverage: {
      provider: "v8",
      include: ["packages/*/src/**/*.ts"],
      exclude: ["**/types/**", "packages/core/src/join.ts"],
      reporter: ["text", "html", "lcov"],
      thresholds: {
        statements: 90,
        branches: 80,
        functions: 80,
        lines: 90,
      },
    },
  },
});
