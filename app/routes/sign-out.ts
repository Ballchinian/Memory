import { redirect } from "react-router";
import { sendToAuth } from "~/.server/account/send-to-auth";
import type { Route } from "./+types/sign-out";

export function loader() {
  return redirect("/");
}

export async function action({ request }: Route.ActionArgs) {
  const { cookies, errors } = await sendToAuth(request, "/sign-out", {});
  if (errors) throw new Error("Signing out was refused");
  return redirect("/sign-in", { headers: cookies });
}
