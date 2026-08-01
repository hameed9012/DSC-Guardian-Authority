import 'server-only';
import { scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Verifier for portal access codes. MUST stay identical to the bot's
 * deadscope-bot/src/lib/accessCode.ts (normalisation + scrypt params), or codes
 * the bot issued won't verify here. The website only verifies; the bot mints.
 */
const SCRYPT_KEYLEN = 32;

export function normalizeCode(code: string): string {
  return code.replace(/[^a-z0-9]/gi, '').toUpperCase();
}

export function verifyAccessCode(code: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [version, salt, hash] = stored.split(':');
  if (version !== 's1' || !salt || !hash) return false;
  const derived = scryptSync(normalizeCode(code), salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(hash, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
