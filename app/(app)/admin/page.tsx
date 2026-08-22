import { requirePageUser } from '@/features/auth/lib/guards';
import { PageHeader } from '@/components/layout/page-header';
import { AdminPageView } from '@/features/admin/components/admin-page-view';

export default async function AdminPage() {
  await requirePageUser(['admin']);
  return (
    <>
      <PageHeader title="Tài khoản" description="Quản lý tài khoản hệ thống" />
      <AdminPageView />
    </>
  );
}
