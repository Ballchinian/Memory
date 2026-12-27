import type { Page } from "@playwright/test";

/** Records the forms the page sends and all it receives from now on. */
export function recordTraffic(page: Page) {
  const bodies: Promise<string>[] = [];
  const sent: string[] = [];
  page.on("response", (response) => {
    // A redirect or a cancelled request has no body to read.
    bodies.push(response.text().catch(() => ""));
  });
  page.on("request", (request) => {
    if (request.method() === "GET") return;
    const body = request.postData() ?? "";
    // The random boundary between form fields could spell anything.
    sent.push(request.url(), body.replace(/-+WebKitFormBoundary\w+/g, ""));
  });
  return {
    received: async () => (await Promise.all(bodies)).join("\n"),
    sent: () => sent.join("\n"),
  };
}
