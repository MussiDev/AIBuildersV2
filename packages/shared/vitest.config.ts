import { defineConfig, mergeConfig } from "vitest/config";
import base from "@app/config/vitest";

export default mergeConfig(
  base,
  defineConfig({
    test: {
      include: ["test/**/*.spec.ts"],
      coverage: {
        include: ["src/money/**", "src/types/**"],
      },
    },
  }),
);
