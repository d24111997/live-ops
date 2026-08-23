'use client';

import { useUsers } from '@/features/admin/queries';
import { UsersTable } from '@/features/admin/components/users-table';

export function AdminPageView() {
  const usersQuery = useUsers();
  const users = usersQuery.data ?? [];
  const managers = users.filter((u) => u.role === 'manager' && u.status === 'active');

  return (
    <UsersTable
      users={users}
      isLoading={usersQuery.isLoading}
      isError={usersQuery.isError}
      managers={managers}
    />
  );
}
