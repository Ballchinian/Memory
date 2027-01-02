import { z } from "zod";

export const minPasswordLength = 12;

const email = z.email("Enter an email address, such as name@example.com.");
const code = z
  .string()
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{8}$/, "Enter the 8-digit code from the email."));
const newPassword = z
  .string()
  .min(minPasswordLength, `Use at least ${minPasswordLength} characters.`)
  .max(128, "Use at most 128 characters.");
const name = z
  .string()
  .trim()
  .min(1, "Enter your name.")
  .max(100, "Use at most 100 characters.");

export const emailForm = z.object({ email });

export const signInForm = emailForm.extend({
  password: z.string().min(1, "Enter your password."),
});

export const deleteAccountForm = signInForm.pick({ password: true });

export const newPasswordForm = emailForm.extend({
  code,
  password: newPassword,
});

export const newAccountForm = newPasswordForm.extend({
  name,
  timeZone: z.string().optional(),
});
