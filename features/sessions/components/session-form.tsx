'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useState, useTransition } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSessionSchema } from '@/features/sessions/types';
import type { Session } from '@/features/sessions/types';
import { createSession, updateSession } from '@/features/sessions/actions';
import type { Room } from '@/features/rooms/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import { OverlapWarning } from '@/features/sessions/components/overlap-warning';
import type { RawSessionLike } from '@/features/sessions/types';

type SessionFormValues = {
  roomId: string;
  date: string;
  startTime: string;
  endTime: string;
};

interface SessionFormProps {
  rooms: Room[];
  session?: Session; // có = chế độ sửa
  onDone?: () => void;
}

export function SessionForm({ rooms, session, onDone }: SessionFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [overlaps, setOverlaps] = useState<RawSessionLike[]>([]);

  // Chế độ tạo mới (không có session) khi overlap → vẫn lưu, nhưng đóng form + toast cảnh báo.
  // Chế độ sửa (có session) → giữ form mở + hiện danh sách trùng.
  const closeOnOverlap = !session;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SessionFormValues>({
    resolver: zodResolver(createSessionSchema),
    defaultValues: session
      ? {
          roomId: session.roomId,
          date: session.date,
          startTime: session.startTime,
          endTime: session.endTime,
        }
      : { roomId: rooms[0]?.id ?? '', date: '', startTime: '', endTime: '' },
  });

  const mutation = useMutation({
    mutationFn: async (values: SessionFormValues) => {
      if (session) {
        return updateSession(session.id, values);
      }
      return createSession(values);
    },
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      const resultOverlaps = result.overlaps as RawSessionLike[];
      setOverlaps(resultOverlaps);
      if (resultOverlaps.length > 0) {
        toast(`Đã lưu. Cảnh báo trùng lịch với ${resultOverlaps.length} phiên.`);
        queryClient.invalidateQueries({ queryKey: queryKeys.sessions() });
        // Create: đóng modal (toast đã cảnh báo). Edit: giữ form mở + hiện danh sách trùng.
        if (closeOnOverlap) {
          onDone?.();
        }
      } else {
        toast(session ? 'Đã cập nhật phiên.' : 'Đã tạo phiên mới.');
        queryClient.invalidateQueries({ queryKey: queryKeys.sessions() });
        onDone?.();
      }
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(() => {
      mutation.mutate(values);
    });
  });

  const activeRooms = rooms.filter((r) => !r.deleted);

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Phòng live</label>
        <Select {...register('roomId')}>
          {activeRooms.length === 0 ? (
            <option value="">Chưa có phòng nào</option>
          ) : (
            activeRooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))
          )}
        </Select>
        {errors.roomId ? <p className="mt-1 font-mono text-xs text-ink">{errors.roomId.message}</p> : null}
      </div>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Ngày</label>
        <Input type="date" {...register('date')} />
        {errors.date ? <p className="mt-1 font-mono text-xs text-ink">{errors.date.message}</p> : null}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Bắt đầu</label>
          <Input type="time" {...register('startTime')} />
          {errors.startTime ? <p className="mt-1 font-mono text-xs text-ink">{errors.startTime.message}</p> : null}
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Kết thúc</label>
          <Input type="time" {...register('endTime')} />
          {errors.endTime ? <p className="mt-1 font-mono text-xs text-ink">{errors.endTime.message}</p> : null}
        </div>
      </div>
      {errors.root ? <p className="font-mono text-xs text-ink">✕ {errors.root.message}</p> : null}
      <Button type="submit" disabled={isPending || activeRooms.length === 0} className="w-full">
        {isPending ? 'Đang lưu...' : session ? 'Cập nhật phiên' : 'Tạo phiên'}
      </Button>
      {overlaps.length > 0 ? <OverlapWarning overlaps={overlaps} /> : null}
    </form>
  );
}
