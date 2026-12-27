import type { Email } from "../email/send-email.ts";

type Message = Omit<Email, "to">;

export const codeLifetimeInMinutes = 10;

const codeRules = `It works once, for ${codeLifetimeInMinutes} minutes. If you didn't ask for it, ignore this email and don't share the code with anyone.`;

export function finishSignUpMessage(code: string): Message {
  return {
    subject: "Your code to finish signing up",
    text: `Your code is ${code}\n\nEnter it on the site to finish signing up. ${codeRules}`,
  };
}

export function newPasswordMessage(code: string): Message {
  return {
    subject: "Your code to set a new password",
    text: `Your code is ${code}\n\nYou already have an account. Enter the code on the site to set a new password, or sign in with the one you have. ${codeRules}`,
  };
}

export const passwordSetMessage: Message = {
  subject: "Your password was set",
  text: "The password for your account was just set, and every other device was signed out.\n\nIf this wasn't you, reset your password on the site now.",
};
