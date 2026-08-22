import { describe, expect, it } from 'vitest';
import { createRoomSchema, normalizeRoom } from '@/features/rooms/types';

describe('createRoomSchema', () => {
  it('chấp nhận tên hợp lệ', () => {
    expect(createRoomSchema.safeParse({ name: 'Phòng Live 1' }).success).toBe(true);
  });

  it('trim khoảng trắng thừa', () => {
    const result = createRoomSchema.safeParse({ name: '  Phòng Live 1  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Phòng Live 1');
    }
  });

  it('từ chối tên rỗng', () => {
    expect(createRoomSchema.safeParse({ name: '' }).success).toBe(false);
    expect(createRoomSchema.safeParse({ name: '   ' }).success).toBe(false);
  });

  it('từ chối tên quá 100 ký tự', () => {
    expect(createRoomSchema.safeParse({ name: 'a'.repeat(101) }).success).toBe(false);
    expect(createRoomSchema.safeParse({ name: 'a'.repeat(100) }).success).toBe(true);
  });
});

describe('normalizeRoom', () => {
  it('map snake_case → camelCase + deleted flag', () => {
    const room = normalizeRoom({
      id: 'r1',
      manager_id: 'm1',
      name: 'Phòng Live 1',
      deleted_at: null,
      created_at: '2026-08-20T10:00:00Z',
    });
    expect(room).toMatchObject({
      managerId: 'm1',
      deletedAt: null,
      deleted: false,
    });
  });

  it('đánh dấu deleted khi có deleted_at', () => {
    const room = normalizeRoom({
      id: 'r2',
      manager_id: 'm1',
      name: 'Phòng cũ',
      deleted_at: '2026-08-21T00:00:00Z',
      created_at: '2026-08-20T10:00:00Z',
    });
    expect(room.deleted).toBe(true);
  });
});
