import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "../env.ts";

export const pool = new Pool({ connectionString: env.DATABASE_URL });

pool.on("error", (error) => {
  console.error("An idle database connection failed", error);
});

export const db = drizzle({ client: pool });
