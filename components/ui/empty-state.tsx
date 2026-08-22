'use client';

import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function EmptyState({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('border border-dashed border-grey px-4 py-8 text-center font-mono text-sm text-grey', className)} {...props} />
  );
}
