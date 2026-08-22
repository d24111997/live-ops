import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';
import { SessionsPageView } from '@/features/sessions/components/sessions-page-view';

export default async function SessionsPage() {
  const user = await requirePageUser(['staff', 'manager']);
  return (
    <>
      <PageHeader
        title="Phiên live"
        description={user.role === 'manager' ? 'Toàn đội — thao tác được trên mọi phiên' : 'Lịch phiên live của bạn'}
      />
      <SessionsPageView showStaff={user.role === 'manager'} canCreate={user.role === 'staff'} />
    </>
  );
}
