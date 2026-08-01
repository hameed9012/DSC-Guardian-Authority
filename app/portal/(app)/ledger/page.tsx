import { getSession } from '@/lib/portal/session';
import { getBook, listOrders } from '@/lib/portal/queries';
import { isHighCommand } from '@/lib/portal/ranks';
import { BookTabs } from './book-tabs';

export const metadata = { title: 'The Ledger — Trident Security Portal' };
export const dynamic = 'force-dynamic';

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

const STATUS_STYLE: Record<string, string> = {
  open: 'text-[#f59e0b]',
  claimed: 'text-amber-500',
  fulfilled: 'text-orange-400',
  done: 'text-emerald-400',
  cancelled: 'text-red-400',
};

export default async function LedgerPage() {
  const session = (await getSession())!;

  // The books are need-to-know. High Command only.
  if (!isHighCommand(session.rank)) {
    return (
      <div className="max-w-lg">
        <p className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">The Ledger</p>
        <h1 className="mb-3 font-display text-4xl tracking-tight">Restricted.</h1>
        <p className="text-muted-foreground">
          The books are High Command only. If you believe you should have access, take it up the chain.
        </p>
      </div>
    );
  }

  const [white, black, orders] = await Promise.all([getBook('white'), getBook('black'), listOrders(30)]);

  return (
    <div>
      <p className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">The Ledger</p>
      <h1 className="mb-3 font-display text-5xl tracking-tight">The books.</h1>
      <p className="mb-12 max-w-xl text-muted-foreground">
        Two books, kept apart. The totals are not meant to reconcile.
      </p>

      <BookTabs white={white} black={black} />

      <section className="mt-16">
        <h2 className="mb-4 border-b border-foreground/10 pb-2 font-display text-2xl">Orders</h2>
        {orders.length === 0 ? (
          <p className="rounded-lg border border-dashed border-foreground/10 p-10 text-center text-muted-foreground">
            No orders yet. Open one in Discord with <code className="text-foreground">/order new</code>.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-foreground/10">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-foreground/10 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-normal">#</th>
                  <th className="px-4 py-3 font-normal">Customer</th>
                  <th className="px-4 py-3 font-normal">Service</th>
                  <th className="px-4 py-3 font-normal">Status</th>
                  <th className="px-4 py-3 text-right font-normal">Amount</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.orderSeq} className="border-b border-foreground/5 last:border-0 hover:bg-foreground/[0.02]">
                    <td className="px-4 py-3 font-mono text-muted-foreground">#{o.orderSeq}</td>
                    <td className="px-4 py-3">{o.customer}</td>
                    <td className="px-4 py-3 text-muted-foreground">{o.serviceLevel || '—'}</td>
                    <td className={`px-4 py-3 capitalize ${STATUS_STYLE[o.status] ?? ''}`}>{o.status}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono">
                      {o.amount !== null ? money(o.amount) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
