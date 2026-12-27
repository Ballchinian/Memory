import { useEffect } from "react";
import { useLocation } from "react-router";
import { mainId } from "./page-shell";

// Kept outside React, because leaving the error page mounts everything again.
let shownPath: string | undefined;

export function useFocusOnNewPage() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isFirstVisit = shownPath === undefined;
    if (shownPath === pathname) return;
    shownPath = pathname;
    if (isFirstVisit) return;

    const main = document.getElementById(mainId);
    if (main?.contains(document.activeElement)) return;
    main?.focus({ preventScroll: true });
  }, [pathname]);
}
