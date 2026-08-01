/** The kinds of shipment the org logs, each to its own channel. */
export const SHIPMENT_TYPES = ['animal', 'weapon', 'supply'] as const;
export type ShipmentType = (typeof SHIPMENT_TYPES)[number];

export interface ShipmentTypeSpec {
  label: string;
  /** Word used in the log line, e.g. "exotic animals". */
  cargo: string;
  /** Environment variable holding the destination channel id. */
  channelEnv: string;
  emoji: string;
}

export const SHIPMENT_SPEC: Record<ShipmentType, ShipmentTypeSpec> = {
  animal: { label: 'Animal shipment', cargo: 'exotic animals', channelEnv: 'CHANNEL_SHIP_ANIMAL', emoji: '🐆' },
  weapon: { label: 'Weapon shipment', cargo: 'weapons', channelEnv: 'CHANNEL_SHIP_WEAPON', emoji: '🔫' },
  supply: { label: 'Supply shipment', cargo: 'supplies', channelEnv: 'CHANNEL_SHIP_SUPPLY', emoji: '📦' },
};

export const isShipmentType = (v: unknown): v is ShipmentType =>
  typeof v === 'string' && (SHIPMENT_TYPES as readonly string[]).includes(v);

/** Modal custom id: `shipment:animal`. */
export function shipmentModalId(type: ShipmentType): string {
  return `shipment:${type}`;
}

export function parseShipmentModalId(customId: string): ShipmentType | null {
  const [tag, type] = customId.split(':');
  return tag === 'shipment' && isShipmentType(type) ? type : null;
}

/**
 * Parses a free-text quantity into a positive whole number.
 * Accepts stray spaces, commas, and a leading `x` (`x40`, `1,200`, ` 12 `).
 * Returns null for zero, negatives, decimals, or non-numbers.
 */
export function parseQuantity(input: string): number | null {
  const cleaned = input.trim().replace(/^x/i, '').replace(/,/g, '').trim();
  if (!/^\d+$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return n >= 1 ? n : null;
}
