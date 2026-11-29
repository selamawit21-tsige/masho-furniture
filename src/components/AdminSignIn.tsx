import React, { useState } from 'react';

interface AdminSignInProps {
  configured: boolean;
  submitting: boolean;
  error: string | null;
  onSignIn: (email: string, password: string) => Promise<void>;
  onBackToCatalog: () => void;
}

export const AdminSignIn: React.FC<AdminSignInProps> = ({
  configured,
  submitting,
  error,
  onSignIn,
  onBackToCatalog,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await onSignIn(email.trim(), password);
  };

  return (
    <section className="min-h-[70vh] bg-[#F7F5F0] dark:bg-[#1B1410] px-6 py-16">
      <div className="mx-auto max-w-md border border-[#E2DDD5] dark:border-[#3E3026] bg-[#EFECE6]/70 dark:bg-[#241C16] p-8">
        <button
          type="button"
          onClick={onBackToCatalog}
          className="mb-6 text-xs uppercase tracking-wider text-[#66625C] dark:text-[#C5B6A2] hover:text-[#181818] dark:hover:text-[#F4EDE2]"
        >
          Back to website
        </button>
        <h1 className="font-serif text-3xl text-[#181818] dark:text-[#F4EDE2]">
          Admin sign in
        </h1>
        <p className="mt-2 text-sm text-[#66625C] dark:text-[#C5B6A2]">
          Sign in with an authorized MASHO staff account.
        </p>

        {!configured ? (
          <div className="mt-6 border border-amber-600/50 bg-amber-50 p-4 text-sm text-amber-900">
            Supabase is not configured. Add `VITE_SUPABASE_URL` and
            `VITE_SUPABASE_PUBLISHABLE_KEY` to `.env.local`, then restart the
            development server.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <label className="block text-sm text-[#181818] dark:text-[#F4EDE2]">
              Email
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2"
              />
            </label>
            <label className="block text-sm text-[#181818] dark:text-[#F4EDE2]">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1 w-full border border-[#E2DDD5] dark:border-[#3E3026] bg-[#F7F5F0] dark:bg-[#1B1410] px-3 py-2"
              />
            </label>
            {error && (
              <p role="alert" className="text-sm text-red-700 dark:text-red-300">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#181818] px-4 py-3 text-sm font-medium text-[#F7F5F0] disabled:opacity-60"
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
};
