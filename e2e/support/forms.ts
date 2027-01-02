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

export function button(area: Page | Locator, name: string) {
  return area.getByRole("button", { name, exact: true });
}

export function link(page: Page, name: string) {
  return page.getByRole("link", { name, exact: true });
}

/** An open question with buttons, whichever dialog role it is given. */
export function dialog(page: Page, title: string) {
  const name = { name: title, exact: true };
  return page.getByRole("dialog", name).or(page.getByRole("alertdialog", name));
}

export async function expectProblem(input: Locator, message: string) {
  await expect(input).toHaveAccessibleDescription(
    new RegExp(RegExp.escape(message)),
  );
  await expect(input.page().getByText(message, { exact: true })).toBeVisible();
}

export async function expectNotFound(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(404);
  await expect(heading(page)).toHaveText("Page not found");
}
