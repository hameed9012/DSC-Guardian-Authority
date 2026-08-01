'use client';

import { useActionState } from 'react';
import { submitRequest, type RequestState } from './actions';

const initial: RequestState = { ok: false, error: null };

const LEVELS = [
  { value: 'Level 1', label: 'Level 1 — Suits & pistols' },
  { value: 'Level 2', label: "Level 2 — DSC outfits & rifles" },
  { value: 'Level 3', label: 'Level 3 — Outfits, technicians & armored cars' },
  { value: 'Level 4', label: 'Level 4 — SEU division & armored cars' },
  { value: 'Level 5', label: 'Level 5 — Customized preferences' },
];

const fieldClass =
  'h-12 rounded-md border border-foreground/15 bg-foreground/[0.03] px-4 outline-none transition-colors placeholder:text-muted-foreground/50 focus:border-[#f59e0b]';
const labelClass = 'font-mono text-xs uppercase tracking-widest text-muted-foreground';

export function RequestForm() {
  const [state, formAction, pending] = useActionState(submitRequest, initial);

  if (state.ok) {
    return (
      <div className="rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/[0.04] p-8">
        <h2 className="mb-2 font-display text-2xl">Request received.</h2>
        <p className="text-muted-foreground">
          {state.orderSeq ? (
            <>
              Filed as order <span className="font-mono text-foreground">#{state.orderSeq}</span>. Please wait for our
              HeadBoss to review it. We&rsquo;ll be in touch.
            </>
          ) : (
            <>Please wait for our HeadBoss to review it. We&rsquo;ll be in touch.</>
          )}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <label htmlFor="username" className={labelClass}>Roblox username</label>
        <input id="username" name="username" required maxLength={100} className={fieldClass} placeholder="YourUsername" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="reason" className={labelClass}>Why do you need security?</label>
        <textarea
          id="reason"
          name="reason"
          required
          maxLength={1000}
          rows={4}
          className={`${fieldClass} h-auto py-3 leading-relaxed`}
          placeholder="Tell us what you're up against."
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="level" className={labelClass}>Level of security</label>
        <select id="level" name="level" required defaultValue="" className={`${fieldClass} appearance-none`}>
          <option value="" disabled>Select a level…</option>
          {LEVELS.map((l) => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="budget" className={labelClass}>Budget</label>
          <input id="budget" name="budget" required maxLength={100} className={fieldClass} placeholder="$10,000" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="date" className={labelClass}>Date</label>
          <input id="date" name="date" type="date" required className={fieldClass} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="time" className={labelClass}>Time (EST)</label>
        <input id="time" name="time" type="time" className={`${fieldClass} sm:max-w-[50%]`} />
      </div>

      {state.error && (
        <p className="rounded-md border border-red-900/50 bg-red-950/30 px-4 py-3 text-sm text-red-300">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 h-12 rounded-md bg-[#f59e0b] font-medium text-black transition-colors hover:bg-[#f59e0b]/90 disabled:opacity-60"
      >
        {pending ? 'Submitting…' : 'Submit request'}
      </button>
    </form>
  );
}
