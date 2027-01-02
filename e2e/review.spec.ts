import { expect, type Page } from "@playwright/test";
import {
  answerField,
  comparison,
  createTopic,
  openCardEditor,
  startReview,
  writeCard,
} from "./support/cards.ts";
import {
  button,
  dialog,
  expectProblem,
  field,
  heading,
  link,
} from "./support/forms.ts";
import { minutesAfter } from "./support/next-due.ts";
import { savedReviews } from "./support/saved-reviews.ts";
import { recordTraffic } from "./support/traffic.ts";
import { test } from "./support/visitor.ts";

const noon = new Date("2026-01-01T12:00:00.000Z");
const saved =
  /^Saved\. That card is next due (today at \d{2}:\d{2}|tomorrow( at \d{2}:\d{2})?|on \w+day \d{1,2} \w+ \d{4})\.$/;
const notSaved =
  "That card was reviewed or changed in another tab, so nothing was saved here.";
const france = { question: "Capital of France?", answer: "Paris-on-Seine" };
const peru = { question: "Capital of Peru?", answer: "Lima-by-the-sea" };

const ratings = [
  { key: "1", name: "Again", rating: "again" },
  { key: "2", name: "Hard", rating: "hard" },
  { key: "3", name: "Good", rating: "good" },
  { key: "4", name: "Easy", rating: "easy" },
];

const waysToRate = [
  {
    way: "key",
    rate: (page: Page, { key }: { key: string }) => page.keyboard.press(key),
  },
  {
    way: "button",
    rate: (page: Page, { name }: { name: string }) =>
      button(page, name).click(),
  },
];

test.describe.configure({ mode: "parallel" });

test("a saved answer is sent only after an attempt at its card", async ({
  page,
  signUp,
  moveClock,
}) => {
  await signUp();
  const topicPath = await createTopic(page, "Capitals");
  await moveClock(noon);
  await writeCard(page, topicPath, france);
  await moveClock(minutesAfter(noon, 1));
  await writeCard(page, topicPath, peru);

  const traffic = recordTraffic(page);
  const expectHidden = async (answer: string) => {
    expect(await traffic.received()).not.toContain(answer);
    expect(await page.content()).not.toContain(answer);
  };
  await startReview(page);
  await expect(page.getByText(france.question)).toBeVisible();
  await expect(page.getByText(peru.question)).toHaveCount(0);
  expect(await traffic.received()).toContain(france.question);
  await expectHidden(france.answer);

  await answerField(page).fill("Lyon");
  await button(page, "Check answer").click();
  await expect(comparison(page)).toContainText(france.answer);
  expect(await traffic.received()).toContain(france.answer);

  await button(page, "Good").click();
  await expect(page.getByText(peru.question)).toBeVisible();
  await expectHidden(peru.answer);
  await button(page, "I don't know").click();
  await expect(comparison(page)).toContainText(peru.answer);
  expect(traffic.sent()).toContain("Lyon");
  expect(traffic.sent()).not.toMatch(/due/i);
});

test("an empty answer is refused without showing the saved one", async ({
  page,
  signUp,
}) => {
  const { email } = await signUp();
  await writeCard(page, await createTopic(page, "Capitals"), france);
  await startReview(page);
  const traffic = recordTraffic(page);

  for (const blank of ["", "   "]) {
    await answerField(page).fill(blank);
    await answerField(page).press("Enter");
    await expectProblem(
      answerField(page),
      "Type your answer, or choose I don't know.",
    );
    await expect(answerField(page)).toBeFocused();
    await expect(answerField(page)).toHaveValue(blank);
  }
  await expect(comparison(page)).toHaveCount(0);
  expect(await traffic.received()).not.toContain(france.answer);

  await link(page, "Stop reviewing").click();
  await expect(page).toHaveURL("/today");
  await expect(page.getByText("1 card is due", { exact: true })).toBeVisible();
  expect(await savedReviews(email)).toEqual([]);
});

for (const { way, rate } of waysToRate) {
  test(`each rating can be given by ${way} and is kept with its attempt`, async ({
    page,
    signUp,
    moveClock,
  }) => {
    const { email } = await signUp();
    const topicPath = await createTopic(page, "Numbers");
    for (const [index, { key }] of ratings.entries()) {
      await moveClock(minutesAfter(noon, index));
      await writeCard(page, topicPath, {
        question: `Question ${key}?`,
        answer: `Saved ${key}`,
      });
    }

    await startReview(page);
    for (const choice of ratings) {
      const { key } = choice;
      await expect(page.getByText(`Question ${key}?`)).toBeVisible();
      await expect(answerField(page)).toHaveValue("");
      await answerField(page).click();
      await page.keyboard.type(`Line ${key}`);
      await page.keyboard.press("Shift+Enter");
      await page.keyboard.type("1234");
      await expect(answerField(page)).toHaveValue(`Line ${key}\n1234`);
      await page.keyboard.press("Enter");

      const region = comparison(page);
      await expect(region).toBeFocused();
      await expect(region.getByRole("heading", { level: 2 })).toHaveText([
        "Your answer",
        "Saved answer",
      ]);
      await expect(region).toContainText(/Line \d\s+1234/, {
        useInnerText: true,
      });
      await expect(region).toContainText(`Saved ${key}`);
      await expect(
        region
          .getByRole("group", { name: "How well did you know it?" })
          .getByRole("button"),
      ).toHaveText(ratings.map(({ name }) => new RegExp(name)));

      await rate(page, choice);
      await expect(region).toHaveCount(0);
      await expect(page.getByRole("status")).toHaveText(saved);
      if (choice !== ratings.at(-1)) {
        await expect(answerField(page)).toBeFocused();
      }
    }

    await expect(heading(page)).toHaveText("Review");
    await expect(
      page.getByText("Nothing is left to review right now."),
    ).toBeVisible();
    await link(page, "Back to Today").click();
    await expect(page).toHaveURL("/today");
    await expect(page.getByText("Nothing is due right now.")).toBeVisible();
    expect(await savedReviews(email)).toEqual(
      ratings.map(({ key, rating }) => ({
        question: `Question ${key}?`,
        rating,
        response: {
          text: expect.stringMatching(new RegExp(`^Line ${key}\\r?\\n1234$`)),
        },
      })),
    );
  });
}

test("I don't know shows only the saved answer and counts as again", async ({
  page,
  signUp,
}) => {
  const { email } = await signUp();
  await writeCard(page, await createTopic(page, "Capitals"), france);
  await startReview(page);
  await answerField(page).fill("Half a guess");
  await button(page, "I don't know").click();

  const region = comparison(page);
  await expect(region).toBeFocused();
  await expect(region).toContainText(france.answer);
  await expect(
    region.getByRole("heading", { name: "Your answer" }),
  ).toHaveCount(0);
  await expect(region).not.toContainText("Half a guess");
  await expect(page.getByRole("button")).toHaveText(["Continue"]);

  await page.keyboard.press("4");
  await button(page, "Continue").click();
  await expect(page.getByRole("status")).toHaveText(saved);
  expect(await savedReviews(email)).toEqual([
    { question: france.question, rating: "again", response: null },
  ]);
});

test("the longest overdue card comes first, under its own topic", async ({
  page,
  signUp,
  moveClock,
}) => {
  await signUp();
  const writtenFirst = await createTopic(page, "Countries");
  const overdueLongest = await createTopic(page, "Rivers");
  await moveClock(noon);
  await writeCard(page, writtenFirst, peru);
  await moveClock(minutesAfter(noon, -60));
  await writeCard(page, overdueLongest, france);
  await moveClock(minutesAfter(noon, 1));

  await startReview(page);
  await expect(heading(page)).toHaveText("Review: Rivers");
  await expect(page.getByText(france.question)).toBeVisible();
  await button(page, "I don't know").click();
  await button(page, "Continue").click();
  await expect(heading(page)).toHaveText("Review: Countries");
  await expect(page).toHaveTitle(/^Review: Countries/);
  await expect(page.getByText(peru.question)).toBeVisible();
});

test("a card rated in another tab is not saved twice", async ({
  page,
  context,
  signUp,
}) => {
  const { email } = await signUp();
  await writeCard(page, await createTopic(page, "Capitals"), france);
  const otherTab = await context.newPage();
  for (const tab of [page, otherTab]) {
    await startReview(tab);
    await answerField(tab).fill("Lyon");
    await button(tab, "Check answer").click();
    await expect(comparison(tab)).toBeVisible();
  }

  await button(page, "Good").evaluate((element: HTMLElement) => {
    element.click();
    element.click();
  });
  await expect(page.getByRole("status")).toHaveText(saved);
  await button(otherTab, "Easy").click();
  await expect(otherTab.getByRole("alert")).toHaveText(notSaved);
  expect(await savedReviews(email)).toEqual([
    { question: france.question, rating: "good", response: { text: "Lyon" } },
  ]);
});

const changes = [
  {
    change: "edited",
    make: async (page: Page) => {
      await field(page, "Your answer").fill("Paris");
      await button(page, "Save changes").click();
    },
  },
  {
    change: "deleted",
    make: async (page: Page) => {
      await button(page, "Delete card").click();
      await button(dialog(page, "Delete this card?"), "Delete card").click();
    },
  },
];

for (const { change, make } of changes) {
  test(`a rating is not saved for a card ${change} in another tab`, async ({
    page,
    context,
    signUp,
  }) => {
    const { email } = await signUp();
    const topicPath = await createTopic(page, "Capitals");
    await writeCard(page, topicPath, france);
    await startReview(page);
    await answerField(page).fill("Lyon");
    await button(page, "Check answer").click();
    await expect(comparison(page)).toBeVisible();

    const otherTab = await context.newPage();
    await openCardEditor(otherTab, topicPath, france.question);
    await make(otherTab);
    await expect(otherTab).toHaveURL(topicPath);

    await button(page, "Good").click();
    await expect(page.getByRole("alert")).toHaveText(notSaved);
    expect(await savedReviews(email)).toEqual([]);
  });
}
