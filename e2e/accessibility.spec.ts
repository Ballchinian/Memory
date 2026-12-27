import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { everyScreen } from "./support/every-screen.ts";
import { desktop, phone, sidewaysScrollers } from "./support/layout.ts";
import { test } from "./support/visitor.ts";

const standards = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const screens = [
  { device: "phone", size: phone },
  { device: "desktop", size: desktop },
];

test.describe.configure({ mode: "parallel" });

async function findProblems(page: Page) {
  const { violations, incomplete } = await new AxeBuilder({ page })
    .withTags(standards)
    .analyze();
  // Axe only calls text in the colour of its background "incomplete".
  const invisible = incomplete.flatMap(({ nodes }) =>
    nodes.filter(({ any }) =>
      any.some(({ data }) => data?.messageKey === "equalRatio"),
    ),
  );
  return [
    ...violations.map(({ id, nodes }) => ({ id, nodes })),
    { id: "invisible text", nodes: invisible },
  ].flatMap(({ id, nodes }) =>
    nodes.map(({ target }) => `${id}: ${target.join(" ")}`),
  );
}

for (const { device, size } of screens) {
  for (const colorScheme of ["light", "dark"] as const) {
    for (const { pages, isSignedIn, visit } of everyScreen) {
      test(`the ${pages} meet WCAG 2.2 AA and fit a ${colorScheme} ${device}`, async ({
        page,
        signUp,
      }) => {
        test.slow();
        await page.setViewportSize(size);
        await page.emulateMedia({ colorScheme });
        if (isSignedIn) await signUp();
        await visit(page, async (screen) => {
          expect.soft(await findProblems(page), screen).toEqual([]);
          const scrollers = await sidewaysScrollers(page);
          expect.soft(scrollers, `${screen}, sideways`).toEqual([]);
        });
      });
    }
  }
}
