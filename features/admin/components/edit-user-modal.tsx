'use client';

import { Modal } from '@/components/ui/modal';
import { EditUserForm } from '@/features/admin/components/edit-user-form';
import type { UserRow } from '@/features/admin/types';

interface EditUserModalProps {
  user: UserRow;
  managers: UserRow[];
  onClose: () => void;
}

/** Modal sửa tài khoản — thay inline expand row. */
export function EditUserModal({ user, managers, onClose }: EditUserModalProps) {
  return (
    <Modal open onClose={onClose} title={`SỬA TÀI KHOẢN — ${user.email}`}>
      <EditUserForm user={user} managers={managers} onDone={onClose} />
    </Modal>
  );
}
