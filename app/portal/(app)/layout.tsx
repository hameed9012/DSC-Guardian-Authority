import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/portal/session';
import { RANK_SPEC, formatCallsign, isHighCommand } from '@/lib/portal/ranks';
import { logoutAction } from '../actions';

export const metadata = { title: 'Portal — Trident Security' };

const NAV = [
  { href: '/portal', label: 'Overview' },
  { href: '/portal/personnel', label: 'Personnel' },
  { href: '/portal/operations', label: 'Operations Log' },
  { href: '/portal/ledger', label: 'Ledger' },
  { href: '/portal/identity', label: 'My Identity' },
];

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/portal/login');

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-foreground/10 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3">
          <Link href="/portal" className="font-display text-lg tracking-tight">
            TRIDENT SECURITY
            <span className="ml-1.5 font-mono text-[10px] text-[#f59e0b]">PORTAL</span>
          </Link>

          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-foreground/70 transition-colors hover:text-foreground">
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-4">
            <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
              {formatCallsign(session.callsignNumber)} · {RANK_SPEC[session.rank].abbr}
              {isHighCommand(session.rank) && <span className="ml-1 text-[#f59e0b]">◆</span>}
            </span>
            <form action={logoutAction}>
              <button className="rounded-md border border-foreground/15 px-3 py-1.5 text-xs text-foreground/70 transition-colors hover:border-foreground/40 hover:text-foreground">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-6 py-12">{children}</main>
    </div>
  );
}
