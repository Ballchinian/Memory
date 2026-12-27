import { createTransport } from "nodemailer";
import { env } from "../env.ts";

const patience = 10_000;

const transport = createTransport({
  url: env.SMTP_URL,
  connectionTimeout: patience,
  greetingTimeout: patience,
  socketTimeout: patience,
});

export type Email = { to: string; subject: string; text: string };

export async function sendEmail(email: Email): Promise<void> {
  await transport.sendMail({ from: env.EMAIL_FROM, ...email });
}
