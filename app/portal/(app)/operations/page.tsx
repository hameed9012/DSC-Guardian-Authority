import { listRecentShipments } from '@/lib/portal/queries';
import { formatCallsign } from '@/lib/portal/ranks';

export const metadata = { title: 'Operations Log — Trident Security Portal' };
export const dynamic = 'force-dynamic';

const TYPE_LABEL: Record<string, { label: string; emoji: string }> = {
  animal: { label: 'Animal', emoji: '🐆' },
  weapon: { label: 'Weapon', emoji: '🔫' },
  supply: { label: 'Supply', emoji: '📦' },
};

export default async function OperationsPage() {
  const shipments = await listRecentShipments(100);

  return (
    <div>
      <p className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">Operations Log</p>
      <h1 className="mb-3 font-display text-5xl tracking-tight">Shipment runs.</h1>
      <p className="mb-12 text-muted-foreground">The {shipments.length} most recent, newest first.</p>

      {shipments.length === 0 ? (
        <p className="rounded-lg border border-dashed border-foreground/10 p-10 text-center text-muted-foreground">
          No shipments logged yet. Run <code className="text-foreground">/log shipment</code> in Discord.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-foreground/10">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-foreground/10 text-left font-mono text-xs uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3 font-normal">Date</th>
                <th className="px-4 py-3 font-normal">Type</th>
                <th className="px-4 py-3 font-normal">Route</th>
                <th className="px-4 py-3 text-right font-normal">Qty</th>
                <th className="px-4 py-3 font-normal">Logged by</th>
              </tr>
            </thead>
            <tbody>
              {shipments.map((s) => {
                const t = TYPE_LABEL[s.type] ?? { label: s.type, emoji: '•' };
                return (
                  <tr key={s.id} className="border-b border-foreground/5 last:border-0 hover:bg-foreground/[0.02]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-muted-foreground">
                      {new Date(s.at).toLocaleDateString('en-CA')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="mr-1">{t.emoji}</span>
                      {t.label}
                    </td>
                    <td className="px-4 py-3">
                      {s.origin} <span className="text-muted-foreground">→</span> {s.destination}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">{s.quantity.toLocaleString()}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[#f59e0b]">
                      {formatCallsign(s.loggedByCallsign)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
