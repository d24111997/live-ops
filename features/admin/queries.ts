'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import type { UserRow } from '@/features/admin/types';

async function fetchUsersApi(): Promise<UserRow[]> {
  const res = await fetch('/api/users', { cache: 'no-store' });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? 'Không tải được danh sách tài khoản.');
  }
  const data = (await res.json()) as { users: UserRow[] };
  return data.users;
}

export function useUsers() {
  return useQuery({
    queryKey: queryKeys.users(),
    queryFn: fetchUsersApi,
  });
}
