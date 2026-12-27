import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import {
  makeCard,
  makeUser,
  savedReviews,
  savedSchedule,
} from "../testing/fixtures.ts";
import { checkAnswer } from "./check-answer.ts";
import { NotFoundError } from "./errors.ts";

it.each([
  ["an attempt", { text: "Lyon" }, "Lyon"],
  ["no attempt for I don't know", null, null],
])(
  "shows %s next to the saved answer and saves nothing",
  async (_, response, attempt) => {
    const userId = await makeUser();
    const { id: cardId } = await makeCard(userId);
    const before = await savedSchedule(cardId);

    expect(await checkAnswer({ userId, cardId, response })).toEqual({
      attempt,
      savedAnswer: "Paris",
    });

    expect(await savedReviews(cardId)).toEqual([]);
    expect(await savedSchedule(cardId)).toEqual(before);
  },
);

it.each([
  ["an empty text", { text: "" }],
  ["only spaces", { text: " \t\n " }],
  ["no text", {}],
  ["nothing at all", undefined],
])("refuses %s", async (_, response) => {
  const userId = await makeUser();
  const { id: cardId } = await makeCard(userId);

  await expect(checkAnswer({ userId, cardId, response })).rejects.toThrow();
});

it.each([
  ["an attempt", { text: "Lyon" }],
  ["I don't know", null],
])(
  "hides someone else's card and a missing one, given %s",
  async (_, response) => {
    const [mine, theirs] = [await makeUser(), await makeUser()];
    const { id: theirCard } = await makeCard(theirs);

    for (const cardId of [theirCard, randomUUID()]) {
      await expect(
        checkAnswer({ userId: mine, cardId, response }),
      ).rejects.toThrow(NotFoundError);
    }
  },
);
