'use server';

import { revalidatePath } from 'next/cache';
import { createUserSchema } from '@/features/admin/types';
import type { AccountStatus } from '@/features/auth/types';
import { requireUser } from '@/features/auth/lib/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AdminActionState = { ok: true } | { ok: false; error: string };

/**
 * F-ADMIN-02: Tạo account — admin only.
 * Service role createUser (email_confirm + app_metadata.role) + insert profile.
 * Nếu insert profile fail → rollback thủ công (xoá auth user vừa tạo).
 */
export async function createUserAction(input: {
  email: string;
  password: string;
  role: 'admin' | 'manager' | 'staff';
  managerId?: string;
}): Promise<AdminActionState> {
  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['admin']);
  if (!user) return { ok: false, error: 'Bạn không có quyền tạo tài khoản.' };

  const admin = createAdminClient();

  const { data: createdUser, error: createError } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    app_metadata: { role: parsed.data.role },
    user_metadata: { display_name: parsed.data.role === 'staff' ? 'Nhân viên mới' : parsed.data.role === 'manager' ? 'Quản lý mới' : 'Admin mới' },
  });

  if (createError) {
    return { ok: false, error: 'Không thể tạo tài khoản: ' + createError.message };
  }

  const managerId = parsed.data.role === 'staff' ? parsed.data.managerId || null : null;

  const supabase = await createSupabaseServerClient();
  const { error: profileError } = await supabase.from('profiles').insert({
    id: createdUser.user.id,
    role: parsed.data.role,
    manager_id: managerId,
    display_name: parsed.data.role === 'staff' ? 'Nhân viên mới' : parsed.data.role === 'manager' ? 'Quản lý mới' : 'Admin mới',
    status: 'active',
  });

  if (profileError) {
    // Rollback: xoá auth user vừa tạo
    await admin.auth.admin.deleteUser(createdUser.user.id);
    return { ok: false, error: 'Không thể tạo hồ sơ: ' + profileError.message };
  }

  revalidatePath('/admin');
  return { ok: true };
}

/**
 * F-ADMIN-03: Disable/Enable — update profiles.status, không ảnh hưởng session cũ.
 */
export async function setUserStatusAction(input: {
  userId: string;
  status: AccountStatus;
}): Promise<AdminActionState> {
  const { user } = await requireUser(['admin']);
  if (!user) return { ok: false, error: 'Bạn không có quyền khoá tài khoản.' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from('profiles')
    .update({ status: input.status })
    .eq('id', input.userId);

  if (error) return { ok: false, error: 'Không thể cập nhật trạng thái: ' + error.message };

  revalidatePath('/admin');
  return { ok: true };
}
