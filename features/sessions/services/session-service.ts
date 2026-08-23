import 'server-only';
import type { Session } from '@/features/sessions/types';
import { normalizeSession } from '@/features/sessions/types';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface SessionFilter {
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  roomId?: string;
  staffId?: string;
}

/**
 * Fetch sessions theo role (RLS enforce):
 * - staff: tự động scope = session của mình (RLS chỉ trả session staff_id = uid)
 * - manager: toàn team
 * Join room + staff profile để render tên.
 */
export async function fetchSessions(filter: SessionFilter = {}): Promise<Session[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from('sessions')
    .select('id, room_id, staff_id, date, start_time, end_time, status, revenue, orders, created_at, updated_at, room:rooms(id, name, deleted_at), staff:profiles(id, display_name)')
    .order('date', { ascending: true })
    .order('start_time', { ascending: true });

  if (filter.date) query = query.eq('date', filter.date);
  if (filter.dateFrom) query = query.gte('date', filter.dateFrom);
  if (filter.dateTo) query = query.lte('date', filter.dateTo);
  if (filter.roomId) query = query.eq('room_id', filter.roomId);
  if (filter.staffId) query = query.eq('staff_id', filter.staffId);

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row) => normalizeSession(row as Record<string, unknown>));
}
