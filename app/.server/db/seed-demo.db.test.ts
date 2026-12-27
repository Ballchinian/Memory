import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import { auth } from "../auth.ts";
import { listDueCards } from "../services/list-due-cards.ts";
import { makeReviewedCard, noon, only } from "../testing/fixtures.ts";
import { db } from "./client.ts";
import { reviews, user } from "./schema/index.ts";
import { demoLogin, seedDemo } from "./seed-demo.ts";

const local = "postgres://memory@localhost:5433/memory_site";

it("gives the demo user due cards again on every run, and leaves others alone", async () => {
  const other = await makeReviewedCard();

  await seedDemo({ databaseUrl: local, now: noon });
  await seedDemo({ databaseUrl: local, now: noon });

  const signedIn = await auth.api.signInEmail({ body: demoLogin });
  const demoUsers = await db
    .select()
    .from(user)
    .where(eq(user.email, demoLogin.email));
  expect(only(demoUsers).id).toBe(signedIn.user.id);
  const due = await listDueCards({ userId: signedIn.user.id, now: noon });
  expect(due.length).toBeGreaterThanOrEqual(3);
  const kept = await db
    .select()
    .from(reviews)
    .where(eq(reviews.userId, other.userId));
  expect(kept).toHaveLength(1);
});

it.each([
  "postgres://memory@db.example.com/site",
  "postgres://localhost:pass@db.example.com/site",
  "postgres://memory@localhost.example.com/site",
])(
  "refuses to touch a database on another machine: %s",
  async (databaseUrl) => {
    await expect(seedDemo({ databaseUrl, now: noon })).rejects.toThrow(/local/);
  },
);
