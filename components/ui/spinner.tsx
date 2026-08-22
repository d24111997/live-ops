'use client';

import { cn } from '@/lib/utils';

export function Spinner({ label = 'Đang tải...', className }: { label?: string; className?: string }) {
  return (
    <div className={cn('inline-flex items-center gap-2 border border-ink bg-ink px-3 py-2 font-mono text-sm text-paper', className)}>
      <span className="inline-block h-3 w-3 animate-spin border border-paper border-t-transparent" aria-hidden />
      {label}
    </div>
  );
}
