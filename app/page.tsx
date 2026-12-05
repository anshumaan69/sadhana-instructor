'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  RefreshCw,
  BookOpen,
  Video,
  GraduationCap,
  ArrowUpRight,
} from 'lucide-react';
import { InstructorShell } from '@/components/InstructorShell';
import { AlertBanner, StatusBadge } from '@/components/ui';
import { instructorApi, ApiError } from '@/lib/api';

export default function StudioOverviewPage() {
  const [courses, setCourses] = useState<Record<string, unknown>[]>([]);
  const [sessions, setSessions] = useState<Record<string, unknown>[]>([]);
  const [learners, setLearners] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cRes, sRes, lRes] = await Promise.all([
        instructorApi.listCourses(),
        instructorApi.listSessions(),
        instructorApi.listLearnerProgress().catch(() => ({ items: [] })),
      ]);
      setCourses(Array.isArray(cRes) ? cRes : cRes.items || cRes.courses || []);
      setSessions(Array.isArray(sRes) ? sRes : sRes.items || sRes.sessions || []);
      setLearners(lRes.items || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load studio data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const scheduledSessions = sessions.filter(
    (s) => String(s.status || '').toLowerCase() === 'scheduled'
  );

  return (
    <InstructorShell
      title="Studio Overview"
      subtitle="Your courses, upcoming live sessions, and learner progress"
      actions={
        <button
          onClick={loadData}
          disabled={loading}
          className="sadhana-btn-secondary px-3 py-1.5 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      }
    >
      {error && <AlertBanner type="error" message={error} />}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="sadhana-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Catalog Courses
          </p>
          <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {courses.length}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Available in studio
          </p>
        </div>

        <div className="sadhana-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Scheduled Live Sessions
          </p>
          <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {scheduledSessions.length}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {sessions.length} total sessions
          </p>
        </div>

        <div className="sadhana-card p-5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Active Enrollments
          </p>
          <p className="mt-2 text-2xl font-semibold text-[var(--text-primary)]">
            {learners.length}
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Tracked learner journeys
          </p>
        </div>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            href: '/courses',
            title: 'Course Builder',
            desc: 'Create courses, structure modules & lessons, add content blocks, and validate.',
            icon: BookOpen,
          },
          {
            href: '/sessions',
            title: 'Live Sessions Studio',
            desc: 'Schedule new sessions, reschedule timings, or cancel with automatic rules.',
            icon: Video,
          },
          {
            href: '/learners',
            title: 'Learner Progress',
            desc: 'Monitor enrollment status and lesson completion across courses.',
            icon: GraduationCap,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="sadhana-card group p-5 transition-all hover:border-[var(--accent)]/60 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
              </div>
              <h2 className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
                {card.title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {card.desc}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Upcoming Sessions Preview */}
      <div className="sadhana-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Recent & Upcoming Sessions
          </h2>
          <Link
            href="/sessions"
            className="text-xs font-medium text-[var(--accent)] hover:underline"
          >
            Manage all
          </Link>
        </div>
        <div className="divide-y divide-[var(--border-subtle)]">
          {sessions.slice(0, 5).map((s) => (
            <div
              key={String(s.id)}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
            >
              <div>
                <p className="font-medium text-[var(--text-primary)]">
                  {String(s.title || 'Untitled')}
                </p>
                <p className="font-mono text-xs text-[var(--text-muted)]">
                  {String(s.startAt || s.start_at || '-')}
                </p>
              </div>
              <StatusBadge status={String(s.status || 'scheduled')} />
            </div>
          ))}
          {sessions.length === 0 && (
            <p className="p-6 text-center text-xs text-[var(--text-secondary)]">
              {loading ? 'Loading...' : 'No sessions found.'}
            </p>
          )}
        </div>
      </div>
    </InstructorShell>
  );
}
