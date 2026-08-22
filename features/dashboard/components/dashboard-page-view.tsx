'use client';

import { useSearchParams } from 'next/navigation';
import { useDashboard } from '@/features/dashboard/queries';
import { useRooms } from '@/features/rooms/queries';
import { useSessions } from '@/features/sessions/queries';
import { TodaySummary } from '@/features/dashboard/components/today-summary';
import { FilterBar, type FilterStaffOption } from '@/features/dashboard/components/filter-bar';
import { TeamSessionsTable, DashboardTableFooter } from '@/features/dashboard/components/team-sessions-table';
import { Spinner } from '@/components/ui/spinner';

export function DashboardPageView() {
  const searchParams = useSearchParams();
  const filters = {
    date: searchParams.get('date') ?? undefined,
    roomId: searchParams.get('roomId') ?? undefined,
    staffId: searchParams.get('staffId') ?? undefined,
  };

  const dashboardQuery = useDashboard(filters);
  const roomsQuery = useRooms();
  const sessionsQuery = useSessions();

  const staffs: FilterStaffOption[] = (sessionsQuery.data ?? [])
    .map((s) => s.staff)
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .filter((s, i, arr) => arr.findIndex((x) => x.id === s.id) === i);

  if (dashboardQuery.isLoading) {
    return (
      <div className="border border-ink p-4">
        <Spinner />
      </div>
    );
  }

  if (dashboardQuery.isError || roomsQuery.isError || sessionsQuery.isError) {
    return (
      <div className="border border-ink p-4 font-mono text-sm text-ink">
        ✕ Không tải được dữ liệu. Vui lòng thử lại.
      </div>
    );
  }

  if (!dashboardQuery.data) {
    return null;
  }

  const data = dashboardQuery.data;

  return (
    <div className="space-y-4">
      <TodaySummary today={data.today} />
      <FilterBar rooms={roomsQuery.data ?? []} staffs={staffs} />
      <div className="space-y-2">
        <TeamSessionsTable
          sessions={data.sessions}
          isLoading={false}
          isError={false}
        />
        <DashboardTableFooter />
      </div>
    </div>
  );
}
