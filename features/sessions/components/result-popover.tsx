'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, Controller } from 'react-hook-form';
import { useTransition } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { Session } from '@/features/sessions/types';
import { completeSession, updateSessionResult } from '@/features/sessions/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import { formatNumberInput } from '@/lib/formatters';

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

export function ResultPopover({ session, mode, onClose }: ResultPopoverProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const {
    control,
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

  /** Format số theo kiểu Việt khi hiển thị: chỉ giữ chữ số + dấu chấm phân cách nghìn. */
  const formatDisplay = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    return digits ? formatNumberInput(Number(digits)) : '';
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'complete' ? 'NHẬP KẾT QUẢ + HOÀN THÀNH' : 'SỬA KẾT QUẢ'}
    >
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Doanh thu (₫)</label>
          <Controller
            name="revenue"
            control={control}
            render={({ field }) => (
              <Input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={formatDisplay(field.value)}
                onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ''))}
              />
            )}
          />
          {errors.revenue ? <p className="mt-1 font-mono text-xs text-ink">{errors.revenue.message}</p> : null}
        </div>
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Số đơn</label>
          <Controller
            name="orders"
            control={control}
            render={({ field }) => (
              <Input
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={formatDisplay(field.value)}
                onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ''))}
              />
            )}
          />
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
    </Modal>
  );
}
