import type { Page } from "@playwright/test";

export const phone = { width: 320, height: 640 };
export const desktop = { width: 1280, height: 800 };

export function sidewaysScrollers(page: Page) {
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

export function doubleTextSize(page: Page) {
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
