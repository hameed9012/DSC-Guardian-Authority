import { query } from './client.js';

export type Book = 'white' | 'black';
export type Direction = 'inflow' | 'outflow';

export interface LedgerEntry {
  id: string;
  book: Book;
  direction: Direction;
  amount: number;
  reason: string;
  source: string;
  ref: string | null;
  createdBy: string;
  at: string;
}

interface Row {
  id: string;
  book: Book;
  direction: Direction;
  amount: number;
  reason: string;
  source: string;
  ref: string | null;
  created_by: string;
  at: string | Date;
}

const toEntry = (r: Row): LedgerEntry => ({
  id: r.id,
  book: r.book,
  direction: r.direction,
  amount: r.amount,
  reason: r.reason,
  source: r.source,
  ref: r.ref,
  createdBy: r.created_by,
  at: new Date(r.at).toISOString(),
});

export async function recordEntry(input: {
  book: Book;
  direction: Direction;
  amount: number;
  reason: string;
  source?: string;
  ref?: string | null;
  createdBy: string;
}): Promise<LedgerEntry> {
  const r = await query<Row>(
    `insert into ledger_entries (book, direction, amount, reason, source, ref, created_by)
     values ($1, $2, $3, $4, $5, $6, $7) returning *`,
    [
      input.book,
      input.direction,
      input.amount,
      input.reason,
      input.source ?? 'manual',
      input.ref ?? null,
      input.createdBy,
    ],
  );
  return toEntry(r[0]);
}

export interface BookSummary {
  inflow: number;
  outflow: number;
  net: number;
}

export async function bookSummary(book: Book): Promise<BookSummary> {
  const r = await query<{ direction: Direction; total: string }>(
    `select direction, coalesce(sum(amount),0)::text as total
     from ledger_entries where book = $1 group by direction`,
    [book],
  );
  let inflow = 0;
  let outflow = 0;
  for (const row of r) {
    if (row.direction === 'inflow') inflow = Number(row.total);
    else outflow = Number(row.total);
  }
  return { inflow, outflow, net: inflow - outflow };
}

export async function recentEntries(book: Book, limit = 10): Promise<LedgerEntry[]> {
  const r = await query<Row>('select * from ledger_entries where book = $1 order by at desc limit $2', [
    book,
    limit,
  ]);
  return r.map(toEntry);
}
