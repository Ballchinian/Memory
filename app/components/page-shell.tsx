import { type ReactNode, useEffect, useRef } from "react";
import { NavLink, useLocation } from "react-router";
import "./page-shell.css";

const mainId = "main";

const destinations = [
  { to: "/today", label: "Today" },
  { to: "/topics", label: "Topics" },
  { to: "/settings", label: "Settings" },
];

export function PageShell({ children }: { children: ReactNode }) {
  const main = useFocusOnNewPage();

  return (
    <>
      <a className="skip-link" href={`#${mainId}`}>
        Skip to main content
      </a>
      <div className="page-shell">
        <header className="page-shell-header">
          <span className="page-shell-name">Memory site</span>
          <nav className="page-shell-nav" aria-label="Main">
            <ul>
              {destinations.map(({ to, label }) => (
                <li key={to}>
                  <NavLink to={to}>{label}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </header>
        <main className="page-shell-main" id={mainId} ref={main} tabIndex={-1}>
          {children}
        </main>
      </div>
    </>
  );
}

function useFocusOnNewPage() {
  const main = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const shownPath = useRef(pathname);

  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  return main;
}
