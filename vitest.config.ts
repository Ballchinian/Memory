import { defineConfig } from "vitest/config";
import { testDatabaseUrl } from "./test-database-url.ts";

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
          name: "database",
          include: ["app/**/*.db.test.ts"],
          env: { DATABASE_URL: testDatabaseUrl },
        },
      },
    ],
  },
});
