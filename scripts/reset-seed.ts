/**
 * Reset + Seed lại toàn bộ demo data.
 * - Xoá MỌI auth user không nằm trong danh sách seed (accounts test bị xoá sạch).
 * - Đổi email/password cho 4 seed accounts theo quy tắc password<local-part>.
 * - Xoá sạch rooms + sessions rồi tạo lại data demo.
 * Cách chạy: pnpm reset (tsx --env-file=.env.local scripts/reset-seed.ts)
 * ⚠️ DESTRUCTIVE: chạy trên project demo, không chạy production.
 */
import { createScriptClient } from './db';

// Email local part → password = `password${localPart}`
const SEED_ACCOUNTS: ReadonlyArray<{
  email: string;
  role: 'admin' | 'manager' | 'staff';
  managerEmail?: string;
  displayName: string;
}> = [
  { email: 'admin1@metub.vn', role: 'admin', displayName: 'Admin Hệ thống' },
  { email: 'manager1@metub.vn', role: 'manager', displayName: 'Quản lý Đội Live' },
  { email: 'staff1@metub.vn', role: 'staff', managerEmail: 'manager1@metub.vn', displayName: 'Ngọc (Staff 1)' },
  { email: 'staff2@metub.vn', role: 'staff', managerEmail: 'manager1@metub.vn', displayName: 'Tuấn (Staff 2)' },
] as const;

const passwordFor = (email: string) => `password${email.split('@')[0]}`;

const ROOM_NAMES = ['Phòng Live 1', 'Phòng Live 2', 'Phòng Live 3', 'Phòng Hàng hiệu'];

const VN_TZ = 'Asia/Ho_Chi_Minh';
const vnDate = (d: Date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: VN_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);

async function main() {
  const supabase = createScriptClient();

  console.log('=== RESET-SEED metub-live-ops ===');

  // 1. Liệt kê toàn bộ users
  const { data: usersPage, error: listError } = await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) throw listError;
  const allUsers = usersPage.users;
  const seedEmails = new Set(SEED_ACCOUNTS.map((a) => a.email));

  // 2. Xoá users không thuộc seed (accounts test)
  for (const u of allUsers) {
    const email = (u.email ?? '').toLowerCase();
    if (!seedEmails.has(email)) {
      const { error } = await supabase.auth.admin.deleteUser(u.id);
      if (error) console.warn(`  ⚠️ Xoá user ${email} lỗi: ${error.message}`);
      else console.log(`  ✕ Xoá user test: ${email}`);
    }
  }

  // 3. Đổi email/password cho seed accounts đã tồn tại (giữ nguyên id → profiles giữ nguyên)
  const userIds = new Map<string, string>(); // email -> id
  for (const acc of SEED_ACCOUNTS) {
    const existing = allUsers.find((u) => (u.email ?? '').toLowerCase() === acc.email);
    if (existing) {
      const { data, error } = await supabase.auth.admin.updateUserById(existing.id, {
        email: acc.email,
        password: passwordFor(acc.email),
        email_confirm: true,
        app_metadata: { role: acc.role },
        user_metadata: { display_name: acc.displayName },
      });
      if (error) throw error;
      userIds.set(acc.email, data.user.id);
      console.log(`  ♻ Cập nhật ${acc.email} (pass=${passwordFor(acc.email)})`);
    } else {
      const { data, error } = await supabase.auth.admin.createUser({
        email: acc.email,
        password: passwordFor(acc.email),
        email_confirm: true,
        app_metadata: { role: acc.role },
        user_metadata: { display_name: acc.displayName },
      });
      if (error) throw error;
      userIds.set(acc.email, data.user.id);
      console.log(`  ✚ Tạo mới ${acc.email} (pass=${passwordFor(acc.email)})`);
    }
  }

  // 4. Xoá sạch sessions + rooms (service role bypass RLS) — tránh dữ liệu mồ côi
  const { error: delSessions } = await supabase.from('sessions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (delSessions) throw delSessions;
  const { error: delRooms } = await supabase.from('rooms').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  if (delRooms) throw delRooms;
  console.log('  ✕ Xoá sạch sessions + rooms');

  // 5. Upsert profiles (id giữ nguyên sau đổi email)
  const managerId = userIds.get('manager1@metub.vn')!;
  for (const acc of SEED_ACCOUNTS) {
    const id = userIds.get(acc.email)!;
    const { error } = await supabase.from('profiles').upsert(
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
  console.log(`  ♻ Upsert ${SEED_ACCOUNTS.length} profiles`);

  // 6. Rooms
  const roomIds = new Map<string, string>();
  for (const name of ROOM_NAMES) {
    const { data, error } = await supabase
      .from('rooms')
      .insert({ manager_id: managerId, name })
      .select('id')
      .single();
    if (error) throw error;
    roomIds.set(name, data.id);
  }
  console.log(`  ✚ Tạo ${ROOM_NAMES.length} rooms`);

  // 7. Sessions demo (theo giờ VN)
  const staff1Id = userIds.get('staff1@metub.vn')!;
  const staff2Id = userIds.get('staff2@metub.vn')!;
  const dayMs = 24 * 60 * 60 * 1000;
  const today = new Date();
  const yesterday = new Date(today.getTime() - dayMs);
  const future = (n: number) => new Date(today.getTime() + n * dayMs);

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
    { staffId: staff1Id, roomName: 'Phòng Live 1', date: vnDate(today), start: '09:00', end: '11:00', status: 'live' },
    { staffId: staff1Id, roomName: 'Phòng Live 2', date: vnDate(today), start: '14:00', end: '16:00', status: 'completed', revenue: 12500000, orders: 96 },
    { staffId: staff2Id, roomName: 'Phòng Live 3', date: vnDate(today), start: '19:00', end: '21:00', status: 'scheduled' },
    // Hôm qua: 2 COMPLETED
    { staffId: staff1Id, roomName: 'Phòng Live 1', date: vnDate(yesterday), start: '10:00', end: '12:00', status: 'completed', revenue: 8900000, orders: 71 },
    { staffId: staff2Id, roomName: 'Phòng Hàng hiệu', date: vnDate(yesterday), start: '15:00', end: '17:00', status: 'completed', revenue: 23400000, orders: 152 },
    // +3 ngày tới
    { staffId: staff1Id, roomName: 'Phòng Live 2', date: vnDate(future(1)), start: '09:00', end: '11:00', status: 'scheduled' },
    { staffId: staff2Id, roomName: 'Phòng Live 1', date: vnDate(future(2)), start: '14:00', end: '16:00', status: 'scheduled' },
    { staffId: staff1Id, roomName: 'Phòng Hàng hiệu', date: vnDate(future(3)), start: '19:00', end: '21:00', status: 'scheduled' },
  ];

  let sessionCount = 0;
  for (const s of sessions) {
    const roomId = roomIds.get(s.roomName)!;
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
  console.log(`  ✚ Tạo ${sessionCount} sessions demo`);

  console.log('=== RESET-SEED DONE ===');
  console.log('Accounts:');
  for (const acc of SEED_ACCOUNTS) {
    console.log(`  ${acc.email} / ${passwordFor(acc.email)} (${acc.role})`);
  }
}

main().catch((err) => {
  console.error('RESET FAILED:', err instanceof Error ? err.message : err);
  process.exit(1);
});
