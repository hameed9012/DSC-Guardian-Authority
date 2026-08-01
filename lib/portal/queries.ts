import 'server-only';
import { query } from './db';
import type { Rank } from './ranks';

export interface PortalMember {
  discordId: string;
  callsignNumber: number;
  rank: Rank;
  rpName: string;
  nickname: string | null;
  status: 'active' | 'dismissed';
  joinedAt: string;
}

export interface PortalMemberWithSecret extends PortalMember {
  accessCodeHash: string | null;
}

interface MemberRow {
  discord_id: string;
  callsign_number: number;
  rank: Rank;
  rp_name: string;
  nickname: string | null;
  status: 'active' | 'dismissed';
  joined_at: string | Date;
  access_code_hash?: string | null;
}

const toMember = (r: MemberRow): PortalMemberWithSecret => ({
  discordId: r.discord_id,
  callsignNumber: r.callsign_number,
  rank: r.rank,
  rpName: r.rp_name,
  nickname: r.nickname,
  status: r.status,
  joinedAt: new Date(r.joined_at).toISOString(),
  accessCodeHash: r.access_code_hash ?? null,
});

/** For login: the active member holding a callsign, including their code hash. */
export async function getActiveMemberByCallsign(n: number): Promise<PortalMemberWithSecret | null> {
  const r = await query<MemberRow>(
    "select * from members where callsign_number = $1 and status = 'active' limit 1",
    [n],
  );
  return r[0] ? toMember(r[0]) : null;
}

export async function getMemberByDiscordId(discordId: string): Promise<PortalMember | null> {
  const r = await query<MemberRow>('select * from members where discord_id = $1', [discordId]);
  return r[0] ? toMember(r[0]) : null;
}

export async function listActiveRoster(): Promise<PortalMember[]> {
  const r = await query<MemberRow>(
    "select * from members where status = 'active' order by callsign_number asc",
  );
  return r.map(toMember);
}

export interface PortalShipment {
  id: string;
  type: 'animal' | 'weapon' | 'supply';
  loggedByCallsign: number;
  origin: string;
  destination: string;
  quantity: number;
  notes: string | null;
  at: string;
}

interface ShipmentRow {
  id: string;
  type: 'animal' | 'weapon' | 'supply';
  logged_by_callsign: number;
  origin: string;
  destination: string;
  quantity: number;
  notes: string | null;
  at: string | Date;
}

export async function listRecentShipments(limit = 50): Promise<PortalShipment[]> {
  const r = await query<ShipmentRow>('select * from shipments order by at desc limit $1', [limit]);
  return r.map((s) => ({
    id: s.id,
    type: s.type,
    loggedByCallsign: s.logged_by_callsign,
    origin: s.origin,
    destination: s.destination,
    quantity: s.quantity,
    notes: s.notes,
    at: new Date(s.at).toISOString(),
  }));
}

export async function counts(): Promise<{ personnel: number; shipments: number }> {
  const [p] = await query<{ n: string }>("select count(*)::text as n from members where status = 'active'");
  const [s] = await query<{ n: string }>('select count(*)::text as n from shipments');
  return { personnel: Number(p?.n ?? 0), shipments: Number(s?.n ?? 0) };
}

export type Book = 'white' | 'black';

export interface LedgerEntry {
  id: string;
  book: Book;
  direction: 'inflow' | 'outflow';
  amount: number;
  reason: string;
  source: string;
  at: string;
}

export interface BookView {
  inflow: number;
  outflow: number;
  net: number;
  entries: LedgerEntry[];
}

export async function getBook(book: Book, limit = 50): Promise<BookView> {
  const rows = await query<{
    id: string;
    book: Book;
    direction: 'inflow' | 'outflow';
    amount: number;
    reason: string;
    source: string;
    at: string | Date;
  }>('select * from ledger_entries where book = $1 order by at desc limit $2', [book, limit]);

  let inflow = 0;
  let outflow = 0;
  const entries: LedgerEntry[] = rows.map((r) => {
    if (r.direction === 'inflow') inflow += r.amount;
    else outflow += r.amount;
    return {
      id: r.id,
      book: r.book,
      direction: r.direction,
      amount: r.amount,
      reason: r.reason,
      source: r.source,
      at: new Date(r.at).toISOString(),
    };
  });
  return { inflow, outflow, net: inflow - outflow, entries };
}

export interface PortalOrder {
  orderSeq: number;
  customer: string;
  serviceLevel: string | null;
  status: string;
  amount: number | null;
  createdAt: string;
}

export async function listOrders(limit = 30): Promise<PortalOrder[]> {
  const r = await query<{
    order_seq: string | number;
    customer: string;
    service_level: string | null;
    status: string;
    amount: number | null;
    created_at: string | Date;
  }>('select * from orders order by created_at desc limit $1', [limit]);
  return r.map((o) => ({
    orderSeq: Number(o.order_seq),
    customer: o.customer,
    serviceLevel: o.service_level,
    status: o.status,
    amount: o.amount,
    createdAt: new Date(o.created_at).toISOString(),
  }));
}
