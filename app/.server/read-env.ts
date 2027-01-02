import { z } from "zod";

const localHosts = ["localhost", "127.0.0.1", "[::1]"];

export function isLocal(url: string): boolean {
  return localHosts.includes(new URL(url).hostname);
}

const envSchema = z
  .object({
    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    SMTP_URL: z.url({ protocol: /^smtps?$/ }),
    EMAIL_FROM: z.string().includes("@"),
    OWNER_NAME: z.string().trim().min(1),
    CONTACT_EMAIL: z.email(),
    PORT: z.coerce.number().int().positive().default(3000),
    TEST_CLOCK: z.enum(["on", "off"]).default("off"),
  })
  .refine((env) => env.TEST_CLOCK === "off" || isLocal(env.BETTER_AUTH_URL), {
    path: ["TEST_CLOCK"],
    error: "The test clock only runs on this computer",
  });

export type Env = z.infer<typeof envSchema>;

export function readEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      `Environment variables are missing or invalid. Compare .env with .env.example.\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}
