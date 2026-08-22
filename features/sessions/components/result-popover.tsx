'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTransition } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { completeSession, updateSessionResult } from '@/features/sessions/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover } from '@/components/ui/popover';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';

type ResultFormValues = { revenue: string; orders: string };

/** Schema form client: input dạng chuỗi, convert sang số khi submit. */
const resultFormSchema = z.object({
  revenue: z
    .string()
    .min(1, 'Vui lòng nhập doanh thu.')
    .regex(/^\d+$/, 'Doanh thu phải là số nguyên ≥ 0.'),
  orders: z
    .string()
    .min(1, 'Vui lòng nhập số đơn.')
    .regex(/^\d+$/, 'Số đơn phải là số nguyên ≥ 0.'),
});

interface ResultPopoverProps {
  session: Session;
  mode: 'complete' | 'edit';
  onClose: () => void;
}

interface Session {
  id: string;
  revenue: number;
  orders: number;
}

export function ResultPopover({ session, mode, onClose }: ResultPopoverProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResultFormValues>({
    resolver: zodResolver(resultFormSchema),
    defaultValues: {
      revenue: mode === 'edit' ? String(session.revenue) : '',
      orders: mode === 'edit' ? String(session.orders) : '',
    },
  });

  const mutation = useMutation({
    mutationFn: async (values: ResultFormValues) => {
      const parsed = resultFormSchema.parse(values);
      const payload = { revenue: Number(parsed.revenue), orders: Number(parsed.orders) };
      return mode === 'complete'
        ? completeSession(session.id, payload)
        : updateSessionResult(session.id, payload);
    },
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast(mode === 'complete' ? 'Đã hoàn thành phiên.' : 'Đã cập nhật kết quả.');
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions() });
      onClose();
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(() => mutation.mutate(values));
  });

  return (
    <Popover className="w-[16rem]">
      <div className="mb-2 font-mono text-xs font-bold text-ink">
        {mode === 'complete' ? 'NHẬP KẾT QUẢ + HOÀN THÀNH' : 'SỬA KẾT QUẢ'}
      </div>
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Doanh thu (₫)</label>
          <Input type="number" min={0} placeholder="0" {...register('revenue')} />
          {errors.revenue ? <p className="mt-1 font-mono text-xs text-ink">{errors.revenue.message}</p> : null}
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Số đơn</label>
          <Input type="number" min={0} step={1} placeholder="0" {...register('orders')} />
          {errors.orders ? <p className="mt-1 font-mono text-xs text-ink">{errors.orders.message}</p> : null}
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={isPending} className="flex-1">
            {isPending ? 'Đang lưu...' : mode === 'complete' ? 'Hoàn thành' : 'Lưu'}
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </form>
    </Popover>
  );
}
