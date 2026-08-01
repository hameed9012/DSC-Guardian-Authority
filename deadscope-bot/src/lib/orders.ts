/**
 * Order lifecycle:
 *
 *   open → claimed → fulfilled → done   (→ ledger inflow, once)
 *     └───────┴──────────┴──────→ cancelled   (no money moves)
 *
 * State only moves forward, or to cancelled. done and cancelled are terminal.
 */
export const ORDER_STATES = ['open', 'claimed', 'fulfilled', 'done', 'cancelled'] as const;
export type OrderState = (typeof ORDER_STATES)[number];

export const TERMINAL: readonly OrderState[] = ['done', 'cancelled'];

const FORWARD: Record<OrderState, OrderState[]> = {
  open: ['claimed', 'cancelled'],
  claimed: ['fulfilled', 'cancelled'],
  fulfilled: ['done', 'cancelled'],
  done: [],
  cancelled: [],
};

export function canTransition(from: OrderState, to: OrderState): boolean {
  return FORWARD[from].includes(to);
}

export const isTerminal = (s: OrderState): boolean => TERMINAL.includes(s);

export const STATE_LABEL: Record<OrderState, string> = {
  open: 'Open',
  claimed: 'Claimed',
  fulfilled: 'Fulfilled',
  done: 'Done',
  cancelled: 'Cancelled',
};

export const STATE_COLOR: Record<OrderState, number> = {
  open: 0xf59e0b,
  claimed: 0xd97706,
  fulfilled: 0xb45309,
  done: 0x3f6212,
  cancelled: 0x991b1b,
};
