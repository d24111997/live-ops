'use server';

import { revalidatePath } from 'next/cache';
import type { SessionStatus, SessionResultInput, CreateSessionInput, UpdateSessionInput, RawSessionLike } from '@/features/sessions/types';
import { createSessionSchema, sessionIdSchema, sessionResultSchema, updateSessionSchema } from '@/features/sessions/types';
import { requireUser } from '@/features/auth/lib/guards';
import { findOverlappingSessions } from '@/features/sessions/lib/overlap';
import { assertTransition, canEditInfo, canEditResult } from '@/features/sessions/lib/state-machine';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export type SessionActionState =
  | { ok: true; overlaps: RawSessionLike[] }
  | { ok: false; error: string };

/** Lấy các session active cùng ngày để tính overlap (server-side, RLS scope). */
async function loadActiveSessionsByDate(date: string): Promise<RawSessionLike[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('sessions')
    .select('id, room_id, staff_id, date, start_time, end_time, status')
    .eq('date', date)
    .in('status', ['scheduled', 'live']);

  if (error) throw new Error(error.message);
  return (data ?? []) as RawSessionLike[];
}

async function computeOverlaps(input: { date: string; startTime: string; endTime: string; roomId: string; staffId: string }, excludeId?: string): Promise<RawSessionLike[]> {
  const existing = await loadActiveSessionsByDate(input.date);
  return findOverlappingSessions(
    {
      date: input.date,
      start_time: input.startTime,
      end_time: input.endTime,
      room_id: input.roomId,
      staff_id: input.staffId,
    },
    existing,
    { excludeId },
  );
}

/**
 * F-STAFF-02: Tạo session — CHỈ staff tự tạo (manager không tạo session, F-MGR-03 loại bỏ).
 * staff_id = user đăng nhập. Trả overlaps để FE hiển thị cảnh báo (không chặn).
 */
export async function createSession(input: CreateSessionInput): Promise<SessionActionState> {
  const parsed = createSessionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['staff']);
  if (!user) return { ok: false, error: 'Bạn không có quyền tạo phiên.' };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('sessions')
    .insert({
      room_id: parsed.data.roomId,
      staff_id: user.id, // bắt buộc = mình — không nhận từ input
      date: parsed.data.date,
      start_time: parsed.data.startTime,
      end_time: parsed.data.endTime,
    })
    .select('id')
    .single();

  if (error) {
    return { ok: false, error: 'Không thể tạo phiên: ' + error.message };
  }

  const overlaps = await computeOverlaps({
    date: parsed.data.date,
    startTime: parsed.data.startTime,
    endTime: parsed.data.endTime,
    roomId: parsed.data.roomId,
    staffId: user.id,
  }, data.id);

  revalidatePath('/sessions');
  return { ok: true, overlaps };
}

/**
 * F-STAFF-07: Cập nhật thông tin session — chỉ SCHEDULED, của mình (RLS).
 */
export async function updateSession(id: string, input: UpdateSessionInput): Promise<SessionActionState> {
  if (!sessionIdSchema.safeParse(id).success) {
    return { ok: false, error: 'ID phiên không hợp lệ.' };
  }
  const parsed = updateSessionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['staff', 'manager']);
  if (!user) return { ok: false, error: 'Bạn cần đăng nhập.' };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('sessions')
    .select('id, status, staff_id')
    .eq('id', id)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Không tìm thấy phiên.' };
  if (!canEditInfo(current.status as SessionStatus)) {
    return { ok: false, error: 'Chỉ phiên chưa bắt đầu mới sửa được thông tin.' };
  }

  const { data: updated, error } = await supabase
    .from('sessions')
    .update({
      room_id: parsed.data.roomId,
      date: parsed.data.date,
      start_time: parsed.data.startTime,
      end_time: parsed.data.endTime,
    })
    .eq('id', id)
    .eq('status', 'scheduled')
    .select('id');

  if (error) return { ok: false, error: 'Không thể cập nhật phiên: ' + error.message };
  if (!updated || updated.length === 0) {
    return { ok: false, error: 'Phiên đã được cập nhật, vui lòng tải lại.' };
  }

  const overlaps = await computeOverlaps(
    {
      date: parsed.data.date,
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      roomId: parsed.data.roomId,
      staffId: String(current.staff_id),
    },
    id,
  );

  revalidatePath('/sessions');
  return { ok: true, overlaps };
}

/**
 * F-STAFF-03: Start — SCHEDULED → LIVE. Update có điều kiện state chống race.
 */
export async function startSession(id: string): Promise<SessionActionState> {
  if (!sessionIdSchema.safeParse(id).success) {
    return { ok: false, error: 'ID phiên không hợp lệ.' };
  }
  const { user } = await requireUser(['staff', 'manager']);
  if (!user) return { ok: false, error: 'Bạn cần đăng nhập.' };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('sessions')
    .select('status')
    .eq('id', id)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Không tìm thấy phiên.' };

  try {
    assertTransition(current.status as SessionStatus, 'live');
  } catch {
    return { ok: false, error: 'Phiên không ở trạng thái để bắt đầu.' };
  }

  const { data: updated, error } = await supabase
    .from('sessions')
    .update({ status: 'live' })
    .eq('id', id)
    .eq('status', 'scheduled')
    .select('id');

  if (error) return { ok: false, error: 'Không thể bắt đầu phiên: ' + error.message };
  if (!updated || updated.length === 0) {
    return { ok: false, error: 'Phiên đã được cập nhật, vui lòng tải lại.' };
  }

  revalidatePath('/sessions');
  return { ok: true, overlaps: [] };
}

/**
 * F-STAFF-04: Complete — LIVE → COMPLETED + lưu revenue/orders (bắt buộc ≥ 0).
 */
export async function completeSession(id: string, input: SessionResultInput): Promise<SessionActionState> {
  if (!sessionIdSchema.safeParse(id).success) {
    return { ok: false, error: 'ID phiên không hợp lệ.' };
  }
  const parsed = sessionResultSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['staff', 'manager']);
  if (!user) return { ok: false, error: 'Bạn cần đăng nhập.' };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('sessions')
    .select('status')
    .eq('id', id)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Không tìm thấy phiên.' };

  try {
    assertTransition(current.status as SessionStatus, 'completed');
  } catch {
    return { ok: false, error: 'Chỉ phiên đang LIVE mới nhập kết quả và hoàn thành.' };
  }

  const { data: updated, error } = await supabase
    .from('sessions')
    .update({
      status: 'completed',
      revenue: parsed.data.revenue,
      orders: parsed.data.orders,
    })
    .eq('id', id)
    .eq('status', 'live')
    .select('id');

  if (error) return { ok: false, error: 'Không thể hoàn thành phiên: ' + error.message };
  if (!updated || updated.length === 0) {
    return { ok: false, error: 'Phiên đã được cập nhật, vui lòng tải lại.' };
  }

  revalidatePath('/sessions');
  return { ok: true, overlaps: [] };
}

/**
 * F-STAFF-06: Cancel — SCHEDULED → CANCELLED (không xoá).
 */
export async function cancelSession(id: string): Promise<SessionActionState> {
  if (!sessionIdSchema.safeParse(id).success) {
    return { ok: false, error: 'ID phiên không hợp lệ.' };
  }
  const { user } = await requireUser(['staff', 'manager']);
  if (!user) return { ok: false, error: 'Bạn cần đăng nhập.' };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('sessions')
    .select('status')
    .eq('id', id)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Không tìm thấy phiên.' };

  try {
    assertTransition(current.status as SessionStatus, 'cancelled');
  } catch {
    return { ok: false, error: 'Chỉ phiên chưa bắt đầu mới huỷ được.' };
  }

  const { data: updated, error } = await supabase
    .from('sessions')
    .update({ status: 'cancelled' })
    .eq('id', id)
    .eq('status', 'scheduled')
    .select('id');

  if (error) return { ok: false, error: 'Không thể huỷ phiên: ' + error.message };
  if (!updated || updated.length === 0) {
    return { ok: false, error: 'Phiên đã được cập nhật, vui lòng tải lại.' };
  }

  revalidatePath('/sessions');
  return { ok: true, overlaps: [] };
}

/**
 * F-STAFF-05: Sửa kết quả — chỉ COMPLETED, không đổi status.
 */
export async function updateSessionResult(id: string, input: SessionResultInput): Promise<SessionActionState> {
  if (!sessionIdSchema.safeParse(id).success) {
    return { ok: false, error: 'ID phiên không hợp lệ.' };
  }
  const parsed = sessionResultSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Dữ liệu không hợp lệ.' };
  }

  const { user } = await requireUser(['staff', 'manager']);
  if (!user) return { ok: false, error: 'Bạn cần đăng nhập.' };

  const supabase = await createSupabaseServerClient();
  const { data: current } = await supabase
    .from('sessions')
    .select('status')
    .eq('id', id)
    .maybeSingle();

  if (!current) return { ok: false, error: 'Không tìm thấy phiên.' };
  if (!canEditResult(current.status as SessionStatus)) {
    return { ok: false, error: 'Chỉ phiên đã hoàn thành mới sửa được kết quả.' };
  }

  const { data: updated, error } = await supabase
    .from('sessions')
    .update({ revenue: parsed.data.revenue, orders: parsed.data.orders })
    .eq('id', id)
    .eq('status', 'completed')
    .select('id');

  if (error) return { ok: false, error: 'Không thể sửa kết quả: ' + error.message };
  if (!updated || updated.length === 0) {
    return { ok: false, error: 'Phiên đã được cập nhật, vui lòng tải lại.' };
  }

  revalidatePath('/sessions');
  return { ok: true, overlaps: [] };
}
