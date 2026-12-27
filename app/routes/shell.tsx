import { Outlet } from "react-router";
import { PageShell } from "~/components/page-shell";

export default function Shell() {
  return (
    <PageShell>
      <Outlet />
    </PageShell>
  );
}
