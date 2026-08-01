import { getSession } from '@/lib/portal/session';
import { getMemberByDiscordId } from '@/lib/portal/queries';
import { RANK_SPEC, formatCallsign } from '@/lib/portal/ranks';

export const metadata = { title: 'My Identity — Trident Security Portal' };
export const dynamic = 'force-dynamic';

export default async function IdentityPage() {
  const session = (await getSession())!;
  const me = await getMemberByDiscordId(session.discordId);
  if (!me) {
    return <p className="text-muted-foreground">Your record could not be found.</p>;
  }

  const rows: [string, string][] = [
    ['Callsign', formatCallsign(me.callsignNumber)],
    ['Rank', RANK_SPEC[me.rank].label],
    ['Roleplay name', me.rpName],
    ['Street name', me.nickname || '—'],
    ['Nickname format', `${formatCallsign(me.callsignNumber)} | ${RANK_SPEC[me.rank].abbr} | ${me.rpName}`],
    ['Status', me.status],
    ['Filed', new Date(me.joinedAt).toLocaleDateString('en-CA')],
  ];

  return (
    <div className="max-w-2xl">
      <p className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">My Identity</p>
      <h1 className="mb-3 font-display text-5xl tracking-tight">{formatCallsign(me.callsignNumber)}</h1>
      <p className="mb-12 text-muted-foreground">Your packet, as the company has it on file.</p>

      <dl className="divide-y divide-foreground/10 rounded-lg border border-foreground/10">
        {rows.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
            <dt className="w-48 shrink-0 font-mono text-xs uppercase tracking-wider text-muted-foreground">{k}</dt>
            <dd className="font-mono">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
        Something wrong? Ask High Command to correct it with <code className="text-foreground">/identity rename</code> or{' '}
        <code className="text-foreground">/identity nickname</code>.
      </p>
    </div>
  );
}
