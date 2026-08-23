'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ROLE_HOME } from '@/lib/constants';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type ActionState = { ok: true } | { ok: false; error: string };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<ActionState> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { ok: false, error: 'Email hoặc mật khẩu không đúng.' };
  }

  const rawRole = data.user.app_metadata?.role as unknown;
  const role = rawRole === 'admin' || rawRole === 'manager' || rawRole === 'staff' ? rawRole : null;
  if (!role) {
    await supabase.auth.signOut();
    return { ok: false, error: 'Tài khoản chưa được phân quyền.' };
  }

  // Chặn disabled ngay tại login (thay vì để layout redirect).
  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', data.user.id)
    .maybeSingle();

  if (!profile || profile.status === 'disabled') {
    await supabase.auth.signOut();
    return { ok: false, error: 'Tài khoản đã bị khoá. Liên hệ quản trị viên.' };
  }

  redirect(ROLE_HOME[role]);
}

export async function logoutAction(): Promise<ActionState> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}
