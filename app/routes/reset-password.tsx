import { data, Link, redirect } from "react-router";
import { continueCodeFlow } from "~/.server/account/code-flow";
import { newPasswordForm } from "~/domain/account";
import { AccountPage } from "~/features/account/account-page";
import { EmailedCodeForm } from "~/features/account/emailed-code-form";
import { NewPasswordField } from "~/features/account/new-password-field";
import type { Route } from "./+types/reset-password";

export async function action({ request }: Route.ActionArgs) {
  const result = await continueCodeFlow(request, {
    askPath: "/password/request-code",
    finishPath: "/password/reset",
    finishForm: newPasswordForm,
  });
  if ("cookies" in result) return redirect("/sign-in?password=set");
  return data(result.answer, { status: result.answer.errors ? 400 : 200 });
}

export default function ResetPassword({ actionData }: Route.ComponentProps) {
  return (
    <AccountPage
      heading="Reset your password"
      links={<Link to="/sign-in">Back to sign in</Link>}
    >
      <EmailedCodeForm answer={actionData} finishLabel="Set new password">
        <NewPasswordField label="New password" />
      </EmailedCodeForm>
    </AccountPage>
  );
}
