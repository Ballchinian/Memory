import { checkConnection } from "~/.server/db/check-connection";

export async function loader() {
  await checkConnection();
  return new Response("ok", { headers: { "Cache-Control": "no-store" } });
}
