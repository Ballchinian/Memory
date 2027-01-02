import { SubmitButton } from "@ethannewiss/ui-react";
import { RouterForm } from "@ethannewiss/ui-react/react-router";
import { data, Link } from "react-router";
import { catchFormErrors } from "~/.server/form-errors";
import { readFields } from "~/.server/read-fields";
import { getSettings } from "~/.server/services/get-settings";
import { updateSettings } from "~/.server/services/update-settings";
import { signedInUser } from "~/.server/signed-in";
import { PageHeading } from "~/components/page-heading";
import { Status } from "~/components/status";
import { targetRecalls } from "~/domain/scheduling/scheduler";
import { SettingsForm } from "~/features/settings/settings-form";
import { timeZoneOptions } from "~/features/settings/time-zone-options";
import type { Route } from "./+types/settings";

export async function loader({ context }: Route.LoaderArgs) {
  const settings = await getSettings({ userId: signedInUser(context) });
  return { settings, timeZones: timeZoneOptions(settings.timeZone) };
}

export async function action({ request, context }: Route.ActionArgs) {
  const { targetRecall, timeZone } = await readFields(request);
  const settings = { targetRecall: Number(targetRecall), timeZone };
  const { errors } = await catchFormErrors(() =>
    updateSettings({ userId: signedInUser(context), settings }),
  );
  return data({ errors }, { status: errors ? 400 : 200 });
}

export default function Settings({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const isSaved = actionData !== undefined && !actionData.errors;
  return (
    <>
      <PageHeading>Settings</PageHeading>
      <Status>{isSaved && "Settings saved."}</Status>
      <SettingsForm
        {...loaderData}
        errors={actionData?.errors}
        targetRecalls={targetRecalls}
      />
      <RouterForm action="/sign-out">
        <SubmitButton variant="secondary">Sign out</SubmitButton>
      </RouterForm>
      <p>
        <Link to="/settings/delete-account">Delete your account</Link>
      </p>
    </>
  );
}
