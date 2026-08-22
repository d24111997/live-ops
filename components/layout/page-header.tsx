import type { ReactNode } from 'react';

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-ink pb-3">
      <div>
        <h1 className="font-mono text-lg font-bold text-ink">{title}</h1>
        {description ? <p className="mt-0.5 font-mono text-xs text-grey">{description}</p> : null}
      </div>
      {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
    </div>
  );
}
