import { expect, test } from "vitest";
import { testEnv } from "../../test-env.ts";
import { readEnv } from "./read-env.ts";

test("returns the settings when they are valid", () => {
  expect(readEnv(testEnv)).toEqual(testEnv);
});

test("names every setting that is missing", () => {
  expect(() => readEnv({})).toThrow(
    /DATABASE_URL.*BETTER_AUTH_SECRET.*BETTER_AUTH_URL/s,
  );
});

test.each([
  ["DATABASE_URL", "mysql://user:secret@host/site"],
  ["BETTER_AUTH_SECRET", "secret-of-31-characters-is-shor"],
  ["BETTER_AUTH_URL", "ftp://user:secret@host"],
])("refuses an invalid %s without repeating it", (name, value) => {
  const read = () => readEnv({ ...testEnv, [name]: value });
  expect(read).toThrow(name);
  expect(read).toThrow(expect.not.stringContaining("secret"));
});
