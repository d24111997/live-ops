import { describe, expect, it } from 'vitest';
import { createSessionSchema, normalizeSession, sessionResultSchema } from '@/features/sessions/types';

describe('createSessionSchema', () => {
  const valid = {
    roomId: '11111111-1111-1111-1111-111111111111',
    date: '2026-08-23',
    startTime: '14:00',
    endTime: '15:00',
  };

  it('chấp nhận input hợp lệ', () => {
    expect(createSessionSchema.safeParse(valid).success).toBe(true);
  });

  it('từ chối endTime trước startTime', () => {
    const result = createSessionSchema.safeParse({ ...valid, endTime: '13:00' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toContain('endTime');
    }
  });

  it('từ chối endTime bằng startTime', () => {
    expect(createSessionSchema.safeParse({ ...valid, endTime: '14:00' }).success).toBe(false);
  });

  it('từ chối time sai định dạng', () => {
    expect(createSessionSchema.safeParse({ ...valid, startTime: '14:0' }).success).toBe(false);
    expect(createSessionSchema.safeParse({ ...valid, startTime: '25:00' }).success).toBe(false);
  });

  it('từ chối date sai định dạng', () => {
    expect(createSessionSchema.safeParse({ ...valid, date: '23/08/2026' }).success).toBe(false);
    expect(createSessionSchema.safeParse({ ...valid, date: '2026-8-3' }).success).toBe(false);
  });

  it('từ chối roomId không phải uuid', () => {
    expect(createSessionSchema.safeParse({ ...valid, roomId: 'not-a-uuid' }).success).toBe(false);
  });
});

describe('sessionResultSchema', () => {
  it('chấp nhận revenue 0 và orders 0', () => {
    expect(sessionResultSchema.safeParse({ revenue: 0, orders: 0 }).success).toBe(true);
  });

  it('coerce chuỗi số thành number (RHF string input)', () => {
    const result = sessionResultSchema.safeParse({ revenue: '15000000', orders: '96' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ revenue: 15000000, orders: 96 });
    }
  });

  it('từ chối revenue âm', () => {
    expect(sessionResultSchema.safeParse({ revenue: -1, orders: 5 }).success).toBe(false);
  });

  it('từ chối orders không nguyên', () => {
    expect(sessionResultSchema.safeParse({ revenue: 1000, orders: 2.5 }).success).toBe(false);
  });

  it('từ chối orders âm', () => {
    expect(sessionResultSchema.safeParse({ revenue: 1000, orders: -3 }).success).toBe(false);
  });

  it('từ chối giá trị không phải số', () => {
    expect(sessionResultSchema.safeParse({ revenue: 'abc', orders: 5 }).success).toBe(false);
  });
});

describe('normalizeSession', () => {
  it('map snake_case → camelCase và cắt giây khỏi time', () => {
    const session = normalizeSession({
      id: 's1',
      room_id: 'r1',
      staff_id: 'u1',
      date: '2026-08-23',
      start_time: '14:00:00',
      end_time: '15:30:00',
      status: 'completed',
      revenue: '12500000',
      orders: '96',
      created_at: '2026-08-20T10:00:00Z',
      updated_at: '2026-08-23T16:00:00Z',
      room: { id: 'r1', name: 'Phòng Live 1', deleted_at: null },
      staff: { id: 'u1', display_name: 'Ngọc (Staff 1)' },
    });

    expect(session).toMatchObject({
      roomId: 'r1',
      staffId: 'u1',
      startTime: '14:00',
      endTime: '15:30',
      revenue: 12500000,
      orders: 96,
    });
    expect(session.room?.name).toBe('Phòng Live 1');
    expect(session.room?.deletedAt).toBeNull();
    expect(session.staff?.displayName).toBe('Ngọc (Staff 1)');
  });

  it('xử lý room deleted_at', () => {
    const session = normalizeSession({
      id: 's2',
      room_id: 'r2',
      staff_id: 'u1',
      date: '2026-08-23',
      start_time: '09:00:00',
      end_time: '10:00:00',
      status: 'scheduled',
      revenue: 0,
      orders: 0,
      created_at: '2026-08-20T10:00:00Z',
      updated_at: '2026-08-20T10:00:00Z',
      room: { id: 'r2', name: 'Phòng cũ', deleted_at: '2026-08-21T00:00:00Z' },
    });
    expect(session.room?.deleted).toBe(true);
  });

  it('không có room/staff relation thì để undefined', () => {
    const session = normalizeSession({
      id: 's3',
      room_id: 'r1',
      staff_id: 'u1',
      date: '2026-08-23',
      start_time: '09:00:00',
      end_time: '10:00:00',
      status: 'scheduled',
      revenue: null,
      orders: null,
      created_at: '2026-08-20T10:00:00Z',
      updated_at: '2026-08-20T10:00:00Z',
    });
    expect(session.room).toBeUndefined();
    expect(session.staff).toBeUndefined();
    expect(session.revenue).toBe(0);
    expect(session.orders).toBe(0);
  });
});
