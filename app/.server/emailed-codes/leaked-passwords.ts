import { isPasswordCompromised } from "better-auth/plugins/haveibeenpwned";

const patience = 2000;

export async function isLeakedPassword(password: string): Promise<boolean> {
  const { promise: timedOut, reject } = Promise.withResolvers<never>();
  const timer = setTimeout(
    () => reject(new Error("The lookup took too long")),
    patience,
  );
  try {
    return await Promise.race([isPasswordCompromised(password), timedOut]);
  } catch (error) {
    // Nobody should be locked out because an outside service is down.
    console.warn("Accepted a password without the leak check", error);
    return false;
  } finally {
    clearTimeout(timer);
  }
}
