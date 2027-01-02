import type { Page } from "@playwright/test";
import { createTopic, openCardEditor, writeCard } from "./cards.ts";

export const sections = [
  { name: "Today", path: "/today" },
  { name: "Topics", path: "/topics" },
  { name: "Settings", path: "/settings" },
];

export const notFoundPath = "/no-such-page";

export const accountPages = [
  { path: "/sign-up", heading: "Create an account" },
  { path: "/sign-in", heading: "Sign in" },
  { path: "/reset-password", heading: "Reset your password" },
  { path: "/privacy", heading: "Privacy" },
];

/** Gives the signed-in person a topic and a due card, to fill every page. */
export async function makeSignedInPages(page: Page) {
  const topicPath = await createTopic(page, "European capitals");
  const question = "What is the capital of France?";
  await writeCard(page, topicPath, { question, answer: "Paris" });
  const cardPath = await openCardEditor(page, topicPath, question);
  return {
    withNavigation: [
      ...sections.map(({ name, path }) => ({ path, heading: name })),
      { path: "/settings/delete-account", heading: "Delete your account" },
      { path: "/privacy", heading: "Privacy" },
      { path: topicPath, heading: "European capitals" },
      { path: `${topicPath}/cards/new`, heading: "Write a card" },
      { path: `${topicPath}/edit`, heading: "Edit topic" },
      { path: cardPath, heading: "Edit card" },
      { path: notFoundPath, heading: "Page not found" },
    ],
    review: { path: "/review", heading: "Review: European capitals" },
  };
}
