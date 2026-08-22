'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import type { Session } from '@/features/sessions/types';

export interface SessionFilters {
  date?: string;
  roomId?: string;
  staffId?: string;
}

async function fetchSessionsApi(filters: SessionFilters): Promise<Session[]> {
  const params = new URLSearchParams();
  if (filters.date) params.set('date', filters.date);
  if (filters.roomId) params.set('roomId', filters.roomId);
  if (filters.staffId) params.set('staffId', filters.staffId);
  const qs = params.toString();

  const res = await fetch(`/api/sessions${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? 'Không tải được danh sách phiên.');
  }
  const data = (await res.json()) as { sessions: Session[] };
  return data.sessions;
}

export function useSessions(filters: SessionFilters = {}) {
  return useQuery({
    queryKey: queryKeys.sessions(filters),
    queryFn: () => fetchSessionsApi(filters),
  });
}
