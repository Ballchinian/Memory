import { defineConfig, devices } from "@playwright/test";
import { testEnv } from "./test-env.ts";

const port = 4173;
const baseURL = `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "e2e",
  forbidOnly: isCI,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "pnpm db:migrate && pnpm build && pnpm start",
    url: `${baseURL}/healthz`,
    env: { ...testEnv, PORT: String(port), BETTER_AUTH_URL: baseURL },
  },
});
