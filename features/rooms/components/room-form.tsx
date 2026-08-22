'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTransition } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createRoomSchema } from '@/features/rooms/types';
import { createRoom } from '@/features/rooms/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';

type RoomFormValues = { name: string };

export function RoomForm({ onDone }: { onDone?: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<RoomFormValues>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: { name: '' },
  });

  const mutation = useMutation({
    mutationFn: (values: RoomFormValues) => createRoom(values),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã tạo phòng mới.');
      reset();
      queryClient.invalidateQueries({ queryKey: queryKeys.rooms() });
      onDone?.();
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(() => mutation.mutate(values));
  });

  return (
    <form onSubmit={onSubmit} className="flex items-end gap-2" noValidate>
      <div className="flex-1">
        <label htmlFor="room-name" className="mb-1 block font-mono text-xs font-semibold text-ink">
          Tên phòng
        </label>
        <Input id="room-name" placeholder="VD: Phòng Live 1" {...register('name')} />
        {errors.name ? <p className="mt-1 font-mono text-xs text-ink">{errors.name.message}</p> : null}
      </div>
      <Button type="submit" disabled={isPending}>
        {isPending ? 'Đang tạo...' : '+ Thêm phòng'}
      </Button>
    </form>
  );
}
