'use client';

import { useState } from 'react';
import type { BookView, LedgerEntry } from '@/lib/portal/queries';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

export function BookTabs({ white, black }: { white: BookView; black: BookView }) {
  const [book, setBook] = useState<'white' | 'black'>('white');
  const view = book === 'white' ? white : black;

  return (
    <div>
      <div className="mb-6 flex gap-2">
        {(['white', 'black'] as const).map((b) => (
          <button
            key={b}
            onClick={() => setBook(b)}
            className={`rounded-md border px-4 py-2 text-sm capitalize transition-colors ${
              book === b
                ? 'border-[#f59e0b] bg-[#f59e0b]/10 text-foreground'
                : 'border-foreground/15 text-muted-foreground hover:border-foreground/40'
            }`}
          >
            {b} book
          </button>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-8">
        <Tally label="Inflow" value={money(view.inflow)} />
        <Tally label="Outflow" value={money(view.outflow)} />
        <Tally label="Net" value={money(view.net)} accent />
      </div>

      <EntryTable entries={view.entries} />
    </div>
  );
}

function Tally({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className={`font-display text-3xl tracking-tight ${accent ? 'text-[#f59e0b]' : ''}`}>{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}

function EntryTable({ entries }: { entries: LedgerEntry[] }) {
  if (!entries.length) {
    return (
      <p className="rounded-lg border border-dashed border-foreground/10 p-10 text-center text-muted-foreground">
        No entries on this book yet.
      </p>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-foreground/10">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-foreground/10 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">
            <th className="px-4 py-3 font-normal">Date</th>
            <th className="px-4 py-3 font-normal">Reason</th>
            <th className="px-4 py-3 font-normal">Source</th>
            <th className="px-4 py-3 text-right font-normal">Amount</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.id} className="border-b border-foreground/5 last:border-0 hover:bg-foreground/[0.02]">
              <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                {new Date(e.at).toLocaleDateString('en-CA')}
              </td>
              <td className="px-4 py-3">{e.reason}</td>
              <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{e.source}</td>
              <td
                className={`whitespace-nowrap px-4 py-3 text-right font-mono ${
                  e.direction === 'inflow' ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {e.direction === 'inflow' ? '+' : '−'}
                {money(e.amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
