import Link from 'next/link';
import { RequestForm } from './request-form';

export const metadata = {
  title: 'Request Protection — Trident Security',
  description: 'Tell us what you need protected. Confidential intake, no obligation.',
};

export default function RequestPage() {
  return (
    <main className="relative min-h-screen px-6 py-16">
      <div className="mx-auto w-full max-w-xl">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Trident Security
        </Link>

        <div className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">
          Confidential intake · No obligation
        </div>
        <h1 className="mb-4 font-display text-5xl tracking-tight">Request protection.</h1>
        <p className="mb-10 leading-relaxed text-muted-foreground">
          Tell us who, what, and when. Our HeadBoss reviews every request personally and prices the contract
          before anyone moves. What you share here stays off the record.
        </p>

        <RequestForm />

        <p className="mt-10 border-t border-foreground/10 pt-6 text-xs leading-relaxed text-muted-foreground">
          Prefer to talk first? Reach us through our channels and ask for the front desk.
        </p>
      </div>
    </main>
  );
}
