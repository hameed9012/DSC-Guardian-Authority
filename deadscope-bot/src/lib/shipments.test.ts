import { describe, it, expect } from 'vitest';
import {
  SHIPMENT_TYPES,
  SHIPMENT_SPEC,
  isShipmentType,
  shipmentModalId,
  parseShipmentModalId,
  parseQuantity,
} from './shipments.js';

describe('shipment types', () => {
  it('every type has a spec with a channel env', () => {
    for (const t of SHIPMENT_TYPES) {
      expect(SHIPMENT_SPEC[t].channelEnv).toMatch(/^CHANNEL_SHIP_/);
      expect(SHIPMENT_SPEC[t].label.length).toBeGreaterThan(0);
    }
  });

  it('guards unknown types', () => {
    expect(isShipmentType('animal')).toBe(true);
    expect(isShipmentType('drugs')).toBe(false);
    expect(isShipmentType(null)).toBe(false);
  });
});

describe('modal id round-trip', () => {
  it('encodes and decodes', () => {
    for (const t of SHIPMENT_TYPES) {
      expect(parseShipmentModalId(shipmentModalId(t))).toBe(t);
    }
  });

  it('rejects foreign ids', () => {
    expect(parseShipmentModalId('order:7')).toBeNull();
    expect(parseShipmentModalId('shipment:drugs')).toBeNull();
    expect(parseShipmentModalId('nonsense')).toBeNull();
  });
});

describe('parseQuantity', () => {
  it('accepts whole numbers with noise', () => {
    expect(parseQuantity('40')).toBe(40);
    expect(parseQuantity(' 12 ')).toBe(12);
    expect(parseQuantity('1,200')).toBe(1200);
    expect(parseQuantity('x40')).toBe(40);
  });

  it('rejects zero, negatives, decimals, and words', () => {
    expect(parseQuantity('0')).toBeNull();
    expect(parseQuantity('-5')).toBeNull();
    expect(parseQuantity('3.5')).toBeNull();
    expect(parseQuantity('a lot')).toBeNull();
    expect(parseQuantity('')).toBeNull();
  });
});
