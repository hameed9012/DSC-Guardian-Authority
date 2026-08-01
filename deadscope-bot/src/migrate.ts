/**
 * Applies db/schema.sql to the database in DATABASE_URL.
 *
 * Cross-platform stand-in for `psql -f` (which needs the psql CLI installed).
 * Idempotent — every statement uses `if not exists`, so it is safe to re-run.
 *
 * Usage: npm run migrate
 */
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. Put it in .env first.');
  process.exit(1);
}

// Run from the package root (that's how the npm scripts invoke it).
const schemaPath = join(process.cwd(), 'db', 'schema.sql');
const sql = readFileSync(schemaPath, 'utf8');

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
const pool = new pg.Pool({
  connectionString: url,
  ssl: isLocal ? undefined : { rejectUnauthorized: false },
});

async function main() {
  await pool.query(sql);
  const { rows } = await pool.query(
    `select table_name from information_schema.tables
     where table_schema = 'public'
       and table_name in ('members','roster_events','roster_config','shipments','ledger_entries','orders')
     order by table_name`,
  );
  console.log('Schema applied. Tables present:', rows.map((r) => r.table_name).join(', '));
}

main()
  .catch((err) => {
    console.error('Migration failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
