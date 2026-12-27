import { redirect } from "react-router";
import { sendSignedInToToday } from "~/.server/signed-in";
import type { Route } from "./+types/home";

export async function loader({ request }: Route.LoaderArgs) {
  await sendSignedInToToday(request);
  return redirect("/sign-in");
}
