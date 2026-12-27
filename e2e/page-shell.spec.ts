import { expect, type Locator, type Page, test } from "@playwright/test";

const sections = [
  { name: "Today", path: "/today" },
  { name: "Topics", path: "/topics" },
  { name: "Settings", path: "/settings" },
];
const notFoundPath = "/no-such-page";
const pages = [
  { path: "/", heading: "Memory site" },
  ...sections.map(({ name, path }) => ({ path, heading: name })),
  { path: notFoundPath, heading: "Page not found" },
];

const phone = { width: 320, height: 640 };
const desktop = { width: 1280, height: 800 };

/** Waits for the page's scripts too, which "load" alone does not cover. */
async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
}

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

/**
 * Whether a style shows on screen: overrides it and looks for a difference.
 * This sees through every way of hiding something (clipped, off screen, same
 * colour as the background), which the computed style does not.
 */
async function isSeen(link: Locator, property: string, override: string) {
  const screenshot = () => link.page().screenshot({ animations: "disabled" });
  const before = await screenshot();
  await link.evaluate(
    (element: HTMLElement, [name, value]) =>
      element.style.setProperty(name, value, "important"),
    [property, override] as const,
  );
  const after = await screenshot();
  await link.evaluate(
    (element: HTMLElement, name) => element.style.removeProperty(name),
    property,
  );
  return !before.equals(after);
}

function isTextSeen(link: Locator) {
  return isSeen(link, "-webkit-text-fill-color", "transparent");
}

function isOutlineSeen(link: Locator) {
  return isSeen(link, "outline", "none");
}

function sidewaysScrollers(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll("*")]
      .filter(
        (element) =>
          element === document.documentElement ||
          ["auto", "scroll"].includes(getComputedStyle(element).overflowX),
      )
      .filter((element) => element.scrollWidth > element.clientWidth)
      .map((element) => element.tagName),
  );
}

function doubleTextSize(page: Page) {
  return page.evaluate(() => {
    const sizes = [...document.querySelectorAll<HTMLElement>("body, body *")]
      .filter((element) => element instanceof HTMLElement)
      .map((element) => ({
        element,
        size: Number.parseFloat(getComputedStyle(element).fontSize),
      }));
    for (const { element, size } of sizes) {
      element.style.setProperty("font-size", `${size * 2}px`, "important");
    }
  });
}

/** Brightness from 0 (black) to 255 (white), as drawn on screen. */
async function brightness(area: Locator) {
  const image = await area.screenshot({ animations: "disabled" });
  return area.page().evaluate(
    async (bytes) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("No canvas to read the screenshot with");
      context.drawImage(bitmap, 0, 0);
      const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const levels: number[] = [];
      for (let i = 0; i < data.length; i += 4) {
        const [red = 0, green = 0, blue = 0] = data.subarray(i, i + 3);
        levels.push(0.2126 * red + 0.7152 * green + 0.0722 * blue);
      }
      levels.sort((a, b) => a - b);
      return {
        darkest: levels.at(0) ?? Number.NaN,
        background: levels.at(Math.floor(levels.length / 2)) ?? Number.NaN,
        lightest: levels.at(-1) ?? Number.NaN,
      };
    },
    [...image],
  );
}

test("every page has the navigation, one main area and one heading", async ({
  page,
}) => {
  for (const { path, heading } of pages) {
    await test.step(path, async () => {
      await page.goto(path);
      await expect(mainNavigation(page).getByRole("link")).toHaveText(
        sections.map(({ name }) => name),
      );
      await expect(page.getByRole("main")).toHaveCount(1);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText([
        heading,
      ]);
    });
  }
});

test("each navigation link opens its page and becomes the current one", async ({
  page,
}) => {
  await open(page, "/");
  for (const { name, path } of sections) {
    await sectionLink(page, name).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page).toHaveTitle(new RegExp(`^${name}`));
    await expect.poll(() => currentLinks(page)).toEqual([`${name}: page`]);
  }
});

test("no link is current on the home page or a not found page", async ({
  page,
}) => {
  for (const path of ["/", notFoundPath]) {
    await open(page, path);
    await expect(sectionLink(page, "Today")).toBeVisible();
    expect(await currentLinks(page), path).toEqual([]);
  }
});

test("the first Tab shows a link that skips past the navigation", async ({
  page,
}) => {
  const skipLink = page.getByRole("link", {
    name: "Skip to main content",
    exact: true,
  });
  for (const { path } of pages) {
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

test("Tab reaches every link in order, each with a visible outline", async ({
  page,
}) => {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme });
    await open(page, "/today");
    await expect(sectionLink(page, "Settings")).toBeVisible();
    for (const link of await page.getByRole("link").all()) {
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      const name = await link.textContent();
      expect(await isOutlineSeen(link), `${name}, ${colorScheme}`).toBe(true);
    }
  }
});

test("following a link by keyboard moves focus to the main area", async ({
  page,
}) => {
  await open(page, "/");
  for (const { name } of sections) {
    await sectionLink(page, name).press("Enter");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect.poll(() => holdsFocus(page.getByRole("main"))).toBe(true);
  }
});

test("a first visit leaves focus where the browser puts it", async ({
  page,
}) => {
  for (const { path } of pages) {
    await open(page, path);
    const focused = await page.evaluate(() => document.activeElement?.tagName);
    expect(focused, path).toBe("BODY");
  }
});

test("nothing scrolls sideways on a narrow phone", async ({ page }) => {
  await page.setViewportSize(phone);
  for (const { path } of pages) {
    await open(page, path);
    expect(await sidewaysScrollers(page), path).toEqual([]);
  }
});

test("nothing scrolls sideways with text at twice its size", async ({
  page,
}) => {
  await page.setViewportSize(desktop);
  for (const { path } of pages) {
    await open(page, path);
    await doubleTextSize(page);
    expect(await sidewaysScrollers(page), path).toEqual([]);
  }
});

test("navigation links are large enough to tap on a phone", async ({
  page,
}) => {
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
}) => {
  const middle = 255 / 2;
  const heading = page.getByRole("heading", { level: 1 });

  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/today");
  const dark = await brightness(heading);
  expect(dark.background).toBeLessThan(middle);
  expect(dark.lightest).toBeGreaterThan(middle);

  await page.emulateMedia({ colorScheme: "light" });
  await page.reload();
  const light = await brightness(heading);
  expect(light.background).toBeGreaterThan(middle);
  expect(light.darkest).toBeLessThan(middle);
});

test("no page logs an error or warning in the console", async ({ page }) => {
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

  for (const { path } of pages) {
    await open(page, path);
  }
  for (const { name } of sections) {
    await sectionLink(page, name).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  }
  expect(problems).toEqual([]);
});
