'use client';

import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

export function AlertBanner({
  type,
  message,
}: {
  type: 'error' | 'success';
  message: string;
}) {
  const isError = type === 'error';
  return (
    <div
      className={`mb-5 flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
        isError
          ? 'border-[var(--danger)]/25 bg-[var(--danger-soft)] text-[var(--danger)]'
          : 'border-[var(--sage)]/25 bg-[var(--sage-soft)] text-[var(--sage)]'
      }`}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span>{message}</span>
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
