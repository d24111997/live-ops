import 'server-only';
import { redirect } from 'next/navigation';
import { ROLE_HOME } from '@/lib/constants';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { CurrentUser, Role } from '@/features/auth/types';

const VALID_ROLES: Role[] = ['admin', 'manager', 'staff'];

/** Cache per-request: tránh fetch profile lặp khi getCurrentUser gọi nhiều lần trong 1 request. */
let statusCache: { id: string; disabled: boolean } | null = null;

/**
 * Lấy user hiện tại từ session + role claim (app_metadata.role).
 * Trả null nếu: chưa đăng nhập, role không hợp lệ, HOẶC profile bị disabled
 * (H1 — disabled account không được gọi bất kỳ action/API/layout nào).
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const rawRole = user.app_metadata?.role as unknown;
  const role: Role | undefined = VALID_ROLES.find((r) => r === rawRole);
  if (!role) return null;

  // Check profiles.status: disabled → coi như không có quyền (chặn mọi guard).
  if (statusCache?.id === user.id) {
    if (statusCache.disabled) return null;
  } else {
    const { data: profile } = await supabase
      .from('profiles')
      .select('status')
      .eq('id', user.id)
      .maybeSingle();

    const disabled = !profile || profile.status === 'disabled';
    statusCache = { id: user.id, disabled };
    if (disabled) return null;
  }

  return {
    id: user.id,
    email: user.email ?? '',
    role,
    displayName: (user.user_metadata?.display_name as string | undefined) ?? null,
  };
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
    // Phân biệt: disabled (đã có session) vs chưa đăng nhập — gọi getUser lần nữa để check.
    const supabase = await createSupabaseServerClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    if (authUser) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('status')
        .eq('id', authUser.id)
        .maybeSingle();
      if (profile && profile.status === 'disabled') {
        return { user: null, error: 'Tài khoản đã bị khoá.' };
      }
    }
    return { user: null, error: 'Bạn cần đăng nhập.' };
  }
  if (roles && !roles.includes(user.role)) {
    return { user: null, error: 'Bạn không có quyền thực hiện thao tác này.' };
  }
  return { user };
}

/**
 * Guard cho layout/pages: redirect nếu chưa đăng nhập hoặc sai role.
 */
export async function requirePageUser(roles?: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (roles && !roles.includes(user.role)) {
    redirect(ROLE_HOME[user.role]);
  }
  return user;
}
