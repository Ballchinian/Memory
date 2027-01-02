import { defineConfig, devices } from "@playwright/test";
import { testEnv } from "./test-env.ts";

const port = 4173;
const baseURL = `http://localhost:${port}`;
const startWithoutLeakCheck =
  "node --import ./app/.server/testing/stub-leaked-passwords.ts node_modules/@react-router/serve/bin.cjs ./build/server/index.js";
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "e2e",
  forbidOnly: isCI,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npm run db:migrate && npm run build && ${startWithoutLeakCheck}`,
    url: `${baseURL}/healthz`,
    env: {
      ...testEnv,
      PORT: String(port),
      BETTER_AUTH_URL: baseURL,
      TEST_CLOCK: "on",
    },
  },
});
