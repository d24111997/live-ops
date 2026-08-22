'use client';

import { STATUS_LABEL } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type { SessionStatus } from '@/features/sessions/types';

export function StatusBadge({ status }: { status: SessionStatus }) {
  if (status === 'live') {
    return (
      <span className="animate-live-blink inline-block border border-ink bg-ink px-1.5 py-0.5 font-mono text-xs font-bold text-paper">
        {STATUS_LABEL.live}
      </span>
    );
  }
  if (status === 'cancelled') {
    return (
      <span className="inline-block px-1.5 py-0.5 font-mono text-xs text-grey line-through">
        {STATUS_LABEL.cancelled}
      </span>
    );
  }
  return (
    <span
      className={cn(
        'inline-block border border-ink px-1.5 py-0.5 font-mono text-xs',
        status === 'completed' ? 'text-ink' : 'text-ink',
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
