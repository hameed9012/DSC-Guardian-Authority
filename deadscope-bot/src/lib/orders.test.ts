import { describe, it, expect } from 'vitest';
import { canTransition, isTerminal, ORDER_STATES } from './orders.js';
import { parseAmount, formatMoney } from './money.js';

describe('order state machine', () => {
  it('allows the forward path', () => {
    expect(canTransition('open', 'claimed')).toBe(true);
    expect(canTransition('claimed', 'fulfilled')).toBe(true);
    expect(canTransition('fulfilled', 'done')).toBe(true);
  });

  it('allows cancelling from any live state', () => {
    expect(canTransition('open', 'cancelled')).toBe(true);
    expect(canTransition('claimed', 'cancelled')).toBe(true);
    expect(canTransition('fulfilled', 'cancelled')).toBe(true);
  });

  it('never moves backward', () => {
    expect(canTransition('claimed', 'open')).toBe(false);
    expect(canTransition('fulfilled', 'claimed')).toBe(false);
    expect(canTransition('done', 'fulfilled')).toBe(false);
  });

  it('freezes terminal states', () => {
    expect(isTerminal('done')).toBe(true);
    expect(isTerminal('cancelled')).toBe(true);
    for (const s of ORDER_STATES) {
      expect(canTransition('done', s)).toBe(false);
      expect(canTransition('cancelled', s)).toBe(false);
    }
  });

  it('cannot skip straight to done', () => {
    expect(canTransition('open', 'done')).toBe(false);
    expect(canTransition('claimed', 'done')).toBe(false);
  });
});

describe('parseAmount', () => {
  it('accepts lenient dollar formats', () => {
    expect(parseAmount('$50,000')).toBe(50000);
    expect(parseAmount('50000')).toBe(50000);
    expect(parseAmount(' 1000 ')).toBe(1000);
    expect(parseAmount('$1')).toBe(1);
  });

  it('rejects zero, negatives, decimals, words', () => {
    expect(parseAmount('0')).toBeNull();
    expect(parseAmount('-5')).toBeNull();
    expect(parseAmount('9.99')).toBeNull();
    expect(parseAmount('free')).toBeNull();
    expect(parseAmount('')).toBeNull();
  });
});

describe('formatMoney', () => {
  it('formats with a dollar sign and thousands separators', () => {
    expect(formatMoney(50000)).toBe('$50,000');
    expect(formatMoney(1)).toBe('$1');
  });
});
