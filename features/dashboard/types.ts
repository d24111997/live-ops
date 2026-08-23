import type { Session } from '@/features/sessions/types';

export type DashboardRangeType = 'all' | 'today' | 'week';

export interface DashboardFilters {
  /** Preset khoảng thời gian — nếu thiếu mặc định 'today'. */
  rangeType?: DashboardRangeType;
  roomId?: string;
  staffId?: string;
}

export interface TodaySummary {
  completedRevenue: number;
  completedOrders: number;
  completedCount: number;
  liveCount: number;
  scheduledCount: number;
}

export interface DashboardStaff {
  id: string;
  displayName: string;
}

export interface DashboardData {
  sessions: Session[];
  summary: TodaySummary;
  /** Toàn bộ staff thuộc team manager (cho filter Nhân viên). */
  staffs: DashboardStaff[];
}

/** Tính summary theo khoảng ngày (dateFrom <= date <= dateTo). Chỉ completed đóng góp doanh thu/đơn; live/scheduled đếm trong range. */
export function computeSummary(
  sessions: Session[],
  range: { dateFrom: string; dateTo: string },
): TodaySummary {
  let completedRevenue = 0;
  let completedOrders = 0;
  let completedCount = 0;
  let liveCount = 0;
  let scheduledCount = 0;

  for (const s of sessions) {
    if (s.date < range.dateFrom || s.date > range.dateTo) continue;
    if (s.status === 'completed') {
      completedRevenue += s.revenue;
      completedOrders += s.orders;
      completedCount += 1;
    }
    if (s.status === 'live') liveCount += 1;
    if (s.status === 'scheduled') scheduledCount += 1;
  }

  return { completedRevenue, completedOrders, completedCount, liveCount, scheduledCount };
}
