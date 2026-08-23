import { z } from 'zod';

export type SessionStatus = 'scheduled' | 'live' | 'completed' | 'cancelled';

export interface SessionRoomRef {
  id: string;
  name: string;
  deletedAt: string | null;
  deleted: boolean;
}

export interface SessionStaffRef {
  id: string;
  displayName: string;
}

/** Session chuẩn hoá (camelCase) dùng toàn app. */
export interface Session {
  id: string;
  roomId: string;
  staffId: string;
  date: string; // 'YYYY-MM-DD'
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  status: SessionStatus;
  revenue: number;
  orders: number;
  createdAt: string;
  updatedAt: string;
  room?: SessionRoomRef;
  staff?: SessionStaffRef;
}

const TIME_REGEX = /^\d{2}:\d{2}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/** Validate id session ở boundary action. */
export const sessionIdSchema = z.string().uuid('ID phiên không hợp lệ.');

/** Schema tạo session (staff tự tạo, staffId từ user đăng nhập). */
export const createSessionSchema = z
  .object({
    roomId: z.string().uuid('Phòng không hợp lệ.'),
    date: z.string().regex(DATE_REGEX, 'Ngày không hợp lệ.'),
    startTime: z.string().regex(TIME_REGEX, 'Giờ bắt đầu không hợp lệ.'),
    endTime: z.string().regex(TIME_REGEX, 'Giờ kết thúc không hợp lệ.'),
  })
  .refine((v) => v.endTime > v.startTime, {
    message: 'Giờ kết thúc phải sau giờ bắt đầu.',
    path: ['endTime'],
  });

export type CreateSessionInput = z.infer<typeof createSessionSchema>;

/** Schema cập nhật thông tin session (chỉ SCHEDULED). */
export const updateSessionSchema = createSessionSchema;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;

/** Schema nhập/sửa kết quả. */
export const sessionResultSchema = z.object({
  revenue: z.coerce.number({ message: 'Doanh thu phải là số.' }).min(0, 'Doanh thu phải ≥ 0.'),
  orders: z.coerce
    .number({ message: 'Số đơn phải là số.' })
    .int('Số đơn phải là số nguyên.')
    .min(0, 'Số đơn phải ≥ 0.'),
});

export type SessionResultInput = z.infer<typeof sessionResultSchema>;

/** Map raw row (snake_case) → Session (camelCase). */
export function normalizeSession(raw: Record<string, unknown>): Session {
  const roomRaw = raw.room as Record<string, unknown> | null | undefined;
  const staffRaw = raw.staff as Record<string, unknown> | null | undefined;
  return {
    id: String(raw.id),
    roomId: String(raw.room_id),
    staffId: String(raw.staff_id),
    date: String(raw.date),
    startTime: String(raw.start_time).slice(0, 5),
    endTime: String(raw.end_time).slice(0, 5),
    status: raw.status as SessionStatus,
    revenue: Number(raw.revenue ?? 0),
    orders: Number(raw.orders ?? 0),
    createdAt: String(raw.created_at),
    updatedAt: String(raw.updated_at),
    room: roomRaw
      ? {
          id: String(roomRaw.id),
          name: String(roomRaw.name),
          deletedAt: roomRaw.deleted_at ? String(roomRaw.deleted_at) : null,
          deleted: roomRaw.deleted_at !== null,
        }
      : undefined,
    staff: staffRaw
      ? {
          id: String(staffRaw.id),
          displayName: String(staffRaw.display_name ?? ''),
        }
      : undefined,
  };
}

/** Raw session (không join) dùng cho overlap check server-side. */
export interface RawSessionLike {
  id: string;
  room_id: string;
  staff_id: string;
  date: string;
  start_time: string;
  end_time: string;
  status: SessionStatus;
}
