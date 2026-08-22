import type { SessionStatus } from '@/features/sessions/types';

export interface TimeRange {
  start: string;
  end: string;
}

/** '14:30' | '14:30:00' → số phút tính từ 00:00. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Overlap theo công thức a.start < b.end && b.start < a.end (điểm chạm không tính). */
export function hasOverlap(a: TimeRange, b: TimeRange): boolean {
  return toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end);
}

export interface SessionLike {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  room_id: string;
  staff_id: string;
  status: SessionStatus;
}

export type OverlapTarget = Pick<SessionLike, 'date' | 'start_time' | 'end_time' | 'room_id' | 'staff_id'>;

const ACTIVE_STATUSES: SessionStatus[] = ['scheduled', 'live'];

/**
 * Tìm các session trùng: cùng date + (cùng room HOẶC cùng staff)
 * + status active + overlap giờ. excludeId để loại chính nó khi sửa.
 */
export function findOverlappingSessions(
  target: OverlapTarget,
  existing: SessionLike[],
  options: { excludeId?: string } = {},
): SessionLike[] {
  return existing.filter((s) => {
    if (options.excludeId && s.id === options.excludeId) return false;
    if (s.date !== target.date) return false;
    if (!ACTIVE_STATUSES.includes(s.status)) return false;
    const sameRoom = s.room_id === target.room_id;
    const sameStaff = s.staff_id === target.staff_id;
    if (!sameRoom && !sameStaff) return false;
    return hasOverlap(
      { start: s.start_time, end: s.end_time },
      { start: target.start_time, end: target.end_time },
    );
  });
}
