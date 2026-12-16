'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function AlertBanner({
  type,
  message,
  onDismiss,
}: {
  type: 'error' | 'success';
  message: string;
  onDismiss?: () => void;
}) {
  const isError = type === 'error';
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
      onDismiss?.();
    }, isError ? 7500 : 4500);
    return () => window.clearTimeout(timer);
  }, [message, type, isError, onDismiss]);

  if (!visible || !message) return null;

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      className={`fixed right-5 z-50 flex w-[min(26rem,calc(100vw-2.5rem))] items-start gap-3 rounded-xl border p-3.5 text-sm shadow-xl backdrop-blur-md transition-all ${
        isError
          ? 'bottom-20 border-[var(--danger)]/35 bg-[var(--bg-surface)]/95 text-[var(--danger)] ring-1 ring-[var(--danger)]/15'
          : 'bottom-5 border-[var(--sage)]/35 bg-[var(--bg-surface)]/95 text-[var(--sage)] ring-1 ring-[var(--sage)]/15'
      }`}
    >
      <div
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
          isError ? 'bg-[var(--danger-soft)]' : 'bg-[var(--sage-soft)]'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4" />
        ) : (
          <CheckCircle2 className="h-4 w-4" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider opacity-80">
          {isError ? 'Error' : 'Updated'}
        </p>
        <p className="mt-0.5 text-sm font-medium text-[var(--text-primary)] break-words">
          {message}
        </p>
      </div>
      <button
        type="button"
        onClick={() => {
          setVisible(false);
          onDismiss?.();
        }}
        className="rounded-md p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        aria-label="Dismiss notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  let cls = 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]';
  if (
    normalized === 'published' ||
    normalized === 'active' ||
    normalized === 'connected' ||
    normalized === 'completed'
  ) {
    cls = 'bg-[var(--sage-soft)] text-[var(--sage)]';
  } else if (
    normalized === 'failed' ||
    normalized === 'cancelled' ||
    normalized === 'archived'
  ) {
    cls = 'bg-[var(--danger-soft)] text-[var(--danger)]';
  } else if (
    normalized === 'draft' ||
    normalized === 'scheduled' ||
    normalized === 'pending'
  ) {
    cls = 'bg-[var(--warning-soft)] text-[var(--warning)]';
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${cls}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}
