import type { Metadata } from 'next';
import { LoginForm } from '@/features/auth/components/login-form';

export const metadata: Metadata = {
  title: 'Đăng nhập — metub-live-ops',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4">
      <div className="w-full max-w-[24rem] border border-ink bg-paper font-mono shadow-[4px_4px_0_0_#0a0a0a]">
        <div className="border-b border-ink bg-ash px-4 py-2 font-semibold text-ink">
          metub-live-ops — Đăng nhập
        </div>
        <div className="p-4">
          {error === 'disabled' ? (
            <p className="mb-3 border border-ink bg-ash px-2 py-1.5 font-mono text-xs text-ink">
              ✕ Tài khoản của bạn đã bị khoá. Liên hệ quản trị viên.
            </p>
          ) : null}
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
