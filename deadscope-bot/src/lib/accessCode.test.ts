import { describe, it, expect } from 'vitest';
import { generateAccessCode, hashAccessCode, verifyAccessCode, normalizeCode } from './accessCode.js';

describe('generateAccessCode', () => {
  it('produces a formatted code from the unambiguous alphabet', () => {
    for (let n = 0; n < 50; n++) {
      const code = generateAccessCode();
      expect(code).toMatch(/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
      expect(code).not.toMatch(/[IO01]/); // no lookalikes
    }
  });

  it('is not trivially repeating', () => {
    const codes = new Set(Array.from({ length: 50 }, generateAccessCode));
    expect(codes.size).toBeGreaterThan(45);
  });
});

describe('hash + verify', () => {
  it('verifies the correct code', () => {
    const code = generateAccessCode();
    const stored = hashAccessCode(code);
    expect(verifyAccessCode(code, stored)).toBe(true);
  });

  it('ignores case and formatting when verifying', () => {
    const stored = hashAccessCode('AB3K-9XQM');
    expect(verifyAccessCode('ab3k9xqm', stored)).toBe(true);
    expect(verifyAccessCode('  AB3K-9XQM  ', stored)).toBe(true);
  });

  it('rejects the wrong code', () => {
    const stored = hashAccessCode('AB3K-9XQM');
    expect(verifyAccessCode('ZZZZ-9999', stored)).toBe(false);
  });

  it('rejects empty or malformed stored hashes', () => {
    expect(verifyAccessCode('anything', null)).toBe(false);
    expect(verifyAccessCode('anything', '')).toBe(false);
    expect(verifyAccessCode('anything', 'garbage')).toBe(false);
    expect(verifyAccessCode('anything', 's1:onlysalt')).toBe(false);
  });

  it('uses a fresh salt each time', () => {
    expect(hashAccessCode('SAME-CODE')).not.toBe(hashAccessCode('SAME-CODE'));
  });
});

describe('normalizeCode', () => {
  it('strips punctuation and upper-cases', () => {
    expect(normalizeCode('ab3k-9xqm')).toBe('AB3K9XQM');
    expect(normalizeCode(' a.b 3 ')).toBe('AB3');
  });
});
