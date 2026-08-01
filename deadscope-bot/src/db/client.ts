import 'dotenv/config';
import pg from 'pg';

/**
 * Neon Postgres connection pool. Neon requires TLS; local Postgres does not,
 * so SSL is enabled for any non-local host.
 *
 * This module depends ONLY on DATABASE_URL — not the Discord config — so
 * database-only scripts (migrate, seed) don't need bot credentials to run.
 * Access is controlled entirely by the connection string; keep DATABASE_URL
 * server-side only (the website, Phase 2, reads through its own restricted role).
 */
const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) throw new Error('Missing required environment variable: DATABASE_URL');

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(databaseUrl);

export const pool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: isLocal ? undefined : { rejectUnauthorized: false },
  max: 5,
});

/** Runs a parameterised query and returns the rows. */
export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
): Promise<T[]> {
  const res = await pool.query(text, params as never);
  return res.rows as T[];
}
