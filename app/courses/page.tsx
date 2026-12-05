'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Plus,
  RefreshCw,
  ShieldCheck,
  Eye,
  Layers,
  FileText,
  X,
} from 'lucide-react';
import { InstructorShell } from '@/components/InstructorShell';
import { AlertBanner, StatusBadge } from '@/components/ui';
import { instructorApi, ApiError } from '@/lib/api';

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create Course
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Curriculum Builder for selected course
  const [selectedCourse, setSelectedCourse] = useState<Record<string, unknown> | null>(
    null
  );
  const [courseDetail, setCourseDetail] = useState<Record<string, unknown> | null>(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonModuleId, setLessonModuleId] = useState('');
  const [lessonType, setLessonType] = useState('video');
  const [blockLessonId, setBlockLessonId] = useState('');
  const [blockType, setBlockType] = useState('video');
  const [blockTitle, setBlockTitle] = useState('');
  const [blockContent, setBlockContent] = useState('');

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instructorApi.listCourses();
      const list = Array.isArray(res) ? res : res.items || res.courses || [];
      setCourses(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  async function openBuilder(course: Record<string, unknown>) {
    const id = String(course.id || '');
    setSelectedCourse(course);
    setError(null);
    try {
      const detail = await instructorApi.getCourse(id);
      setCourseDetail(detail);
    } catch {
      setCourseDetail(course);
    }
  }

  async function handleCreateCourse(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFeedback(null);
    try {
      await instructorApi.createCourse({
        title: title.trim(),
        slug: slug.trim() || undefined,
        description: description.trim() || undefined,
      });
      setTitle('');
      setSlug('');
      setDescription('');
      setShowCreate(false);
      setFeedback('Course created. Open Curriculum Builder to add modules and lessons.');
      await loadCourses();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create course');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddModule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !moduleTitle.trim()) return;
    const courseId = String(selectedCourse.id);
    setError(null);
    try {
      const created = await instructorApi.createModule(courseId, { title: moduleTitle.trim() });
      if (created?.id) setLessonModuleId(String(created.id));
      setModuleTitle('');
      setFeedback('Module added.');
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add module');
    }
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !lessonTitle.trim()) return;
    const courseId = String(selectedCourse.id);
    setError(null);
    try {
      const created = await instructorApi.createLesson(courseId, {
        title: lessonTitle.trim(),
        moduleId: lessonModuleId.trim() || undefined,
        lessonType,
      });
      if (created?.id) setBlockLessonId(String(created.id));
      setLessonTitle('');
      setFeedback('Lesson added.');
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add lesson');
    }
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!blockLessonId.trim() || !blockTitle.trim()) return;
    setError(null);
    try {
      await instructorApi.addLessonBlock(blockLessonId.trim(), {
        blockType,
        title: blockTitle.trim(),
        ...(blockType === 'text'
          ? { textContent: blockContent.trim() }
          : { mediaUrl: blockContent.trim() }),
      });
      setBlockTitle('');
      setBlockContent('');
      setFeedback('Content block added to lesson.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add content block');
    }
  }

  async function handleValidate(courseId: string) {
    setError(null);
    setFeedback(null);
    try {
      await instructorApi.validateCourse(courseId);
      setFeedback('Course passed validation and is ready for Admin publishing.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Validation failed');
    }
  }

  async function handlePreview(courseId: string) {
    setError(null);
    setFeedback(null);
    try {
      await instructorApi.previewCourse(courseId);
      setFeedback('Course preview generated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Preview failed');
    }
  }

  const modules = Array.isArray(courseDetail?.modules)
    ? (courseDetail.modules as Record<string, unknown>[])
    : [];
  const lessons = Array.isArray(courseDetail?.lessons)
    ? (courseDetail.lessons as Record<string, unknown>[])
    : [];

  return (
    <InstructorShell
      title="Course Builder"
      subtitle="Create courses, author modules & lessons, attach media blocks, and validate"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadCourses}
            className="sadhana-btn-secondary px-3 py-1.5 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="sadhana-btn-primary px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            New Course
          </button>
        </div>
      }
    >
      {error && <AlertBanner type="error" message={error} />}
      {feedback && <AlertBanner type="success" message={feedback} />}

      {showCreate && (
        <form onSubmit={handleCreateCourse} className="sadhana-card mb-6 space-y-4 p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Create New Course
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Course Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Pranayama Foundations"
                className="sadhana-input px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Slug (optional)
              </label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="pranayama-foundations"
                className="sadhana-input px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="sadhana-input px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="sadhana-btn-secondary px-3 py-1.5 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="sadhana-btn-primary px-4 py-1.5 text-xs"
            >
              {submitting ? 'Creating...' : 'Create Course'}
            </button>
          </div>
        </form>
      )}

      {/* Curriculum Builder Drawer/Panel */}
      {selectedCourse && (
        <div className="sadhana-card mb-8 p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Curriculum Builder
              </p>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {String(selectedCourse.title || 'Course')}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handlePreview(String(selectedCourse.id))}
                className="sadhana-btn-secondary px-3 py-1.5 text-xs"
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </button>
              <button
                onClick={() => handleValidate(String(selectedCourse.id))}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--sage)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Validate Course
              </button>
              <button
                onClick={() => setSelectedCourse(null)}
                className="sadhana-btn-secondary px-2.5 py-1.5 text-xs"
              >
                <X className="h-3.5 w-3.5" />
                Close
              </button>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Add Module */}
            <form
              onSubmit={handleAddModule}
              className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4"
            >
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <Layers className="h-3.5 w-3.5 text-[var(--accent)]" />
                1. Add Module
              </h3>
              <input
                required
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
                placeholder="Week 1: Breath Awareness"
                className="sadhana-input px-3 py-2"
              />
              <button type="submit" className="sadhana-btn-primary w-full py-2 text-xs">
                Add Module
              </button>
            </form>

            {/* Add Lesson */}
            <form
              onSubmit={handleAddLesson}
              className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4"
            >
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                2. Add Lesson
              </h3>
              <input
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="Day 1: Nadi Shodhana"
                className="sadhana-input px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={lessonModuleId}
                  onChange={(e) => setLessonModuleId(e.target.value)}
                  className="sadhana-input px-2.5 py-2 text-xs"
                >
                  <option value="">Module (optional)</option>
                  {modules.map((m) => (
                    <option key={String(m.id)} value={String(m.id)}>
                      {String(m.title || m.id)}
                    </option>
                  ))}
                </select>
                <select
                  value={lessonType}
                  onChange={(e) => setLessonType(e.target.value)}
                  className="sadhana-input px-2.5 py-2 text-xs"
                >
                  <option value="video">Video</option>
                  <option value="audio">Audio</option>
                  <option value="article">Article</option>
                  <option value="quiz">Quiz</option>
                </select>
              </div>
              <button type="submit" className="sadhana-btn-primary w-full py-2 text-xs">
                Add Lesson
              </button>
            </form>

            {/* Add Content Block */}
            <form
              onSubmit={handleAddBlock}
              className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                3. Add Lesson Content Block
              </h3>
              <select
                required
                value={blockLessonId}
                onChange={(e) => setBlockLessonId(e.target.value)}
                className="sadhana-input px-2.5 py-2 text-xs"
              >
                <option value="">
                  {lessons.length === 0 ? 'Add a lesson first...' : 'Select Lesson *'}
                </option>
                {lessons.map((l) => (
                  <option key={String(l.id)} value={String(l.id)}>
                    {String(l.title || 'Lesson')} ({String(l.lesson_type || l.lessonType || 'video')})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={blockType}
                  onChange={(e) => setBlockType(e.target.value)}
                  className="sadhana-input px-2 py-2 text-xs"
                >
                  <option value="video">Video</option>
                  <option value="audio">Audio</option>
                  <option value="text">Text</option>
                  <option value="pdf">PDF</option>
                </select>
                <input
                  required
                  value={blockTitle}
                  onChange={(e) => setBlockTitle(e.target.value)}
                  placeholder="Block title"
                  className="sadhana-input col-span-2 px-3 py-2"
                />
              </div>
              <input
                required
                value={blockContent}
                onChange={(e) => setBlockContent(e.target.value)}
                placeholder={blockType === 'text' ? 'Lesson text...' : 'Media URL...'}
                className="sadhana-input px-3 py-2"
              />
              <button
                type="submit"
                disabled={lessons.length === 0}
                className="sadhana-btn-secondary w-full py-2 text-xs"
              >
                Attach Block
              </button>
            </form>
          </div>

          {/* Current Curriculum Summary */}
          <div className="mt-5 grid gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Modules ({modules.length})
              </p>
              {modules.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No modules added yet.</p>
              ) : (
                <ul className="space-y-1 text-xs text-[var(--text-primary)]">
                  {modules.map((m, idx) => (
                    <li
                      key={String(m.id)}
                      className="rounded-md bg-[var(--bg-subtle)]/60 px-2.5 py-1.5"
                    >
                      {idx + 1}. {String(m.title)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Lessons ({lessons.length})
              </p>
              {lessons.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No lessons added yet.</p>
              ) : (
                <ul className="space-y-1 text-xs text-[var(--text-primary)]">
                  {lessons.map((l, idx) => (
                    <li
                      key={String(l.id)}
                      className="flex items-center justify-between rounded-md bg-[var(--bg-subtle)]/60 px-2.5 py-1.5"
                    >
                      <span>
                        {idx + 1}. {String(l.title)}
                      </span>
                      <span className="text-[11px] uppercase text-[var(--text-muted)]">
                        {String(l.lesson_type || l.lessonType || 'video')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Courses List */}
      <div className="sadhana-card overflow-hidden">
        <div className="sadhana-table-wrap">
          <table className="w-full min-w-[540px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Studio Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {courses.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]"
                  >
                    {loading ? 'Loading courses...' : 'No courses found.'}
                  </td>
                </tr>
              ) : (
                courses.map((c) => {
                  const id = String(c.id || '');
                  return (
                    <tr key={id} className="hover:bg-[var(--bg-canvas)]/50">
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {String(c.title || 'Untitled')}
                        </p>
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          {String(c.slug || id)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={String(c.status || 'draft')} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            onClick={() => openBuilder(c)}
                            className="sadhana-btn-primary px-2.5 py-1 text-xs"
                          >
                            <Layers className="h-3.5 w-3.5" />
                            Curriculum Builder
                          </button>
                          <button
                            onClick={() => handleValidate(id)}
                            className="sadhana-btn-secondary px-2.5 py-1 text-xs"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Validate
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </InstructorShell>
  );
}
