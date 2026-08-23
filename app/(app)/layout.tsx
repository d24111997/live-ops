import { requirePageUser } from '@/features/auth/lib/guards';
import { AppShell } from '@/components/layout/app-shell';
import { QueryProvider } from '@/components/providers/query-provider';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  // requirePageUser: chưa login → /login; disabled → /login?error=disabled; sai role → ROLE_HOME.
  const user = await requirePageUser();

  return (
    <QueryProvider>
      <AppShell user={user}>{children}</AppShell>
    </QueryProvider>
  );
}
