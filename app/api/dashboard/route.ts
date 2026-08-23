import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/api-helpers';
import { fetchSessions } from '@/features/sessions/services/session-service';
import { computeSummary } from '@/features/dashboard/types';
import { todayIso, startOfWeekIso } from '@/lib/today';
import { createSupabaseServerClient } from '@/lib/supabase/server';
export const dynamic = 'force-dynamic';

/** Danh sách staff thuộc team manager (cho filter Nhân viên — độc lập với filter đang chọn). */
async function fetchTeamStaffs(managerId: string): Promise<{ id: string; displayName: string }[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name')
    .eq('role', 'staff')
    .eq('manager_id', managerId)
    .eq('status', 'active')
    .order('display_name', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((p) => ({ id: String(p.id), displayName: p.display_name ?? '' }));
}

/**
 * GET /api/dashboard?rangeType=&roomId=&staffId=
 * Manager only: sessions toàn team + summary theo khoảng + danh sách staff team (server-side).
 */
export async function GET(request: NextRequest) {
  const { user, response } = await requireApiUser(['manager']);
  if (response) return response;
  if (!user) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const rangeType = params.get('rangeType') ?? 'today';
  const roomId = params.get('roomId') ?? undefined;
  const staffId = params.get('staffId') ?? undefined;

  // Tính range theo preset; 'all' = không giới hạn ngày (summary trên toàn bộ).
  let dateFrom: string | undefined;
  let dateTo: string | undefined;
  if (rangeType === 'week') {
    dateFrom = startOfWeekIso();
    dateTo = todayIso();
  } else if (rangeType !== 'all') {
    // 'today' (mặc định): lọc đúng ngày hôm nay
    dateFrom = todayIso();
    dateTo = todayIso();
  }

  try {
    const [sessions, teamStaffs] = await Promise.all([
      fetchSessions({ dateFrom, dateTo, roomId, staffId }),
      fetchTeamStaffs(user.id),
    ]);
    const range = { dateFrom: dateFrom ?? '0000-01-01', dateTo: dateTo ?? '9999-12-31' };
    const summary = computeSummary(sessions, range);
    return NextResponse.json({ sessions, summary, staffs: teamStaffs });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
