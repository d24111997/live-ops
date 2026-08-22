import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/api-helpers';
import { fetchSessions } from '@/features/sessions/services/session-service';
import { computeTodaySummary } from '@/features/dashboard/types';
import { todayIso } from '@/lib/today';

export const dynamic = 'force-dynamic';

/**
 * GET /api/dashboard?date=&roomId=&staffId=
 * Manager only: sessions toàn team + summary hôm nay (server-side).
 */
export async function GET(request: NextRequest) {
  const { user, response } = await requireApiUser(['manager']);
  if (response) return response;
  if (!user) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const date = params.get('date') ?? undefined;
  const roomId = params.get('roomId') ?? undefined;
  const staffId = params.get('staffId') ?? undefined;

  try {
    const sessions = await fetchSessions({ date, roomId, staffId });
    const today = computeTodaySummary(sessions, todayIso());
    return NextResponse.json({ sessions, today });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
