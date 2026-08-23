'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTransition } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import type { UserRow } from '@/features/admin/types';
import { updateUserAction } from '@/features/admin/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';

type EditUserFormValues = {
  displayName: string;
  managerId: string;
  password: string;
};

/** Schema form client (userId do action bổ sung) — input từ form: string, chuẩn hoá ở action. */
const editUserFormSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Tên hiển thị không được để trống.')
    .max(100, 'Tên hiển thị tối đa 100 ký tự.'),
  managerId: z.string(),
  password: z.string(),
});

interface EditUserFormProps {
  user: UserRow;
  managers: UserRow[];
  onDone: () => void;
}

/** Form sửa account (inline expand row): tên hiển thị + chuyển manager (staff) + reset password. */
export function EditUserForm({ user, managers, onDone }: EditUserFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserFormSchema),
    defaultValues: {
      displayName: user.displayName,
      managerId: user.managerId ?? '',
      password: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: EditUserFormValues) =>
      updateUserAction({
        userId: user.id,
        displayName: values.displayName,
        managerId: user.role === 'staff' ? values.managerId : undefined,
        password: values.password,
      }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã cập nhật tài khoản.');
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      onDone();
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(() => mutation.mutate(values));
  });

  return (
    <div className="space-y-3">
      <div className="font-mono text-xs font-bold text-ink">SỬA TÀI KHOẢN — {user.email}</div>
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Tên hiển thị</label>
          <Input {...register('displayName')} />
          {errors.displayName ? <p className="mt-1 font-mono text-xs text-ink">{errors.displayName.message}</p> : null}
        </div>
        {user.role === 'staff' ? (
          <div>
            <label className="mb-1 block font-mono text-xs font-semibold text-ink">Quản lý chủ quản</label>
            <Select {...register('managerId')}>
              <option value="">— Giữ nguyên —</option>
              {managers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName} ({m.email})
                </option>
              ))}
            </Select>
            {errors.managerId ? <p className="mt-1 font-mono text-xs text-ink">{errors.managerId.message}</p> : null}
          </div>
        ) : null}
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Mật khẩu mới</label>
          <PasswordInput placeholder="Để trống nếu không đổi" {...register('password')} />
          {errors.password ? <p className="mt-1 font-mono text-xs text-ink">{errors.password.message}</p> : null}
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? 'Đang lưu...' : 'Lưu'}
          </Button>
          <Button type="button" variant="outline" onClick={onDone}>
            Huỷ
          </Button>
        </div>
      </form>
    </div>
  );
}
