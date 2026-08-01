/**
 * DeadScope rank structure and callsign bands.
 *
 * Callsign bands are CONTIGUOUS AND NON-OVERLAPPING. The org's original spec had
 * ranges that collided at every boundary (Tenente 04-05 vs Elite Soldier 05-10,
 * etc.), which made a number like DS-05 ambiguous. Bands below preserve the
 * intended group sizes while making every number resolve to exactly one rank.
 */

export const RANKS = [
  'head-of-organization',
  'underboss',
  'tenente',
  'elite-soldier',
  'soldier',
  'senior-enforcer',
  'enforcer',
] as const;

export type Rank = (typeof RANKS)[number];

export interface RankSpec {
  /** Human-readable name. */
  label: string;
  /** Abbreviation used in the callsign, e.g. the "HB" in `DS-01 | HB | Name`. */
  abbr: string;
  /** Inclusive lower bound of the callsign band. */
  min: number;
  /** Inclusive upper bound of the callsign band. */
  max: number;
}

export const RANK_SPEC: Record<Rank, RankSpec> = {
  'head-of-organization': { label: 'Head of Organization', abbr: 'HB', min: 1, max: 1 },
  underboss: { label: 'Underboss', abbr: 'UB', min: 2, max: 3 },
  tenente: { label: 'Tenente', abbr: 'TNT', min: 4, max: 5 },
  'elite-soldier': { label: 'Elite Soldier', abbr: 'ES', min: 6, max: 10 },
  soldier: { label: 'Soldier', abbr: 'SLD', min: 11, max: 20 },
  'senior-enforcer': { label: 'Senior Enforcer', abbr: 'SEN', min: 21, max: 30 },
  enforcer: { label: 'Enforcer', abbr: 'ENF', min: 31, max: 40 },
};

/** Highest authority first — this is the roster's display order. */
export const RANK_ORDER: readonly Rank[] = RANKS;

export function rankOrder(r: Rank): number {
  return RANKS.indexOf(r);
}

/** Ranks are listed most-senior-first, so "up" means a LOWER index. */
export function nextRankUp(r: Rank): Rank | null {
  const i = RANKS.indexOf(r);
  return i > 0 ? RANKS[i - 1] : null;
}

export function nextRankDown(r: Rank): Rank | null {
  const i = RANKS.indexOf(r);
  return i < RANKS.length - 1 ? RANKS[i + 1] : null;
}

export function isRank(v: unknown): v is Rank {
  return typeof v === 'string' && (RANKS as readonly string[]).includes(v);
}

/** How many callsigns a rank's band can hold. */
export function bandCapacity(r: Rank): number {
  const { min, max } = RANK_SPEC[r];
  return max - min + 1;
}

/** Which rank owns a given callsign number, or null if it's outside every band. */
export function rankForNumber(n: number): Rank | null {
  for (const r of RANKS) {
    const { min, max } = RANK_SPEC[r];
    if (n >= min && n <= max) return r;
  }
  return null;
}

/** Environment variable holding the Discord role id for a rank. */
export function roleEnvKey(r: Rank): string {
  return `ROLE_${r.toUpperCase().replace(/-/g, '_')}`;
}
