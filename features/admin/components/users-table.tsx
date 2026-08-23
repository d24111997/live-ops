'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UserRow } from '@/features/admin/types';
import { setUserStatusAction } from '@/features/admin/actions';
import { ACCOUNT_STATUS_LABEL, ROLE_LABEL } from '@/lib/constants';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import { cn } from '@/lib/utils';
import { EditUserForm } from '@/features/admin/components/edit-user-form';

interface UsersTableProps {
  users: UserRow[];
  isLoading: boolean;
  isError: boolean;
  managers: UserRow[];
}

interface FragmentRowProps {
  user: UserRow;
  managers: UserRow[];
  editing: boolean;
  statusPending: boolean;
  onEdit: () => void;
  onCloseEdit: () => void;
  onToggleStatus: (status: 'active' | 'disabled') => void;
}

/** Một user row + inline expand form khi editing. */
function FragmentRow({ user, managers, editing, statusPending, onEdit, onCloseEdit, onToggleStatus }: FragmentRowProps) {
  return (
    <>
      <TR className={cn(user.status === 'disabled' && 'opacity-60')}>
        <TD className="font-semibold">{user.displayName}</TD>
        <TD>{user.email}</TD>
        <TD>{ROLE_LABEL[user.role]}</TD>
        <TD>{user.managerName ?? '—'}</TD>
        <TD>
          <span className={cn('font-mono text-xs', user.status === 'disabled' ? 'text-grey' : 'text-ink')}>
            {ACCOUNT_STATUS_LABEL[user.status]}
          </span>
        </TD>
        <TD className="text-right">
          <div className="flex items-center justify-end gap-1">
            <Button size="sm" variant="outline" onClick={onEdit}>
              {editing ? 'Đóng' : 'Sửa'}
            </Button>
            {user.status === 'active' ? (
              <Button size="sm" variant="danger" disabled={statusPending} onClick={() => onToggleStatus('disabled')}>
                Khoá
              </Button>
            ) : (
              <Button size="sm" variant="outline" disabled={statusPending} onClick={() => onToggleStatus('active')}>
                Mở khoá
              </Button>
            )}
          </div>
        </TD>
      </TR>
      {editing ? (
        <TR>
          <TD colSpan={6} className="border-t-0 bg-ash/50 p-2">
            <EditUserForm user={user} managers={managers} onDone={onCloseEdit} />
          </TD>
        </TR>
      ) : null}
    </>
  );
}

export function UsersTable({ users, isLoading, isError, managers }: UsersTableProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);

  const statusMutation = useMutation({
    mutationFn: ({ userId, status }: { userId: string; status: 'active' | 'disabled' }) =>
      setUserStatusAction({ userId, status }),
    onSuccess: (result, vars) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast(vars.status === 'disabled' ? 'Đã khoá tài khoản.' : 'Đã mở khoá tài khoản.');
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
    },
  });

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
    <Table>
      <THead>
        <TR>
          <TH>Tên</TH>
          <TH>Email</TH>
          <TH>Vai trò</TH>
          <TH>Quản lý</TH>
          <TH>Trạng thái</TH>
          <TH className="text-right">Thao tác</TH>
        </TR>
      </THead>
      <TBody>
        {users.map((user) => (
          <FragmentRow
            key={user.id}
            user={user}
            managers={managers}
            editing={editingId === user.id}
            statusPending={statusMutation.isPending}
            onEdit={() => setEditingId(editingId === user.id ? null : user.id)}
            onCloseEdit={() => setEditingId(null)}
            onToggleStatus={(status) => statusMutation.mutate({ userId: user.id, status })}
          />
        ))}
      </TBody>
    </Table>
  );
}
