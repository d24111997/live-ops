import { describe, expect, it } from 'vitest';
import { computeSummary } from '@/features/dashboard/types';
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

const RANGE = { dateFrom: '2026-08-23', dateTo: '2026-08-23' };

describe('computeSummary', () => {
  it('chỉ tính revenue/orders của session COMPLETED trong range', () => {
    const sessions = [
      makeSession({ id: 'a', date: '2026-08-23', status: 'completed', revenue: 10000000, orders: 80 }),
      makeSession({ id: 'b', date: '2026-08-23', status: 'completed', revenue: 5000000, orders: 30 }),
      makeSession({ id: 'c', date: '2026-08-23', status: 'live' }),
      makeSession({ id: 'd', date: '2026-08-23', status: 'scheduled' }),
    ];

    const summary = computeSummary(sessions, RANGE);
    expect(summary.completedRevenue).toBe(15000000);
    expect(summary.completedOrders).toBe(110);
    expect(summary.completedCount).toBe(2);
    expect(summary.liveCount).toBe(1);
    expect(summary.scheduledCount).toBe(1);
  });

  it('bỏ qua session ngoài range', () => {
    const sessions = [
      makeSession({ id: 'a', date: '2026-08-22', status: 'completed', revenue: 99999999, orders: 500 }),
      makeSession({ id: 'b', date: '2026-08-24', status: 'completed', revenue: 99999999, orders: 500 }),
    ];
    const summary = computeSummary(sessions, RANGE);
    expect(summary.completedRevenue).toBe(0);
    expect(summary.completedOrders).toBe(0);
    expect(summary.completedCount).toBe(0);
  });

  it('bỏ qua session cancelled trong range', () => {
    const sessions = [
      makeSession({ id: 'a', date: '2026-08-23', status: 'cancelled', revenue: 10000000, orders: 80 }),
    ];
    const summary = computeSummary(sessions, RANGE);
    expect(summary.completedRevenue).toBe(0);
    expect(summary.completedOrders).toBe(0);
  });

  it('tính tổng đúng khi range nhiều ngày (tuần/custom)', () => {
    const sessions = [
      makeSession({ id: 'a', date: '2026-08-20', status: 'completed', revenue: 1000000, orders: 5 }),
      makeSession({ id: 'b', date: '2026-08-21', status: 'completed', revenue: 2000000, orders: 10 }),
      makeSession({ id: 'c', date: '2026-08-22', status: 'completed', revenue: 3000000, orders: 15 }),
      makeSession({ id: 'd', date: '2026-08-24', status: 'completed', revenue: 99999999, orders: 500 }),
    ];
    const summary = computeSummary(sessions, { dateFrom: '2026-08-20', dateTo: '2026-08-22' });
    expect(summary.completedRevenue).toBe(6000000);
    expect(summary.completedOrders).toBe(30);
    expect(summary.completedCount).toBe(3);
  });

  it('trả 0 khi không có session', () => {
    const summary = computeSummary([], RANGE);
    expect(summary).toEqual({ completedRevenue: 0, completedOrders: 0, completedCount: 0, liveCount: 0, scheduledCount: 0 });
  });
});
