'use client';

import type { RawSessionLike } from '@/features/sessions/types';
import { formatDate, formatTimeRange } from '@/lib/formatters';

/**
 * Cảnh báo nhẹ khi trùng giờ — không chặn, chỉ thông báo.
 */
export function OverlapWarning({ overlaps }: { overlaps: RawSessionLike[] }) {
  if (overlaps.length === 0) return null;

  return (
    <div className="border border-ink bg-ash px-3 py-2 font-mono text-xs text-ink">
      ⚠ Cảnh báo: trùng lịch với {overlaps.length} phiên:
      <ul className="mt-1 list-inside list-disc space-y-0.5">
        {overlaps.map((s) => (
          <li key={s.id}>
            {formatDate(s.date)} {formatTimeRange(s.start_time, s.end_time)}
          </li>
        ))}
      </ul>
      <span className="text-grey">Bạn vẫn có thể lưu phiên này.</span>
    </div>
  );
}
