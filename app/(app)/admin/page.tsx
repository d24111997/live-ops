import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';

export default async function AdminPage() {
  await requirePageUser(['admin']);
  return <PageHeader title="Tài khoản" description="Quản lý tài khoản hệ thống" />;
}
