import { defineConfig, mergeConfig } from "vitest/config";
import swc from "unplugin-swc";
import base from "@app/config/vitest";

/**
 * NestJS relies on decorator metadata at runtime; esbuild (Vitest's default
 * transformer) does not emit it correctly. unplugin-swc compiles with the
 * legacy decorator + metadata support Nest needs.
 */
export default mergeConfig(
  base,
  defineConfig({
    plugins: [
      swc.vite({
        module: { type: "es6" },
      }),
    ],
    test: {
      include: ["test/**/*.spec.ts", "src/**/*.spec.ts"],
      root: "./",
      // Tests share one Postgres and TRUNCATE between cases, so files must not
      // run concurrently against the same database.
      fileParallelism: false,
      hookTimeout: 30000,
      testTimeout: 30000,
    },
  }),
);
