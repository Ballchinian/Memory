import { defineConfig, devices } from "@playwright/test";
import { testDatabaseUrl } from "./test-database-url.ts";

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
    command: "pnpm build && pnpm start",
    url: `${baseURL}/healthz`,
    env: { PORT: String(port), DATABASE_URL: testDatabaseUrl },
  },
});
