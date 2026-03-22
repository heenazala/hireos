'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { authService } from '../../services/auth';

const loginSchema = z.object({
  email:    z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const registerSchema = loginSchema.extend({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['CANDIDATE', 'EMPLOYER']),
});

type LoginForm    = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export default function AuthPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const {
    register, handleSubmit, formState: { errors }, reset,
  } = useForm<RegisterForm>({
    resolver: zodResolver(mode === 'login' ? loginSchema : registerSchema),
    defaultValues: { role: 'CANDIDATE' },
  });

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    try {
      if (mode === 'login') {
        await authService.login({ email: data.email, password: data.password });
        router.push('/dashboard');
        toast.success('Welcome back!');
      } else {
        await authService.register(data);
        router.push('/dashboard');
        toast.success('Account created! Welcome to HireOS.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left — Auth form */}
      <div className="flex-1 flex flex-col items-center justify-center px-8 max-w-md mx-auto">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-3 mb-10">
          <div className="w-9 h-9 bg-gradient-to-br from-primary to-primary-container rounded flex items-center justify-center shadow-glow">
            <span className="material-symbols-outlined text-on-primary text-lg">architecture</span>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-on-surface">HireOS</h1>
            <p className="text-[10px] uppercase tracking-[0.25em] text-primary font-mono">Intelligence Platform</p>
          </div>
        </Link>

        {/* Mode tabs */}
        <div className="w-full flex mb-8 bg-surface-container rounded-lg p-1">
          {(['login', 'register'] as const).map(m => (
            <button
              key={m}
              onClick={() => { setMode(m); reset(); }}
              className={`flex-1 py-2 text-sm font-medium rounded transition-all ${
                mode === m
                  ? 'bg-surface-container-highest text-on-surface'
                  : 'text-outline hover:text-on-surface-variant'
              }`}
            >
              {m === 'login' ? 'Sign in' : 'Create account'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-4">
          {mode === 'register' && (
            <Field label="Full name" error={errors.name?.message}>
              <input
                {...register('name')}
                type="text"
                placeholder="Jordan Chen"
                className="auth-input"
              />
            </Field>
          )}

          <Field label="Email address" error={errors.email?.message}>
            <input
              {...register('email')}
              type="email"
              placeholder="you@company.com"
              className="auth-input"
            />
          </Field>

          <Field label="Password" error={errors.password?.message}>
            <input
              {...register('password')}
              type="password"
              placeholder="••••••••"
              className="auth-input"
            />
          </Field>

          {mode === 'register' && (
            <Field label="I am joining as" error={errors.role?.message}>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'CANDIDATE', label: 'Job Seeker', icon: 'person_search' },
                  { value: 'EMPLOYER',  label: 'Employer',   icon: 'business_center' },
                ].map(opt => (
                  <label
                    key={opt.value}
                    className="flex flex-col items-center gap-2 p-4 rounded-lg bg-surface-container border border-outline-variant/15 cursor-pointer hover:border-primary/40 transition-colors has-[:checked]:border-primary has-[:checked]:bg-primary/10"
                  >
                    <input {...register('role')} type="radio" value={opt.value} className="sr-only" />
                    <span className="material-symbols-outlined text-2xl text-outline">{opt.icon}</span>
                    <span className="text-sm font-medium text-on-surface">{opt.label}</span>
                  </label>
                ))}
              </div>
            </Field>
          )}

          {mode === 'login' && (
            <div className="flex justify-end">
              <Link href="/forgot-password" className="text-xs text-primary hover:underline">
                Forgot password?
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-gradient-to-br from-primary to-primary-container text-on-primary text-sm font-semibold rounded transition-all hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 border-2 border-on-primary/30 border-t-on-primary rounded-full animate-spin" />
                {mode === 'login' ? 'Signing in...' : 'Creating account...'}
              </>
            ) : (
              mode === 'login' ? 'Sign in' : 'Create account'
            )}
          </button>
        </form>

        <p className="mt-6 text-xs text-outline text-center">
          By continuing, you agree to HireOS{' '}
          <Link href="/terms" className="text-primary hover:underline">Terms</Link>
          {' '}and{' '}
          <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
        </p>
      </div>

      {/* Right — Visual */}
      <div className="hidden lg:flex flex-1 bg-surface-container-low items-center justify-center p-12 relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="grid grid-cols-8 gap-8 h-full w-full">
            {Array.from({ length: 64 }).map((_, i) => (
              <div key={i} className="border border-outline-variant rounded-lg" />
            ))}
          </div>
        </div>

        <div className="relative z-10 max-w-sm text-center">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-tertiary bg-tertiary-container/20 border border-tertiary-container/30 px-3 py-1.5 rounded mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse" />
            AI-Powered Recruitment
          </div>
          <h2 className="text-2xl font-bold text-on-surface tracking-tight mb-4">
            The Cognitive Architect for Modern Hiring
          </h2>
          <p className="text-sm text-outline leading-relaxed">
            Match your skills with precision. Our AI analyses thousands of data points to surface roles where you'll genuinely thrive.
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-8">
            {[
              { value: '12M+', label: 'Candidates' },
              { value: '94%',  label: 'Match Rate' },
              { value: '2.3x', label: 'Faster Hiring' },
            ].map(stat => (
              <div key={stat.label} className="bg-surface-container rounded-lg p-4">
                <div className="text-xl font-mono font-bold text-primary">{stat.value}</div>
                <div className="text-[10px] text-outline mt-1">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style jsx>{`
        .auth-input {
          width: 100%;
          background: #1f2021;
          border: 1px solid rgba(67,70,84,0.2);
          border-radius: 0.25rem;
          padding: 0.625rem 0.75rem;
          color: #e3e2e3;
          font-size: 13px;
          outline: none;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .auth-input:focus {
          border-color: rgba(180,197,255,0.4);
          box-shadow: 0 0 0 2px rgba(180,197,255,0.08);
        }
        .auth-input::placeholder { color: #8d90a0; }
      `}</style>
    </div>
  );
}

function Field({
  label, error, children,
}: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] font-mono uppercase tracking-widest text-outline mb-1.5">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-error mt-1">{error}</p>}
    </div>
  );
}
