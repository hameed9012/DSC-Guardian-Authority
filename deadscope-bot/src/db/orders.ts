import { query } from './client.js';
import type { OrderState } from '../lib/orders.js';

export interface Order {
  id: string;
  orderSeq: number;
  customer: string;
  serviceLevel: string | null;
  details: string | null;
  status: OrderState;
  amount: number | null;
  claimedBy: string | null;
  createdBy: string;
  ledgerEntryId: string | null;
  channelId: string | null;
  messageId: string | null;
  createdAt: string;
}

interface Row {
  id: string;
  order_seq: string | number;
  customer: string;
  service_level: string | null;
  details: string | null;
  status: OrderState;
  amount: number | null;
  claimed_by: string | null;
  created_by: string;
  ledger_entry_id: string | null;
  channel_id: string | null;
  message_id: string | null;
  created_at: string | Date;
}

const toOrder = (r: Row): Order => ({
  id: r.id,
  orderSeq: Number(r.order_seq),
  customer: r.customer,
  serviceLevel: r.service_level,
  details: r.details,
  status: r.status,
  amount: r.amount,
  claimedBy: r.claimed_by,
  createdBy: r.created_by,
  ledgerEntryId: r.ledger_entry_id,
  channelId: r.channel_id,
  messageId: r.message_id,
  createdAt: new Date(r.created_at).toISOString(),
});

export async function createOrder(input: {
  customer: string;
  serviceLevel: string | null;
  details: string | null;
  createdBy: string;
}): Promise<Order> {
  const r = await query<Row>(
    `insert into orders (customer, service_level, details, created_by)
     values ($1, $2, $3, $4) returning *`,
    [input.customer, input.serviceLevel, input.details, input.createdBy],
  );
  return toOrder(r[0]);
}

export async function getOrderBySeq(seq: number): Promise<Order | null> {
  const r = await query<Row>('select * from orders where order_seq = $1', [seq]);
  return r[0] ? toOrder(r[0]) : null;
}

export async function setOrderMessage(id: string, channelId: string, messageId: string): Promise<void> {
  await query('update orders set channel_id = $2, message_id = $3, updated_at = now() where id = $1', [
    id,
    channelId,
    messageId,
  ]);
}

/**
 * Moves an order to a new status, guarded by its current status so two callers
 * can't both advance it. Returns the updated order, or null if the guard failed
 * (someone else already moved it).
 */
export async function transitionOrder(
  id: string,
  from: OrderState,
  to: OrderState,
  extra: { amount?: number; claimedBy?: string } = {},
): Promise<Order | null> {
  const sets = ['status = $3', 'updated_at = now()'];
  const params: unknown[] = [id, from, to];
  if (extra.amount !== undefined) {
    params.push(extra.amount);
    sets.push(`amount = $${params.length}`);
  }
  if (extra.claimedBy !== undefined) {
    params.push(extra.claimedBy);
    sets.push(`claimed_by = $${params.length}`);
  }
  const r = await query<Row>(
    `update orders set ${sets.join(', ')} where id = $1 and status = $2 returning *`,
    params,
  );
  return r[0] ? toOrder(r[0]) : null;
}

/** Links the ledger entry created when the order was marked done. */
export async function setOrderLedgerEntry(id: string, ledgerEntryId: string): Promise<void> {
  await query('update orders set ledger_entry_id = $2 where id = $1', [id, ledgerEntryId]);
}

export async function listRecentOrders(limit = 20): Promise<Order[]> {
  const r = await query<Row>('select * from orders order by created_at desc limit $1', [limit]);
  return r.map(toOrder);
}
