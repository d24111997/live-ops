import 'server-only';
import { redirect } from 'next/navigation';
import { ROLE_HOME } from '@/lib/constants';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { CurrentUser, Role } from '@/features/auth/types';

const VALID_ROLES: Role[] = ['admin', 'manager', 'staff'];

/**
 * Lấy user hiện tại từ session + role claim (app_metadata.role).
 * Trả null nếu chưa đăng nhập hoặc role không hợp lệ.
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

  return {
    id: user.id,
    email: user.email ?? '',
    role,
    displayName: (user.user_metadata?.display_name as string | undefined) ?? null,
  };
}

/**
 * Guard cho server actions: trả error nếu không đủ quyền.
 */
export async function requireUser(
  roles?: Role[],
): Promise<{ user: CurrentUser } | { user: null; error: string }> {
  const user = await getCurrentUser();
  if (!user) {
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
