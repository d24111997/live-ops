'use client';

import { useState } from 'react';
import { useDashboard } from '@/features/dashboard/queries';
import { useRooms } from '@/features/rooms/queries';
import { SummaryBox } from '@/features/dashboard/components/today-summary';
import { FilterBar, type FilterStaffOption } from '@/features/dashboard/components/filter-bar';
import { TeamSessionsTable } from '@/features/dashboard/components/team-sessions-table';
import { Spinner } from '@/components/ui/spinner';
import type { DashboardRangeType } from '@/features/dashboard/types';

export function DashboardPageView() {
  // Filter trạng thái local — không đổi URL, không roundtrip (giống prj 20).
  const [rangeType, setRangeType] = useState<DashboardRangeType>('today');
  const [roomId, setRoomId] = useState('');
  const [staffId, setStaffId] = useState('');

  const dashboardQuery = useDashboard({ rangeType, roomId, staffId });
  const roomsQuery = useRooms();

  // Danh sách staff cho filter — lấy từ API (toàn team), không derive từ sessions đã lọc.
  const staffs: FilterStaffOption[] = (dashboardQuery.data?.staffs ?? []).map((s) => ({
    id: s.id,
    displayName: s.displayName,
  }));

  // Chỉ hiện loading khi CHƯA có dữ liệu nào (lần đầu). Đổi filter → giữ data cũ (keepPreviousData).
  if (dashboardQuery.isLoading && !dashboardQuery.data) {
    return (
      <div className="border border-ink p-4">
        <Spinner />
      </div>
    );
  }

  if (dashboardQuery.isError || roomsQuery.isError) {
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
      <FilterBar
        rooms={roomsQuery.data ?? []}
        staffs={staffs}
        rangeType={rangeType}
        roomId={roomId}
        staffId={staffId}
        onRangeTypeChange={setRangeType}
        onRoomIdChange={setRoomId}
        onStaffIdChange={setStaffId}
      />
      <SummaryBox summary={data.summary} rangeType={rangeType} />
      <div className="space-y-2">
        <TeamSessionsTable
          sessions={data.sessions}
          isLoading={false}
          isError={false}
        />
      </div>
    </div>
  );
}
