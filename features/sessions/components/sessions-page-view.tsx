'use client';

import { useState } from 'react';
import { useSessions } from '@/features/sessions/queries';
import { useRooms } from '@/features/rooms/queries';
import { SessionsTable } from '@/features/sessions/components/sessions-table';
import { SessionForm } from '@/features/sessions/components/session-form';
import { Button } from '@/components/ui/button';

export function SessionsPageView({ showStaff, canCreate }: { showStaff: boolean; canCreate: boolean }) {
  const [showCreate, setShowCreate] = useState(false);
  const sessionsQuery = useSessions();
  const roomsQuery = useRooms();

  return (
    <div className="space-y-4">
      {canCreate ? (
        <div className="flex items-center justify-between">
          <Button onClick={() => setShowCreate((v) => !v)}>
            {showCreate ? 'Đóng' : '+ Tạo phiên mới'}
          </Button>
        </div>
      ) : null}

      {canCreate && showCreate ? (
        <div className="max-w-[24rem] border border-ink bg-paper p-4 shadow-[4px_4px_0_0_#0a0a0a]">
          <div className="mb-2 font-mono text-xs font-bold text-ink">TẠO PHIÊN MỚI</div>
          <SessionForm
            rooms={roomsQuery.data ?? []}
            onDone={() => setShowCreate(false)}
          />
        </div>
      ) : null}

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
