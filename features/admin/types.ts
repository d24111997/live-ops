import { z } from 'zod';
import type { AccountStatus, Role } from '@/features/auth/types';

export interface UserRow {
  id: string;
  email: string;
  role: Role;
  managerId: string | null;
  managerName: string | null;
  displayName: string;
  status: AccountStatus;
}

export const createUserSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
    password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự.'),
    displayName: z.string().trim().min(1, 'Tên hiển thị không được để trống.').max(100, 'Tên hiển thị tối đa 100 ký tự.'),
    role: z.enum(['admin', 'manager', 'staff']),
    managerId: z.string().uuid().optional().or(z.literal('')),
  })
  .superRefine((value, ctx) => {
    if (value.role === 'staff' && !value.managerId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Nhân viên phải chọn quản lý.',
        path: ['managerId'],
      });
    }
  });

export type CreateUserInput = z.infer<typeof createUserSchema>;

/** Schema cập nhật account (admin): tên hiển thị + manager (staff) + reset password. */
export const updateUserSchema = z.object({
  userId: z.string().uuid('ID người dùng không hợp lệ.'),
  displayName: z
    .string()
    .trim()
    .min(1, 'Tên hiển thị không được để trống.')
    .max(100, 'Tên hiển thị tối đa 100 ký tự.'),
  managerId: z.string().uuid().optional().or(z.literal('')), // chỉ staff; rỗng = giữ nguyên
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự.').optional().or(z.literal('')), // rỗng = không đổi pass
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export function normalizeUserRow(raw: Record<string, unknown>): UserRow {
  return {
    id: String(raw.id),
    email: String(raw.email ?? ''),
    role: raw.role as Role,
    managerId: raw.manager_id ? String(raw.manager_id) : null,
    managerName: raw.manager_name ? String(raw.manager_name) : null,
    displayName: String(raw.display_name ?? ''),
    status: raw.status as AccountStatus,
  };
}
