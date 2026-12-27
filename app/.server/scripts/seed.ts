import { currentTime } from "../clock.ts";
import { pool } from "../db/client.ts";
import { demoLogin, seedDemo } from "../db/seed-demo.ts";
import { env } from "../env.ts";

try {
  await seedDemo({ databaseUrl: env.DATABASE_URL, now: currentTime() });
  console.log(`Sign in as ${demoLogin.email} with ${demoLogin.password}`);
} finally {
  await pool.end();
}
