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
  CheckCircle2,
  Archive,
  ArrowUp,
  ArrowDown,
  Search,
  Trash2,
  Play,
  PlayCircle,
  Music,
  Film,
  Type,
  Link2,
} from 'lucide-react';
import { InstructorShell } from '@/components/InstructorShell';
import { AlertBanner, StatusBadge } from '@/components/ui';
import {
  FileDropUpload,
  MediaBlockPreview,
  YouTubePlayer,
  extractYouTubeVideoId,
} from '@/components/MediaHelpers';
import { instructorApi, ApiError } from '@/lib/api';

type BuilderTab = 'curriculum' | 'offers_cohorts' | 'rules' | 'quizzes';

export default function InstructorCoursesPage() {
  const [courses, setCourses] = useState<Record<string, unknown>[]>([]);
  const [courseSearch, setCourseSearch] = useState('');
  const [courseStatusFilter, setCourseStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create Course
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [difficulty, setDifficulty] = useState<'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels'>('All Levels');
  const [submitting, setSubmitting] = useState(false);

  // Curriculum Builder for selected course
  const [selectedCourse, setSelectedCourse] = useState<Record<string, unknown> | null>(null);
  const [courseDetail, setCourseDetail] = useState<Record<string, unknown> | null>(null);
  const [activeTab, setActiveTab] = useState<BuilderTab>('curriculum');
  const [savingBuilder, setSavingBuilder] = useState(false);

  // Metadata
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editCoverImageUrl, setEditCoverImageUrl] = useState('');
  const [editDifficulty, setEditDifficulty] = useState('All Levels');

  // Module & Lesson
  const [moduleTitle, setModuleTitle] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonNumber, setLessonNumber] = useState('1');
  const [lessonDayNumber, setLessonDayNumber] = useState('1');
  const [lessonDurationMins, setLessonDurationMins] = useState('15');
  const [lessonAccessTier, setLessonAccessTier] = useState<'public_preview' | 'free_enrolled' | 'paid'>('paid');
  const [lessonModuleId, setLessonModuleId] = useState('');

  // Content Block
  const [blockLessonId, setBlockLessonId] = useState('');
  const [blockType, setBlockType] = useState<
    'video' | 'audio' | 'pdf' | 'text' | 'quiz' | 'resource' | 'session_link'
  >('video');
  const [videoSourceMode, setVideoSourceMode] = useState<'youtube' | 'upload'>('youtube');
  const [blockTitle, setBlockTitle] = useState('');
  const [blockContent, setBlockContent] = useState('');
  const [blockIsPreview, setBlockIsPreview] = useState(false);
  const [uploadingBlockMedia, setUploadingBlockMedia] = useState(false);
  const [expandedBlockIds, setExpandedBlockIds] = useState<Record<string, boolean>>({});

  // Offer & Cohort
  const [offerType, setOfferType] = useState<'free' | 'one_time' | 'subscription'>('one_time');
  const [priceAmount, setPriceAmount] = useState('99900');
  const [currency, setCurrency] = useState('INR');
  const [billingInterval, setBillingInterval] = useState<'one_time' | 'monthly' | 'quarterly' | 'annual'>('one_time');
  const [isLifetime, setIsLifetime] = useState(true);
  const [cohortName, setCohortName] = useState('');
  const [cohortStartAt, setCohortStartAt] = useState('');
  const [cohortTimezone, setCohortTimezone] = useState('Asia/Kolkata');

  // Release Rules
  const [rulesJson, setRulesJson] = useState('[]');

  // Quiz
  const [quizTitle, setQuizTitle] = useState('');
  const [quizLessonId, setQuizLessonId] = useState('');
  const [quizPassPct, setQuizPassPct] = useState('70');
  const [questionPrompt, setQuestionPrompt] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [correctOpt, setCorrectOpt] = useState<'a' | 'b'>('a');

  // Validation, Preview & Archive
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    errors?: Record<string, string[]>;
    warnings?: string[];
  } | null>(null);
  const [previewResult, setPreviewResult] = useState<{
    mode?: string;
    lessons?: Record<string, unknown>[];
  } | null>(null);
  const [archiveTargetId, setArchiveTargetId] = useState<string | null>(null);
  const [archiveReason, setArchiveReason] = useState('');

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
    setEditTitle(String(course.title || ''));
    setEditSummary(String(course.summary || course.description || ''));
    setEditCategory(String(course.category || ''));
    setEditCoverImageUrl(String(course.coverImageUrl || course.cover_image_url || ''));
    setEditDifficulty(String(course.difficulty || 'All Levels'));
    setValidationResult(null);
    setPreviewResult(null);
    setError(null);
    try {
      const detail = await instructorApi.getCourse(id);
      setCourseDetail(detail);
      if (detail.coverImageUrl || detail.cover_image_url) {
        setEditCoverImageUrl(String(detail.coverImageUrl || detail.cover_image_url));
      }
      const mods = Array.isArray(detail.modules) ? detail.modules : [];
      if (mods.length > 0 && !lessonModuleId) {
        setLessonModuleId(String((mods[0] as Record<string, unknown>).id || ''));
      }
      const less = Array.isArray(detail.lessons) ? detail.lessons : [];
      setLessonNumber(String(less.length + 1));
      setLessonDayNumber(String(less.length + 1));
      if (less.length > 0 && !blockLessonId) {
        setBlockLessonId(String((less[0] as Record<string, unknown>).id || ''));
      }
      const existingRules = Array.isArray(detail.releaseRules) ? detail.releaseRules : [];
      setRulesJson(JSON.stringify(existingRules, null, 2));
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
        category: category.trim() || undefined,
        coverImageUrl: coverImageUrl.trim() || undefined,
        difficulty,
      });
      setTitle('');
      setSlug('');
      setDescription('');
      setCategory('');
      setCoverImageUrl('');
      setShowCreate(false);
      setFeedback('Course created. Open Curriculum Builder to add modules and lessons.');
      await loadCourses();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create course');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse) return;
    const courseId = String(selectedCourse.id);
    setSavingBuilder(true);
    setError(null);
    try {
      await instructorApi.updateCourse(courseId, {
        title: editTitle.trim(),
        summary: editSummary.trim() || undefined,
        category: editCategory.trim() || undefined,
        coverImageUrl: editCoverImageUrl.trim() || undefined,
        difficulty: editDifficulty || undefined,
      });
      setFeedback('Course metadata updated.');
      await loadCourses();
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update course');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleAddModule(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !moduleTitle.trim()) return;
    const courseId = String(selectedCourse.id);
    setSavingBuilder(true);
    setError(null);
    try {
      const created = await instructorApi.createModule(courseId, { title: moduleTitle.trim() });
      if (created?.id) setLessonModuleId(String(created.id));
      setModuleTitle('');
      setFeedback('Module added.');
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add module');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !lessonTitle.trim()) return;
    const courseId = String(selectedCourse.id);
    setSavingBuilder(true);
    setError(null);
    try {
      const created = await instructorApi.createLesson(courseId, {
        title: lessonTitle.trim(),
        moduleId: lessonModuleId.trim() || undefined,
        lessonNumber: Number(lessonNumber) || 1,
        dayNumber: Number(lessonDayNumber) || undefined,
        durationMinutes: Number(lessonDurationMins) || undefined,
        accessTier: lessonAccessTier,
      });
      if (created?.id) setBlockLessonId(String(created.id));
      setLessonTitle('');
      setFeedback('Lesson added.');
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add lesson');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleMoveLesson(index: number, direction: -1 | 1) {
    if (!selectedCourse) return;
    const courseId = String(selectedCourse.id);
    const currentLessons = Array.isArray(courseDetail?.lessons)
      ? (courseDetail.lessons as Record<string, unknown>[])
      : [];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= currentLessons.length) return;
    const reordered = [...currentLessons];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    setError(null);
    try {
      await instructorApi.reorderLessons(
        courseId,
        reordered.map((l) => String(l.id))
      );
      setFeedback('Lessons reordered.');
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to reorder lessons');
    }
  }

  async function handleCoverUpload(file: File) {
    setUploadingCover(true);
    setError(null);
    try {
      const uploaded = await instructorApi.uploadMedia(file, 'course_cover');
      setCoverImageUrl(uploaded.url);
      setFeedback('Cover image uploaded to Cloudinary.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to upload cover image');
    } finally {
      setUploadingCover(false);
    }
  }

  async function handleBlockFileUpload(
    file: File,
    purpose: 'lesson_audio' | 'lesson_pdf' | 'lesson_video'
  ) {
    setUploadingBlockMedia(true);
    setError(null);
    try {
      const uploaded = await instructorApi.uploadMedia(file, purpose);
      setBlockContent(uploaded.url);
      if (!blockTitle.trim()) {
        const baseName = file.name.replace(/\.[^/.]+$/, '');
        setBlockTitle(baseName);
      }
      setFeedback('File uploaded to Cloudinary and ready to attach.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to upload file');
    } finally {
      setUploadingBlockMedia(false);
    }
  }

  async function handleDeleteBlock(blockId: string) {
    if (!selectedCourse) return;
    setError(null);
    try {
      await instructorApi.deleteLessonBlock(blockId);
      setFeedback('Content block removed.');
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete block');
    }
  }

  async function handleAddBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !blockLessonId.trim() || !blockTitle.trim()) return;
    setSavingBuilder(true);
    setError(null);
    try {
      let resolvedMediaUrl = blockContent.trim();
      if (blockType === 'video' && videoSourceMode === 'youtube' && resolvedMediaUrl) {
        const ytId = extractYouTubeVideoId(resolvedMediaUrl);
        if (ytId && !resolvedMediaUrl.startsWith('http')) {
          resolvedMediaUrl = `https://www.youtube.com/watch?v=${ytId}`;
        }
      }
      await instructorApi.addLessonBlock(blockLessonId.trim(), {
        blockType,
        title: blockTitle.trim(),
        isPreview: blockIsPreview,
        ...(blockType === 'text'
          ? { contentText: blockContent.trim() }
          : { mediaUrl: resolvedMediaUrl || undefined }),
      });
      setBlockTitle('');
      setBlockContent('');
      setFeedback('Content block added to lesson.');
      await openBuilder(selectedCourse);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to add content block');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleCreateOffer(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse) return;
    setSavingBuilder(true);
    setError(null);
    try {
      await instructorApi.createOffer(String(selectedCourse.id), {
        offerType,
        priceAmount: offerType === 'free' ? 0 : Number(priceAmount) || 0,
        currency: currency.trim() || 'INR',
        billingInterval: offerType === 'subscription' ? billingInterval : 'one_time',
        isLifetime: offerType === 'one_time' ? isLifetime : false,
      });
      setFeedback('Course offer created.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create offer');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleCreateCohort(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !cohortName.trim() || !cohortStartAt) return;
    setSavingBuilder(true);
    setError(null);
    try {
      await instructorApi.createCohort(String(selectedCourse.id), {
        name: cohortName.trim(),
        startAtIso: new Date(cohortStartAt).toISOString(),
        timezone: cohortTimezone.trim() || 'Asia/Kolkata',
      });
      setCohortName('');
      setCohortStartAt('');
      setFeedback('Cohort created.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create cohort');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleSaveRules(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse) return;
    setError(null);
    let parsedRules: unknown[];
    try {
      const parsed = JSON.parse(rulesJson);
      if (!Array.isArray(parsed)) throw new Error('Rules must be a JSON array');
      parsedRules = parsed;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid JSON rules');
      return;
    }
    setSavingBuilder(true);
    try {
      const res = await instructorApi.saveReleaseRules(String(selectedCourse.id), {
        rules: parsedRules,
      });
      setFeedback(`Saved ${String(res.saved ?? parsedRules.length)} release rule(s).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save release rules');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleCreateQuiz(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCourse || !quizTitle.trim() || !questionPrompt.trim()) return;
    setSavingBuilder(true);
    setError(null);
    try {
      await instructorApi.createQuiz({
        courseId: String(selectedCourse.id),
        lessonId: quizLessonId || undefined,
        title: quizTitle.trim(),
        passPercentage: Number(quizPassPct) || 70,
        questions: [
          {
            questionType: 'single_choice',
            prompt: questionPrompt.trim(),
            options: [
              { id: 'a', text: optionA.trim() || 'Option A' },
              { id: 'b', text: optionB.trim() || 'Option B' },
            ],
            correctOptionIds: [correctOpt],
          },
        ],
      });
      setQuizTitle('');
      setQuestionPrompt('');
      setOptionA('');
      setOptionB('');
      setFeedback('Quiz created.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create quiz');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleValidate(courseId: string) {
    setError(null);
    setFeedback(null);
    try {
      const res = (await instructorApi.validateCourse(courseId)) as {
        valid?: boolean;
        errors?: Record<string, string[]>;
        warnings?: string[];
      };
      setValidationResult({
        valid: Boolean(res.valid),
        errors: res.errors,
        warnings: res.warnings,
      });
      if (res.valid) {
        setFeedback('Course passed validation and is ready to publish.');
      } else {
        setError('Course failed validation. See details below.');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Validation failed');
    }
  }

  async function handlePreview(courseId: string) {
    setError(null);
    setFeedback(null);
    try {
      const res = (await instructorApi.previewCourse(courseId)) as {
        mode?: string;
        lessons?: Record<string, unknown>[];
      };
      setPreviewResult(res);
      setFeedback('Course preview generated.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Preview failed');
    }
  }

  async function handlePublish(courseId: string) {
    setError(null);
    setFeedback(null);
    try {
      await instructorApi.publishCourse(courseId);
      setFeedback('Course published.');
      await loadCourses();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to publish course');
    }
  }

  async function handleArchiveSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!archiveTargetId || archiveReason.trim().length < 3) return;
    setError(null);
    setFeedback(null);
    try {
      await instructorApi.archiveCourse(archiveTargetId, archiveReason.trim());
      setFeedback('Course archived.');
      setArchiveTargetId(null);
      setArchiveReason('');
      await loadCourses();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to archive course');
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
      subtitle="Create courses, author modules & lessons, attach media blocks, validate & publish"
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Breathwork"
                className="sadhana-input px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(
                    e.target.value as 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels'
                  )
                }
                className="sadhana-input px-3 py-2"
              >
                <option value="All Levels">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Cover Image URL or Upload
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={coverImageUrl}
                onChange={(e) => setCoverImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/... or upload a file"
                className="sadhana-input flex-1 px-3 py-2"
              />
              <label className="sadhana-btn-secondary cursor-pointer px-3 py-2 text-xs">
                {uploadingCover ? 'Uploading...' : 'Upload Image'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={uploadingCover}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleCoverUpload(file);
                    e.target.value = '';
                  }}
                />
              </label>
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

      {archiveTargetId && (
        <form onSubmit={handleArchiveSubmit} className="sadhana-card mb-6 space-y-3 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Archive Course <span className="font-mono text-xs">{archiveTargetId}</span>
            </h3>
            <button
              type="button"
              onClick={() => setArchiveTargetId(null)}
              className="sadhana-btn-secondary px-2.5 py-1 text-xs"
            >
              Cancel
            </button>
          </div>
          <div className="flex gap-2">
            <input
              required
              minLength={3}
              value={archiveReason}
              onChange={(e) => setArchiveReason(e.target.value)}
              placeholder="Reason for archiving (min 3 chars)"
              className="sadhana-input flex-1 px-3 py-1.5 text-xs"
            />
            <button type="submit" className="sadhana-btn-primary px-3 py-1.5 text-xs">
              Confirm Archive
            </button>
          </div>
        </form>
      )}

      {validationResult && (
        <div
          className={`sadhana-card mb-6 space-y-2 p-4 text-xs ${
            validationResult.valid
              ? 'border-[var(--sage)]/40'
              : 'border-[var(--danger)]/40'
          }`}
        >
          <p className="font-semibold text-[var(--text-primary)]">
            Validation Result: {validationResult.valid ? 'Passed' : 'Failed'}
          </p>
          {validationResult.errors && Object.keys(validationResult.errors).length > 0 && (
            <ul className="list-disc space-y-1 pl-4 text-[var(--danger)]">
              {Object.entries(validationResult.errors).map(([k, msgs]) => (
                <li key={k}>
                  <strong>{k}:</strong> {Array.isArray(msgs) ? msgs.join(', ') : String(msgs)}
                </li>
              ))}
            </ul>
          )}
          {validationResult.warnings && validationResult.warnings.length > 0 && (
            <ul className="list-disc space-y-1 pl-4 text-[var(--warning)]">
              {validationResult.warnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {previewResult && (
        <div className="sadhana-card mb-6 space-y-2 p-4 text-xs">
          <div className="flex items-center justify-between">
            <p className="font-semibold text-[var(--text-primary)]">
              Course Preview ({String(previewResult.mode || 'default')})
            </p>
            <button
              type="button"
              onClick={() => setPreviewResult(null)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Close
            </button>
          </div>
          <div className="space-y-2">
            {(previewResult.lessons || []).map((l, idx) => {
              const matchedLesson = lessons.find(
                (item) => String(item.id) === String(l.lessonId || l.id || '')
              );
              const lessonBlocks = Array.isArray(matchedLesson?.blocks)
                ? (matchedLesson.blocks as Record<string, unknown>[])
                : [];
              return (
                <div
                  key={String(l.lessonId || idx)}
                  className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[var(--text-primary)]">
                      #{String(l.lessonNumber ?? idx + 1)} {String(l.title || '')}
                    </span>
                    <StatusBadge status={String(l.access || 'unlocked')} />
                  </div>
                  {lessonBlocks.length > 0 && (
                    <div className="space-y-2 pt-1">
                      {lessonBlocks.map((b) => (
                        <MediaBlockPreview
                          key={String(b.id)}
                          blockType={String(b.block_type || b.blockType || '')}
                          mediaUrl={b.media_url ? String(b.media_url) : null}
                          contentText={b.content_text ? String(b.content_text) : null}
                          title={String(b.title || '')}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedCourse && (
        <div className="sadhana-card mb-8 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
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
                className="sadhana-btn-secondary px-3 py-1.5 text-xs"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Validate
              </button>
              <button
                onClick={() => handlePublish(String(selectedCourse.id))}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--sage)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Publish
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

          <div className="mb-5 flex flex-wrap gap-2">
            {(
              [
                { key: 'curriculum', label: 'Curriculum & Blocks' },
                { key: 'offers_cohorts', label: 'Pricing & Cohorts' },
                { key: 'rules', label: 'Drip Rules' },
                { key: 'quizzes', label: 'Quizzes' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  activeTab === t.key
                    ? 'bg-[var(--accent)] text-white'
                    : 'border border-[var(--border-strong)] text-[var(--text-secondary)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'curriculum' && (
            <>
              <form onSubmit={handleUpdateCourse} className="mb-6 space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/40 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Course Metadata
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="Course title"
                    className="sadhana-input px-3 py-1.5 text-xs"
                  />
                  <input
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    placeholder="Category"
                    className="sadhana-input px-3 py-1.5 text-xs"
                  />
                  <select
                    value={editDifficulty}
                    onChange={(e) => setEditDifficulty(e.target.value)}
                    className="sadhana-input px-3 py-1.5 text-xs"
                  >
                    <option value="All Levels">All Levels</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={editSummary}
                    onChange={(e) => setEditSummary(e.target.value)}
                    placeholder="Course summary"
                    className="sadhana-input flex-1 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="url"
                    value={editCoverImageUrl}
                    onChange={(e) => setEditCoverImageUrl(e.target.value)}
                    placeholder="Cover Image URL (https://...)"
                    className="sadhana-input flex-1 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={savingBuilder}
                    className="sadhana-btn-primary px-4 py-1.5 text-xs"
                  >
                    Save Metadata
                  </button>
                </div>
              </form>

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
                  <button
                    type="submit"
                    disabled={savingBuilder}
                    className="sadhana-btn-primary w-full py-2 text-xs"
                  >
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
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min={1}
                      required
                      value={lessonNumber}
                      onChange={(e) => setLessonNumber(e.target.value)}
                      placeholder="Lesson #"
                      title="Lesson Number"
                      className="sadhana-input px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={lessonDayNumber}
                      onChange={(e) => setLessonDayNumber(e.target.value)}
                      placeholder="Day #"
                      title="Day Number"
                      className="sadhana-input px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      value={lessonDurationMins}
                      onChange={(e) => setLessonDurationMins(e.target.value)}
                      placeholder="Mins"
                      title="Duration (mins)"
                      className="sadhana-input px-2.5 py-1.5 text-xs"
                    />
                  </div>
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
                      value={lessonAccessTier}
                      onChange={(e) =>
                        setLessonAccessTier(
                          e.target.value as 'public_preview' | 'free_enrolled' | 'paid'
                        )
                      }
                      className="sadhana-input px-2.5 py-2 text-xs"
                    >
                      <option value="paid">Paid</option>
                      <option value="free_enrolled">Free Enrolled</option>
                      <option value="public_preview">Public Preview</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={savingBuilder}
                    className="sadhana-btn-primary w-full py-2 text-xs"
                  >
                    Add Lesson
                  </button>
                </form>

                {/* Add Content Block */}
                <form
                  onSubmit={handleAddBlock}
                  className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4"
                >
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    3. Add Content (Audio, PDF, YouTube Video)
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'video', label: 'YouTube / Video', icon: PlayCircle },
                        { id: 'audio', label: 'Audio', icon: Music },
                        { id: 'pdf', label: 'PDF', icon: FileText },
                        { id: 'text', label: 'Text', icon: Type },
                        { id: 'resource', label: 'Resource', icon: Link2 },
                        { id: 'session_link', label: 'Session Link', icon: Film },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const active = blockType === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setBlockType(item.id);
                            setBlockContent('');
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          <Icon className="h-3 w-3" />
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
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
                        #{String(l.lesson_number ?? '')} {String(l.title || 'Lesson')}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={blockTitle}
                    onChange={(e) => setBlockTitle(e.target.value)}
                    placeholder="Block title"
                    className="sadhana-input px-3 py-2 text-xs"
                  />

                  {blockType === 'video' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVideoSourceMode('youtube')}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                            videoSourceMode === 'youtube'
                              ? 'bg-[var(--accent)] text-white'
                              : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <PlayCircle className="h-3 w-3" />
                          YouTube
                        </button>
                        <button
                          type="button"
                          onClick={() => setVideoSourceMode('upload')}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                            videoSourceMode === 'upload'
                              ? 'bg-[var(--accent)] text-white'
                              : 'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <Film className="h-3 w-3" />
                          Upload File
                        </button>
                      </div>
                      {videoSourceMode === 'youtube' ? (
                        <div className="space-y-2">
                          <input
                            required
                            value={blockContent}
                            onChange={(e) => setBlockContent(e.target.value)}
                            placeholder="Paste YouTube URL or Video ID..."
                            className="sadhana-input px-3 py-2 text-xs"
                          />
                          {extractYouTubeVideoId(blockContent) && (
                            <YouTubePlayer urlOrId={blockContent} title={blockTitle || 'YouTube preview'} />
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <FileDropUpload
                            label="Drop or click to upload Video"
                            accept="video/mp4,video/webm,video/quicktime,video/*"
                            uploading={uploadingBlockMedia}
                            onFileSelect={(f) => handleBlockFileUpload(f, 'lesson_video')}
                            hint="Stored in Cloudinary"
                          />
                          <input
                            required
                            value={blockContent}
                            onChange={(e) => setBlockContent(e.target.value)}
                            placeholder="Uploaded video URL..."
                            className="sadhana-input px-3 py-2 text-xs"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {blockType === 'audio' && (
                    <div className="space-y-2">
                      <FileDropUpload
                        label="Drop or click to upload Audio (MP3, WAV, M4A)"
                        accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac"
                        uploading={uploadingBlockMedia}
                        onFileSelect={(f) => handleBlockFileUpload(f, 'lesson_audio')}
                        hint="Max 100 MB · Cloudinary"
                      />
                      <input
                        required
                        value={blockContent}
                        onChange={(e) => setBlockContent(e.target.value)}
                        placeholder="Uploaded audio URL..."
                        className="sadhana-input px-3 py-2 text-xs"
                      />
                      {blockContent && (
                        <audio controls preload="metadata" src={blockContent} className="w-full" />
                      )}
                    </div>
                  )}

                  {blockType === 'pdf' && (
                    <div className="space-y-2">
                      <FileDropUpload
                        label="Drop or click to upload PDF"
                        accept="application/pdf,.pdf"
                        uploading={uploadingBlockMedia}
                        onFileSelect={(f) => handleBlockFileUpload(f, 'lesson_pdf')}
                        hint="Max 50 MB · Cloudinary"
                      />
                      <input
                        required
                        value={blockContent}
                        onChange={(e) => setBlockContent(e.target.value)}
                        placeholder="Uploaded PDF URL..."
                        className="sadhana-input px-3 py-2 text-xs"
                      />
                    </div>
                  )}

                  {blockType === 'text' && (
                    <textarea
                      required
                      rows={3}
                      value={blockContent}
                      onChange={(e) => setBlockContent(e.target.value)}
                      placeholder="Lesson text..."
                      className="sadhana-input px-3 py-2 text-xs"
                    />
                  )}

                  {(blockType === 'resource' || blockType === 'session_link' || blockType === 'quiz') && (
                    <input
                      required
                      value={blockContent}
                      onChange={(e) => setBlockContent(e.target.value)}
                      placeholder="Media / Resource URL..."
                      className="sadhana-input px-3 py-2 text-xs"
                    />
                  )}

                  <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={blockIsPreview}
                      onChange={(e) => setBlockIsPreview(e.target.checked)}
                    />
                    Public preview block
                  </label>
                  <button
                    type="submit"
                    disabled={savingBuilder || uploadingBlockMedia || lessons.length === 0}
                    className="sadhana-btn-primary w-full py-2 text-xs"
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
                    Lessons ({lessons.length}) — Reorder
                  </p>
                  {lessons.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No lessons added yet.</p>
                  ) : (
                    <ul className="space-y-2 text-xs text-[var(--text-primary)]">
                      {lessons.map((l, idx) => {
                        const lessonBlocks = Array.isArray(l.blocks)
                          ? (l.blocks as Record<string, unknown>[])
                          : [];
                        return (
                          <li
                            key={String(l.id)}
                            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/35 p-2.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-medium">
                                #{String(l.lesson_number ?? idx + 1)} {String(l.title)}
                                <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">
                                  ({lessonBlocks.length} block{lessonBlocks.length === 1 ? '' : 's'})
                                </span>
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveLesson(idx, -1)}
                                  className="rounded p-1 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                                  title="Move up"
                                >
                                  <ArrowUp className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === lessons.length - 1}
                                  onClick={() => handleMoveLesson(idx, 1)}
                                  className="rounded p-1 hover:bg-[var(--bg-surface)] disabled:opacity-30"
                                  title="Move down"
                                >
                                  <ArrowDown className="h-3 w-3" />
                                </button>
                              </div>
                            </div>

                            {lessonBlocks.length > 0 && (
                              <div className="mt-2 space-y-1.5 border-t border-[var(--border-subtle)] pt-2">
                                {lessonBlocks.map((b) => {
                                  const bid = String(b.id || '');
                                  const bType = String(b.block_type || b.blockType || '');
                                  const isExpanded = Boolean(expandedBlockIds[bid]);
                                  return (
                                    <div
                                      key={bid}
                                      className="rounded-lg bg-[var(--bg-surface)] p-2 shadow-2xs"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-1.5">
                                          <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                                            {bType}
                                          </span>
                                          <span className="truncate font-medium">
                                            {String(b.title || 'Untitled')}
                                          </span>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedBlockIds((prev) => ({
                                                ...prev,
                                                [bid]: !prev[bid],
                                              }))
                                            }
                                            className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"
                                          >
                                            <Play className="h-2.5 w-2.5" />
                                            {isExpanded ? 'Hide' : 'Play / View'}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteBlock(bid)}
                                            className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                                            title="Remove block"
                                          >
                                            <Trash2 className="h-3 w-3" />
                                          </button>
                                        </div>
                                      </div>
                                      {isExpanded && (
                                        <div className="mt-2">
                                          <MediaBlockPreview
                                            blockType={bType}
                                            mediaUrl={b.media_url ? String(b.media_url) : null}
                                            contentText={
                                              b.content_text ? String(b.content_text) : null
                                            }
                                            title={String(b.title || '')}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'offers_cohorts' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <form onSubmit={handleCreateOffer} className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Create Pricing Offer
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={offerType}
                    onChange={(e) =>
                      setOfferType(e.target.value as 'free' | 'one_time' | 'subscription')
                    }
                    className="sadhana-input px-3 py-2 text-xs"
                  >
                    <option value="one_time">One-Time</option>
                    <option value="free">Free</option>
                    <option value="subscription">Subscription</option>
                  </select>
                  <input
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    placeholder="INR"
                    className="sadhana-input px-3 py-2 text-xs"
                  />
                </div>
                {offerType !== 'free' && (
                  <input
                    type="number"
                    min={0}
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                    placeholder="Price in minor units (e.g. 99900 = ₹999)"
                    className="sadhana-input px-3 py-2 text-xs"
                  />
                )}
                {offerType === 'subscription' && (
                  <select
                    value={billingInterval}
                    onChange={(e) =>
                      setBillingInterval(
                        e.target.value as 'one_time' | 'monthly' | 'quarterly' | 'annual'
                      )
                    }
                    className="sadhana-input px-3 py-2 text-xs"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="annual">Annual</option>
                  </select>
                )}
                {offerType === 'one_time' && (
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={isLifetime}
                      onChange={(e) => setIsLifetime(e.target.checked)}
                    />
                    Lifetime access
                  </label>
                )}
                <div>
                  <button
                    type="submit"
                    disabled={savingBuilder}
                    className="sadhana-btn-primary px-3 py-1.5 text-xs"
                  >
                    Save Offer
                  </button>
                </div>
              </form>

              <form onSubmit={handleCreateCohort} className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Create Cohort
                </h3>
                <input
                  required
                  value={cohortName}
                  onChange={(e) => setCohortName(e.target.value)}
                  placeholder="January 2026 Cohort"
                  className="sadhana-input px-3 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    type="datetime-local"
                    value={cohortStartAt}
                    onChange={(e) => setCohortStartAt(e.target.value)}
                    className="sadhana-input px-3 py-2 text-xs"
                  />
                  <input
                    required
                    value={cohortTimezone}
                    onChange={(e) => setCohortTimezone(e.target.value)}
                    placeholder="Asia/Kolkata"
                    className="sadhana-input px-3 py-2 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingBuilder}
                  className="sadhana-btn-primary px-3 py-1.5 text-xs"
                >
                  Create Cohort
                </button>
              </form>
            </div>
          )}

          {activeTab === 'rules' && (
            <form onSubmit={handleSaveRules} className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Release / Drip Rules (JSON Array)
              </h3>
              <textarea
                rows={5}
                value={rulesJson}
                onChange={(e) => setRulesJson(e.target.value)}
                className="sadhana-input font-mono px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={savingBuilder}
                className="sadhana-btn-primary px-3 py-1.5 text-xs"
              >
                Save Release Rules
              </button>
            </form>
          )}

          {activeTab === 'quizzes' && (
            <form onSubmit={handleCreateQuiz} className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Create Quiz
              </h3>
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  required
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder="Quiz title"
                  className="sadhana-input px-3 py-2 text-xs"
                />
                <select
                  value={quizLessonId}
                  onChange={(e) => setQuizLessonId(e.target.value)}
                  className="sadhana-input px-3 py-2 text-xs"
                >
                  <option value="">Course-level (or pick lesson)</option>
                  {lessons.map((l) => (
                    <option key={String(l.id)} value={String(l.id)}>
                      {String(l.title || '')}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={quizPassPct}
                  onChange={(e) => setQuizPassPct(e.target.value)}
                  placeholder="Pass %"
                  className="sadhana-input px-3 py-2 text-xs"
                />
              </div>
              <input
                required
                value={questionPrompt}
                onChange={(e) => setQuestionPrompt(e.target.value)}
                placeholder="Question prompt"
                className="sadhana-input px-3 py-2 text-xs"
              />
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  required
                  value={optionA}
                  onChange={(e) => setOptionA(e.target.value)}
                  placeholder="Option A"
                  className="sadhana-input px-3 py-2 text-xs"
                />
                <input
                  required
                  value={optionB}
                  onChange={(e) => setOptionB(e.target.value)}
                  placeholder="Option B"
                  className="sadhana-input px-3 py-2 text-xs"
                />
                <select
                  value={correctOpt}
                  onChange={(e) => setCorrectOpt(e.target.value as 'a' | 'b')}
                  className="sadhana-input px-3 py-2 text-xs"
                >
                  <option value="a">Correct: Option A</option>
                  <option value="b">Correct: Option B</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={savingBuilder}
                className="sadhana-btn-primary px-3 py-1.5 text-xs"
              >
                Create Quiz
              </button>
            </form>
          )}
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={courseSearch}
            onChange={(e) => setCourseSearch(e.target.value)}
            placeholder="Search courses by title, slug, or category..."
            className="sadhana-input py-2 pl-9 pr-3"
          />
        </div>
        <select
          value={courseStatusFilter}
          onChange={(e) => setCourseStatusFilter(e.target.value)}
          className="sadhana-input w-40 px-3 py-2 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Courses List */}
      <div className="sadhana-card overflow-hidden">
        <div className="sadhana-table-wrap">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {(() => {
                const q = courseSearch.trim().toLowerCase();
                const filteredCourses = courses.filter((c) => {
                  const statusMatch =
                    courseStatusFilter === 'all' ||
                    String(c.status || 'draft').toLowerCase() === courseStatusFilter;
                  if (!statusMatch) return false;
                  if (!q) return true;
                  return (
                    String(c.title || '').toLowerCase().includes(q) ||
                    String(c.slug || '').toLowerCase().includes(q) ||
                    String(c.category || '').toLowerCase().includes(q)
                  );
                });
                if (filteredCourses.length === 0) {
                  return (
                    <tr>
                      <td
                        colSpan={3}
                        className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]"
                      >
                        {loading
                          ? 'Loading courses...'
                          : 'No matching courses found. Click "New Course" to start authoring.'}
                      </td>
                    </tr>
                  );
                }
                return filteredCourses.map((c) => {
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
                            Curriculum Builder
                          </button>
                          <button
                            onClick={() => handleValidate(id)}
                            className="sadhana-btn-secondary px-2.5 py-1 text-xs"
                          >
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Validate
                          </button>
                          <button
                            onClick={() => handlePublish(id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--sage)] px-2.5 py-1 text-xs font-medium text-white hover:opacity-90"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Publish
                          </button>
                          <button
                            onClick={() => {
                              setArchiveTargetId(id);
                              setArchiveReason('');
                            }}
                            className="sadhana-btn-secondary px-2.5 py-1 text-xs text-[var(--text-secondary)]"
                          >
                            <Archive className="h-3.5 w-3.5" />
                            Archive
                          </button>
                        </div>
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
