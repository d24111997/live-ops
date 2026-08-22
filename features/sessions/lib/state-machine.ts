import type { SessionStatus } from '@/features/sessions/types';

export const ALLOWED_TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
  scheduled: ['live', 'cancelled'],
  live: ['completed'],
  completed: [],
  cancelled: [],
};

export function canTransition(from: SessionStatus, to: SessionStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function canStart(s: SessionStatus): boolean {
  return canTransition(s, 'live');
}

export function canComplete(s: SessionStatus): boolean {
  return canTransition(s, 'completed');
}

export function canCancel(s: SessionStatus): boolean {
  return canTransition(s, 'cancelled');
}

/** Chỉ session SCHEDULED sửa được thông tin (room/ngày/giờ). */
export function canEditInfo(s: SessionStatus): boolean {
  return s === 'scheduled';
}

/** Chỉ session COMPLETED sửa được kết quả (revenue/orders). */
export function canEditResult(s: SessionStatus): boolean {
  return s === 'completed';
}

export function assertTransition(from: SessionStatus, to: SessionStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Chuyển trạng thái không hợp lệ: ${from} → ${to}`);
  }
}
