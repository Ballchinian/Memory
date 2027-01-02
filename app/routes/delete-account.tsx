import { data, Link, redirect } from "react-router";
import { sendToAuth } from "~/.server/account/send-to-auth";
import { readFieldErrors } from "~/.server/form-errors";
import { readFields } from "~/.server/read-fields";
import { PageHeading } from "~/components/page-heading";
import { deleteAccountForm } from "~/domain/account";
import { DeleteAccountForm } from "~/features/account/delete-account-form";
import type { Route } from "./+types/delete-account";

export async function action({ request }: Route.ActionArgs) {
  const form = deleteAccountForm.safeParse(await readFields(request));
  if (!form.success) {
    return data({ errors: readFieldErrors(form.error) }, { status: 400 });
  }
  const result = await sendToAuth(request, "/account/delete", form.data);
  return result.errors
    ? data({ errors: result.errors }, { status: 400 })
    : redirect("/sign-in?account=deleted", { headers: result.cookies });
}

export default function DeleteAccount({ actionData }: Route.ComponentProps) {
  return (
    <>
      <PageHeading>Delete your account</PageHeading>
      <p>
        This deletes your topics, cards, reviews and settings straight away, and
        signs you out everywhere. It can't be undone.
      </p>
      <DeleteAccountForm errors={actionData?.errors} />
      <p>
        <Link to="/settings">Keep my account</Link>
      </p>
    </>
  );
}
