'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { loginAction } from '@/features/auth/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';

const loginFormSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export function LoginForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = handleSubmit((values) => {
    startTransition(async () => {
      const result = await loginAction(values);
      if (!result.ok) {
        setError('root', { message: result.error });
      } else {
        // Redirect xảy ra trong server action; refresh để chắc chắn.
        router.refresh();
      }
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <div>
        <label htmlFor="email" className="mb-1 block font-mono text-xs font-semibold text-ink">
          Email
        </label>
        <Input id="email" type="email" autoComplete="email" placeholder="email@metub.vn" {...register('email')} />
        {errors.email ? <p className="mt-1 font-mono text-xs text-ink">{errors.email.message}</p> : null}
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block font-mono text-xs font-semibold text-ink">
          Mật khẩu
        </label>
        <PasswordInput id="password" autoComplete="current-password" {...register('password')} />
        {errors.password ? <p className="mt-1 font-mono text-xs text-ink">{errors.password.message}</p> : null}
      </div>
      {errors.root ? <p className="font-mono text-xs text-ink">✕ {errors.root.message}</p> : null}
      <Button type="submit" disabled={isPending} className="w-full">
        {isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
      </Button>
    </form>
  );
}
