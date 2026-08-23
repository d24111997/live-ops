import { NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/api-helpers';
import { normalizeRoom } from '@/features/rooms/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/rooms
 * Manager: toàn bộ room mình (kể cả đã xoá mềm).
 * Staff: chỉ room active của manager mình (RLS).
 */
export async function GET() {
  const { user, response } = await requireApiUser(['staff', 'manager']);
  if (response) return response;
  if (!user) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 });

  try {
    const supabase = await createSupabaseServerClient();
    let query = supabase.from('rooms').select('*').order('created_at', { ascending: true });

    // Manager: CHỈ room mình sở hữu (trang quản lý phòng CRUD).
    // Policy rooms_select_manager đã mở rộng để join hiển thị tên phòng (session team),
    // nên phải filter manager_id = uid ở đây để không lộ room của manager khác.
    if (user.role === 'manager') {
      query = query.eq('manager_id', user.id);
    }

    if (user.role === 'staff') {
      // Staff chỉ chọn room active khi tạo session
      query = query.is('deleted_at', null);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    const rooms = (data ?? []).map((row) => normalizeRoom(row as Record<string, unknown>));
    return NextResponse.json({ rooms });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
