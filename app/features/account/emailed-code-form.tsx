import {
  type FormErrors,
  SubmitButton,
  TextField,
} from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";
import type { ReactNode } from "react";
import { Status } from "~/components/status";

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
      <RouterForm errors={answer.errors}>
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
      </RouterForm>
      <RouterForm>
        {email}
        <SubmitButton name="intent" value="send-again" variant="secondary">
          Send a new code
        </SubmitButton>
      </RouterForm>
    </>
  );
}

function EmailStep({ errors }: { errors: FormErrors | undefined }) {
  return (
    <RouterForm errors={errors}>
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
    </RouterForm>
  );
}
