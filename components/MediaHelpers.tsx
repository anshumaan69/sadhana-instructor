'use client';

import React, { useState } from 'react';
import {
  ExternalLink,
  FileText,
  Film,
  Loader2,
  Music,
  UploadCloud,
  PlayCircle,
} from 'lucide-react';

export function extractYouTubeVideoId(input?: string | null): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const seg = url.pathname.split('/').filter(Boolean)[0];
      return seg && /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : seg || null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      const v = url.searchParams.get('v');
      if (v) return v;

      const parts = url.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(parts[0])) {
        return parts[1];
      }
    }
  } catch {
    const match = trimmed.match(
      /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
    );
    if (match?.[1]) return match[1];
  }

  return null;
}

export function YouTubePlayer({
  urlOrId,
  title = 'YouTube video player',
  className = '',
}: {
  urlOrId: string;
  title?: string;
  className?: string;
}) {
  const videoId = extractYouTubeVideoId(urlOrId);
  if (!videoId) return null;

  return (
    <div
      className={`relative aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black shadow-sm ${className}`}
    >
      <iframe
        src={`https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="absolute inset-0 h-full w-full border-0"
      />
    </div>
  );
}

export function FileDropUpload({
  label,
  accept,
  uploading,
  onFileSelect,
  hint,
}: {
  label: string;
  accept: string;
  uploading: boolean;
  onFileSelect: (file: File) => void;
  hint?: string;
}) {
  const [dragging, setDragging] = useState(false);

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        if (!uploading) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        if (uploading) return;
        const file = e.dataTransfer.files?.[0];
        if (file) onFileSelect(file);
      }}
      className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
        dragging
          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50'
          : 'border-[var(--border-strong)] bg-[var(--bg-subtle)]/35 hover:border-[var(--accent)]/60 hover:bg-[var(--bg-subtle)]/60'
      } ${uploading ? 'pointer-events-none opacity-70' : ''}`}
    >
      {uploading ? (
        <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
      ) : (
        <UploadCloud className="h-6 w-6 text-[var(--accent)]" />
      )}
      <span className="text-xs font-semibold text-[var(--text-primary)]">
        {uploading ? 'Uploading to Cloudinary...' : label}
      </span>
      {hint && <span className="text-[11px] text-[var(--text-muted)]">{hint}</span>}
      <input
        type="file"
        accept={accept}
        disabled={uploading}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFileSelect(file);
          e.target.value = '';
        }}
      />
    </label>
  );
}

export function MediaBlockPreview({
  blockType,
  mediaUrl,
  contentText,
  title,
}: {
  blockType: string;
  mediaUrl?: string | null;
  contentText?: string | null;
  title?: string;
}) {
  const [showPdfInline, setShowPdfInline] = useState(false);
  const ytId = blockType === 'video' ? extractYouTubeVideoId(mediaUrl) : null;

  if (blockType === 'video' && mediaUrl) {
    if (ytId) {
      return (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <PlayCircle className="h-3.5 w-3.5 text-red-600" />
            <span>YouTube Video ({ytId})</span>
          </div>
          <YouTubePlayer urlOrId={ytId} title={title || 'Course video'} />
        </div>
      );
    }
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
          <Film className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Video File</span>
        </div>
        <video
          controls
          preload="metadata"
          src={mediaUrl}
          className="aspect-video w-full rounded-xl border border-[var(--border-subtle)] bg-black"
        />
      </div>
    );
  }

  if (blockType === 'audio' && mediaUrl) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3">
        <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
          <Music className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Audio Track</span>
        </div>
        <audio controls preload="metadata" src={mediaUrl} className="w-full" />
      </div>
    );
  }

  if (blockType === 'pdf' && mediaUrl) {
    return (
      <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
            <FileText className="h-4 w-4 text-[var(--accent)]" />
            <span className="truncate">{title || 'PDF Document'}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPdfInline((v) => !v)}
              className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              {showPdfInline ? 'Hide Preview' : 'Preview PDF'}
            </button>
            <a
              href={mediaUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              Open <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
        {showPdfInline && (
          <iframe
            src={mediaUrl}
            title={title || 'PDF Preview'}
            className="h-80 w-full rounded-lg border border-[var(--border-subtle)] bg-white"
          />
        )}
      </div>
    );
  }

  if (blockType === 'text' && contentText) {
    return (
      <p className="whitespace-pre-wrap rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/35 p-3 text-xs leading-relaxed text-[var(--text-secondary)]">
        {contentText}
      </p>
    );
  }

  if (mediaUrl) {
    return (
      <a
        href={mediaUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
      >
        Open Resource <ExternalLink className="h-3 w-3" />
      </a>
    );
  }

  return null;
}
