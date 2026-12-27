import type { z } from "zod";
import { emailForm } from "../../domain/account.ts";
import { type FormErrors, readFieldErrors } from "../form-errors.ts";
import { readFields } from "../read-fields.ts";
import { sendToAuth } from "./send-to-auth.ts";

type CodeFlow = {
  askPath: string;
  finishPath: string;
  finishForm: z.ZodType<Record<string, unknown>>;
};

export type CodeFlowAnswer = {
  step: "email" | "code";
  email: string;
  sentAgain?: boolean;
  errors?: FormErrors;
};

type CodeFlowResult = { answer: CodeFlowAnswer } | { cookies: Headers };

export async function continueCodeFlow(
  request: Request,
  flow: CodeFlow,
): Promise<CodeFlowResult> {
  const sent = await readFields(request);
  return sent.intent === "finish"
    ? finish(request, flow, sent)
    : askForCode(request, flow, sent);
}

async function askForCode(
  request: Request,
  { askPath }: CodeFlow,
  sent: Record<string, string>,
): Promise<CodeFlowResult> {
  const sentAgain = sent.intent === "send-again";
  const step = sentAgain ? "code" : "email";
  const form = emailForm.safeParse(sent);
  if (!form.success) {
    const errors = readFieldErrors(form.error);
    return { answer: { step: "email", email: "", errors } };
  }
  const { email } = form.data;
  const { errors } = await sendToAuth(request, askPath, { email });
  return {
    answer: errors
      ? { step, email, errors }
      : { step: "code", email, sentAgain },
  };
}

async function finish(
  request: Request,
  { finishPath, finishForm }: CodeFlow,
  sent: Record<string, string>,
): Promise<CodeFlowResult> {
  const email = sent.email ?? "";
  const form = finishForm.safeParse(sent);
  if (!form.success) {
    const errors = readFieldErrors(form.error);
    return { answer: { step: "code", email, errors } };
  }
  const result = await sendToAuth(request, finishPath, form.data);
  return result.errors
    ? { answer: { step: "code", email, errors: result.errors } }
    : { cookies: result.cookies };
}
