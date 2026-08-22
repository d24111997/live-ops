/**
 * Seed idempotent — chạy lại không lỗi, không nhân đôi dữ liệu.
 * Cách chạy: pnpm seed (tsx --env-file=.env.local scripts/seed.ts)
 * Yêu cầu: Supabase project + migration 0001_init.sql đã apply + env thật.
 */
import { createScriptClient } from './db';

interface SeedAccount {
  email: string;
  password: string;
  role: 'admin' | 'manager' | 'staff';
  managerEmail?: string;
  displayName: string;
}

const ACCOUNTS: SeedAccount[] = [
  { email: 'admin@metub.vn', password: 'admin123', role: 'admin', displayName: 'Admin Hệ thống' },
  { email: 'manager@metub.vn', password: 'manager123', role: 'manager', displayName: 'Quản lý Đội Live' },
  { email: 'staff1@metub.vn', password: 'staff123', role: 'staff', managerEmail: 'manager@metub.vn', displayName: 'Ngọc (Staff 1)' },
  { email: 'staff2@metub.vn', password: 'staff123', role: 'staff', managerEmail: 'manager@metub.vn', displayName: 'Tuấn (Staff 2)' },
];

const ROOM_NAMES = ['Phòng Live 1', 'Phòng Live 2', 'Phòng Live 3', 'Phòng Hàng hiệu'];

async function main() {
  const supabase = createScriptClient();

  console.log('=== SEED metub-live-ops ===');

  // 1. Users: tìm theo email, tạo nếu chưa có
  const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) throw listError;

  const byEmail = new Map(existingUsers.users.map((u) => [u.email?.toLowerCase(), u]));

  const created: string[] = [];
  const updated: string[] = [];
  const userIds = new Map<string, string>(); // email -> id

  for (const acc of ACCOUNTS) {
    const existing = byEmail.get(acc.email);
    let id: string;
    if (existing) {
      id = existing.id;
      updated.push(acc.email);
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: acc.email,
        password: acc.password,
        email_confirm: true,
        app_metadata: { role: acc.role },
        user_metadata: { display_name: acc.displayName },
      });
      if (error) throw error;
      id = data.user.id;
      created.push(acc.email);
    }
    userIds.set(acc.email, id);
  }

  // 2. Profiles upsert (manager_id của staff cần id manager — set sau khi tạo đủ user)
  const managerId = userIds.get('manager@metub.vn')!;
  for (const acc of ACCOUNTS) {
    const id = userIds.get(acc.email)!;
    const { error } = await supabase
      .from('profiles')
      .upsert(
        {
          id,
          role: acc.role,
          manager_id: acc.role === 'staff' ? managerId : null,
          display_name: acc.displayName,
          status: 'active',
        },
        { onConflict: 'id' },
      );
    if (error) throw error;
  }

  // 3. Rooms: upsert theo (manager_id, name)
  const roomIds = new Map<string, string>(); // name -> id
  for (const name of ROOM_NAMES) {
    const { data: existing } = await supabase
      .from('rooms')
      .select('id')
      .eq('manager_id', managerId)
      .eq('name', name)
      .maybeSingle();

    if (existing) {
      roomIds.set(name, existing.id);
      continue;
    }
    const { data, error } = await supabase
      .from('rooms')
      .insert({ manager_id: managerId, name })
      .select('id')
      .single();
    if (error) throw error;
    roomIds.set(name, data.id);
  }

  // 4. Sessions: upsert theo (staff_id, date, start_time, room_id)
  // Ngày tính theo Asia/Ho_Chi_Minh (không dùng toISOString UTC — lệch ngày 00:00-06:59 VN)
  const staff1Id = userIds.get('staff1@metub.vn')!;
  const staff2Id = userIds.get('staff2@metub.vn')!;

  const toIso = (d: Date) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;
  const today = now;
  const yesterday = new Date(now.getTime() - dayMs);
  const future = (n: number) => new Date(now.getTime() + n * dayMs);

  type SeedSession = {
    staffId: string;
    roomName: string;
    date: string;
    start: string;
    end: string;
    status: 'scheduled' | 'live' | 'completed' | 'cancelled';
    revenue?: number;
    orders?: number;
  };

  const sessions: SeedSession[] = [
    // Hôm nay: 1 LIVE, 1 COMPLETED, 1 SCHEDULED
    { staffId: staff1Id, roomName: 'Phòng Live 1', date: toIso(today), start: '09:00', end: '11:00', status: 'live' },
    { staffId: staff1Id, roomName: 'Phòng Live 2', date: toIso(today), start: '14:00', end: '16:00', status: 'completed', revenue: 12500000, orders: 96 },
    { staffId: staff2Id, roomName: 'Phòng Live 3', date: toIso(today), start: '19:00', end: '21:00', status: 'scheduled' },
    // Hôm qua: 2 COMPLETED
    { staffId: staff1Id, roomName: 'Phòng Live 1', date: toIso(yesterday), start: '10:00', end: '12:00', status: 'completed', revenue: 8900000, orders: 71 },
    { staffId: staff2Id, roomName: 'Phòng Hàng hiệu', date: toIso(yesterday), start: '15:00', end: '17:00', status: 'completed', revenue: 23400000, orders: 152 },
    // +3 ngày tới: mỗi ngày 1 SCHEDULED
    { staffId: staff1Id, roomName: 'Phòng Live 2', date: toIso(future(1)), start: '09:00', end: '11:00', status: 'scheduled' },
    { staffId: staff2Id, roomName: 'Phòng Live 1', date: toIso(future(2)), start: '14:00', end: '16:00', status: 'scheduled' },
    { staffId: staff1Id, roomName: 'Phòng Hàng hiệu', date: toIso(future(3)), start: '19:00', end: '21:00', status: 'scheduled' },
  ];

  let sessionCount = 0;
  for (const s of sessions) {
    const roomId = roomIds.get(s.roomName)!;
    const { data: existing } = await supabase
      .from('sessions')
      .select('id')
      .eq('staff_id', s.staffId)
      .eq('date', s.date)
      .eq('start_time', s.start)
      .eq('room_id', roomId)
      .maybeSingle();

    if (existing) continue;

    const { error } = await supabase.from('sessions').insert({
      room_id: roomId,
      staff_id: s.staffId,
      date: s.date,
      start_time: s.start,
      end_time: s.end,
      status: s.status,
      revenue: s.revenue ?? 0,
      orders: s.orders ?? 0,
    });
    if (error) throw error;
    sessionCount += 1;
  }

  console.log(`Users   : ${created.length} created, ${updated.length} existing`);
  console.log(`Profiles: ${ACCOUNTS.length} upserted`);
  console.log(`Rooms   : ${roomIds.size} ensured`);
  console.log(`Sessions: ${sessionCount} inserted (${sessions.length} ensured)`);
  console.log('=== SEED DONE ===');
}

main().catch((err) => {
  console.error('SEED FAILED:', err instanceof Error ? err.message : err);
  process.exit(1);
});
