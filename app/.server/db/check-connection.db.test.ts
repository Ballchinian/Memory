import { afterEach, expect, test, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

test("passes when the database can be reached", async () => {
  const { checkConnection } = await import("./check-connection.ts");
  await expect(checkConnection()).resolves.toBeUndefined();
});

test("fails when the database can't be reached", async () => {
  vi.stubEnv("DATABASE_URL", "postgres://memory:memory@localhost:1/none");
  const { checkConnection } = await import("./check-connection.ts");
  await expect(checkConnection()).rejects.toThrow();
});
