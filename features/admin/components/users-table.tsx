'use client';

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

export function UsersTable({ users, isLoading, isError }: { users: UserRow[]; isLoading: boolean; isError: boolean }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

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
          <TH>Email</TH>
          <TH>Vai trò</TH>
          <TH>Quản lý</TH>
          <TH>Trạng thái</TH>
          <TH className="text-right">Thao tác</TH>
        </TR>
      </THead>
      <TBody>
        {users.map((user) => (
          <TR key={user.id} className={cn(user.status === 'disabled' && 'opacity-60')}>
            <TD>{user.email}</TD>
            <TD>{ROLE_LABEL[user.role]}</TD>
            <TD>{user.managerName ?? '—'}</TD>
            <TD>
              <span className={cn('font-mono text-xs', user.status === 'disabled' ? 'text-grey' : 'text-ink')}>
                {ACCOUNT_STATUS_LABEL[user.status]}
              </span>
            </TD>
            <TD className="text-right">
              {user.status === 'active' ? (
                <Button
                  size="sm"
                  variant="danger"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ userId: user.id, status: 'disabled' })}
                >
                  Khoá
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={statusMutation.isPending}
                  onClick={() => statusMutation.mutate({ userId: user.id, status: 'active' })}
                >
                  Mở khoá
                </Button>
              )}
            </TD>
          </TR>
        ))}
      </TBody>
    </Table>
  );
}
