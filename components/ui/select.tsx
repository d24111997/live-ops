'use client';

import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, children, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      className={cn(
        'w-full border border-ink bg-paper px-2 py-1.5 font-mono text-sm text-ink',
        'focus:outline-none focus:ring-2 focus:ring-ink',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
});
