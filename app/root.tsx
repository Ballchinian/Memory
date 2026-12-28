import "@fontsource-variable/atkinson-hyperlegible-next";
import type { ReactNode } from "react";
import { I18nProvider } from "react-aria-components";
import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";
import type { Route } from "./+types/root";
import { useFocusOnNewPage } from "./components/focus-on-new-page";
import { LoadingBar } from "./components/loading-bar";
import { MainNavigation, PageShell } from "./components/page-shell";
import "./styles/index.css";

const language = "en-GB";
// Pages load their stylesheets in any order, so the first line sets who wins.
const layerOrder = "@layer tokens, base, ui, components, features;";

export function Layout({ children }: { children: ReactNode }) {
  useFocusOnNewPage();

  return (
    <html lang={language}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <Meta />
        <style>{layerOrder}</style>
        <Links />
      </head>
      <body>
        <I18nProvider locale={language}>
          <LoadingBar />
          {children}
        </I18nProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const isMissingPage = isRouteErrorResponse(error) && error.status === 404;
  const heading = isMissingPage ? "Page not found" : "Something went wrong";

  return (
    <PageShell navigation={<MainNavigation />}>
      <title>{`${heading} | Memory site`}</title>
      <h1>{heading}</h1>
      <p>
        {isMissingPage
          ? "Check the address, or start again from the home page."
          : "Try again in a moment."}
      </p>
      <a href="/">Go to the home page</a>
      {import.meta.env.DEV && error instanceof Error && (
        <pre>{error.stack}</pre>
      )}
    </PageShell>
  );
}
