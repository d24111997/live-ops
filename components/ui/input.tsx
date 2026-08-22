'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        'w-full border border-ink bg-paper px-2 py-1.5 font-mono text-sm text-ink',
        'placeholder:text-grey focus:outline-none focus:ring-2 focus:ring-ink',
        className,
      )}
      {...props}
    />
  );
});
