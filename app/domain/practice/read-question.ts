import { type PracticeMethodId, practiceMethods } from "./methods.ts";

export function readQuestion(card: {
  method: PracticeMethodId;
  content: unknown;
}): string {
  return practiceMethods[card.method].content.parse(card.content).question;
}
