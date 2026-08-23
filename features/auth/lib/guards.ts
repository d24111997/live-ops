import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { ROLE_HOME } from '@/lib/constants';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { CurrentUser, Role } from '@/features/auth/types';

const VALID_ROLES: Role[] = ['admin', 'manager', 'staff'];

/**
 * Lấy user hiện tại từ session + role claim (app_metadata.role).
 * Trả null nếu: chưa đăng nhập, role không hợp lệ, HOẶC profile bị disabled
 * (H1 — disabled account không được gọi bất kỳ action/API/layout nào).
 *
 * Bọc bằng React `cache()`: memoize theo request (không phải module singleton)
 * — mỗi request server mới có cache riêng, không stale giữa các request.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const rawRole = user.app_metadata?.role as unknown;
  const role: Role | undefined = VALID_ROLES.find((r) => r === rawRole);
  if (!role) return null;

  // Check profiles.status: disabled → coi như không có quyền (chặn mọi guard).
  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || profile.status === 'disabled') return null;

  return {
    id: user.id,
    email: user.email ?? '',
    role,
    displayName: (user.user_metadata?.display_name as string | undefined) ?? null,
  };
});

/** Kiểm tra profile status của 1 user (dùng khi getCurrentUser trả null để phân biệt disabled). */
export async function isProfileDisabled(userId: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', userId)
    .maybeSingle();
  return !profile || profile.status === 'disabled';
}

/**
 * Guard cho server actions: trả error nếu không đủ quyền.
 * Disabled → "Tài khoản đã bị khoá." (thay vì "cần đăng nhập").
 */
export async function requireUser(
  roles?: Role[],
): Promise<{ user: CurrentUser } | { user: null; error: string }> {
  const user = await getCurrentUser();
  if (!user) {
    // Phân biệt: disabled (đã có session) vs chưa đăng nhập.
    const supabase = await createSupabaseServerClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (authUser && (await isProfileDisabled(authUser.id))) {
      return { user: null, error: 'Tài khoản đã bị khoá.' };
    }
    return { user: null, error: 'Bạn cần đăng nhập.' };
  }
  if (roles && !roles.includes(user.role)) {
    return { user: null, error: 'Bạn không có quyền thực hiện thao tác này.' };
  }
  return { user };
}

/**
 * Guard cho layout/pages: redirect nếu chưa đăng nhập, sai role, hoặc bị disabled
 * (disabled → redirect /login?error=disabled để hiển thị thông báo khoá tài khoản).
 */
export async function requirePageUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    // Phân biệt disabled vs chưa login
    const supabase = await createSupabaseServerClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (authUser && (await isProfileDisabled(authUser.id))) {
      redirect('/login?error=disabled');
    }
    redirect('/login');
  }
  if (roles && !roles.includes(user.role)) {
    redirect(ROLE_HOME[user.role]);
  }
  return user;
}
