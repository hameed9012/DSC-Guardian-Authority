'use client';

import { useActionState } from 'react';
import { loginAction, type LoginState } from '../actions';

const initial: LoginState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initial);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="callsign" className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Callsign
        </label>
        <input
          id="callsign"
          name="callsign"
          autoComplete="off"
          autoCapitalize="characters"
          placeholder="DS-07"
          className="h-12 rounded-md border border-foreground/15 bg-foreground/[0.03] px-4 font-mono tracking-wider outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-[#f59e0b]"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="code" className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
          Access code
        </label>
        <input
          id="code"
          name="code"
          autoComplete="off"
          placeholder="XXXX-XXXX"
          className="h-12 rounded-md border border-foreground/15 bg-foreground/[0.03] px-4 font-mono tracking-wider outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-[#f59e0b]"
        />
        <p className="text-xs text-muted-foreground">
          Issued by the bot. Run <code className="text-foreground">/portal code</code> in Discord to get one.
        </p>
      </div>

      {state.error && (
        <p className="rounded-md border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-300">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-12 rounded-md bg-[#f59e0b] font-medium text-black transition-colors hover:bg-[#f59e0b]/90 disabled:opacity-60"
      >
        {pending ? 'Verifying…' : 'Sign in'}
      </button>
    </form>
  );
}
