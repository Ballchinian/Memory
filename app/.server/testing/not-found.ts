import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import { checkAnswer } from "../services/check-answer.ts";
import { NotFoundError } from "../services/errors.ts";
import { getCard } from "../services/get-card.ts";
import { hideCard } from "../services/hide-card.ts";
import { recordReview } from "../services/record-review.ts";
import { updateCard } from "../services/update-card.ts";
import type { ReviewInput } from "./fixtures.ts";

type CardUse = [name: string, use: (input: ReviewInput) => Promise<unknown>];

export const waysToUseACard: CardUse[] = [
  ["getCard", getCard],
  ["checkAnswer", checkAnswer],
  ["recordReview", recordReview],
  [
    "updateCard",
    ({ userId, cardId, now }) =>
      updateCard({
        userId,
        cardId,
        content: { question: "Capital of Peru?", answer: "Lima" },
        startAgain: true,
        now,
      }),
  ],
  ["hideCard", hideCard],
];

export async function expectSameNotFound(
  attempt: (id: string) => Promise<unknown>,
  hiddenId: string,
) {
  const messageFor = async (id: string) => {
    const error = await attempt(id).catch((reason: unknown) => reason);
    expect(error).toBeInstanceOf(NotFoundError);
    return String(error).replaceAll(id, "id");
  };
  expect(await messageFor(hiddenId)).toBe(await messageFor(randomUUID()));
}
