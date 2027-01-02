import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  sensitiveSessionMiddleware,
} from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";
import { z } from "zod";
import { sendEmail } from "../email/send-email.ts";
import { forgetCodes } from "../emailed-codes/code-allowance.ts";
import { passwordResetIdentifier } from "../emailed-codes/codes.ts";

const accountDeletedMessage = {
  subject: "Your account was deleted",
  text: "Your account was just deleted, along with your topics, cards and reviews. Nothing else will be sent to this address.\n\nIf this wasn't you, someone knew your password. Change it anywhere else you use it.",
};

const path = "/account/delete";

const deleteAccountEndpoint = createAuthEndpoint(
  path,
  {
    method: "POST",
    body: z.object({ password: z.string().min(1).max(128) }),
    use: [sensitiveSessionMiddleware],
  },
  async (ctx) => {
    const { internalAdapter, password } = ctx.context;
    const { id, email } = ctx.context.session.user;
    const account = await internalAdapter.findCredentialAccount(id);
    const isRightPassword =
      account?.password &&
      (await password.verify({
        hash: account.password,
        password: ctx.body.password,
      }));
    if (!isRightPassword) {
      throw new APIError("BAD_REQUEST", {
        code: "INVALID_PASSWORD",
        message: "That password isn't right.",
      });
    }

    await internalAdapter.deleteUser(id);
    await internalAdapter.deleteVerificationByIdentifier(
      passwordResetIdentifier(email),
    );
    await forgetCodes({ email });
    deleteSessionCookie(ctx);
    await ctx.context.runInBackgroundOrAwait(
      sendEmail({ to: email, ...accountDeletedMessage }),
    );
    return ctx.json({ success: true });
  },
);

export const deleteAccount = {
  id: "delete-account",
  endpoints: { deleteAccount: deleteAccountEndpoint },
  rateLimit: [
    { pathMatcher: (requested) => requested === path, window: 60, max: 5 },
  ],
} satisfies BetterAuthPlugin;
