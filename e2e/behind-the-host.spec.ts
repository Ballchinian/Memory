import { randomUUID } from "node:crypto";
import { type APIRequestContext, expect, test } from "@playwright/test";

const host = "memory.example.com";
const randomVisitor = () =>
  `2001:db8:${randomUUID().slice(0, 4)}:${randomUUID().slice(0, 4)}::1`;

function signIn(
  request: APIRequestContext,
  { visitor = randomVisitor(), origin = `https://${host}`, forwardedFor = "" },
) {
  return request.post("/sign-in", {
    form: { email: "nobody@example.com", password: "not-the-password" },
    headers: {
      origin,
      "x-forwarded-host": host,
      "x-forwarded-proto": "https",
      "x-real-ip": visitor,
      ...(forwardedFor && { "x-forwarded-for": forwardedFor }),
    },
  });
}

test("forms work when the host ends HTTPS, and other sites' forms don't", async ({
  request,
}) => {
  const own = await signIn(request, {});
  expect(await own.text()).toContain("match an account.");

  const foreign = await signIn(request, { origin: "https://evil.example.org" });
  expect(foreign.status()).toBe(400);
  expect(await foreign.text()).not.toContain("match an account.");
});

test("too many tries only stop the visitor who made them", async ({
  request,
}) => {
  const visitor = randomVisitor();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await signIn(request, { visitor });
  }

  const pretending = { visitor, forwardedFor: "192.0.2.1" };
  const blocked = await signIn(request, pretending);
  expect(await blocked.text()).toContain("Too many tries.");
  const someoneElse = await signIn(request, {});
  expect(await someoneElse.text()).toContain("match an account.");
});

test("password tries on deleting an account are limited", async ({
  request,
}) => {
  const visitor = randomVisitor();
  const statuses: number[] = [];
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await request.post("/api/auth/account/delete", {
      headers: { "x-real-ip": visitor },
      data: { password: "a-guess" },
    });
    statuses.push(response.status());
  }
  expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
});
