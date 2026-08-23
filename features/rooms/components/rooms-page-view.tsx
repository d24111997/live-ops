'use client';

import { useRooms } from '@/features/rooms/queries';
import { RoomsTable } from '@/features/rooms/components/rooms-table';

export function RoomsPageView() {
  const roomsQuery = useRooms();

  return (
    <div className="space-y-4">
      <RoomsTable
        rooms={roomsQuery.data ?? []}
        isLoading={roomsQuery.isLoading}
        isError={roomsQuery.isError}
      />
    </div>
  );
}
