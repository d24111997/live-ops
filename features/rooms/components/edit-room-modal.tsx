'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import { updateRoomSchema } from '@/features/rooms/types';
import { updateRoom } from '@/features/rooms/actions';
import type { Room } from '@/features/rooms/types';

interface EditRoomModalProps {
  room: Room;
  open: boolean;
  onClose: () => void;
}

type EditRoomFormValues = { name: string };

/** Modal sửa tên phòng — thay inline form trong bảng. */
export function EditRoomModal({ room, open, onClose }: EditRoomModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditRoomFormValues>({
    resolver: zodResolver(updateRoomSchema),
    defaultValues: { name: room.name },
  });

  // Đồng bộ lại giá trị mỗi khi mở modal (room khác / tên đã đổi).
  useEffect(() => {
    if (open) reset({ name: room.name });
  }, [open, room, reset]);

  const mutation = useMutation({
    mutationFn: (values: EditRoomFormValues) => updateRoom(room.id, values),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã sửa tên phòng.');
      queryClient.invalidateQueries({ queryKey: queryKeys.rooms() });
      onClose();
    },
  });

  return (
    <Modal open={open} onClose={onClose} title="SỬA PHÒNG">
      <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3" noValidate>
        <div>
          <label htmlFor="edit-room-name" className="mb-1 block font-mono text-xs font-semibold text-ink">
            Tên phòng
          </label>
          <Input id="edit-room-name" {...register('name')} />
          {errors.name ? <p className="mt-1 font-mono text-xs text-ink">{errors.name.message}</p> : null}
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>
            Thôi
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
