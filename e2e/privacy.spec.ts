import { expect } from "@playwright/test";
import { heading, link, open } from "./support/forms.ts";
import { test } from "./support/visitor.ts";

test("every visitor can find who runs the site and how to reach them", async ({
  page,
}) => {
  await open(page, "/sign-up");
  await link(page, "Privacy").click();
  await expect(heading(page)).toHaveText("Privacy");
  await expect(page.getByText("Sam Owner runs this site")).toBeVisible();
  await expect(link(page, "owner@example.com").first()).toHaveAttribute(
    "href",
    "mailto:owner@example.com",
  );
});
