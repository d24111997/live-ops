'use client';

import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Popover({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'absolute z-50 border border-ink bg-paper p-4 font-mono text-sm text-ink shadow-[4px_4px_0_0_#0a0a0a]',
        className,
      )}
      {...props}
    />
  );
}
