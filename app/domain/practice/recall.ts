import { z } from "zod";
import type { PracticeMethod } from "./practice-method.ts";

const requiredText = (whenEmpty: string) =>
  z
    .string()
    .trim()
    .min(1, whenEmpty)
    .max(5000, "Use at most 5,000 characters.");

const content = z.object({
  question: requiredText("Enter a question."),
  answer: requiredText("Enter an answer."),
});
const response = z.object({
  text: requiredText("Type your answer, or choose I don't know."),
});

export const recall: PracticeMethod<typeof content, typeof response> = {
  content,
  response,
  mark: (card, given) => ({
    attempt: given?.text ?? null,
    savedAnswer: card.answer,
  }),
};
