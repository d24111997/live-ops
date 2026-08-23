'use server';

import { revalidatePath } from 'next/cache';
import { createRoomSchema, roomIdSchema, updateRoomSchema } from '@/features/rooms/types';
import { requireUser } from '@/features/auth/lib/guards';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type RoomActionState = { ok: true } | { ok: false; error: string };

/**
 * F-MGR-05: Tạo room — manager, manager_id = user đăng nhập.
 */
export async function createRoom(input: { name: string }): Promise<RoomActionState> {
  const parsed = createRoomSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['manager']);
  if (!user) return { ok: false, error: 'Bạn không có quyền tạo phòng.' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from('rooms').insert({
    manager_id: user.id,
    name: parsed.data.name,
  });

  if (error) return { ok: false, error: 'Không thể tạo phòng: ' + error.message };

  revalidatePath('/rooms');
  return { ok: true };
}

/**
 * F-MGR-05: Sửa tên room — manager, room mình (RLS).
 */
export async function updateRoom(id: string, input: { name: string }): Promise<RoomActionState> {
  if (!roomIdSchema.safeParse(id).success) {
    return { ok: false, error: 'ID phòng không hợp lệ.' };
  }
  const parsed = updateRoomSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['manager']);
  if (!user) return { ok: false, error: 'Bạn không có quyền sửa phòng.' };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('rooms')
    .select('id')
    .eq('id', id)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Không tìm thấy phòng.' };

  const { error } = await supabase.from('rooms').update({ name: parsed.data.name }).eq('id', id);
  if (error) return { ok: false, error: 'Không thể sửa phòng: ' + error.message };

  revalidatePath('/rooms');
  return { ok: true };
}

/**
 * F-MGR-05: Xoá mềm — update deleted_at = now(), KHÔNG xoá cứng.
 * Session tham chiếu room giữ nguyên, hiển thị tên + nhãn "đã xoá".
 */
export async function softDeleteRoom(id: string): Promise<RoomActionState> {
  if (!roomIdSchema.safeParse(id).success) {
    return { ok: false, error: 'ID phòng không hợp lệ.' };
  }
  const { user } = await requireUser(['manager']);
  if (!user) return { ok: false, error: 'Bạn không có quyền xoá phòng.' };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('rooms')
    .select('id')
    .eq('id', id)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Không tìm thấy phòng.' };

  const { data: updated, error } = await supabase
    .from('rooms')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', id)
    .is('deleted_at', null)
    .select('id');

  if (error) return { ok: false, error: 'Không thể xoá phòng: ' + error.message };
  if (!updated || updated.length === 0) {
    return { ok: false, error: 'Phòng không tồn tại hoặc đã xoá.' };
  }

  revalidatePath('/rooms');
  return { ok: true };
}
