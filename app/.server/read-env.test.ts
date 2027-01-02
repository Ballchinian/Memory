import { expect, test } from "vitest";
import { testEnv } from "../../test-env.ts";
import { readEnv } from "./read-env.ts";

test("returns valid settings, with the test clock off unless asked for", () => {
  expect(readEnv(testEnv)).toEqual({
    ...testEnv,
    PORT: 3000,
    TEST_CLOCK: "off",
  });
});

test.each([
  "http://localhost:4173",
  "http://127.0.0.1:4173",
  "http://[::1]:4173",
])("allows the test clock on this computer, at %s", (url) => {
  const source = { ...testEnv, BETTER_AUTH_URL: url, TEST_CLOCK: "on" };
  expect(readEnv(source)).toMatchObject(source);
});

test.each([
  "https://example.com",
  "https://localhost.example.com",
  "https://127.0.0.1.example.com",
  "https://example.com/localhost",
  "http://192.168.1.20:4173",
])("refuses the test clock on a real site, at %s", (url) => {
  const source = { ...testEnv, BETTER_AUTH_URL: url };
  expect(() => readEnv({ ...source, TEST_CLOCK: "on" })).toThrow();
});

test("names every setting that is missing", () => {
  expect(() => readEnv({})).toThrow(
    /DATABASE_URL.*BETTER_AUTH_SECRET.*BETTER_AUTH_URL.*SMTP_URL.*EMAIL_FROM.*OWNER_NAME.*CONTACT_EMAIL/s,
  );
});

test.each([
  ["DATABASE_URL", "mysql://user:secret@host/site"],
  ["BETTER_AUTH_SECRET", "secret-of-31-characters-is-shor"],
  ["BETTER_AUTH_URL", "ftp://user:secret@host"],
  ["SMTP_URL", "https://user:secret@host"],
  ["EMAIL_FROM", "secret"],
  ["CONTACT_EMAIL", "secret"],
  ["PORT", "secret"],
])("refuses an invalid %s without repeating it", (name, value) => {
  const read = () => readEnv({ ...testEnv, [name]: value });
  expect(read).toThrow(name);
  expect(read).toThrow(expect.not.stringContaining("secret"));
});
