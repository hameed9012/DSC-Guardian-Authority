import { describe, it, expect } from 'vitest';
import {
  formatCallsign,
  formatNickname,
  parseCallsign,
  nextFreeCallsign,
  BandFullError,
} from './callsign.js';
import { RANKS, RANK_SPEC, rankForNumber, bandCapacity } from './ranks.js';

describe('bands', () => {
  it('cover 01–40 with no gaps and no overlaps', () => {
    for (let n = 1; n <= 40; n++) {
      expect(rankForNumber(n), `number ${n}`).not.toBeNull();
    }
    // every number belongs to exactly one band
    for (let n = 1; n <= 40; n++) {
      const owners = RANKS.filter((r) => n >= RANK_SPEC[r].min && n <= RANK_SPEC[r].max);
      expect(owners, `number ${n} owners`).toHaveLength(1);
    }
  });

  it('rejects numbers outside the roster', () => {
    expect(rankForNumber(0)).toBeNull();
    expect(rankForNumber(41)).toBeNull();
  });

  it('resolves the boundaries that were ambiguous in the original spec', () => {
    expect(rankForNumber(5)).toBe('tenente');
    expect(rankForNumber(6)).toBe('elite-soldier');
    expect(rankForNumber(10)).toBe('elite-soldier');
    expect(rankForNumber(11)).toBe('soldier');
    expect(rankForNumber(20)).toBe('soldier');
    expect(rankForNumber(21)).toBe('senior-enforcer');
    expect(rankForNumber(30)).toBe('senior-enforcer');
    expect(rankForNumber(31)).toBe('enforcer');
  });

  it('keeps the intended group sizes', () => {
    expect(bandCapacity('head-of-organization')).toBe(1);
    expect(bandCapacity('underboss')).toBe(2);
    expect(bandCapacity('tenente')).toBe(2);
    expect(bandCapacity('elite-soldier')).toBe(5);
    expect(bandCapacity('soldier')).toBe(10);
    expect(bandCapacity('senior-enforcer')).toBe(10);
    expect(bandCapacity('enforcer')).toBe(10);
  });
});

describe('formatCallsign', () => {
  it('zero-pads to two digits', () => {
    expect(formatCallsign(1)).toBe('DS-01');
    expect(formatCallsign(7)).toBe('DS-07');
    expect(formatCallsign(40)).toBe('DS-40');
  });
});

describe('formatNickname', () => {
  it('matches the org format', () => {
    expect(formatNickname(1, 'head-of-organization', 'Christian L.')).toBe('DS-01 | HB | Christian L.');
    expect(formatNickname(4, 'tenente', 'Will R.')).toBe('DS-04 | TNT | Will R.');
  });

  it('never exceeds the 32-char Discord nickname limit', () => {
    const long = formatNickname(31, 'enforcer', 'Bartholomew Fitzgerald-Montgomery III');
    expect(long.length).toBeLessThanOrEqual(32);
    expect(long.startsWith('DS-31 | ENF | ')).toBe(true);
  });

  it('leaves the callsign and rank intact when truncating', () => {
    const n = formatNickname(11, 'soldier', 'A'.repeat(100));
    expect(n.startsWith('DS-11 | SLD | ')).toBe(true);
    expect(n.length).toBeLessThanOrEqual(32);
  });
});

describe('parseCallsign', () => {
  it('reads a full nickname', () => {
    expect(parseCallsign('DS-07 | ES | Zane Maine')).toEqual({ number: 7, rank: 'elite-soldier' });
  });

  it('reads a bare callsign, case-insensitively', () => {
    expect(parseCallsign('ds-01')).toEqual({ number: 1, rank: 'head-of-organization' });
  });

  it('returns null for malformed or out-of-range input', () => {
    expect(parseCallsign('garbage')).toBeNull();
    expect(parseCallsign('DS-99')).toBeNull();
    expect(parseCallsign('DS-00')).toBeNull();
    expect(parseCallsign('')).toBeNull();
  });
});

describe('nextFreeCallsign', () => {
  it('returns the bottom of the band when nothing is taken', () => {
    expect(nextFreeCallsign('soldier', [])).toBe(11);
  });

  it('skips taken numbers', () => {
    expect(nextFreeCallsign('soldier', [11, 12, 14])).toBe(13);
  });

  it('fills gaps left by departures rather than always appending', () => {
    expect(nextFreeCallsign('elite-soldier', [6, 8, 9, 10])).toBe(7);
  });

  it('ignores numbers from other bands', () => {
    expect(nextFreeCallsign('underboss', [1, 11, 12, 31])).toBe(2);
  });

  it('throws once the band is full', () => {
    expect(() => nextFreeCallsign('head-of-organization', [1])).toThrow(BandFullError);
    expect(() => nextFreeCallsign('tenente', [4, 5])).toThrow(/Every Tenente callsign/);
  });
});
