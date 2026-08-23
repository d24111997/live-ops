'use client';

import { useState } from 'react';
import type { Room } from '@/features/rooms/types';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { EditRoomModal } from '@/features/rooms/components/edit-room-modal';
import { DeleteRoomModal } from '@/features/rooms/components/delete-room-modal';

export function RoomsTable({ rooms, isLoading, isError }: { rooms: Room[]; isLoading: boolean; isError: boolean }) {
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [deletingRoom, setDeletingRoom] = useState<Room | null>(null);

  if (isLoading) {
    return (
      <div className="border border-ink p-4">
        <Spinner />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="border border-ink p-4 font-mono text-sm text-ink">
        ✕ Không tải được dữ liệu. Vui lòng thử lại.
      </div>
    );
  }

  if (rooms.length === 0) {
    return <EmptyState>Chưa có phòng nào.</EmptyState>;
  }

  return (
    <>
      <Table className="table-fixed">
        <THead>
          <TR>
            <TH className="w-[50%]">Tên phòng</TH>
            <TH className="w-[25%]">Trạng thái</TH>
            <TH className="w-[25%] text-right">Thao tác</TH>
          </TR>
        </THead>
        <TBody>
          {rooms.map((room) => (
            <TR key={room.id} className={room.deleted ? 'opacity-60' : ''}>
              <TD>{room.name}</TD>
              <TD>
                {room.deleted ? (
                  <span className="font-mono text-xs text-grey">Đã xoá</span>
                ) : (
                  <span className="font-mono text-xs text-ink">Hoạt động</span>
                )}
              </TD>
              <TD className="text-right">
                {room.deleted ? null : (
                  <div className="flex items-center justify-end gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setEditingRoom(room)}>
                      Sửa
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => setDeletingRoom(room)}>
                      Xoá
                    </Button>
                  </div>
                )}
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>

      {editingRoom ? (
        <EditRoomModal room={editingRoom} open onClose={() => setEditingRoom(null)} />
      ) : null}
      {deletingRoom ? (
        <DeleteRoomModal room={deletingRoom} open onClose={() => setDeletingRoom(null)} />
      ) : null}
    </>
  );
}
