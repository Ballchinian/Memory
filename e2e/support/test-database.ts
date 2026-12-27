import { Client, type QueryResultRow } from "pg";
import { testEnv } from "../../test-env.ts";

export async function queryDatabase<Row extends QueryResultRow>(
  sql: string,
  values: unknown[],
): Promise<Row[]> {
  const client = new Client({ connectionString: testEnv.DATABASE_URL });
  await client.connect();
  try {
    return (await client.query<Row>(sql, values)).rows;
  } finally {
    await client.end();
  }
}
