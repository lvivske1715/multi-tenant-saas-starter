import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

const testEnv = resolve(import.meta.dirname, ".env.test");
if (existsSync(testEnv)) process.loadEnvFile(testEnv);

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
      "server-only": resolve(import.meta.dirname, "test/server-only.ts"),
    },
  },
  test: {
    include: ["test/**/*.test.ts"],
    fileParallelism: false,
  },
});
