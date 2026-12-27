import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { db } from "../db/client.ts";
import { cardSchedules } from "../db/schema/index.ts";
import { makeCard, makeUser, noon } from "../testing/fixtures.ts";
import { createCard } from "./create-card.ts";
import { createTopic } from "./create-topic.ts";
import { listDueCards } from "./list-due-cards.ts";
import { updateSettings } from "./update-settings.ts";

async function makeCardDue(
  userId: string,
  due: string,
  duePrecision: "time" | "day",
): Promise<string> {
  const { id } = await makeCard(userId);
  await db
    .update(cardSchedules)
    .set({ dueAt: new Date(due), duePrecision })
    .where(eq(cardSchedules.cardId, id));
  return id;
}

async function dueIds(userId: string, now: Date): Promise<string[]> {
  const cards = await listDueCards({ userId, now });
  return cards.map((card) => card.cardId);
}

it("lists a new card straight away, without its saved answer", async () => {
  const userId = await makeUser();
  const topic = await createTopic({ userId, name: "Capitals" });
  const card = await createCard({
    userId,
    topicId: topic.id,
    method: "recall",
    content: { question: "Capital of Peru?", answer: "Lima" },
    now: noon,
  });

  expect(await listDueCards({ userId, now: noon })).toEqual([
    {
      cardId: card.id,
      topicName: "Capitals",
      method: "recall",
      question: "Capital of Peru?",
      revision: expect.any(Number),
    },
  ]);
});

it("lists a card due at a time from that moment and not before", async () => {
  const userId = await makeUser();
  const due = await makeCardDue(userId, "2026-03-10T12:00:00.000Z", "time");
  await makeCardDue(userId, "2026-03-10T12:00:00.001Z", "time");

  expect(await dueIds(userId, noon)).toEqual([due]);
});

it("lists a card due on a day until midnight in UTC by default", async () => {
  const userId = await makeUser();
  const due = await makeCardDue(userId, "2026-03-10T23:59:59.999Z", "day");
  await makeCardDue(userId, "2026-03-11T00:00:00.000Z", "day");

  expect(await dueIds(userId, noon)).toEqual([due]);
});

it("ends the day at midnight in the user's own time zone", async () => {
  const userId = await makeUser();
  await updateSettings({
    userId,
    settings: { targetRecall: 0.9, timeZone: "Pacific/Auckland" },
  });
  const due = await makeCardDue(userId, "2026-03-11T10:59:59.999Z", "day");
  await makeCardDue(userId, "2026-03-11T11:00:00.000Z", "day");

  expect(await dueIds(userId, noon)).toEqual([due]);
});

it("lists all of today's cards on a day that lasts 25 hours", async () => {
  const userId = await makeUser();
  await updateSettings({
    userId,
    settings: { targetRecall: 0.9, timeZone: "Europe/London" },
  });
  const due = await makeCardDue(userId, "2026-10-25T23:45:00.000Z", "day");

  const justAfterMidnight = new Date("2026-10-24T23:10:00.000Z");
  expect(await dueIds(userId, justAfterMidnight)).toEqual([due]);
});

it("puts the longest overdue card first", async () => {
  const userId = await makeUser();
  const second = await makeCardDue(userId, "2026-03-08T09:00:00.000Z", "day");
  const third = await makeCardDue(userId, "2026-03-10T11:00:00.000Z", "time");
  const first = await makeCardDue(userId, "2026-01-02T18:00:00.000Z", "time");

  expect(await dueIds(userId, noon)).toEqual([first, second, third]);
});
