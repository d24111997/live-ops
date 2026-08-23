'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { SessionForm } from '@/features/sessions/components/session-form';
import { useRooms } from '@/features/rooms/queries';

export function CreateSessionModal() {
  const [open, setOpen] = useState(false);
  const roomsQuery = useRooms();

  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Tạo phiên live</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="TẠO PHIÊN MỚI">
        <SessionForm rooms={roomsQuery.data ?? []} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}
