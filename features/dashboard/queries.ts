'use client';

import { useQuery } from '@tanstack/react-query';
import { keepPreviousData } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import type { DashboardData, DashboardFilters } from '@/features/dashboard/types';
async function fetchDashboardApi(filters: DashboardFilters): Promise<DashboardData> {
  const params = new URLSearchParams();
  if (filters.rangeType) params.set('rangeType', filters.rangeType);
  if (filters.roomId) params.set('roomId', filters.roomId);
  if (filters.staffId) params.set('staffId', filters.staffId);
  const qs = params.toString();

  const res = await fetch(`/api/dashboard${qs ? `?${qs}` : ''}`, { cache: 'no-store' });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? 'Không tải được dữ liệu tổng quan.');
  }
  return (await res.json()) as DashboardData;
}

export function useDashboard(filters: DashboardFilters) {
  return useQuery({
    queryKey: queryKeys.dashboard(filters),
    queryFn: () => fetchDashboardApi(filters),
    // Giữ dữ liệu cũ hiển thị khi đổi filter — không nhảy về loading
    placeholderData: keepPreviousData,
  });
}
