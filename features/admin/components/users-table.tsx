'use client';

import { useState } from 'react';
import type { UserRow } from '@/features/admin/types';
import { ACCOUNT_STATUS_LABEL, ROLE_LABEL } from '@/lib/constants';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { EditUserModal } from '@/features/admin/components/edit-user-modal';
import { ToggleUserStatusModal } from '@/features/admin/components/toggle-user-status-modal';

interface UsersTableProps {
  users: UserRow[];
  isLoading: boolean;
  isError: boolean;
  managers: UserRow[];
}

export function UsersTable({ users, isLoading, isError, managers }: UsersTableProps) {
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [togglingUser, setTogglingUser] = useState<UserRow | null>(null);

  if (isLoading) {
    return (
      <div className="border border-ink p-4">
        <Spinner />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="border border-ink p-4 font-mono text-sm text-ink">
        ✕ Không tải được dữ liệu. Vui lòng thử lại.
      </div>
    );
  }

  if (users.length === 0) {
    return <EmptyState>Chưa có tài khoản nào.</EmptyState>;
  }

  return (
    <>
      <Table className="table-fixed">
        <THead>
          <TR>
            <TH className="w-[20%]">Tên</TH>
            <TH className="w-[20%]">Email</TH>
            <TH className="w-[15%]">Vai trò</TH>
            <TH className="w-[15%]">Quản lý</TH>
            <TH className="w-[15%]">Trạng thái</TH>
            <TH className="w-[15%] text-right">Thao tác</TH>
          </TR>
        </THead>
        <TBody>
          {users.map((user) => (
            <TR key={user.id} className={cn(user.status === 'disabled' && 'opacity-60')}>
              <TD className="font-semibold">{user.displayName}</TD>
              <TD>
                <span className="block truncate" title={user.email}>
                  {user.email}
                </span>
              </TD>
              <TD>{ROLE_LABEL[user.role]}</TD>
              <TD>{user.managerName ?? '—'}</TD>
              <TD>
                <span className={cn('font-mono text-xs', user.status === 'disabled' ? 'text-grey' : 'text-ink')}>
                  {ACCOUNT_STATUS_LABEL[user.status]}
                </span>
              </TD>
              <TD className="text-right">
                <div className="flex flex-wrap items-center justify-end gap-1">
                  <Button size="sm" variant="outline" onClick={() => setEditingUser(user)}>
                    Sửa
                  </Button>
                  {user.status === 'active' ? (
                    <Button size="sm" variant="danger" onClick={() => setTogglingUser(user)}>
                      Khoá
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => setTogglingUser(user)}>
                      Mở khoá
                    </Button>
                  )}
                </div>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>

      {editingUser ? (
        <EditUserModal user={editingUser} managers={managers} onClose={() => setEditingUser(null)} />
      ) : null}
      {togglingUser ? (
        <ToggleUserStatusModal user={togglingUser} onClose={() => setTogglingUser(null)} />
      ) : null}
    </>
  );
}
