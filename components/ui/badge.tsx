'use client';

import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-block border border-ink px-1.5 py-0.5 font-mono text-xs font-medium leading-none',
        className,
      )}
      {...props}
    />
  );
}
