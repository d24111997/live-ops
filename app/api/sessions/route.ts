import { NextRequest, NextResponse } from 'next/server';
import { requireApiUser } from '@/lib/api-helpers';
import { fetchSessions } from '@/features/sessions/services/session-service';

export const dynamic = 'force-dynamic';

/**
 * GET /api/sessions?date=&roomId=&staffId=
 * Scope theo role: staff → session mình (RLS), manager → toàn team.
 */
export async function GET(request: NextRequest) {
  const { user, response } = await requireApiUser(['staff', 'manager']);
  if (response) return response;
  if (!user) return NextResponse.json({ error: 'Bạn cần đăng nhập.' }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const date = params.get('date') ?? undefined;
  const roomId = params.get('roomId') ?? undefined;
  const staffId = params.get('staffId') ?? undefined;

  try {
    const sessions = await fetchSessions({ date, roomId, staffId });
    return NextResponse.json({ sessions });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
