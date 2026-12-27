import { defineConfig } from "vitest/config";
import { testEnv } from "./test-env.ts";

const databaseTests = {
  env: testEnv,
  setupFiles: "app/.server/testing/stub-leaked-passwords.ts",
  globalSetup: "app/.server/testing/migrate-test-database.ts",
};

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["app/**/*.test.{ts,tsx}"],
          exclude: ["app/**/*.db.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          ...databaseTests,
          name: "database",
          include: ["app/**/*.db.test.ts"],
          exclude: ["app/**/*.clock.db.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          ...databaseTests,
          name: "moved-clock",
          include: ["app/**/*.clock.db.test.ts"],
          // Alone, because records other tests need would expire under it.
          sequence: { groupOrder: 1 },
        },
      },
    ],
  },
});
