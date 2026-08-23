'use client';

import { useUsers } from '@/features/admin/queries';
import { UsersTable } from '@/features/admin/components/users-table';
import { CreateUserForm } from '@/features/admin/components/create-user-form';

export function AdminPageView() {
  const usersQuery = useUsers();
  const users = usersQuery.data ?? [];
  const managers = users.filter((u) => u.role === 'manager' && u.status === 'active');

  return (
    <div className="grid gap-4 lg:grid-cols-[20rem_1fr]">
      <div className="border border-ink bg-paper p-4 shadow-[4px_4px_0_0_#0a0a0a]">
        <div className="mb-3 font-mono text-xs font-bold text-ink">TẠO TÀI KHOẢN</div>
        <CreateUserForm managers={managers} />
      </div>
      <div>
        <UsersTable
          users={users}
          isLoading={usersQuery.isLoading}
          isError={usersQuery.isError}
          managers={managers}
        />
      </div>
    </div>
  );
}
