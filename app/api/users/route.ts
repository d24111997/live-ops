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
      supabase.from('profiles').select('id, role, manager_id, display_name, status'),
    ]);

    if (usersResult.error) throw new Error(usersResult.error.message);
    if (profilesResult.error) throw new Error(profilesResult.error.message);

    const emailById = new Map(usersResult.data.users.map((u) => [u.id, u.email ?? '']));
    const allProfiles = profilesResult.data ?? [];
    // Map manager_id → display_name (tránh self-join profiles→profiles không được PostgREST hỗ trợ)
    const managerNameById = new Map(allProfiles.filter((p) => p.role === 'manager').map((p) => [p.id, p.display_name]));

    const rows = allProfiles.map((profile) =>
      normalizeUserRow({
        ...profile,
        email: emailById.get(String(profile.id)) ?? '',
        manager_name: profile.manager_id ? managerNameById.get(profile.manager_id) ?? null : null,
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
