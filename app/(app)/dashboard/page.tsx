import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';

export default async function DashboardPage() {
  await requirePageUser(['manager']);
  return <PageHeader title="Tổng quan" description="Tổng hợp phiên live toàn đội" />;
}
