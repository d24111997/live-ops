import { describe, expect, it } from 'vitest';
import { findOverlappingSessions, hasOverlap, toMinutes } from '@/features/sessions/lib/overlap';
import type { SessionLike } from '@/features/sessions/lib/overlap';

function makeSession(overrides: Partial<SessionLike>): SessionLike {
  return {
    id: 's1',
    date: '2026-08-23',
    start_time: '14:00:00',
    end_time: '15:00:00',
    room_id: 'r1',
    staff_id: 'u1',
    status: 'scheduled',
    ...overrides,
  };
}

describe('toMinutes', () => {
  it('chuyển HH:mm sang số phút', () => {
    expect(toMinutes('14:30')).toBe(870);
    expect(toMinutes('00:00')).toBe(0);
    expect(toMinutes('23:59')).toBe(1439);
  });
});

describe('hasOverlap', () => {
  it('trả true khi khung giờ giao nhau', () => {
    expect(hasOverlap({ start: '14:00', end: '15:00' }, { start: '14:30', end: '16:00' })).toBe(true);
  });

  it('trả true khi khung này chứa khung kia', () => {
    expect(hasOverlap({ start: '14:00', end: '16:00' }, { start: '14:30', end: '15:00' })).toBe(true);
  });

  it('trả false khi chỉ chạm nhau ở điểm đầu-cuối (14:00-15:00 & 15:00-16:00)', () => {
    expect(hasOverlap({ start: '14:00', end: '15:00' }, { start: '15:00', end: '16:00' })).toBe(false);
  });

  it('trả false khi không giao nhau', () => {
    expect(hasOverlap({ start: '10:00', end: '11:00' }, { start: '14:00', end: '15:00' })).toBe(false);
  });
});

describe('findOverlappingSessions', () => {
  const target = { date: '2026-08-23', start_time: '14:00:00', end_time: '15:00:00', room_id: 'r1', staff_id: 'u1' };

  it('match cùng staff khác room trùng giờ', () => {
    const existing = [makeSession({ id: 'a', room_id: 'r2', start_time: '14:30:00', end_time: '16:00:00' })];
    expect(findOverlappingSessions(target, existing).map((s) => s.id)).toEqual(['a']);
  });

  it('match cùng room khác staff trùng giờ', () => {
    const existing = [makeSession({ id: 'b', staff_id: 'u2', start_time: '14:30:00', end_time: '16:00:00' })];
    expect(findOverlappingSessions(target, existing).map((s) => s.id)).toEqual(['b']);
  });

  it('không match khác ngày', () => {
    const existing = [makeSession({ id: 'c', date: '2026-08-24', start_time: '14:30:00', end_time: '16:00:00' })];
    expect(findOverlappingSessions(target, existing)).toEqual([]);
  });

  it('bỏ qua session cancelled/completed', () => {
    const existing = [
      makeSession({ id: 'd', status: 'cancelled', start_time: '14:30:00', end_time: '16:00:00' }),
      makeSession({ id: 'e', status: 'completed', start_time: '14:30:00', end_time: '16:00:00' }),
    ];
    expect(findOverlappingSessions(target, existing)).toEqual([]);
  });

  it('không overlap khi giờ chạm nhau (14:00-15:00 & 15:00-16:00)', () => {
    const existing = [makeSession({ id: 'f', start_time: '15:00:00', end_time: '16:00:00' })];
    expect(findOverlappingSessions(target, existing)).toEqual([]);
  });

  it('excludeId loại chính nó khi sửa', () => {
    const existing = [
      makeSession({ id: 'self', start_time: '14:00:00', end_time: '15:00:00' }),
      makeSession({ id: 'other', staff_id: 'u2', start_time: '14:30:00', end_time: '16:00:00' }),
    ];
    const overlaps = findOverlappingSessions(target, existing, { excludeId: 'self' });
    expect(overlaps.map((s) => s.id)).toEqual(['other']);
  });

  it('không match khác room và khác staff', () => {
    const existing = [makeSession({ id: 'g', room_id: 'r9', staff_id: 'u9', start_time: '14:30:00', end_time: '16:00:00' })];
    expect(findOverlappingSessions(target, existing)).toEqual([]);
  });

  it('match live session đang chạy', () => {
    const existing = [makeSession({ id: 'h', staff_id: 'u2', status: 'live', start_time: '14:30:00', end_time: '16:00:00' })];
    expect(findOverlappingSessions(target, existing).map((s) => s.id)).toEqual(['h']);
  });
});
