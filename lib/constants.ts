import type { Role } from '@/features/auth/types';
import type { SessionStatus } from '@/features/sessions/types';

/** Trang đích theo role sau khi đăng nhập / redirect. */
export const ROLE_HOME: Record<Role, string> = {
  admin: '/admin',
  manager: '/dashboard',
  staff: '/sessions',
};

export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Quản trị',
  manager: 'Quản lý',
  staff: 'Nhân viên',
};

export const STATUS_LABEL: Record<SessionStatus, string> = {
  scheduled: 'Đã lên lịch',
  live: 'ĐANG LIVE',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã huỷ',
};

export const ACCOUNT_STATUS_LABEL: Record<'active' | 'disabled', string> = {
  active: 'Hoạt động',
  disabled: 'Đã khoá',
};
