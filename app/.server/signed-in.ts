import {
  createContext,
  type MiddlewareFunction,
  type RouterContextProvider,
  redirect,
} from "react-router";
import { auth } from "./auth.ts";

const userIdContext = createContext<string>();

export async function isSignedIn(request: Request): Promise<boolean> {
  const session = await auth.api.getSession({ headers: request.headers });
  return session !== null;
}

export async function sendSignedInToToday(request: Request): Promise<void> {
  if (await isSignedIn(request)) throw redirect("/today");
}

export const requireSignIn: MiddlewareFunction<Response> = async (
  { request, context },
  next,
) => {
  const { headers, response: session } = await auth.api.getSession({
    headers: request.headers,
    returnHeaders: true,
  });
  if (!session) throw redirect("/sign-in");
  context.set(userIdContext, session.user.id);

  const response = await next();
  for (const cookie of headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }
  return response;
};

export function signedInUser(context: Readonly<RouterContextProvider>): string {
  return context.get(userIdContext);
}
