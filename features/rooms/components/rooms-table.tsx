'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { Room } from '@/features/rooms/types';
import { softDeleteRoom, updateRoom } from '@/features/rooms/actions';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';

export function RoomsTable({ rooms, isLoading, isError }: { rooms: Room[]; isLoading: boolean; isError: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: queryKeys.rooms() });

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => updateRoom(id, { name }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã sửa tên phòng.');
      setEditingId(null);
      invalidate();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => softDeleteRoom(id),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã xoá phòng (xoá mềm). Phiên cũ vẫn giữ dữ liệu.');
      setConfirmDeleteId(null);
      invalidate();
    },
  });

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
    <Table>
      <THead>
        <TR>
          <TH>Tên phòng</TH>
          <TH>Trạng thái</TH>
          <TH className="text-right">Thao tác</TH>
        </TR>
      </THead>
      <TBody>
        {rooms.map((room) => (
          <TR key={room.id} className={room.deleted ? 'opacity-60' : ''}>
            <TD>
              {editingId === room.id ? (
                <div className="flex items-center gap-2">
                  <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-[16rem]" />
                  <Button
                    size="sm"
                    disabled={renameMutation.isPending}
                    onClick={() => renameMutation.mutate({ id: room.id, name: editName })}
                  >
                    Lưu
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                    Thôi
                  </Button>
                </div>
              ) : (
                room.name
              )}
            </TD>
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
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setEditingId(room.id);
                      setEditName(room.name);
                    }}
                  >
                    Sửa
                  </Button>
                  {confirmDeleteId === room.id ? (
                    <span className="flex items-center gap-1">
                      <span className="font-mono text-xs text-grey">Chắc chắn?</span>
                      <Button
                        size="sm"
                        variant="danger"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(room.id)}
                      >
                        Xoá ✕
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                        Thôi
                      </Button>
                    </span>
                  ) : (
                    <Button size="sm" variant="danger" onClick={() => setConfirmDeleteId(room.id)}>
                      Xoá
                    </Button>
                  )}
                </div>
              )}
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
