import { eq } from "drizzle-orm";
import { auth } from "../auth.ts";
import { createCard } from "../services/create-card.ts";
import { createTopic } from "../services/create-topic.ts";
import { db } from "./client.ts";
import { user } from "./schema/index.ts";

export const demoLogin = {
  email: "demo@example.com",
  password: "demo-password-only",
};

const localHosts = ["localhost", "127.0.0.1", "[::1]"];

const demoTopics = [
  {
    name: "Capital cities",
    cards: [
      { question: "What is the capital of Australia?", answer: "Canberra" },
      { question: "What is the capital of Canada?", answer: "Ottawa" },
    ],
  },
  {
    name: "Biology",
    cards: [
      {
        question: "What do mitochondria do?",
        answer: "They release energy from food as ATP, which the cell can use.",
      },
      {
        question: "Why do leaves look green?",
        answer: "Chlorophyll absorbs red and blue light and reflects green.",
      },
    ],
  },
];

export async function seedDemo(input: { databaseUrl: string; now: Date }) {
  if (!localHosts.includes(new URL(input.databaseUrl).hostname)) {
    throw new Error("Demo data only goes into a local database");
  }

  await db.delete(user).where(eq(user.email, demoLogin.email));
  const userId = await createDemoUser();

  for (const { name, cards } of demoTopics) {
    const topic = await createTopic({ userId, name });
    for (const content of cards) {
      await createCard({
        userId,
        topicId: topic.id,
        method: "recall",
        content,
        now: input.now,
      });
    }
  }
}

async function createDemoUser(): Promise<string> {
  const { internalAdapter, password } = await auth.$context;
  const { id } = await internalAdapter.createUser(
    { name: "Demo User", email: demoLogin.email, emailVerified: true },
    { method: "seed" },
  );
  await internalAdapter.linkAccount({
    userId: id,
    accountId: id,
    providerId: "credential",
    password: await password.hash(demoLogin.password),
  });
  return id;
}
