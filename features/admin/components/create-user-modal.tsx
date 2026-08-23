'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { CreateUserForm } from '@/features/admin/components/create-user-form';
import { useUsers } from '@/features/admin/queries';

/** Nút "+ Tạo tài khoản" + Modal trung tâm chứa CreateUserForm (giống pattern rooms/sessions). */
export function CreateUserModal() {
  const [open, setOpen] = useState(false);
  const usersQuery = useUsers();
  const managers = (usersQuery.data ?? []).filter((u) => u.role === 'manager' && u.status === 'active');

  return (
    <>
      <Button onClick={() => setOpen(true)}>+ Tạo tài khoản</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="TẠO TÀI KHOẢN">
        <CreateUserForm managers={managers} onDone={() => setOpen(false)} />
      </Modal>
    </>
  );
}
