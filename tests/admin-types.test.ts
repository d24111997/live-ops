import { describe, expect, it } from 'vitest';
import { createUserSchema, normalizeUserRow } from '@/features/admin/types';

describe('createUserSchema', () => {
  const base = {
    email: 'staff1@metub.vn',
    password: 'staff123',
    role: 'staff',
    managerId: '22222222-2222-2222-2222-222222222222',
  };

  it('chấp nhận staff có managerId hợp lệ', () => {
    expect(createUserSchema.safeParse(base).success).toBe(true);
  });

  it('từ chối staff thiếu managerId (undefined hoặc rỗng)', () => {
    expect(createUserSchema.safeParse({ ...base, managerId: undefined }).success).toBe(false);
    expect(createUserSchema.safeParse({ ...base, managerId: '' }).success).toBe(false);
  });

  it('manager/admin không cần managerId', () => {
    expect(createUserSchema.safeParse({ ...base, role: 'manager', managerId: undefined }).success).toBe(true);
    expect(createUserSchema.safeParse({ ...base, role: 'admin', managerId: '' }).success).toBe(true);
  });

  it('trim + lowercase email trước khi validate', () => {
    const result = createUserSchema.safeParse({ ...base, email: '  Admin@Metub.VN  ' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('admin@metub.vn');
    }
  });

  it('từ chối email không hợp lệ', () => {
    expect(createUserSchema.safeParse({ ...base, email: 'not-an-email' }).success).toBe(false);
  });

  it('từ chối password dưới 6 ký tự', () => {
    expect(createUserSchema.safeParse({ ...base, password: '12345' }).success).toBe(false);
  });

  it('từ chối role không nằm trong enum', () => {
    expect(createUserSchema.safeParse({ ...base, role: 'superadmin' }).success).toBe(false);
  });
});

describe('normalizeUserRow', () => {
  it('map raw → UserRow kèm managerName từ relation', () => {
    const row = normalizeUserRow({
      id: 'u1',
      email: 'staff1@metub.vn',
      role: 'staff',
      manager_id: 'm1',
      manager: { display_name: 'Quản lý Đội Live' },
      display_name: 'Ngọc (Staff 1)',
      status: 'active',
    });
    expect(row).toMatchObject({
      id: 'u1',
      email: 'staff1@metub.vn',
      role: 'staff',
      managerId: 'm1',
      managerName: 'Quản lý Đội Live',
      displayName: 'Ngọc (Staff 1)',
      status: 'active',
    });
  });

  it('managerId/managerName null khi không có manager', () => {
    const row = normalizeUserRow({
      id: 'm1',
      email: 'manager@metub.vn',
      role: 'manager',
      manager_id: null,
      display_name: 'Quản lý',
      status: 'active',
    });
    expect(row.managerId).toBeNull();
    expect(row.managerName).toBeNull();
  });

  it('fallback displayName rỗng và giữ status disabled', () => {
    const row = normalizeUserRow({
      id: 'u2',
      email: '',
      role: 'staff',
      display_name: null,
      status: 'disabled',
    });
    expect(row.displayName).toBe('');
    expect(row.status).toBe('disabled');
  });
});
