'use server';

import { redirect } from 'next/navigation';
import { getActiveMemberByCallsign } from '@/lib/portal/queries';
import { verifyAccessCode } from '@/lib/portal/codes';
import { parseCallsignNumber } from '@/lib/portal/ranks';
import { createToken, setSessionCookie, clearSessionCookie } from '@/lib/portal/session';

export interface LoginState {
  error: string | null;
}

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const callsignRaw = String(formData.get('callsign') ?? '');
  const code = String(formData.get('code') ?? '');

  const number = parseCallsignNumber(callsignRaw);
  if (!number) return { error: 'Enter a callsign like DS-07.' };
  if (!code.trim()) return { error: 'Enter your access code.' };

  const member = await getActiveMemberByCallsign(number);
  // One generic message whether the callsign is unknown or the code is wrong —
  // don't reveal which callsigns exist.
  if (!member || !verifyAccessCode(code, member.accessCodeHash)) {
    return { error: 'Callsign or access code not recognized.' };
  }

  const token = createToken({
    discordId: member.discordId,
    callsignNumber: member.callsignNumber,
    rank: member.rank,
    rpName: member.rpName,
  });
  await setSessionCookie(token);
  redirect('/portal');
}

export async function logoutAction(): Promise<void> {
  await clearSessionCookie();
  redirect('/portal/login');
}
