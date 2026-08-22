import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';

export default async function RoomsPage() {
  await requirePageUser(['manager']);
  return <PageHeader title="Phòng live" description="Quản lý phòng live của đội" />;
}
