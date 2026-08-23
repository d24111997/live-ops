'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTransition } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { createUserAction } from '@/features/admin/actions';
import { ROLE_LABEL } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Select } from '@/components/ui/select';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import type { UserRow } from '@/features/admin/types';

type CreateUserFormValues = {
  email: string;
  password: string;
  displayName: string;
  role: 'admin' | 'manager' | 'staff';
  managerId: string;
};

const createUserFormSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
    password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự.'),
    displayName: z.string().trim().min(1, 'Tên hiển thị không được để trống.').max(100, 'Tên hiển thị tối đa 100 ký tự.'),
    role: z.enum(['admin', 'manager', 'staff']),
    managerId: z.string(),
  })
  .superRefine((value, ctx) => {
    if (value.role === 'staff' && !value.managerId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Nhân viên phải chọn quản lý.',
        path: ['managerId'],
      });
    }
  });

export function CreateUserForm({ managers, onDone }: { managers: UserRow[]; onDone?: () => void }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: { email: '', password: '', displayName: '', role: 'staff', managerId: '' },
  });

  const role = watch('role');

  const mutation = useMutation({
    mutationFn: (values: CreateUserFormValues) =>
      createUserAction({
        email: values.email,
        password: values.password,
        displayName: values.displayName,
        role: values.role,
        managerId: values.role === 'staff' ? values.managerId : undefined,
      }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast('Đã tạo tài khoản mới.');
      reset();
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      onDone?.();
    },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(() => mutation.mutate(values));
  });

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Email</label>
        <Input type="email" placeholder="email@metub.vn" {...register('email')} />
        {errors.email ? <p className="mt-1 font-mono text-xs text-ink">{errors.email.message}</p> : null}
      </div>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Tên</label>
        <Input placeholder="VD: Nguyễn Văn A" {...register('displayName')} />
        {errors.displayName ? <p className="mt-1 font-mono text-xs text-ink">{errors.displayName.message}</p> : null}
      </div>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Mật khẩu</label>
        <PasswordInput placeholder="Tối thiểu 6 ký tự" {...register('password')} />
        {errors.password ? <p className="mt-1 font-mono text-xs text-ink">{errors.password.message}</p> : null}
      </div>
      <div>
        <label className="mb-1 block font-mono text-xs font-semibold text-ink">Vai trò</label>
        <Select {...register('role')}>
          <option value="staff">{ROLE_LABEL.staff}</option>
          <option value="manager">{ROLE_LABEL.manager}</option>
          <option value="admin">{ROLE_LABEL.admin}</option>
        </Select>
      </div>
      {role === 'staff' ? (
        <div>
          <label className="mb-1 block font-mono text-xs font-semibold text-ink">Quản lý</label>
          <Select {...register('managerId')}>
            <option value="">— Chọn quản lý —</option>
            {managers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.displayName} ({m.email})
              </option>
            ))}
          </Select>
          {errors.managerId ? <p className="mt-1 font-mono text-xs text-ink">{errors.managerId.message}</p> : null}
        </div>
      ) : null}
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? 'Đang tạo...' : '+ Tạo tài khoản'}
      </Button>
    </form>
  );
}
