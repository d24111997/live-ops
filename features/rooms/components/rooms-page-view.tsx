'use client';

import { useRooms } from '@/features/rooms/queries';
import { RoomForm } from '@/features/rooms/components/room-form';
import { RoomsTable } from '@/features/rooms/components/rooms-table';

export function RoomsPageView() {
  const roomsQuery = useRooms();

  return (
    <div className="space-y-4">
      <RoomForm />
      <RoomsTable
        rooms={roomsQuery.data ?? []}
        isLoading={roomsQuery.isLoading}
        isError={roomsQuery.isError}
      />
    </div>
  );
}
