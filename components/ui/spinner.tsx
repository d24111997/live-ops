'use client';

import { cn } from '@/lib/utils';

export function Spinner({ label = 'Đang tải...', className }: { label?: string; className?: string }) {
  return (
    <div className={cn('flex items-center gap-2 font-mono text-sm text-grey', className)}>
      <span className="inline-block h-3 w-3 animate-spin border border-ink border-t-transparent" aria-hidden />
      {label}
    </div>
  );
}
