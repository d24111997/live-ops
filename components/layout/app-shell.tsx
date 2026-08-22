'use client';

import { logoutAction } from '@/features/auth/actions';
import { ROLE_LABEL } from '@/lib/constants';
import type { CurrentUser } from '@/features/auth/types';
import { Button } from '@/components/ui/button';
import { NavLinks } from '@/components/layout/nav-links';

export function AppShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="border-b border-ink bg-paper">
        <div className="mx-auto flex max-w-[80rem] flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-ink">metub-live-ops</span>
            <NavLinks role={user.role} />
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-grey">
              {user.displayName ?? user.email} · {ROLE_LABEL[user.role]}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await logoutAction();
              }}
            >
              Đăng xuất
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[80rem] flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
