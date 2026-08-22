'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import type { Room } from '@/features/rooms/types';

async function fetchRoomsApi(): Promise<Room[]> {
  const res = await fetch('/api/rooms', { cache: 'no-store' });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? 'Không tải được danh sách phòng.');
  }
  const data = (await res.json()) as { rooms: Room[] };
  return data.rooms;
}

export function useRooms() {
  return useQuery({
    queryKey: queryKeys.rooms(),
    queryFn: fetchRoomsApi,
  });
}
