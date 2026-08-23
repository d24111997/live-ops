'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { queryKeys } from '@/lib/query-keys';
import { setUserStatusAction } from '@/features/admin/actions';
import type { UserRow } from '@/features/admin/types';

interface ToggleUserStatusModalProps {
  user: UserRow;
  onClose: () => void;
}

/** Dialog xác nhận khoá/mở khoá account — thay nút Khoá/Mở khoá trực tiếp. */
export function ToggleUserStatusModal({ user, onClose }: ToggleUserStatusModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const disable = user.status === 'active';
  const nextStatus: 'active' | 'disabled' = disable ? 'disabled' : 'active';

  const mutation = useMutation({
    mutationFn: () => setUserStatusAction({ userId: user.id, status: nextStatus }),
    onSuccess: (result) => {
      if (!result.ok) {
        toast(result.error, 'error');
        return;
      }
      toast(disable ? 'Đã khoá tài khoản.' : 'Đã mở khoá tài khoản.');
      queryClient.invalidateQueries({ queryKey: queryKeys.users() });
      onClose();
    },
  });

  return (
    <Modal open onClose={onClose} title={disable ? 'KHOÁ TÀI KHOẢN' : 'MỞ KHOÁ TÀI KHOẢN'}>
      <div className="space-y-4">
        <p className="font-mono text-sm text-ink">
          {disable ? 'Khoá tài khoản' : 'Mở khoá tài khoản'}{' '}
          <span className="font-bold">
            {user.displayName} ({user.email})
          </span>
          ?
        </p>
        {disable ? (
          <p className="font-mono text-xs text-grey">
            Người dùng bị khoá sẽ không thể đăng nhập hoặc thao tác cho đến khi được mở khoá.
          </p>
        ) : (
          <p className="font-mono text-xs text-grey">Người dùng sẽ đăng nhập và thao tác bình thường trở lại.</p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Thôi
          </Button>
          <Button variant={disable ? 'danger' : 'outline'} disabled={mutation.isPending} onClick={() => mutation.mutate()}>
            {mutation.isPending ? 'Đang xử lý...' : disable ? 'Khoá' : 'Mở khoá'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
