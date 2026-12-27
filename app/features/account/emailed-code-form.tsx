import type { ReactNode } from "react";
import { Form, type FormErrors, SubmitButton } from "~/components/form";
import { Status } from "~/components/status";
import { TextField } from "~/components/text-field";

type EmailedCodeFormProps = {
  answer:
    | {
        step: "email" | "code";
        email: string;
        sentAgain?: boolean;
        errors?: FormErrors;
      }
    | undefined;
  finishLabel: string;
  children: ReactNode;
};

export function EmailedCodeForm(props: EmailedCodeFormProps) {
  const { answer, finishLabel, children } = props;
  if (answer?.step !== "code") return <EmailStep errors={answer?.errors} />;

  const email = <input name="email" type="hidden" value={answer.email} />;
  return (
    <>
      <Status>{answer.sentAgain && "We sent another code."}</Status>
      <Form errors={answer.errors}>
        {email}
        <TextField
          autoComplete="one-time-code"
          autoFocus
          description={`8 digits, in the email we sent to ${answer.email}. It can take a minute to arrive.`}
          inputMode="numeric"
          label="Code"
          name="code"
        />
        {children}
        <SubmitButton name="intent" value="finish">
          {finishLabel}
        </SubmitButton>
      </Form>
      <Form>
        {email}
        <SubmitButton name="intent" value="send-again" variant="secondary">
          Send a new code
        </SubmitButton>
      </Form>
    </>
  );
}

function EmailStep({ errors }: { errors: FormErrors | undefined }) {
  return (
    <Form errors={errors}>
      <TextField
        autoComplete="email"
        description="We'll send a code to this address."
        label="Email"
        name="email"
        type="email"
      />
      <SubmitButton name="intent" value="send">
        Send code
      </SubmitButton>
    </Form>
  );
}
