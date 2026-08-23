'use client';

import { useSessions } from '@/features/sessions/queries';
import { useRooms } from '@/features/rooms/queries';
import { SessionsTable } from '@/features/sessions/components/sessions-table';

export function SessionsPageView({ showStaff }: { showStaff: boolean }) {
  const sessionsQuery = useSessions();
  const roomsQuery = useRooms();

  return (
    <div className="space-y-4">
      <SessionsTable
        sessions={sessionsQuery.data ?? []}
        isLoading={sessionsQuery.isLoading || roomsQuery.isLoading}
        isError={sessionsQuery.isError || roomsQuery.isError}
        rooms={roomsQuery.data ?? []}
        showStaff={showStaff}
      />
    </div>
  );
}
