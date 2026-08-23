import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';
import { SessionsPageView } from '@/features/sessions/components/sessions-page-view';
import { CreateSessionModal } from '@/features/sessions/components/create-session-modal';

export default async function SessionsPage() {
  const user = await requirePageUser(['staff', 'manager']);
  return (
    <>
      <PageHeader
        title="Phiên live"
        actions={user.role === 'staff' ? <CreateSessionModal /> : undefined}
      />
      <SessionsPageView showStaff={user.role === 'manager'} />
    </>
  );
}
