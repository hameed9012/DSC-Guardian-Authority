import { rankOrder, type Rank } from './ranks.js';

/** Ranks allowed to run roster-altering commands. */
export const HIGH_COMMAND: readonly Rank[] = ['head-of-organization', 'underboss', 'tenente'];

export function isHighCommand(rank: Rank | null | undefined): boolean {
  return !!rank && HIGH_COMMAND.includes(rank);
}

/**
 * You may only act on someone strictly below you. This stops a Tenente from
 * demoting the Head of Organization, or two Underbosses from fighting over
 * each other's callsigns.
 *
 * Ranks are stored most-senior-first, so a LOWER order value means MORE senior.
 */
export function outranks(actor: Rank, target: Rank): boolean {
  return rankOrder(actor) < rankOrder(target);
}
