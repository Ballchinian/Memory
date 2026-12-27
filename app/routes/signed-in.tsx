import { Outlet } from "react-router";
import { requireSignIn } from "~/.server/signed-in";
import type { Route } from "./+types/signed-in";

export const middleware: Route.MiddlewareFunction[] = [requireSignIn];

export default function SignedIn() {
  return <Outlet />;
}
