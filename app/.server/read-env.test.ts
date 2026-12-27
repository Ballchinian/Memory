import { expect, test } from "vitest";
import { readEnv } from "./read-env.ts";

const databaseUrl = "postgres://user:secret@localhost:5432/site";

test("returns the settings when they are valid", () => {
  expect(readEnv({ DATABASE_URL: databaseUrl })).toEqual({
    DATABASE_URL: databaseUrl,
  });
});

test("names a setting that is missing", () => {
  expect(() => readEnv({})).toThrow(/DATABASE_URL/);
});

test("refuses a database address that is not Postgres", () => {
  expect(() => readEnv({ DATABASE_URL: "mysql://localhost/site" })).toThrow(
    /DATABASE_URL/,
  );
});

test("keeps the rejected value out of the error", () => {
  const read = () => readEnv({ DATABASE_URL: "mysql://user:secret@host/site" });
  expect(read).toThrow(expect.not.stringContaining("secret"));
});
