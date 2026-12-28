import type { Locator } from "@playwright/test";

/**
 * Whether some styles show on screen: overrides them and looks for a difference.
 * This sees through every way of hiding something (clipped, off screen, same
 * colour as the background), which the computed style does not.
 */
async function isSeen(link: Locator, overrides: Record<string, string>) {
  const screenshot = () => link.page().screenshot({ animations: "disabled" });
  const before = await screenshot();
  await link.evaluate((element: HTMLElement, styles) => {
    for (const [name, value] of Object.entries(styles)) {
      element.style.setProperty(name, value, "important");
    }
  }, overrides);
  const after = await screenshot();
  await link.evaluate((element: HTMLElement, styles) => {
    for (const name of Object.keys(styles)) element.style.removeProperty(name);
  }, overrides);
  return !before.equals(after);
}

export function isTextSeen(link: Locator) {
  return isSeen(link, { "-webkit-text-fill-color": "transparent" });
}

export function isFocusRingSeen(link: Locator) {
  return isSeen(link, { outline: "none", "box-shadow": "none" });
}

/** Brightness from 0 (black) to 255 (white), as drawn on screen. */
export async function brightness(area: Locator) {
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
