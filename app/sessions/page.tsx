'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Video, RefreshCw, Plus, XCircle, Clock, CalendarClock, Link2, Search, Play } from 'lucide-react';
import { InstructorShell } from '@/components/InstructorShell';
import { AlertBanner, StatusBadge } from '@/components/ui';
import { SearchableSelect } from '@/components/SearchableSelect';
import { YouTubePlayer, extractYouTubeVideoId } from '@/components/MediaHelpers';
import { instructorApi, ApiError } from '@/lib/api';

function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function InstructorSessionsPage() {
  const [sessions, setSessions] = useState<Record<string, unknown>[]>([]);
  const [courses, setCourses] = useState<Record<string, unknown>[]>([]);
  const [sessionSearch, setSessionSearch] = useState('');
  const [sessionStatusFilter, setSessionStatusFilter] = useState('all');
  const [playingSessionId, setPlayingSessionId] = useState<string | null>(null);
  const [googleStatus, setGoogleStatus] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [sessionMode, setSessionMode] = useState<
    'youtube_live' | 'google_meet' | 'zoom_meeting' | 'youtube_sync' | 'native_stream'
  >('youtube_live');
  const [syncingZoomId, setSyncingZoomId] = useState<string | null>(null);
  const [sessionType, setSessionType] = useState<'practice' | 'workshop' | 'live_stream'>('practice');
  const [youtubeVideoId, setYoutubeVideoId] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [audienceType, setAudienceType] = useState<'public' | 'enrolled' | 'membership' | 'registered'>('public');
  const [audienceCourseId, setAudienceCourseId] = useState('');
  const [replayPolicy, setReplayPolicy] = useState<'none' | 'entitled' | 'public'>('entitled');
  const [joinWindowMinutesBefore, setJoinWindowMinutesBefore] = useState('15');
  const [startsAt, setStartsAt] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [submitting, setSubmitting] = useState(false);

  // Google Meet Host connect
  const [showGoogleConnect, setShowGoogleConnect] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('');
  const [connectingGoogle, setConnectingGoogle] = useState(false);

  // Reschedule state
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleAt, setRescheduleAt] = useState('');

  const minDateTimeLocal = useMemo(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1);
    return toDateTimeLocalValue(now);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sessRes, gRes, coursesRes] = await Promise.all([
        instructorApi.listSessions(),
        instructorApi.getGoogleStatus().catch(() => null),
        instructorApi.listCourses().catch(() => null),
      ]);
      const list = Array.isArray(sessRes)
        ? sessRes
        : sessRes.items || sessRes.sessions || [];
      setSessions(list);
      setGoogleStatus(gRes);
      const courseList = !coursesRes
        ? []
        : Array.isArray(coursesRes)
        ? coursesRes
        : coursesRes.items || coursesRes.courses || [];
      setCourses(courseList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    const startDate = new Date(startsAt);
    if (Number.isNaN(startDate.getTime()) || startDate.getTime() <= Date.now()) {
      setError('Start time must be a valid future date & time.');
      return;
    }
    const mins = Number(durationMinutes) || 60;
    if (mins < 15 || mins > 480) {
      setError('Duration must be between 15 and 480 minutes.');
      return;
    }

    const endDate = new Date(startDate.getTime() + mins * 60_000);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';

    const extractedYtId = extractYouTubeVideoId(youtubeVideoId);

    setSubmitting(true);
    try {
      await instructorApi.createSession({
        title: title.trim(),
        ...(subtitle.trim() ? { subtitle: subtitle.trim() } : {}),
        sessionMode,
        sessionType,
        ...(extractedYtId
          ? { youtubeVideoId: extractedYtId }
          : youtubeVideoId.trim()
          ? { youtubeVideoId: youtubeVideoId.trim() }
          : {}),
        ...(streamUrl.trim() ? { streamUrl: streamUrl.trim() } : {}),
        audienceType,
        ...(audienceCourseId.trim() ? { audienceCourseId: audienceCourseId.trim() } : {}),
        replayPolicy,
        joinWindowMinutesBefore: Number(joinWindowMinutesBefore) || 15,
        startAtIso: startDate.toISOString(),
        endAtIso: endDate.toISOString(),
        durationSeconds: mins * 60,
        timezone,
      });
      setTitle('');
      setSubtitle('');
      setYoutubeVideoId('');
      setStreamUrl('');
      setAudienceCourseId('');
      setStartsAt('');
      setShowCreate(false);
      setFeedback('Live session scheduled.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to schedule session');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReschedule(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleId || !rescheduleAt) return;
    const startDate = new Date(rescheduleAt);
    if (Number.isNaN(startDate.getTime()) || startDate.getTime() <= Date.now()) {
      setError('New start time must be in the future.');
      return;
    }
    const endDate = new Date(startDate.getTime() + 60 * 60_000);
    setError(null);
    try {
      await instructorApi.rescheduleSession(rescheduleId, {
        startAtIso: startDate.toISOString(),
        endAtIso: endDate.toISOString(),
        reason: 'Rescheduled by instructor',
      });
      setRescheduleId(null);
      setRescheduleAt('');
      setFeedback('Session rescheduled.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to reschedule session');
    }
  }

  async function handleConnectGoogle(e: React.FormEvent) {
    e.preventDefault();
    if (!googleEmail.trim()) return;
    setError(null);
    setFeedback(null);
    setConnectingGoogle(true);
    try {
      await instructorApi.connectGoogleHost({
        googleEmail: googleEmail.trim(),
      });
      setGoogleEmail('');
      setShowGoogleConnect(false);
      setFeedback('Google Meet host connected.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to connect Google Meet host');
    } finally {
      setConnectingGoogle(false);
    }
  }

  async function handleSyncZoomRecordings(sessionId: string) {
    setSyncingZoomId(sessionId);
    setError(null);
    setFeedback(null);
    try {
      const res = await instructorApi.syncZoomRecordings(sessionId);
      const count = Array.isArray(res.files) ? res.files.length : 0;
      setFeedback(`Zoom recordings synced (${count} file${count === 1 ? '' : 's'}).`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to sync Zoom recordings');
    } finally {
      setSyncingZoomId(null);
    }
  }

  async function handleCancel(sessionId: string) {
    setError(null);
    try {
      await instructorApi.cancelSession(sessionId, {
        reason: 'Cancelled by instructor',
      });
      setFeedback('Session cancelled.');
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to cancel session');
    }
  }

  return (
    <InstructorShell
      title="Live Sessions Studio"
      subtitle="Schedule, reschedule, or cancel your live meditation classes"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={loadData}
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
            Schedule Session
          </button>
        </div>
      }
    >
      {error && <AlertBanner type="error" message={error} />}
      {feedback && <AlertBanner type="success" message={feedback} />}

      {googleStatus && (
        <div className="sadhana-card mb-6 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <Video className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Google Meet Host Status
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Required only when using Google Meet mode
                  {googleStatus.googleEmail ? ` · ${String(googleStatus.googleEmail)}` : ''}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={googleStatus.connected ? 'connected' : 'not_connected'} />
              <button
                type="button"
                onClick={() => setShowGoogleConnect((v) => !v)}
                className="sadhana-btn-secondary px-2.5 py-1 text-xs"
              >
                <Link2 className="h-3.5 w-3.5" />
                {googleStatus.connected ? 'Update Host' : 'Connect Host'}
              </button>
            </div>
          </div>
          {showGoogleConnect && (
            <form
              onSubmit={handleConnectGoogle}
              className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
            >
              <input
                type="email"
                required
                value={googleEmail}
                onChange={(e) => setGoogleEmail(e.target.value)}
                placeholder="instructor@sadhana.org"
                className="sadhana-input flex-1 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={connectingGoogle}
                className="sadhana-btn-primary px-3 py-1.5 text-xs"
              >
                {connectingGoogle ? 'Connecting...' : 'Save Host'}
              </button>
            </form>
          )}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="sadhana-card mb-6 space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Session Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Evening Yoga Nidra"
                className="sadhana-input px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Mode
              </label>
              <select
                value={sessionMode}
                onChange={(e) =>
                  setSessionMode(
                    e.target.value as
                      | 'youtube_live'
                      | 'google_meet'
                      | 'zoom_meeting'
                      | 'youtube_sync'
                      | 'native_stream'
                  )
                }
                className="sadhana-input px-3 py-2"
              >
                <option value="youtube_live">YouTube Live</option>
                <option value="google_meet">Google Meet</option>
                <option value="zoom_meeting">Zoom Meeting</option>
                <option value="youtube_sync">YouTube Sync</option>
                <option value="native_stream">Native Stream</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Start Date & Time *
              </label>
              <input
                required
                type="datetime-local"
                min={minDateTimeLocal}
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="sadhana-input px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Duration (mins)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={15}
                  max={480}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="sadhana-input w-24 px-3 py-2"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="sadhana-btn-primary flex-1 px-3 py-2 text-xs"
                >
                  {submitting ? 'Saving...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Subtitle (optional)
              </label>
              <input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Evening guided breathwork"
                className="sadhana-input px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Session Type
              </label>
              <select
                value={sessionType}
                onChange={(e) =>
                  setSessionType(e.target.value as 'practice' | 'workshop' | 'live_stream')
                }
                className="sadhana-input px-3 py-2"
              >
                <option value="practice">Practice</option>
                <option value="workshop">Workshop</option>
                <option value="live_stream">Live Stream</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Audience Type
              </label>
              <select
                value={audienceType}
                onChange={(e) =>
                  setAudienceType(
                    e.target.value as 'public' | 'enrolled' | 'membership' | 'registered'
                  )
                }
                className="sadhana-input px-3 py-2"
              >
                <option value="public">Public</option>
                <option value="enrolled">Enrolled</option>
                <option value="membership">Membership</option>
                <option value="registered">Registered</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Replay Policy
              </label>
              <select
                value={replayPolicy}
                onChange={(e) =>
                  setReplayPolicy(e.target.value as 'none' | 'entitled' | 'public')
                }
                className="sadhana-input px-3 py-2"
              >
                <option value="entitled">Entitled</option>
                <option value="public">Public</option>
                <option value="none">None</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                YouTube URL or Video ID
              </label>
              <input
                value={youtubeVideoId}
                onChange={(e) => setYoutubeVideoId(e.target.value)}
                placeholder="https://youtu.be/... or dQw4w9WgXcQ"
                className="sadhana-input px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Stream URL
              </label>
              <input
                type="url"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://..."
                className="sadhana-input px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Audience Course (optional)
              </label>
              <SearchableSelect
                options={courses.map((c) => ({
                  value: String(c.id || ''),
                  label: String(c.title || 'Untitled Course'),
                  sublabel: String(c.slug || c.id || ''),
                  badge: String(c.status || 'draft'),
                }))}
                value={audienceCourseId}
                onChange={setAudienceCourseId}
                placeholder="Select course (optional)..."
                searchPlaceholder="Search courses..."
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Join Window (mins before)
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={joinWindowMinutesBefore}
                onChange={(e) => setJoinWindowMinutesBefore(e.target.value)}
                className="sadhana-input px-3 py-2"
              />
            </div>
          </div>
          {extractYouTubeVideoId(youtubeVideoId) && (
            <div className="max-w-md space-y-1.5">
              <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                YouTube Video Preview ({extractYouTubeVideoId(youtubeVideoId)})
              </p>
              <YouTubePlayer urlOrId={youtubeVideoId} title={title || 'Session YouTube Preview'} />
            </div>
          )}
          <div className="flex items-start gap-2 rounded-lg bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
            <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span>
              <strong>Time rules:</strong> Start time must be in the future (after{' '}
              <code className="font-mono text-[var(--text-primary)]">
                {minDateTimeLocal.replace('T', ' ')}
              </code>
              ) with a duration between <strong>15 and 480 minutes</strong>.
            </span>
          </div>
        </form>
      )}

      {rescheduleId && (
        <form
          onSubmit={handleReschedule}
          className="sadhana-card mb-6 flex flex-wrap items-end gap-3 p-4"
        >
          <div className="flex-1 min-w-[220px]">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              New Start Date & Time (Session {rescheduleId.slice(0, 8)}…)
            </label>
            <input
              required
              type="datetime-local"
              min={minDateTimeLocal}
              value={rescheduleAt}
              onChange={(e) => setRescheduleAt(e.target.value)}
              className="sadhana-input px-3 py-2"
            />
          </div>
          <button type="submit" className="sadhana-btn-primary px-4 py-2 text-xs">
            Confirm Reschedule
          </button>
          <button
            type="button"
            onClick={() => setRescheduleId(null)}
            className="sadhana-btn-secondary px-3 py-2 text-xs"
          >
            Cancel
          </button>
        </form>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={sessionSearch}
            onChange={(e) => setSessionSearch(e.target.value)}
            placeholder="Search sessions by title or mode..."
            className="sadhana-input py-2 pl-9 pr-3"
          />
        </div>
        <select
          value={sessionStatusFilter}
          onChange={(e) => setSessionStatusFilter(e.target.value)}
          className="sadhana-input w-40 px-3 py-2 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="scheduled">Scheduled</option>
          <option value="live">Live</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {playingSessionId && (
        <div className="sadhana-card mb-5 space-y-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              Session Video Player
            </p>
            <button
              type="button"
              onClick={() => setPlayingSessionId(null)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Close Player
            </button>
          </div>
          <div className="max-w-2xl">
            <YouTubePlayer urlOrId={playingSessionId} title="Live Session Video" />
          </div>
        </div>
      )}

      <div className="sadhana-card overflow-hidden">
        <div className="sadhana-table-wrap">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <tr>
                <th className="px-4 py-3">Session</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {(() => {
                const q = sessionSearch.trim().toLowerCase();
                const filteredSessions = sessions.filter((s) => {
                  const statusOk =
                    sessionStatusFilter === 'all' ||
                    String(s.status || 'scheduled').toLowerCase() === sessionStatusFilter;
                  if (!statusOk) return false;
                  if (!q) return true;
                  return (
                    String(s.title || '').toLowerCase().includes(q) ||
                    String(s.modeLabel || s.sessionMode || s.session_mode || '').toLowerCase().includes(q)
                  );
                });
                if (filteredSessions.length === 0) {
                  return (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-10 text-center text-sm text-[var(--text-secondary)]"
                      >
                        {loading ? 'Loading sessions...' : 'No matching sessions found.'}
                      </td>
                    </tr>
                  );
                }
                return filteredSessions.map((s) => {
                  const id = String(s.id || '');
                  const ytId = extractYouTubeVideoId(
                    String(s.youtubeVideoId || s.youtube_video_id || s.streamUrl || s.stream_url || '')
                  );
                  const mode = String(s.sessionMode || s.session_mode || '');
                  const zoomUrl = String(s.zoomJoinUrl || s.zoom_join_url || '');
                  const recUrl = String(s.recordingUrl || s.recording_url || '');
                  return (
                    <tr key={id} className="hover:bg-[var(--bg-canvas)]/50">
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {String(s.title || 'Untitled')}
                        </p>
                        <p className="font-mono text-xs text-[var(--text-muted)]">
                          {String(s.startAt || s.start_at || id)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--text-secondary)]">
                        {String(s.modeLabel || s.sessionMode || '-')}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={String(s.status || 'scheduled')} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {ytId && (
                            <button
                              type="button"
                              onClick={() => setPlayingSessionId(ytId)}
                              className="sadhana-btn-primary px-2.5 py-1 text-xs"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Play Video
                            </button>
                          )}
                          {zoomUrl && (
                            <a
                              href={zoomUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="sadhana-btn-primary px-2.5 py-1 text-xs"
                            >
                              <Video className="h-3.5 w-3.5" />
                              Join Zoom
                            </a>
                          )}
                          {mode === 'zoom_meeting' && (
                            <button
                              type="button"
                              disabled={syncingZoomId === id}
                              onClick={() => handleSyncZoomRecordings(id)}
                              className="sadhana-btn-secondary px-2.5 py-1 text-xs"
                            >
                              <RefreshCw className={`h-3.5 w-3.5 ${syncingZoomId === id ? 'animate-spin' : ''}`} />
                              Sync Recordings
                            </button>
                          )}
                          {recUrl && (
                            <a
                              href={recUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="sadhana-btn-secondary px-2.5 py-1 text-xs"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Watch Recording
                            </a>
                          )}
                          <button
                            onClick={() => {
                              setRescheduleId(id);
                              setRescheduleAt('');
                            }}
                            className="sadhana-btn-secondary px-2.5 py-1 text-xs"
                          >
                            <CalendarClock className="h-3.5 w-3.5" />
                            Reschedule
                          </button>
                          <button
                            onClick={() => handleCancel(id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--danger)]/30 px-2.5 py-1 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Cancel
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
