import 'server-only';
import { Pool } from 'pg';

/**
 * Server-only connection to the same Neon database the DeadScope bot writes to.
 * The portal only ever reads. The `server-only` import makes the build fail if
 * this module is ever pulled into a client component.
 *
 * A single pool is reused across hot reloads in dev via a global cache.
 */
declare global {
  // eslint-disable-next-line no-var
  var __portalPool: Pool | undefined;
}

function makePool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');
  const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
  return new Pool({
    connectionString,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    max: 3,
  });
}

export const pool: Pool = global.__portalPool ?? makePool();
if (process.env.NODE_ENV !== 'production') global.__portalPool = pool;

export async function query<T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
): Promise<T[]> {
  const res = await pool.query(text, params as never);
  return res.rows as T[];
}
