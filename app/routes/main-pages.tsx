import { Outlet } from "react-router";
import { MainNavigation, PageShell } from "~/components/page-shell";

export default function MainPages() {
  return (
    <PageShell navigation={<MainNavigation />}>
      <Outlet />
    </PageShell>
  );
}
