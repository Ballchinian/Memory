import { expect, type Locator, type Page } from "@playwright/test";
import { heading, open } from "./support/forms.ts";
import {
  desktop,
  doubleTextSize,
  phone,
  sidewaysScrollers,
} from "./support/layout.ts";
import {
  accountPages,
  makeSignedInPages,
  notFoundPath,
  sections,
} from "./support/pages.ts";
import { brightness, isFocusRingSeen, isTextSeen } from "./support/seen.ts";
import { test } from "./support/visitor.ts";

test.describe.configure({ mode: "parallel" });

function mainNavigation(page: Page) {
  return page
    .getByRole("banner")
    .getByRole("navigation", { name: "Main", exact: true });
}

function sectionLink(page: Page, name: string) {
  return mainNavigation(page).getByRole("link", { name, exact: true });
}

function currentLinks(page: Page) {
  return page
    .getByRole("link")
    .evaluateAll((links) =>
      links
        .filter((link) => (link.ariaCurrent ?? "false") !== "false")
        .map((link) => `${link.textContent?.trim()}: ${link.ariaCurrent}`),
    );
}

function holdsFocus(area: Locator) {
  return area.evaluate((element) => element.contains(document.activeElement));
}

async function expectOneMainAndHeading(page: Page, name: string) {
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(heading(page)).toHaveText([name]);
  await expect(page).toHaveTitle(new RegExp(`^${RegExp.escape(name)}`));
}

test("every page has one main area, one heading and its own title", async ({
  page,
  signUp,
}) => {
  for (const { path, heading: name } of accountPages) {
    await test.step(path, async () => {
      await page.goto(path);
      await expectOneMainAndHeading(page, name);
      await expect(mainNavigation(page)).toHaveCount(0);
    });
  }

  await signUp();
  const { withNavigation, review } = await makeSignedInPages(page);
  for (const { path, heading: name } of withNavigation) {
    await test.step(path, async () => {
      await page.goto(path);
      await expectOneMainAndHeading(page, name);
      await expect(mainNavigation(page).getByRole("link")).toHaveText(
        sections.map((section) => section.name),
      );
    });
  }
  await page.goto(review.path);
  await expectOneMainAndHeading(page, review.heading);
  await expect(mainNavigation(page)).toHaveCount(0);
});

test("each navigation link opens its page and becomes the current one", async ({
  page,
  signUp,
}) => {
  await signUp();
  await open(page, notFoundPath);
  for (const { name, path } of sections) {
    await sectionLink(page, name).click();
    await expect(page).toHaveURL(path);
    await expect(heading(page)).toHaveText(name);
    await expect(page).toHaveTitle(new RegExp(`^${name}`));
    await expect.poll(() => currentLinks(page)).toEqual([`${name}: page`]);
  }
});

test("no link is current on a not found page", async ({ page }) => {
  await open(page, notFoundPath);
  await expect(sectionLink(page, "Today")).toBeVisible();
  expect(await currentLinks(page)).toEqual([]);
});

test("the first Tab shows a link that skips past the navigation", async ({
  page,
  signUp,
}) => {
  await signUp();
  const { withNavigation } = await makeSignedInPages(page);
  const skipLink = page.getByRole("link", {
    name: "Skip to main content",
    exact: true,
  });
  for (const { path } of withNavigation) {
    await test.step(path, async () => {
      await open(page, path);
      expect(await isTextSeen(skipLink), "seen before focus").toBe(false);
      await page.keyboard.press("Tab");
      await expect(skipLink).toBeFocused();
      expect(await isTextSeen(skipLink), "seen with focus").toBe(true);

      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      expect(await holdsFocus(page.getByRole("banner"))).toBe(false);
      await expect(skipLink).not.toBeFocused();
    });
  }
});

test("Tab reaches every link in order, each with a visible focus ring", async ({
  page,
  signUp,
}) => {
  await signUp();
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await open(page, "/today");
    await expect(sectionLink(page, "Settings")).toBeVisible();
    for (const link of await page.getByRole("link").all()) {
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      const name = await link.textContent();
      expect(await isFocusRingSeen(link), `${name}, ${colorScheme}`).toBe(true);
    }
  }
});

test("following a link by keyboard moves focus to the main area", async ({
  page,
  signUp,
}) => {
  await signUp();
  await open(page, notFoundPath);
  for (const { name } of sections) {
    await sectionLink(page, name).press("Enter");
    await expect(heading(page)).toHaveText(name);
    await expect.poll(() => holdsFocus(page.getByRole("main"))).toBe(true);
  }
});

test("a first visit leaves focus where the browser puts it", async ({
  page,
  signUp,
}) => {
  const expectNoFocus = async (path: string) => {
    await open(page, path);
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(focused, path).toBe("BODY");
  };
  for (const { path } of accountPages) await expectNoFocus(path);
  await signUp();
  const { withNavigation } = await makeSignedInPages(page);
  for (const { path } of withNavigation) await expectNoFocus(path);
});

test("nothing scrolls sideways with text at twice its size", async ({
  page,
  signUp,
}) => {
  await page.setViewportSize(desktop);
  const expectToFit = async (path: string) => {
    await open(page, path);
    await doubleTextSize(page);
    expect(await sidewaysScrollers(page), path).toEqual([]);
  };
  for (const { path } of accountPages) await expectToFit(path);
  await signUp();
  const { withNavigation, review } = await makeSignedInPages(page);
  for (const { path } of [...withNavigation, review]) await expectToFit(path);
});

test("navigation links are large enough to tap on a phone", async ({
  page,
  signUp,
}) => {
  await signUp();
  await page.setViewportSize(phone);
  await page.goto("/today");
  for (const { name } of sections) {
    const box = await sectionLink(page, name).boundingBox();
    expect(box?.width, `${name} width`).toBeGreaterThanOrEqual(24);
    expect(box?.height, `${name} height`).toBeGreaterThanOrEqual(24);
  }
});

test("the colours follow the device's light or dark setting", async ({
  page,
  signUp,
}) => {
  const middle = 255 / 2;
  const title = heading(page);
  await signUp();

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/today");
  const dark = await brightness(title);
  expect(dark.background).toBeLessThan(middle);
  expect(dark.lightest).toBeGreaterThan(middle);

  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  const light = await brightness(title);
  expect(light.background).toBeGreaterThan(middle);
  expect(light.darkest).toBeLessThan(middle);
});

test("no page logs an error or warning in the console", async ({
  page,
  signUp,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    const { url } = message.location();
    const isNotFoundStatus =
      message.text().startsWith("Failed to load resource") &&
      url.endsWith(notFoundPath);
    if (["error", "warning"].includes(message.type()) && !isNotFoundStatus) {
      problems.push(`${page.url()}: ${message.text()} (${url})`);
    }
  });

  for (const { path } of accountPages) await open(page, path);
  await signUp();
  const { withNavigation, review } = await makeSignedInPages(page);
  for (const { path } of [review, ...withNavigation]) await open(page, path);
  for (const { name } of sections) {
    await sectionLink(page, name).click();
    await expect(heading(page)).toHaveText(name);
  }
  expect(problems).toEqual([]);
});
