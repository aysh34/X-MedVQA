import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to initialize the database client");
}

const sql = neon(databaseUrl);

export const db = drizzle({ client: sql });

export async function checkNeonConnection(): Promise<void> {
  try {
    const result = await sql`SELECT 1 AS connection_test`;
    if (result[0]?.connection_test !== 1) {
      throw new Error("Unexpected response from Neon");
    }
  } catch (error) {
    const errorName = error instanceof Error ? error.name : "unknown error";
    throw new Error(`Neon connection check failed (${errorName})`);
  }
}
