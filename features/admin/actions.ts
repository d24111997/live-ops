'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createUserSchema, updateUserSchema } from '@/features/admin/types';
import type { UpdateUserInput } from '@/features/admin/types';
import type { AccountStatus } from '@/features/auth/types';
import { requireUser } from '@/features/auth/lib/guards';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type AdminActionState = { ok: true } | { ok: false; error: string };

const setStatusSchema = z.object({
  userId: z.string().uuid('ID người dùng không hợp lệ.'),
  status: z.enum(['active', 'disabled']),
});

/**
 * F-ADMIN-02: Tạo account — admin only.
 * Service role createUser (email_confirm + app_metadata.role) + insert profile.
 * Nếu insert profile fail → rollback thủ công (xoá auth user vừa tạo).
 */
export async function createUserAction(input: {
  email: string;
  password: string;
  displayName: string;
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

  // M2: managerId phải trỏ tới profile role='manager' AND status='active' (chống leak qua RLS team).
  if (parsed.data.role === 'staff' && parsed.data.managerId) {
    const { data: managerProfile } = await admin
      .from('profiles')
      .select('role, status')
      .eq('id', parsed.data.managerId)
      .maybeSingle();

    if (!managerProfile || managerProfile.role !== 'manager' || managerProfile.status !== 'active') {
      return { ok: false, error: 'Quản lý không hợp lệ.' };
    }
  }

  const { data: createdUser, error: createError } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    app_metadata: { role: parsed.data.role },
    user_metadata: { display_name: parsed.data.displayName },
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
    display_name: parsed.data.displayName,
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
  const parsed = setStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['admin']);
  if (!user) return { ok: false, error: 'Bạn không có quyền khoá tài khoản.' };

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from('profiles')
    .update({ status: parsed.data.status })
    .eq('id', parsed.data.userId)
    .select('id');

  if (error) return { ok: false, error: 'Không thể cập nhật trạng thái: ' + error.message };
  if (!updated || updated.length === 0) {
    return { ok: false, error: 'Không tìm thấy tài khoản.' };
  }

  revalidatePath('/admin');
  return { ok: true };
}

/**
 * F-ADMIN-04: Cập nhật account — tên hiển thị (mọi role), chuyển manager (staff),
 * reset password (mọi role). KHÔNG đổi email/role.
 * Thứ tự: profile trước (fail → chưa đụng auth); auth sau (fail → profile đã đổi, chấp nhận).
 */
export async function updateUserAction(input: UpdateUserInput): Promise<AdminActionState> {
  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['admin']);
  if (!user) return { ok: false, error: 'Bạn không có quyền cập nhật tài khoản.' };

  const admin = createAdminClient();

  // Fetch profile hiện tại của user cần sửa (biết role để xử lý managerId đúng).
  const { data: targetProfile, error: profileFetchError } = await admin
    .from('profiles')
    .select('id, role, manager_id')
    .eq('id', parsed.data.userId)
    .maybeSingle();

  if (profileFetchError) {
    return { ok: false, error: 'Không thể tải thông tin tài khoản: ' + profileFetchError.message };
  }
  if (!targetProfile) {
    return { ok: false, error: 'Không tìm thấy tài khoản.' };
  }

  // Staff: managerId bắt buộc hợp lệ (role='manager' AND status='active') — tương tự createUserAction.
  let managerId: string | null | undefined;
  if (targetProfile.role === 'staff') {
    if (parsed.data.managerId) {
      const { data: managerProfile } = await admin
        .from('profiles')
        .select('role, status')
        .eq('id', parsed.data.managerId)
        .maybeSingle();

      if (!managerProfile || managerProfile.role !== 'manager' || managerProfile.status !== 'active') {
        return { ok: false, error: 'Quản lý không hợp lệ.' };
      }
      managerId = parsed.data.managerId;
    } else {
      managerId = undefined; // rỗng = giữ nguyên manager hiện tại
    }
  }

  // 1) Update profile (display_name + manager_id nếu staff có chọn)
  const supabase = await createSupabaseServerClient();
  const profileUpdate: Record<string, unknown> = { display_name: parsed.data.displayName };
  if (managerId !== undefined) {
    profileUpdate.manager_id = managerId;
  }
  const { error: profileUpdateError } = await supabase
    .from('profiles')
    .update(profileUpdate)
    .eq('id', parsed.data.userId);

  if (profileUpdateError) {
    return { ok: false, error: 'Không thể cập nhật tài khoản: ' + profileUpdateError.message };
  }

  // 2) Update auth: user_metadata.display_name (đồng bộ) + password nếu có
  const authUpdate: { user_metadata?: { display_name: string }; password?: string } = {
    user_metadata: { display_name: parsed.data.displayName },
  };
  if (parsed.data.password) {
    authUpdate.password = parsed.data.password;
  }

  const { error: authUpdateError } = await admin.auth.admin.updateUserById(
    parsed.data.userId,
    authUpdate,
  );

  if (authUpdateError) {
    return { ok: false, error: 'Đã cập nhật hồ sơ nhưng không thể cập nhật tài khoản: ' + authUpdateError.message };
  }

  revalidatePath('/admin');
  return { ok: true };
}
