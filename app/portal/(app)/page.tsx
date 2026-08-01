import Link from 'next/link';
import { getSession } from '@/lib/portal/session';
import { counts } from '@/lib/portal/queries';
import { RANK_SPEC } from '@/lib/portal/ranks';

const CARDS = [
  { href: '/portal/personnel', title: 'Personnel', blurb: 'The roster, grouped by rank.' },
  { href: '/portal/operations', title: 'Operations Log', blurb: 'Shipment runs, newest first.' },
  { href: '/portal/identity', title: 'My Identity', blurb: 'Your callsign and packet.' },
];

export default async function OverviewPage() {
  const session = (await getSession())!;
  const { personnel, shipments } = await counts();

  return (
    <div>
      <p className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">
        {RANK_SPEC[session.rank].label}
      </p>
      <h1 className="mb-3 font-display text-5xl tracking-tight">Welcome, {session.rpName}.</h1>
      <p className="mb-12 max-w-xl text-muted-foreground">
        Everything here is need-to-know and logged. You are signed in on your callsign.
      </p>

      <div className="mb-12 flex flex-wrap gap-10">
        <Stat value={personnel} label="active personnel" />
        <Stat value={shipments} label="shipments logged" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="group rounded-lg border border-foreground/10 p-6 transition-all hover:border-[#f59e0b]/50 hover:bg-foreground/[0.02]"
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-xl">{c.title}</h2>
              <span className="text-muted-foreground transition-transform group-hover:translate-x-1">→</span>
            </div>
            <p className="text-sm text-muted-foreground">{c.blurb}</p>
          </Link>
        ))}

        <Link
          href="/portal/ledger"
          className="group rounded-lg border border-foreground/10 p-6 transition-all hover:border-[#f59e0b]/50 hover:bg-foreground/[0.02]"
        >
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-xl">The Ledger</h2>
            <span className="text-muted-foreground transition-transform group-hover:translate-x-1">→</span>
          </div>
          <p className="text-sm text-muted-foreground">The books and orders. High Command only.</p>
        </Link>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="font-display text-4xl tracking-tight">{value.toLocaleString()}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
