import { z } from "zod";
import { auth } from "../auth.ts";
import { env } from "../env.ts";
import type { FormErrors } from "../form-errors.ts";

export type AuthAnswer =
  | { errors: FormErrors; cookies?: never }
  | { cookies: Headers; errors?: never };

const refusal = z.object({ code: z.string().optional() });
const wrongCode = "That code isn't right. Check it, or ask for a new one.";
const expiredCode = "That code no longer works. Ask for a new one.";

const errorsByCode: Record<string, FormErrors> = {
  INVALID_EMAIL_OR_PASSWORD: {
    form: "That email and password don't match an account.",
  },
  INVALID_PASSWORD: { fields: { password: ["That password isn't right."] } },
  INVALID_OTP: { fields: { code: [wrongCode] } },
  OTP_EXPIRED: { fields: { code: [expiredCode] } },
  TOO_MANY_ATTEMPTS: { fields: { code: [expiredCode] } },
  PASSWORD_COMPROMISED: {
    fields: {
      password: [
        "This password has appeared in a data leak. Choose a different one.",
      ],
    },
  },
};

// Going through the handler keeps its limit on repeated tries.
export async function sendToAuth(
  request: Request,
  path: string,
  body: Record<string, unknown>,
): Promise<AuthAnswer> {
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  headers.set("origin", new URL(env.BETTER_AUTH_URL).origin);

  const response = await auth.handler(
    new Request(new URL(`/api/auth${path}`, env.BETTER_AUTH_URL), {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
  if (response.ok) return { cookies: readCookies(response) };
  if (response.status === 429) {
    return {
      errors: { form: "Too many tries. Wait a minute, then try again." },
    };
  }
  const { code = "" } = refusal.parse(await response.json());
  const errors = errorsByCode[code];
  if (!errors) throw new Error(`Sign-in answered ${response.status} ${code}`);
  return { errors };
}

function readCookies(response: Response): Headers {
  return new Headers(
    response.headers.getSetCookie().map((cookie) => ["set-cookie", cookie]),
  );
}
