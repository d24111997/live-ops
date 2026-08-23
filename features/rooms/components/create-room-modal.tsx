'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { RoomForm } from '@/features/rooms/components/room-form';

/** Nút "+ Thêm phòng" + Modal trung tâm chứa RoomForm (giống CreateSessionModal). */
export function CreateRoomModal() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Thêm phòng</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="THÊM PHÒNG MỚI">
        <RoomForm onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}
