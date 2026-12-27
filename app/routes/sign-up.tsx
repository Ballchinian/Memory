import { data, Link, redirect } from "react-router";
import { continueCodeFlow } from "~/.server/account/code-flow";
import { sendSignedInToToday } from "~/.server/signed-in";
import { TextField } from "~/components/text-field";
import { newAccountForm } from "~/domain/account";
import { AccountPage } from "~/features/account/account-page";
import { BrowserTimeZone } from "~/features/account/browser-time-zone";
import { EmailedCodeForm } from "~/features/account/emailed-code-form";
import { NewPasswordField } from "~/features/account/new-password-field";
import type { Route } from "./+types/sign-up";

export async function loader({ request }: Route.LoaderArgs) {
  await sendSignedInToToday(request);
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  const result = await continueCodeFlow(request, {
    askPath: "/sign-up/request-code",
    finishPath: "/sign-up/complete",
    finishForm: newAccountForm,
  });
  if ("cookies" in result) {
    return redirect("/today", { headers: result.cookies });
  }
  return data(result.answer, { status: result.answer.errors ? 400 : 200 });
}

export default function SignUp({ actionData }: Route.ComponentProps) {
  return (
    <AccountPage
      heading="Create an account"
      links={<Link to="/sign-in">Sign in instead</Link>}
    >
      <EmailedCodeForm answer={actionData} finishLabel="Create account">
        <TextField autoComplete="name" label="Your name" name="name" />
        <NewPasswordField label="Password" />
        <BrowserTimeZone />
      </EmailedCodeForm>
    </AccountPage>
  );
}
