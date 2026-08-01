import { listActiveRoster } from '@/lib/portal/queries';
import { RANK_ORDER, RANK_SPEC, formatCallsign } from '@/lib/portal/ranks';

export const metadata = { title: 'Personnel — Trident Security Portal' };
export const dynamic = 'force-dynamic';

export default async function PersonnelPage() {
  const roster = await listActiveRoster();

  return (
    <div>
      <p className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">Personnel</p>
      <h1 className="mb-3 font-display text-5xl tracking-tight">The roster.</h1>
      <p className="mb-12 text-muted-foreground">{roster.length} active, grouped by rank.</p>

      <div className="flex flex-col gap-10">
        {RANK_ORDER.map((rank) => {
          const members = roster.filter((m) => m.rank === rank);
          const spec = RANK_SPEC[rank];
          return (
            <section key={rank}>
              <div className="mb-4 flex items-baseline gap-3 border-b border-foreground/10 pb-2">
                <h2 className="font-display text-xl">{spec.label}</h2>
                <span className="font-mono text-xs text-muted-foreground">
                  {members.length}/{spec.max - spec.min + 1}
                </span>
              </div>

              {members.length === 0 ? (
                <p className="text-sm italic text-muted-foreground/60">vacant</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {members.map((m) => (
                    <div
                      key={m.discordId}
                      className="flex items-center gap-3 rounded-md border border-foreground/10 px-4 py-3"
                    >
                      <span className="font-mono text-sm text-[#f59e0b]">{formatCallsign(m.callsignNumber)}</span>
                      <span className="truncate">{m.rpName}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
