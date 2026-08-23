import { z } from 'zod';

export interface Room {
  id: string;
  managerId: string;
  name: string;
  deletedAt: string | null;
  deleted: boolean;
  createdAt: string;
}

/** Validate id room ở boundary action. */
export const roomIdSchema = z.string().uuid('ID phòng không hợp lệ.');

export const createRoomSchema = z.object({
  name: z.string().trim().min(1, 'Tên phòng không được để trống.').max(100, 'Tên phòng tối đa 100 ký tự.'),
});

export const updateRoomSchema = createRoomSchema;

export type CreateRoomInput = z.infer<typeof createRoomSchema>;
export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;

export function normalizeRoom(raw: Record<string, unknown>): Room {
  return {
    id: String(raw.id),
    managerId: String(raw.manager_id),
    name: String(raw.name),
    deletedAt: raw.deleted_at ? String(raw.deleted_at) : null,
    deleted: raw.deleted_at !== null,
    createdAt: String(raw.created_at),
  };
}
