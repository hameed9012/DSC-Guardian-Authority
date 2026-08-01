'use server';

import { query } from '@/lib/portal/db';

export interface RequestState {
  ok: boolean;
  error: string | null;
  orderSeq?: number;
}

const LEVELS = ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'];

export async function submitRequest(_prev: RequestState, formData: FormData): Promise<RequestState> {
  const username = String(formData.get('username') ?? '').trim();
  const reason = String(formData.get('reason') ?? '').trim();
  const level = String(formData.get('level') ?? '').trim();
  const budget = String(formData.get('budget') ?? '').trim();
  const date = String(formData.get('date') ?? '').trim();
  const time = String(formData.get('time') ?? '').trim();

  if (!username) return { ok: false, error: 'Enter your Roblox username.' };
  if (!reason) return { ok: false, error: 'Tell us why you need security.' };
  if (!LEVELS.includes(level)) return { ok: false, error: 'Choose a protection level.' };
  if (!budget) return { ok: false, error: 'Enter your budget.' };
  if (!date) return { ok: false, error: 'Pick a date.' };
  if (username.length > 100 || reason.length > 1000 || budget.length > 100) {
    return { ok: false, error: 'One of your answers is too long.' };
  }

  const details = [
    `Reason: ${reason}`,
    `Budget: ${budget}`,
    `Requested: ${date}${time ? ` at ${time} EST` : ''}`,
  ].join('\n');

  try {
    const rows = await query<{ order_seq: string | number }>(
      `insert into orders (customer, service_level, details, created_by)
       values ($1, $2, $3, 'web') returning order_seq`,
      [username, level, details],
    );
    return { ok: true, error: null, orderSeq: Number(rows[0]?.order_seq) };
  } catch {
    return { ok: false, error: 'Something went wrong submitting your request. Please try again.' };
  }
}
