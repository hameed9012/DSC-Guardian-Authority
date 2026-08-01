import { RANK_SPEC, rankForNumber, type Rank } from './ranks.js';

export const CALLSIGN_PREFIX = 'DS';

export interface Callsign {
  number: number;
  rank: Rank;
}

/** `7` -> `"DS-07"` */
export function formatCallsign(n: number): string {
  return `${CALLSIGN_PREFIX}-${String(n).padStart(2, '0')}`;
}

/**
 * The full Discord nickname: `DS-07 | ES | Zane Maine`.
 *
 * Discord caps nicknames at 32 characters, so the RP name is truncated (never the
 * callsign or rank, which are the parts that must stay readable).
 */
export function formatNickname(n: number, rank: Rank, rpName: string): string {
  const prefix = `${formatCallsign(n)} | ${RANK_SPEC[rank].abbr} | `;
  const room = 32 - prefix.length;
  const name = rpName.trim();
  return prefix + (name.length <= room ? name : name.slice(0, Math.max(0, room - 1)).trimEnd() + '…');
}

/** Parses `"DS-07 | ES | Zane Maine"` or a bare `"DS-07"`. Returns null if malformed. */
export function parseCallsign(input: string): Callsign | null {
  const m = input.trim().match(/^DS-(\d{1,2})\b/i);
  if (!m) return null;
  const number = Number(m[1]);
  const rank = rankForNumber(number);
  if (!rank) return null;
  return { number, rank };
}

export class BandFullError extends Error {
  constructor(public readonly rank: Rank) {
    const { label, min, max } = RANK_SPEC[rank];
    super(`Every ${label} callsign (${formatCallsign(min)}–${formatCallsign(max)}) is taken.`);
    this.name = 'BandFullError';
  }
}

/**
 * Lowest unused callsign inside a rank's band.
 *
 * @param taken callsign numbers already in use across the whole org
 * @throws BandFullError when the band has no free slot
 */
export function nextFreeCallsign(rank: Rank, taken: Iterable<number>): number {
  const used = new Set(taken);
  const { min, max } = RANK_SPEC[rank];
  for (let n = min; n <= max; n++) {
    if (!used.has(n)) return n;
  }
  throw new BandFullError(rank);
}
