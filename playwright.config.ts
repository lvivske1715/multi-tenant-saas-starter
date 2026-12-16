import { defineConfig, devices } from "@playwright/test";

import { assertLocalStack, loadTestEnv, requireEnv } from "./e2e/env";

loadTestEnv();
assertLocalStack();

const port = 3200;
const baseURL = `http://127.0.0.1:${String(port)}`;

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `yarn build && yarn next start --port ${String(port)}`,
    url: `${baseURL}/sign-in`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    },
  },
});
