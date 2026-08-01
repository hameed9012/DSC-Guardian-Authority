/**
 * Mirror of the bot's rank spec (deadscope-bot/src/lib/ranks.ts). The two live
 * in separate packages, so they're duplicated intentionally — keep them in sync.
 */
export type Rank =
  | 'head-of-organization'
  | 'underboss'
  | 'tenente'
  | 'elite-soldier'
  | 'soldier'
  | 'senior-enforcer'
  | 'enforcer';

export interface RankSpec {
  label: string;
  abbr: string;
  min: number;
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

export const RANK_ORDER: readonly Rank[] = [
  'head-of-organization',
  'underboss',
  'tenente',
  'elite-soldier',
  'soldier',
  'senior-enforcer',
  'enforcer',
];

export const HIGH_COMMAND: readonly Rank[] = ['head-of-organization', 'underboss', 'tenente'];
export const isHighCommand = (r: Rank): boolean => HIGH_COMMAND.includes(r);

export function formatCallsign(n: number): string {
  return `DS-${String(n).padStart(2, '0')}`;
}

/** Accepts "DS-07", "ds7", "07", or "7". Returns the number, or null if invalid. */
export function parseCallsignNumber(input: string): number | null {
  const m = input.trim().match(/(\d{1,2})\s*$/);
  if (!m) return null;
  const n = Number(m[1]);
  return n >= 1 && n <= 40 ? n : null;
}

export function rankForNumber(n: number): Rank | null {
  for (const r of RANK_ORDER) {
    if (n >= RANK_SPEC[r].min && n <= RANK_SPEC[r].max) return r;
  }
  return null;
}
