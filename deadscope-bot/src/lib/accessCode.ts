import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Access codes are the credential a member types into the website portal,
 * alongside their public callsign. The plaintext is shown to the member once
 * (via the bot) and never stored — only a salted scrypt hash lives in the DB.
 *
 * IMPORTANT: the website has an identical verifier (lib/auth/codes.ts). If the
 * normalisation or scrypt parameters change here, change them there too, or
 * existing codes stop verifying.
 */

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no I/O/0/1 — unambiguous when read aloud
const SCRYPT_KEYLEN = 32;

/** Strips formatting so "ab3k-9xqm" and "AB3K9XQM" hash the same. */
export function normalizeCode(code: string): string {
  return code.replace(/[^a-z0-9]/gi, '').toUpperCase();
}

/** A fresh human-friendly code, formatted `AB3K-9XQM`. */
export function generateAccessCode(): string {
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
  return `${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}`;
}

/** Salted scrypt hash, stored as `s1:<saltHex>:<hashHex>`. */
export function hashAccessCode(code: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(normalizeCode(code), salt, SCRYPT_KEYLEN).toString('hex');
  return `s1:${salt}:${derived}`;
}

/** Constant-time comparison of a typed code against a stored hash. */
export function verifyAccessCode(code: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [version, salt, hash] = stored.split(':');
  if (version !== 's1' || !salt || !hash) return false;
  const derived = scryptSync(normalizeCode(code), salt, SCRYPT_KEYLEN);
  const expected = Buffer.from(hash, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
