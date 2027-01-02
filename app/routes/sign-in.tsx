import { data, Link, redirect } from "react-router";
import { sendToAuth } from "~/.server/account/send-to-auth";
import { readFieldErrors } from "~/.server/form-errors";
import { readFields } from "~/.server/read-fields";
import { sendSignedInToToday } from "~/.server/signed-in";
import { Status } from "~/components/status";
import { signInForm } from "~/domain/account";
import { AccountPage } from "~/features/account/account-page";
import { SignInForm } from "~/features/account/sign-in-form";
import type { Route } from "./+types/sign-in";

export async function loader({ request, url }: Route.LoaderArgs) {
  await sendSignedInToToday(request);
  return {
    hasNewPassword: url.searchParams.get("password") === "set",
    isDeleted: url.searchParams.get("account") === "deleted",
  };
}

export async function action({ request }: Route.ActionArgs) {
  const form = signInForm.safeParse(await readFields(request));
  if (!form.success) {
    return data({ errors: readFieldErrors(form.error) }, { status: 400 });
  }
  const result = await sendToAuth(request, "/sign-in/email", form.data);
  return result.errors
    ? data({ errors: result.errors }, { status: 400 })
    : redirect("/today", { headers: result.cookies });
}

export default function SignIn({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  return (
    <AccountPage
      heading="Sign in"
      links={
        <>
          <Link to="/sign-up">Create an account</Link>
          <Link to="/reset-password">Forgotten your password?</Link>
        </>
      }
    >
      <Status>
        {loaderData.hasNewPassword &&
          "Your new password is set. Sign in with it."}
        {loaderData.isDeleted && "Your account is deleted."}
      </Status>
      <SignInForm errors={actionData?.errors} />
    </AccountPage>
  );
}
