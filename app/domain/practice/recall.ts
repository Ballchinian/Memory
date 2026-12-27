import { z } from "zod";
import type { PracticeMethod } from "./practice-method.ts";

const text = z.string().trim().min(1).max(5000);

const content = z.object({ question: text, answer: text });
const response = z.object({ text });

export const recall: PracticeMethod<typeof content, typeof response> = {
  content,
  response,
  mark: (card, given) => ({ attempt: given.text, savedAnswer: card.answer }),
};
