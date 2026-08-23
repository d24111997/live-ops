'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import { softDeleteRoom } from '@/features/rooms/actions';
import type { Room } from '@/features/rooms/types';

interface DeleteRoomModalProps {
  room: Room;
  open: boolean;
  onClose: () => void;
}

/** Dialog xác nhận xoá mềm phòng — thay inline "Chắc chắn?" trong bảng. */
export function DeleteRoomModal({ room, open, onClose }: DeleteRoomModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: (id: string) => softDeleteRoom(id),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã xoá phòng (xoá mềm). Phiên cũ vẫn giữ dữ liệu.');
      queryClient.invalidateQueries({ queryKey: queryKeys.rooms() });
      onClose();
    },
  });

  return (
    <Modal open={open} onClose={onClose} title="XOÁ PHÒNG">
      <div className="space-y-4">
        <p className="font-mono text-sm text-ink">
          Xoá phòng <span className="font-bold">{room.name}</span>?
        </p>
        <p className="font-mono text-xs text-grey">
          Phiên live cũ của phòng vẫn giữ dữ liệu và hiển thị tên kèm nhãn &quot;đã xoá&quot;.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Thôi
          </Button>
          <Button variant="danger" disabled={deleteMutation.isPending} onClick={() => deleteMutation.mutate(room.id)}>
            {deleteMutation.isPending ? 'Đang xoá...' : 'Xoá phòng'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
