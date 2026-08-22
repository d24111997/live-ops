import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/features/auth/lib/guards';
import type { Role } from '@/features/auth/types';

/** Check auth + role trong route handler; trả response lỗi nếu không đủ quyền. */
export async function requireApiUser(roles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 }),
    };
  }
  if (roles && !roles.includes(user.role)) {
    return {
      user: null,
      response: NextResponse.json({ error: 'Không có quyền truy cập.' }, { status: 403 }),
    };
  }
  return { user, response: null };
}
