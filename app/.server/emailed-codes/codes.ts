import { emailOTP } from "better-auth/plugins/email-otp";
import { sendEmail } from "../email/send-email.ts";
import {
  codeLifetimeInMinutes,
  finishSignUpMessage,
  newPasswordMessage,
} from "./messages.ts";

export const codes = emailOTP({
  otpLength: 8,
  expiresIn: codeLifetimeInMinutes * 60,
  allowedAttempts: 3,
  storeOTP: "encrypted",
  async sendVerificationOTP({ email, otp }, ctx) {
    const found = await ctx?.context.internalAdapter.findUserByEmail(email);
    const message = found?.user.emailVerified
      ? newPasswordMessage(otp)
      : finishSignUpMessage(otp);
    await sendEmail({ to: email, ...message });
  },
});
