import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import "./page-shell.css";

export const mainId = "main";

const destinations = [
  { to: "/today", label: "Today" },
  { to: "/topics", label: "Topics" },
  { to: "/settings", label: "Settings" },
];

type PageShellProps = { navigation?: ReactNode; children: ReactNode };

export function PageShell({ navigation, children }: PageShellProps) {
  return (
    <>
      <a className="skip-link" href={`#${mainId}`}>
        Skip to main content
      </a>
      <div className="page-shell">
        <header className="page-shell-header">
          <span className="page-shell-name">Memory site</span>
          {navigation}
        </header>
        <main className="page-shell-main" id={mainId} tabIndex={-1}>
          {children}
        </main>
        <footer className="page-shell-footer">
          <Link to="/privacy">Privacy</Link>
        </footer>
      </div>
    </>
  );
}

export function MainNavigation() {
  return (
    <nav className="page-shell-nav" aria-label="Main">
      <ul>
        {destinations.map(({ to, label }) => (
          <li key={to}>
            <NavLink to={to}>{label}</NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
