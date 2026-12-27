import { expect, type Locator, type Page } from "@playwright/test";

/** Waits for the page's scripts too, which "load" alone does not cover. */
export async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" });
}

export function heading(page: Page) {
  return page.getByRole("heading", { level: 1 });
}

export function field(page: Page, label: string) {
  return page.getByLabel(label, { exact: true });
}

export function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

export function link(page: Page, name: string) {
  return page.getByRole("link", { name, exact: true });
}

export async function expectProblem(input: Locator, message: string) {
  await expect(input).toHaveAccessibleDescription(
    new RegExp(RegExp.escape(message)),
  );
  await expect(input.page().getByText(message, { exact: true })).toBeVisible();
}
