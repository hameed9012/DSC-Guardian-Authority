import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/portal/session';
import { LoginForm } from './login-form';

export const metadata = { title: 'Personnel Portal — Trident Security' };

export default async function LoginPage() {
  if (await getSession()) redirect('/portal');

  return (
    <main className="relative flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-foreground"
        >
          ← Trident Security
        </Link>

        <div className="mb-2 font-mono text-xs uppercase tracking-[0.3em] text-[#f59e0b]">
          Authorized access only
        </div>
        <h1 className="mb-8 font-display text-4xl tracking-tight">Personnel Portal</h1>

        <LoginForm />

        <p className="mt-10 border-t border-foreground/10 pt-6 text-xs leading-relaxed text-muted-foreground">
          Access is logged. Credentials are personal to your callsign and must not be shared.
          Lost your code? Ask High Command to run <code className="text-foreground">/portal reset</code>.
        </p>
      </div>
    </main>
  );
}
