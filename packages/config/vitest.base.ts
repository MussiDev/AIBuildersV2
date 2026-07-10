import { defineConfig } from "vitest/config";

/**
 * Shared Vitest base config for the whole monorepo.
 * Individual packages extend/override (e.g. apps/api adds the SWC plugin
 * for NestJS decorators).
 */
export default defineConfig({
  test: {
    globals: true,
    environment: "node",
    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
      reporter: ["text", "html"],
    },
  },
});
