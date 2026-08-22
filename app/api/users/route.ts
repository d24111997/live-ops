import { NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/api-helpers';
import { normalizeUserRow } from '@/features/admin/types';
import { createAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/users — admin only.
 * Lấy users qua service role (auth.admin.listUsers) + join profiles
 * (bảng auth.users không select được qua API client).
 */
export async function GET() {
  const { user, response } = await requireApiUser(['admin']);
  if (response) return response;
  if (!user) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 });

  try {
    const admin = createAdminClient();
    const supabase = await createSupabaseServerClient();

    const [usersResult, profilesResult] = await Promise.all([
      admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
      supabase.from('profiles').select('*, manager:profiles!profiles_manager_id_fkey(id, display_name)'),
    ]);

    if (usersResult.error) throw new Error(usersResult.error.message);
    if (profilesResult.error) throw new Error(profilesResult.error.message);

    const emailById = new Map(usersResult.data.users.map((u) => [u.id, u.email ?? '']));

    const rows = (profilesResult.data ?? []).map((profile) =>
      normalizeUserRow({
        ...profile,
        email: emailById.get(String(profile.id)) ?? '',
      } as Record<string, unknown>),
    );

    // sort theo email
    rows.sort((a, b) => a.email.localeCompare(b.email));

    return NextResponse.json({ users: rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
