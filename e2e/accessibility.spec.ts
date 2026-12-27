import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const paths = ["/", "/today", "/topics", "/settings", "/no-such-page"];
const standards = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const screens = [
  { device: "phone", width: 320, height: 640 },
  { device: "desktop", width: 1280, height: 800 },
];

for (const { device, width, height } of screens) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`every page meets WCAG 2.2 AA on a ${colorScheme} ${device}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ colorScheme });
      for (const path of paths) {
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page })
          .withTags(standards)
          .analyze();
        const found = violations.map(
          ({ id, nodes }) =>
            `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`,
        );
        expect.soft(found, path).toEqual([]);
      }
    });
  }
}
