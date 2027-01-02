import { env } from "~/.server/env";
import { isSignedIn } from "~/.server/signed-in";
import { MainNavigation, PageShell } from "~/components/page-shell";
import { PrivacyNotice } from "~/features/privacy/privacy-notice";
import type { Route } from "./+types/privacy";

export async function loader({ request }: Route.LoaderArgs) {
  return {
    isSignedIn: await isSignedIn(request),
    owner: { name: env.OWNER_NAME, email: env.CONTACT_EMAIL },
  };
}

export default function Privacy({ loaderData }: Route.ComponentProps) {
  const navigation = loaderData.isSignedIn && <MainNavigation />;
  return (
    <PageShell navigation={navigation}>
      <PrivacyNotice owner={loaderData.owner} />
    </PageShell>
  );
}
