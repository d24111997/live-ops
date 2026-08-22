import type { Session } from '@/features/sessions/types';

export interface DashboardFilters {
  date?: string;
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

export interface DashboardData {
  sessions: Session[];
  today: TodaySummary;
}

/** Tính summary hôm nay (chỉ các session COMPLETED + đếm live/scheduled). */
export function computeTodaySummary(
  sessions: Session[],
  today: string,
): TodaySummary {
  let completedRevenue = 0;
  let completedOrders = 0;
  let completedCount = 0;
  let liveCount = 0;
  let scheduledCount = 0;

  for (const s of sessions) {
    if (s.status === 'completed' && s.date === today) {
      completedRevenue += s.revenue;
      completedOrders += s.orders;
      completedCount += 1;
    }
    if (s.date === today) {
      if (s.status === 'live') liveCount += 1;
      if (s.status === 'scheduled') scheduledCount += 1;
    }
  }

  return { completedRevenue, completedOrders, completedCount, liveCount, scheduledCount };
}
