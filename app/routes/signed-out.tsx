import { Outlet } from "react-router";
import { PageShell } from "~/components/page-shell";

export default function SignedOut() {
  return (
    <PageShell>
      <Outlet />
    </PageShell>
  );
}
