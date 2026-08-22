import { describe, expect, it } from 'vitest';
import { computeTodaySummary } from '@/features/dashboard/types';
import type { Session } from '@/features/sessions/types';

function makeSession(overrides: Partial<Session>): Session {
  return {
    id: 's1',
    roomId: 'r1',
    staffId: 'u1',
    date: '2026-08-23',
    startTime: '09:00',
    endTime: '10:00',
    status: 'scheduled',
    revenue: 0,
    orders: 0,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

describe('computeTodaySummary', () => {
  it('chỉ tính revenue/orders của session COMPLETED hôm nay', () => {
    const sessions = [
      makeSession({ id: 'a', date: '2026-08-23', status: 'completed', revenue: 10000000, orders: 80 }),
      makeSession({ id: 'b', date: '2026-08-23', status: 'completed', revenue: 5000000, orders: 30 }),
      makeSession({ id: 'c', date: '2026-08-23', status: 'live' }),
      makeSession({ id: 'd', date: '2026-08-23', status: 'scheduled' }),
    ];

    const summary = computeTodaySummary(sessions, '2026-08-23');
    expect(summary.completedRevenue).toBe(15000000);
    expect(summary.completedOrders).toBe(110);
    expect(summary.completedCount).toBe(2);
    expect(summary.liveCount).toBe(1);
    expect(summary.scheduledCount).toBe(1);
  });

  it('bỏ qua session ngày khác', () => {
    const sessions = [
      makeSession({ id: 'a', date: '2026-08-22', status: 'completed', revenue: 99999999, orders: 500 }),
    ];
    const summary = computeTodaySummary(sessions, '2026-08-23');
    expect(summary.completedRevenue).toBe(0);
    expect(summary.completedOrders).toBe(0);
    expect(summary.completedCount).toBe(0);
  });

  it('bỏ qua session cancelled hôm nay', () => {
    const sessions = [
      makeSession({ id: 'a', date: '2026-08-23', status: 'cancelled', revenue: 10000000, orders: 80 }),
    ];
    const summary = computeTodaySummary(sessions, '2026-08-23');
    expect(summary.completedRevenue).toBe(0);
    expect(summary.completedOrders).toBe(0);
  });

  it('trả 0 khi không có session', () => {
    const summary = computeTodaySummary([], '2026-08-23');
    expect(summary).toEqual({ completedRevenue: 0, completedOrders: 0, completedCount: 0, liveCount: 0, scheduledCount: 0 });
  });
});
