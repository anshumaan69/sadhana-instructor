'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { InstructorShell } from '@/components/InstructorShell';
import { AlertBanner, StatusBadge } from '@/components/ui';
import { SearchableSelect } from '@/components/SearchableSelect';
import { instructorApi, ApiError } from '@/lib/api';

export default function LearnersPage() {
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [courses, setCourses] = useState<Record<string, unknown>[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [learnerSearch, setLearnerSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (courseId?: string) => {
    setLoading(true);
    setError(null);
    try {
      const [pRes, cRes] = await Promise.all([
        instructorApi.listLearnerProgress(courseId || undefined),
        instructorApi.listCourses(),
      ]);
      setItems(pRes.items || []);
      setCourses(Array.isArray(cRes) ? cRes : cRes.items || cRes.courses || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load learner progress');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(selectedCourseId);
  }, [loadData, selectedCourseId]);

  return (
    <InstructorShell
      title="Learner Progress"
      subtitle="Track course enrollments and lesson completion rates"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-56">
            <SearchableSelect
              options={courses.map((c) => ({
                value: String(c.id || ''),
                label: String(c.title || c.id || ''),
                badge: String(c.status || ''),
              }))}
              value={selectedCourseId}
              onChange={setSelectedCourseId}
              placeholder="All Courses"
              searchPlaceholder="Filter by course..."
            />
          </div>
          <button
            onClick={() => loadData(selectedCourseId)}
            className="sadhana-btn-secondary px-3 py-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      }
    >
      {error && <AlertBanner type="error" message={error} />}

      <div className="mb-4 relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          value={learnerSearch}
          onChange={(e) => setLearnerSearch(e.target.value)}
          placeholder="Search learners by name, email, or course..."
          className="sadhana-input py-2 pl-9 pr-3"
        />
      </div>

      <div className="sadhana-card overflow-hidden">
        <div className="sadhana-table-wrap">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Learner</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {(() => {
                const q = learnerSearch.trim().toLowerCase();
                const filteredItems = items.filter((row) => {
                  if (!q) return true;
                  return (
                    String(row.display_name || row.learner_name || '').toLowerCase().includes(q) ||
                    String(row.email || row.phone || '').toLowerCase().includes(q) ||
                    String(row.course_title || '').toLowerCase().includes(q)
                  );
                });
                if (filteredItems.length === 0) {
                  return (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]"
                      >
                        {loading ? 'Loading learner progress...' : 'No matching enrollments found.'}
                      </td>
                    </tr>
                  );
                }
                return filteredItems.map((row) => {
                  const completed = Number(row.completed_lessons) || 0;
                  const total = Number(row.total_lessons) || 0;
                  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                  return (
                    <tr
                      key={String(row.enrollment_id)}
                      className="hover:bg-[var(--bg-canvas)]/50"
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {String(row.learner_name || 'Learner')}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">
                          {String(row.learner_phone || row.learner_email || '-')}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[var(--text-primary)]">
                        {String(row.course_title || row.course_id)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-2 w-28 overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                            <div
                              className="h-full rounded-full bg-[var(--sage)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono text-xs text-[var(--text-secondary)]">
                            {completed}/{total} ({pct}%)
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={String(row.enrollment_status || 'active')} />
                      </td>
                    </tr>
                  );
                });
              })()}
            </tbody>
          </table>
        </div>
      </div>
    </InstructorShell>
  );
}
