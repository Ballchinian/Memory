import { describe, expect, test } from "vitest";
import { markAnswer } from "./mark-answer.ts";
import { practiceMethods } from "./methods.ts";

const content = { question: "Capital of France?", answer: "Paris" };
const response = { text: "Lyon" };
const { recall } = practiceMethods;

const fields = [
  { field: "question", schema: recall.content, valid: content },
  { field: "answer", schema: recall.content, valid: content },
  { field: "text", schema: recall.response, valid: response },
];

test("marking returns the attempt next to the saved answer, unjudged", () => {
  expect(markAnswer({ method: "recall", content, response })).toEqual({
    attempt: "Lyon",
    savedAnswer: "Paris",
  });
});

test("marking trims both texts and keeps everything inside them", () => {
  const typed = "Cafe\u0301  AU lait\n\n\tÀ emporter";
  const saved = "Café au Lait\r\nÇa va";
  expect(
    markAnswer({
      method: "recall",
      content: { question: "Order?", answer: `\n ${saved}  ` },
      response: { text: `  ${typed}\t\n` },
    }),
  ).toEqual({ attempt: typed, savedAnswer: saved });
});

test("marking refuses an attempt that is only spaces", () => {
  expect(() =>
    markAnswer({ method: "recall", content, response: { text: "   " } }),
  ).toThrow();
});

test("marking refuses a card with a blank saved answer", () => {
  expect(() =>
    markAnswer({
      method: "recall",
      content: { ...content, answer: "   " },
      response,
    }),
  ).toThrow();
});

describe.each(fields)("the $field", ({ field, schema, valid }) => {
  test.each([
    { name: "empty", value: "" },
    { name: "only spaces", value: "   " },
    { name: "only line breaks and tabs", value: "\n\t\r\n" },
    { name: "missing", value: undefined },
    { name: "null", value: null },
  ])("is refused when $name", ({ value }) => {
    expect(schema.safeParse({ ...valid, [field]: value }).success).toBe(false);
  });

  test("is trimmed at the ends only", () => {
    const parsed = schema.parse({ ...valid, [field]: " \n Été  à\nNICE \t" });
    expect(parsed).toEqual({ ...valid, [field]: "Été  à\nNICE" });
  });

  test("may be 5,000 characters long but no longer", () => {
    const withLength = (length: number) =>
      schema.safeParse({ ...valid, [field]: "a".repeat(length) }).success;
    expect(withLength(5000)).toBe(true);
    expect(withLength(5001)).toBe(false);
  });
});
