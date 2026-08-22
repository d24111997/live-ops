import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';

export default async function SessionsPage() {
  await requirePageUser(['staff', 'manager']);
  return <PageHeader title="Phiên live" description="Lịch phiên live" />;
}
