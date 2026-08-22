import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';
import { DashboardPageView } from '@/features/dashboard/components/dashboard-page-view';

export default async function DashboardPage() {
  await requirePageUser(['manager']);
  return (
    <>
      <PageHeader title="Tổng quan" description="Tổng hợp phiên live toàn đội" />
      <DashboardPageView />
    </>
  );
}
