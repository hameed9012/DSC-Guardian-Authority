import { query } from './client.js';
import type { ShipmentType } from '../lib/shipments.js';

export interface Shipment {
  id: string;
  type: ShipmentType;
  loggedByDiscordId: string;
  loggedByCallsign: number;
  origin: string;
  destination: string;
  quantity: number;
  notes: string | null;
  at: string;
}

interface Row {
  id: string;
  type: ShipmentType;
  logged_by_discord_id: string;
  logged_by_callsign: number;
  origin: string;
  destination: string;
  quantity: number;
  notes: string | null;
  at: string | Date;
}

const toShipment = (r: Row): Shipment => ({
  id: r.id,
  type: r.type,
  loggedByDiscordId: r.logged_by_discord_id,
  loggedByCallsign: r.logged_by_callsign,
  origin: r.origin,
  destination: r.destination,
  quantity: r.quantity,
  notes: r.notes,
  at: new Date(r.at).toISOString(),
});

export async function createShipment(input: {
  type: ShipmentType;
  loggedByDiscordId: string;
  loggedByCallsign: number;
  origin: string;
  destination: string;
  quantity: number;
  notes: string | null;
}): Promise<Shipment> {
  const r = await query<Row>(
    `insert into shipments
       (type, logged_by_discord_id, logged_by_callsign, origin, destination, quantity, notes)
     values ($1, $2, $3, $4, $5, $6, $7)
     returning *`,
    [
      input.type,
      input.loggedByDiscordId,
      input.loggedByCallsign,
      input.origin,
      input.destination,
      input.quantity,
      input.notes,
    ],
  );
  return toShipment(r[0]);
}

/** Most recent shipments, newest first. For the future portal / audits. */
export async function listRecentShipments(limit = 20): Promise<Shipment[]> {
  const r = await query<Row>('select * from shipments order by at desc limit $1', [limit]);
  return r.map(toShipment);
}
