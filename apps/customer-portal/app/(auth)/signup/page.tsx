'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useRegister } from '@hireos/utils';

/**
 * Signup page.
 * Calls POST /api/v1/auth/register on Python backend.
 * Supports both CANDIDATE and EMPLOYER registration.
 */
export default function SignupPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const register     = useRegister();

  const defaultRole = (searchParams.get('role') ?? 'CANDIDATE') as 'CANDIDATE' | 'EMPLOYER';
  const [role,     setRole]     = useState<'CANDIDATE' | 'EMPLOYER'>(defaultRole);
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [company,  setCompany]  = useState('');
  const [error,    setError]    = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await register.mutateAsync({
        email, password, name, role,
        ...(role === 'EMPLOYER' ? { company_name: company } : {}),
      });
      router.push(role === 'EMPLOYER' ? '/dashboard' : '/dashboard');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">

        {/* Logo */}
        <div className="flex items-center gap-3 justify-center mb-10">
          <div className="w-8 h-8 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center">
            <span className="material-symbols-outlined text-on-primary text-lg">architecture</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-on-surface">HireOS</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-primary font-mono">Intelligence Platform</p>
          </div>
        </div>

        <div className="bg-surface-container rounded-xl p-8">
          <h2 className="text-xl font-bold text-on-surface mb-1">Create account</h2>
          <p className="text-sm text-outline mb-5">
            Already have one?{' '}
            <Link href="/login" className="text-primary hover:underline">Sign in</Link>
          </p>

          {/* Role selector */}
          <div className="flex gap-2 bg-surface-container-low p-1 rounded-lg mb-5">
            {([
              { value: 'CANDIDATE', label: '🎯 Job Seeker'  },
              { value: 'EMPLOYER',  label: '🏢 Employer'    },
            ] as const).map(r => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`flex-1 py-2 text-xs font-semibold rounded transition-all ${
                  role === r.value
                    ? 'bg-surface-container text-on-surface shadow-sm'
                    : 'text-outline hover:text-on-surface-variant'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 bg-error-container/20 border border-error/20 rounded text-sm text-error">
                {error}
              </div>
            )}

            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-outline block mb-1.5">
                Full Name
              </label>
              <input
                required
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface
                  placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                placeholder="Your full name"
              />
            </div>

            {role === 'EMPLOYER' && (
              <div>
                <label className="text-xs font-mono uppercase tracking-widest text-outline block mb-1.5">
                  Company Name
                </label>
                <input
                  required
                  value={company}
                  onChange={e => setCompany(e.target.value)}
                  className="w-full bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface
                    placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                  placeholder="Your company"
                />
              </div>
            )}

            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-outline block mb-1.5">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface
                  placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                placeholder="you@company.com"
              />
            </div>

            <div>
              <label className="text-xs font-mono uppercase tracking-widest text-outline block mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-surface-container-lowest rounded px-3 py-2.5 text-sm text-on-surface
                  placeholder:text-outline outline-none focus:ring-1 focus:ring-primary/50 transition-all"
                placeholder="Min 8 characters"
              />
            </div>

            <button
              type="submit"
              disabled={register.isPending}
              className="w-full py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary
                text-sm font-semibold rounded hover:brightness-110 transition-all
                disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {register.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Creating account...
                </span>
              ) : 'Create Account'}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-outline mt-5">
          By creating an account you agree to our{' '}
          <Link href="/terms" className="text-primary hover:underline">Terms</Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
        </p>
      </div>
    </div>
  );
}
