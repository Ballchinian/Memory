import type { BetterAuthPlugin, GenericEndpointContext } from "better-auth";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { z } from "zod";
import { defaultSettings, timeZoneSchema } from "../../domain/settings.ts";
import { currentTime } from "../clock.ts";
import { sendEmail } from "../email/send-email.ts";
import { updateSettings } from "../services/update-settings.ts";
import { forgetOldCodes, takeCodeAllowance } from "./code-allowance.ts";
import { codes } from "./codes.ts";
import { isLeakedPassword } from "./leaked-passwords.ts";
import { passwordSetMessage } from "./messages.ts";
import { startSignUp } from "./unfinished-sign-ups.ts";

const email = z.email().toLowerCase();
const requestBody = z.object({ email });
const resetBody = z.object({ email, code: z.string(), password: z.string() });
const signUpBody = resetBody.extend({
  name: z.string().trim().min(1).max(100),
  timeZone: timeZoneSchema.catch(defaultSettings.timeZone),
});

async function sendCode(
  ctx: GenericEndpointContext,
  address: string,
  now: Date,
) {
  await forgetOldCodes({ now });
  if (!(await takeCodeAllowance({ email: address, now }))) return;
  await codes.endpoints.requestPasswordResetEmailOTP({
    context: ctx.context,
    body: { email: address },
  });
}

async function setPassword(
  ctx: GenericEndpointContext,
  input: z.infer<typeof resetBody>,
) {
  if (await isLeakedPassword(input.password)) {
    throw new APIError("BAD_REQUEST", {
      code: "PASSWORD_COMPROMISED",
      message:
        "This password has appeared in a data leak. Choose a different one.",
    });
  }
  await codes.endpoints.resetPasswordEmailOTP({
    context: ctx.context,
    body: { email: input.email, otp: input.code, password: input.password },
  });
  await ctx.context.runInBackgroundOrAwait(
    sendEmail({ to: input.email, ...passwordSetMessage }),
  );
}

async function findUser(ctx: GenericEndpointContext, address: string) {
  const found = await ctx.context.internalAdapter.findUserByEmail(address);
  return found?.user;
}

function refuseCode() {
  return APIError.from("BAD_REQUEST", codes.$ERROR_CODES.INVALID_OTP);
}

const requestSignUpCode = createAuthEndpoint(
  "/sign-up/request-code",
  { method: "POST", body: requestBody },
  async (ctx) => {
    const now = currentTime();
    await startSignUp({ email: ctx.body.email, now });
    await sendCode(ctx, ctx.body.email, now);
    return ctx.json({ success: true });
  },
);

const completeSignUp = createAuthEndpoint(
  "/sign-up/complete",
  { method: "POST", body: signUpBody },
  async (ctx) => {
    const { name, timeZone } = ctx.body;
    let user = await findUser(ctx, ctx.body.email);
    if (!user) throw refuseCode();
    await setPassword(ctx, ctx.body);

    if (!user.emailVerified) {
      user = await ctx.context.internalAdapter.updateUser(user.id, { name });
      await updateSettings({
        userId: user.id,
        settings: { ...defaultSettings, timeZone },
      });
    }
    const session = await ctx.context.internalAdapter.createSession(user.id);
    await setSessionCookie(ctx, { session, user });
    return ctx.json({ success: true });
  },
);

const requestResetCode = createAuthEndpoint(
  "/password/request-code",
  { method: "POST", body: requestBody },
  async (ctx) => {
    const user = await findUser(ctx, ctx.body.email);
    if (user?.emailVerified) {
      // In the background, so the answer takes as long for any address.
      await ctx.context.runInBackgroundOrAwait(
        sendCode(ctx, ctx.body.email, currentTime()),
      );
    }
    return ctx.json({ success: true });
  },
);

const resetPassword = createAuthEndpoint(
  "/password/reset",
  { method: "POST", body: resetBody },
  async (ctx) => {
    const user = await findUser(ctx, ctx.body.email);
    if (!user?.emailVerified) throw refuseCode();
    await setPassword(ctx, ctx.body);
    return ctx.json({ success: true });
  },
);

const endpoints = {
  requestSignUpCode,
  completeSignUp,
  requestResetCode,
  resetPasswordWithCode: resetPassword,
};
const paths: string[] = Object.values(endpoints).map(({ path }) => path);

export const emailedCodes = {
  id: "emailed-codes",
  endpoints,
  rateLimit: [
    { pathMatcher: (path) => paths.includes(path), window: 60, max: 5 },
  ],
} satisfies BetterAuthPlugin;
