'use client';

import React, { useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import { instructorAuthApi, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function InstructorLoginPage() {
  const { loginWithTokens } = useAuth();
  const [username, setUsername] = useState('instructor');
  const [password, setPassword] = useState('instructor123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await instructorAuthApi.login(username.trim(), password);
      const roles = Array.isArray(res.user?.roles)
        ? res.user.roles.map(String)
        : [];
      if (!roles.includes('instructor') && !roles.includes('platform_admin')) {
        setError('This account does not have Instructor access.');
        return;
      }
      loginWithTokens(res.accessToken, res.refreshToken, res.user);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in. Ensure the backend is running.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[var(--bg-canvas)] lg:grid-cols-12">
      <div className="hidden flex-col justify-between bg-[var(--bg-sidebar)] p-10 text-[#EAE5DC] lg:col-span-5 lg:flex">
        <div className="flex items-center gap-3">
          <img
            src="/sadhana-logo.jpg"
            alt="Sadhana Logo"
            className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-white/20 shadow-md"
          />
          <div>
            <p className="text-base font-semibold tracking-tight text-white">
              Sadhana
            </p>
            <p className="text-[11px] uppercase tracking-widest text-[#9AA59E]">
              Instructor Studio
            </p>
          </div>
        </div>

        <div className="max-w-md space-y-4">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Author courses, host live sessions, and guide your learners.
          </h2>
          <p className="text-sm leading-relaxed text-[#B8B1A6]">
            Build structured modules and lessons, schedule Google Meet or YouTube
            Live classes, and track student completion from one calm workspace.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#9AA59E]">
          <BookOpen className="h-4 w-4 text-[var(--accent)]" />
          <span>Sadhana Learning & Live Studio</span>
        </div>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <img
              src="/sadhana-logo.jpg"
              alt="Sadhana Logo"
              className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-black/10 shadow-sm"
            />
            <div>
              <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
                Sadhana Instructor Studio
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Course & Live Session Workspace
              </p>
            </div>
          </div>

          <div className="sadhana-card p-6 sm:p-8">
            <div className="mb-6">
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Instructor Sign In
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Enter your instructor username and password.
              </p>
            </div>

            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-[var(--danger)]/25 bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="inst-username"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="inst-username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="instructor"
                    className="sadhana-input py-2.5 pl-10 pr-3"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="inst-password"
                  className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    id="inst-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="sadhana-input py-2.5 pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="sadhana-btn-primary mt-2 w-full px-4 py-2.5 text-sm"
              >
                {loading ? 'Signing in...' : 'Sign In to Studio'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-5 rounded-lg bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
              Seeded Instructor:{' '}
              <code className="font-mono font-medium text-[var(--text-primary)]">
                instructor
              </code>{' '}
              /{' '}
              <code className="font-mono font-medium text-[var(--text-primary)]">
                instructor123
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
