# Plan: metub-live-ops — MVP Công cụ vận hành Live Commerce (Đề A)

## 1. Bối cảnh

- **Project:** `metub-live-ops` — Next.js App Router + Supabase (Auth + RLS), deploy Vercel public.
- **Task gốc:** `test-req.md` (Phần 1, Đề A) — công cụ nhỏ giúp điều phối phiên live commerce: bảng theo dõi lịch phiên live theo phòng, nhập nhanh kết quả (doanh thu, số đơn), tổng hợp view cho quản lý nhìn toàn đội.
- **Nguồn quyết định:** `discuss-1.md` (product), `discuss-2.md` (kiến trúc — mọi quyết định đã chốt), `discuss-3.md` (feature list — **source of truth scope**), `plan-context.md` (decision log tổng hợp).
- **Vị trí code:** root `/Users/dungpham/Documents/10.Util_Scripts/29.metub-test` (docs nằm cạnh, KHÔNG xoá).
- **Tham chiếu conventions:** `20.fe_cv_extract/docs/general/ARCHITECTURE.md` + `docs/frontend/CODING_RULES.md` (FSD nhẹ, TS strict, RHF+zod, key factory, shared formatters, quality gates).

## 2. Yêu cầu

### 2.1 Functional (traceability → discuss-3.md)

| ID | Chức năng | Mô tả |
|----|-----------|-------|
| F-AUTH-01 | Đăng nhập | Email/password (Supabase Auth), không signup |
| F-AUTH-02 | Phân quyền role | admin/manager/staff qua RLS + middleware redirect |
| F-AUTH-03 | Đăng xuất | Nút logout header |
| F-STAFF-01 | Xem lịch session mình | staff_id = mình, quá khứ + sắp tới |
| F-STAFF-02 | Tạo session | Mặc định staff_id = mình; chọn room + ngày + start/end |
| F-STAFF-03 | Start | SCHEDULED → LIVE |
| F-STAFF-04 | Complete + nhập kết quả | LIVE → COMPLETED; popup nhỏ nhập revenue (≥0) + orders (int ≥0), bắt buộc |
| F-STAFF-05 | Sửa kết quả | COMPLETED → sửa revenue/orders (session mình) |
| F-STAFF-06 | Cancel | SCHEDULED → CANCELLED (không xoá) |
| F-STAFF-07 | Cập nhật thông tin session | Sửa room/ngày/giờ, chỉ SCHEDULED, của mình |
| F-STAFF-08 | Cảnh báo trùng giờ | Tạo + sửa: trùng room HOẶC staff cùng ngày + khung giờ → cảnh báo nhẹ, KHÔNG chặn |
| F-MGR-01 | Xem session toàn team | Bảng sessions team, highlight LIVE |
| F-MGR-02 | Kết quả hôm nay | Tổng đơn + tiền (VND) hôm nay của team |
| F-MGR-03 | ~~Tạo session cho staff~~ | **LOẠI BỎ** — manager không tạo session |
| F-MGR-04 | Thao tác session team | Start/Complete/Cancel/sửa kết quả/sửa thông tin mọi session team |
| F-MGR-05 | Room CRUD | Thêm/sửa tên/xoá **mềm** (deleted_at); session cũ giữ nguyên, tên room hiển thị kèm nhãn "đã xoá" |
| F-MGR-06 | Xem lịch theo filter | Lọc ngày / room / staff (trong team) |
| F-ADMIN-01 | Xem danh sách account | email, role, manager (nếu staff), trạng thái |
| F-ADMIN-02 | Tạo account | email/password/role; staff → chọn manager |
| F-ADMIN-03 | Disable/Enable account | Khoá/mở khoá (không xoá) |

### 2.2 Non-functional

- **Stack:** Next.js (App Router) + TypeScript strict + Tailwind v4 + TanStack Query + react-hook-form + zod + Supabase (`@supabase/ssr`). Package manager: pnpm. Deploy: Vercel public + Supabase cloud (free).
- **Phân quyền enforced ở DB:** RLS policies cho profiles/rooms/sessions; role đọc từ `app_metadata.role` (JWT claims).
- **UI:** Đen trắng, vuông (không border-radius), CLI-style (tham khảo command code), tiếng Việt, font monospace. Design tokens Tailwind v4 `@theme`.
- **Quality gates local (không CI):** `pnpm typecheck && pnpm lint && pnpm test && pnpm build` — bắt buộc pass từng lệnh, không bypass.
- **Test:** Unit test logic thuần (Classicist, ít mock): overlap check, formatters (VND/date/time), state transition validation. Không test sâu UI/component.

### 2.3 Tiêu chí chấp nhận (tổng thể)

- [ ] Deploy Vercel public: login → 3 vai demo chạy được bằng seed account.
- [ ] Staff tạo/start/complete/cancel/sửa session của mình; cảnh báo trùng giờ hiển thị không chặn.
- [ ] Manager thấy toàn team (highlight LIVE) + tổng đơn/tiền hôm nay + filter ngày/room/staff.
- [ ] Manager CRUD room (xoá mềm), session cũ vẫn hiển thị tên room + nhãn "đã xoá".
- [ ] Admin tạo account (staff → chọn manager), disable/enable chặn login.
- [ ] 4 quality gates pass.

## 3. Kiến trúc & Mapping

### 3.1 Cây thư mục (FSD nhẹ cho Next.js App Router)

```
/Users/dungpham/Documents/10.Util_Scripts/29.metub-test/
├── middleware.ts                     # 🟢 auth + role redirect
├── package.json / next.config.ts / tsconfig.json / postcss.config.mjs / eslint.config.mjs / vitest.config.ts / .gitignore / .env.example
├── app/
│   ├── layout.tsx                    # 🟢 root layout: font mono, Providers (QueryProvider, ToastProvider)
│   ├── globals.css                   # 🟢 Tailwind v4 @theme tokens (đen/trắng/xám, mono, no radius)
│   ├── login/page.tsx                # 🟢 public login
│   ├── (app)/
│   │   ├── layout.tsx                # 🟢 guard server (fetch user + profile, redirect nếu disabled) + AppShell
│   │   ├── admin/page.tsx            # 🟢 F-ADMIN-01..03
│   │   ├── dashboard/page.tsx        # 🟢 F-MGR-01,02,06
│   │   ├── sessions/page.tsx         # 🟢 F-STAFF-01..08 / F-MGR-04
│   │   └── rooms/page.tsx            # 🟢 F-MGR-05
│   └── api/
│       ├── sessions/route.ts         # 🟢 GET sessions (scope theo role + filter)
│       ├── dashboard/route.ts        # 🟢 GET team sessions + today summary (manager)
│       ├── rooms/route.ts            # 🟢 GET rooms (manager / staff)
│       └── users/route.ts            # 🟢 GET users (admin)
├── components/
│   ├── ui/                           # 🟢 primitives: button.tsx, input.tsx, select.tsx, table.tsx, badge.tsx, popover.tsx, toast.tsx, card.tsx, empty-state.tsx, spinner.tsx
│   └── layout/                       # 🟢 app-shell.tsx, page-header.tsx, nav-links.tsx
├── features/
│   ├── auth/
│   │   ├── actions.ts                # 🟢 loginAction, logoutAction (server actions)
│   │   ├── components/login-form.tsx # 🟢 RHF + zod
│   │   ├── lib/guards.ts             # 🟢 requireUser(roles?), getCurrentUser()
│   │   └── types.ts                  # 🟢 Role, LoginInput, roleHome
│   ├── sessions/
│   │   ├── actions.ts                # 🟢 createSession, updateSession, startSession, completeSession, cancelSession, updateSessionResult
│   │   ├── services/session-service.ts # 🟢 server fetch + normalize (dùng chung cho route handler + page)
│   │   ├── queries.ts                # 🟢 query keys + useSessions hook
│   │   ├── components/sessions-table.tsx, session-form.tsx, result-popover.tsx, status-badge.tsx, overlap-warning.tsx
│   │   ├── lib/state-machine.ts      # 🟢 canTransition / canEditInfo / canEditResult
│   │   ├── lib/overlap.ts            # 🟢 hasOverlap / findOverlappingSessions
│   │   └── types.ts                  # 🟢 SessionStatus, Session (domain), zod schemas
│   ├── dashboard/
│   │   ├── queries.ts                # 🟢 useDashboard query hooks
│   │   ├── components/team-sessions-table.tsx, today-summary.tsx, filter-bar.tsx
│   │   └── types.ts                  # 🟢 DashboardFilters, TodaySummary
│   ├── rooms/
│   │   ├── actions.ts                # 🟢 createRoom, updateRoom, softDeleteRoom
│   │   ├── queries.ts                # 🟢 useRooms
│   │   ├── components/rooms-table.tsx, room-form.tsx
│   │   └── types.ts                  # 🟢 Room + zod schemas
│   └── admin/
│       ├── actions.ts                # 🟢 createUserAction, setUserStatusAction (service role)
│       ├── queries.ts                # 🟢 useUsers
│       ├── components/users-table.tsx, create-user-form.tsx
│       └── types.ts                  # 🟢 UserRow + zod schemas
├── hooks/
│   └── use-toast.ts                  # 🟢 (hoặc đặt trong components/ui/toast.tsx)
├── lib/
│   ├── supabase/client.ts            # 🟢 createBrowserClient (@supabase/ssr)
│   ├── supabase/server.ts            # 🟢 createSupabaseServerClient (cookies)
│   ├── supabase/admin.ts             # 🟢 createAdminClient — service role, import 'server-only'
│   ├── query-keys.ts                 # 🟢 key factory
│   ├── formatters.ts                 # 🟢 formatVnd, formatDate, formatTime
│   ├── utils.ts                      # 🟢 cn()
│   └── constants.ts                  # 🟢 ROLE_HOME, STATUS_LABEL, ROLE_LABEL, STATUS_STYLES
├── supabase/migrations/0001_init.sql # 🟢 schema + RLS + triggers + indexes
├── scripts/
│   ├── seed.ts                       # 🟢 seed script (service role, idempotent)
│   └── db.ts                         # 🟢 helper kết nối service role cho script
└── tests/                            # 🟢 unit tests
    ├── overlap.test.ts
    ├── state-machine.test.ts
    └── formatters.test.ts
```

Ghi chú: route group `(app)` gom 4 trang cần đăng nhập — dùng chung layout guard + AppShell. Middleware matcher loại `/login`, `/_next`, static files, `/api`.

### 3.2 Data flow

1. **Login:** `LoginForm` → `loginAction` (server action, `signInWithPassword`) → middleware/redirect theo role (`ROLE_HOME[role]`).
2. **Đọc dữ liệu:** client component → TanStack Query hook → `GET /api/*` (route handler dùng server client + RLS) → normalize (snake_case→camelCase) → render.
3. **Ghi dữ liệu:** client form → server action (zod validate → server client/RLS) → trả `{ ok, error? }` → component show toast → `invalidateQueries` → refetch.
4. **Admin tạo user:** server action → check role admin → service role client `auth.admin.createUser` (app_metadata.role + email_confirm) → insert profile (id = user.id) → toast + invalidate users.
5. **Seed:** `pnpm seed` → service role: upsert auth users theo email → upsert profiles/rooms/sessions → idempotent.

### 3.3 Conventions (kế thừa prj 20, điều chỉnh cho Next.js)

- **TypeScript strict; không `any`; `interface` cho object, `type` cho union.**
- Component lo UI (render + bind), Hook lo logic (fetch, validation, state).
- **Form:** react-hook-form + zod schema (đặt trong `features/<f>/types.ts`); ngoại lệ inline form ≤3 fields được phép `useState` + `onChange` thủ công (VD: form room nếu quá ngắn — nhưng MVP dùng RHF cho nhất quán).
- **Server state:** TanStack Query, key factory trong `lib/query-keys.ts`; sau mutation `invalidateQueries`; error tập trung ở hook/action + toast.
- **Shared formatters bắt buộc** — không tự viết format ở component (`lib/formatters.ts`).
- **Normalize API:** service layer map snake_case→camelCase qua `normalizeSession()`, `normalizeRoom()`, `normalizeProfile()`; component không truy cập raw snake_case.
- **Naming:** `PascalCase` component file, `camelCase` hàm/biến, `UPPER_SNAKE_CASE` constant.
- **Tailwind v4:** `max-w-{size}` là breakpoint — dùng `max-w-[xxx]` khi muốn width cố định. Không inline style. Không bo góc (`rounded-none` mặc định global).
- **Tiếng Việt toàn bộ UI copy** (không i18n).
- **Quality gates:** sau mỗi thay đổi code chạy `pnpm typecheck` riêng (tương đương `tsc -b`), rồi `pnpm lint`, `pnpm test`, `pnpm build`. Không bypass.

### 3.4 Data model + RLS (SQL migration `supabase/migrations/0001_init.sql`)

```sql
-- Extension
create extension if not exists "pgcrypto";

-- ENUMs
create type public.app_role as enum ('admin', 'manager', 'staff');
create type public.session_status as enum ('scheduled', 'live', 'completed', 'cancelled');

-- profiles (1-1 với auth.users)
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  role         public.app_role not null default 'staff',
  manager_id   uuid references public.profiles(id) on delete set null,  -- staff thuộc manager; admin/manager NULL
  display_name text not null,
  status       text not null default 'active' check (status in ('active', 'disabled')),
  created_at   timestamptz not null default now()
);
create index idx_profiles_manager on public.profiles(manager_id);

-- rooms
create table public.rooms (
  id         uuid primary key default gen_random_uuid(),
  manager_id uuid not null references public.profiles(id) on delete cascade, -- manager chủ quản
  name       text not null check (char_length(name) between 1 and 100),
  deleted_at timestamptz,  -- NULL = active; khác NULL = soft delete
  created_at timestamptz not null default now()
);
create index idx_rooms_manager on public.rooms(manager_id);

-- sessions
create table public.sessions (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references public.rooms(id),
  staff_id   uuid not null references public.profiles(id),
  date       date not null,
  start_time time not null,
  end_time   time not null check (end_time > start_time),
  status     public.session_status not null default 'scheduled',
  revenue    numeric(14,0) not null default 0 check (revenue >= 0),
  orders     integer not null default 0 check (orders >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_sessions_result_requires_completed check (
    (status = 'completed' and revenue >= 0 and orders >= 0) or status <> 'completed'
  )
);
create index idx_sessions_staff_date on public.sessions(staff_id, date);
create index idx_sessions_room_date  on public.sessions(room_id, date);
create index idx_sessions_status     on public.sessions(status);

-- updated_at trigger
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger trg_sessions_updated_at before update on public.sessions
  for each row execute function public.set_updated_at();

-- RLS enable
alter table public.profiles enable row level security;
alter table public.rooms    enable row level security;
alter table public.sessions enable row level security;

-- RLS policies: profiles
create policy profiles_select_own        on public.profiles for select using (id = auth.uid());
create policy profiles_select_admin      on public.profiles for select using (auth.jwt() ->> 'role' = 'admin');
create policy profiles_insert_admin      on public.profiles for insert with check (auth.jwt() ->> 'role' = 'admin');
create policy profiles_update_admin      on public.profiles for update using (auth.jwt() ->> 'role' = 'admin');
create policy profiles_update_own_status on public.profiles for update using (id = auth.uid() and auth.jwt() ->> 'role' = 'admin'); -- thực tế admin-only; giữ tối giản admin

-- RLS policies: rooms
-- manager: toàn quyền room mình; staff: đọc room của manager mình (cần cho form tạo session + hiển thị tên room qua join)
create policy rooms_select_manager on public.rooms for select using (manager_id = auth.uid());
create policy rooms_select_staff    on public.rooms for select using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.manager_id = rooms.manager_id and p.status = 'active')
);
create policy rooms_insert_manager   on public.rooms for insert with check (manager_id = auth.uid());
create policy rooms_update_manager   on public.rooms for update using (manager_id = auth.uid());
create policy rooms_delete_manager   on public.rooms for delete using (manager_id = auth.uid());

-- RLS policies: sessions
-- staff: session mình; manager: session của staff thuộc team mình
create policy sessions_select_own    on public.sessions for select using (staff_id = auth.uid());
create policy sessions_select_team   on public.sessions for select using (
  exists (select 1 from public.profiles p
          where p.id = sessions.staff_id and p.manager_id = auth.uid())
);
create policy sessions_insert_own    on public.sessions for insert with check (staff_id = auth.uid());
create policy sessions_insert_team   on public.sessions for insert with check (
  exists (select 1 from public.profiles p
          where p.id = sessions.staff_id and p.manager_id = auth.uid())
);
create policy sessions_update_own    on public.sessions for update using (staff_id = auth.uid());
create policy sessions_update_team   on public.sessions for update using (
  exists (select 1 from public.profiles p
          where p.id = sessions.staff_id and p.manager_id = auth.uid())
);
-- Không có policy delete sessions → không ai xoá session (đúng quyết định)
```

> ⚠️ **Quyết định mở rộng RLS (cần user confirm):** plan-context ghi "staff không xem room trực tiếp", nhưng F-STAFF-02 bắt buộc staff chọn room khi tạo session và bảng session cần hiển thị tên room (join `rooms` sẽ bị RLS chặn nếu staff không select được). Do đó thêm policy `rooms_select_staff` — staff chỉ thấy room của manager mình, không thấy room team khác. Vẫn đúng phân quyền "nhiều team độc lập".

### 3.5 Auth & role guard

- **Role source:** `app_metadata.role` — set khi admin tạo user (`auth.admin.createUser`), trùng với `profiles.role`. RLS đọc qua `auth.jwt() ->> 'role'`; middleware đọc từ `user.app_metadata.role`. Admin KHÔNG sửa role (out of scope) → claim ổn định trong suốt phiên.
- **Disable/Enable:** chỉ update `profiles.status`. JWT claim không chứa status → middleware không check được status (chạy edge). Check status ở **layout guard `(app)/layout.tsx`** (server): fetch profile → nếu `disabled` → `redirect('/login?error=disabled')`.
- **Middleware** (`middleware.ts`, pattern `@supabase/ssr` updateSession):
  1. Tạo server client với cookies từ request; `supabase.auth.getUser()`.
  2. Chưa đăng nhập + path ≠ `/login` → redirect `/login`.
  3. Đã đăng nhập + path = `/login` hoặc `/` → redirect `ROLE_HOME[role]` (admin→`/admin`, manager→`/dashboard`, staff→`/sessions`).
  4. Role claim không khớp path prefix (`/admin` chỉ admin, `/dashboard`+`/rooms` chỉ manager) → redirect `ROLE_HOME[role]`.
  5. `matcher`: trừ `/login`, `/_next/*`, static (`/favicon.ico`, `/images/*`), `/api/*` (route handler tự check auth).
- **`features/auth/lib/guards.ts` (server-only):**
  - `getCurrentUser()` — server client + `auth.getUser()` → user hoặc null.
  - `requireUser(roles?: Role[])` — dùng trong `(app)/layout.tsx` và mỗi server action; nếu không đủ quyền `redirect('/login')` / trả `{ ok:false, error:'Không có quyền' }`.

### 3.6 Routing map

| Route | Role | Nội dung |
|-------|------|----------|
| `/login` | public | Form đăng nhập |
| `/` | — | Redirect theo role (middleware) |
| `/admin` | admin | Users table + create form |
| `/dashboard` | manager | Team sessions + highlight LIVE + Today summary + filter |
| `/sessions` | staff, manager | Staff: session mình; Manager: toàn team |
| `/rooms` | manager | Room CRUD |

### 3.7 Boundaries (KHÔNG làm — nhắc lại)

- ❌ Không signup / forgot password / OTP / email verify / đổi password.
- ❌ Không i18n, Realtime, notification, analytics/chart, storage, Edge Functions.
- ❌ Không dialog/trang chi tiết session — chỉ popup nhỏ nhập kết quả; thao tác khác trực tiếp trên dòng.
- ❌ Không DELETE cứng (session/room đều giữ; room soft delete, session chỉ cancel).
- ❌ Manager KHÔNG tạo session cho staff (F-MGR-03 loại bỏ).
- ❌ Admin KHÔNG xem sessions/dashboard.
- ❌ Không chặn cứng trùng giờ (chỉ cảnh báo).
- ❌ Không sửa role / reset password ở admin.
- ❌ Không CI, không Realtime, không KPI card/chart.
- ❌ Không xoá các file docs (`discuss-*.md`, `plan-context.md`, `test-req.md`) trong thư mục.

## 4. Logic chi tiết

### 4.1 State machine session (`features/sessions/lib/state-machine.ts`)

```ts
export const ALLOWED_TRANSITIONS: Record<SessionStatus, SessionStatus[]> = {
  scheduled: ['live', 'cancelled'],
  live: ['completed'],
  completed: [],
  cancelled: [],
};

export function canTransition(from: SessionStatus, to: SessionStatus): boolean;
export function canStart(s: SessionStatus): boolean;      // s === 'scheduled'
export function canComplete(s: SessionStatus): boolean;   // s === 'live'
export function canCancel(s: SessionStatus): boolean;     // s === 'scheduled'
export function canEditInfo(s: SessionStatus): boolean;   // s === 'scheduled'  (F-STAFF-07)
export function canEditResult(s: SessionStatus): boolean; // s === 'completed'  (F-STAFF-05)
export function assertTransition(from: SessionStatus, to: SessionStatus): void; // throw Error('Chuyển trạng thái không hợp lệ: X → Y') nếu không hợp lệ
```

### 4.2 Overlap check (`features/sessions/lib/overlap.ts`)

```ts
export interface TimeRange { start: string; end: string } // 'HH:mm'

export function toMinutes(time: string): number; // '14:30' -> 870
export function hasOverlap(a: TimeRange, b: TimeRange): boolean;
// a.start < b.end && b.start < a.end  (điểm chạm không tính là trùng: 14:00-15:00 & 15:00-16:00 → không overlap)

export interface SessionLike {
  id?: string; date: string; start_time: string; end_time: string; room_id: string; staff_id: string; status: SessionStatus;
}

export function findOverlappingSessions(
  target: Pick<SessionLike, 'date'|'start_time'|'end_time'|'room_id'|'staff_id'>,
  existing: SessionLike[],
  options?: { excludeId?: string } // khi sửa, loại chính nó
): SessionLike[];
// Điều kiện trùng: cùng date + (cùng room_id HOẶC cùng staff_id) + status ∈ {scheduled, live} + hasOverlap
// Return danh sách các session trùng → FE hiển thị cảnh báo nhẹ (không chặn)
```

- **Staff tạo/sửa session:** chỉ check overlap với session **của chính staff đó** (phạm vi F-STAFF-08: "trùng giờ với session khác" — phòng tránh tự đè lịch của mình). Manager thao tác team: check với toàn team (F-MGR-04). Server action trả `overlaps: SessionLike[]` cùng `{ ok: true }` — FE render cảnh báo, vẫn lưu.

### 4.3 Formatters (`lib/formatters.ts`)

```ts
export function formatVnd(n: number): string;    // Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0}) → '1.234.567 ₫'
export function formatDate(d: string | Date): string; // '23/08/2026'
export function formatTime(t: string): string;   // '14:30' (time từ Supabase là 'HH:mm:ss' → cắt seconds)
export function formatTimeRange(start: string, end: string): string; // '14:30 - 15:30'
export function formatDateLong(d: string | Date): string; // 'Chủ nhật, 23/08/2026' (tuỳ chọn)
```

### 4.4 Server actions — contract

Tất cả action trả `{ ok: true, data?: T, overlaps?: SessionLike[] } | { ok: false, error: string }` (error tiếng Việt). Action 'use server', gọi `requireUser()` + zod parse trước; dùng server client (RLS) — KHÔNG dùng service role (trừ admin users).

**auth:**
- `loginAction(input: { email, password })` → `signInWithPassword`; thành công redirect theo role. Lỗi → `{ ok:false, error:'Email hoặc mật khẩu không đúng' }`.
- `logoutAction()` → `auth.signOut()` → redirect `/login`.

**sessions** (`features/sessions/actions.ts`) — schemas trong `features/sessions/types.ts`:
- `createSession(input)` — schema: `roomId` (uuid), `date` (regex `^\d{4}-\d{2}-\d{2}$`), `startTime` (`^\d{2}:\d{2}$`), `endTime` (`^\d{2}:\d{2}$` + refine `endTime > startTime`). Staff: `staff_id = user.id` (không nhận từ input — an toàn). Manager (không tạo — nút ẩn; action chỉ cho staff).
  - Sau khi insert: query lại sessions của staff (cùng ngày) để tính `overlaps` → trả kèm.
- `updateSession(id, input)` — chỉ SCHEDULED (`canEditInfo`); kiểm tra sở hữu qua RLS (select trước, nếu không thấy → lỗi). Update roomId/date/start/end. Tính lại overlaps (loại chính nó).
- `startSession(id)` — select → `assertTransition(status, 'live')` → update status = 'live'.
- `completeSession(id, input: { revenue, orders })` — schema: revenue `number ≥ 0` (chấp nhận 0), orders `int ≥ 0`. Chỉ LIVE → update status='completed' + revenue + orders.
- `cancelSession(id)` — chỉ SCHEDULED → status='cancelled'.
- `updateSessionResult(id, input: { revenue, orders })` — chỉ COMPLETED (`canEditResult`), không đổi status.

**rooms** (`features/rooms/actions.ts`):
- `createRoom(input: { name })` — manager; `room_id` = user.id.
- `updateRoom(id, input: { name })` — manager, room mình.
- `softDeleteRoom(id)` — manager, room mình; update `deleted_at = now()`. KHÔNG xoá cứng. Session tham chiếu room vẫn giữ nguyên; hiển thị tên + nhãn "đã xoá".

**admin** (`features/admin/actions.ts`):
- `createUserAction(input: { email, password, role, managerId?: string })` — check current role = admin (qua server client). Dùng service role client:
  1. `admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role }, user_metadata: { display_name } })`.
  2. Insert `profiles` (id = user.id, role, manager_id nếu role='staff' — bắt buộc có; nếu manager/admin thì NULL).
  3. Lỗi từng bước → rollback thủ công (nếu insert profile fail → `admin.auth.admin.deleteUser(user.id)`) + trả lỗi.
- `setUserStatusAction(input: { userId, status: 'active'|'disabled' })` — check role admin → update `profiles.status`. Không ảnh hưởng session cũ (chốt Q29).

### 4.5 Route handlers (GET — TanStack Query)

- `GET /api/sessions` — query params: `date?`, `roomId?`, `staffId?` (manager filter), `scope=own|team` (staff: own; manager: team). Server client → `from('sessions').select('*, room:rooms(id, name, deleted_at), staff:profiles(id, display_name)').order('date').order('start_time')` + filter. Normalize → `Session[]` (camelCase, kèm `room.name`, `room.deleted_at`, `staff.display_name`).
- `GET /api/dashboard` — manager only. Trả `{ sessions: Session[], today: { completedRevenue, completedOrders, completedCount, liveCount, scheduledCount } }` — sessions toàn team (RLS) + tính summary client-agnostic server-side. Filter params `date?`, `roomId?`, `staffId?`.
- `GET /api/rooms` — manager: toàn bộ room mình (có deleted); staff: room active của manager mình (RLS). Normalize → `Room[]` (kèm `deleted: boolean`).
- `GET /api/users` — admin only. `from('profiles').select('*, auth_user:auth.users(email)')`? — KHÔNG được: bảng `auth.users` không select được qua API client. Giải pháp: lấy users qua **service role** `admin.auth.admin.listUsers()` rồi join profiles (admin client `from('profiles').select('*')`). Trả `UserRow[]` = `{ id, email, role, managerId, managerName?, displayName, status }`.
  - ⚠️ Vì users cần service role → route này phải tự check role admin trước (server client getUser → role claim) rồi mới dùng admin client.

### 4.6 Seed (`scripts/seed.ts`, chạy `pnpm seed` = `tsx --env-file=.env.local scripts/seed.ts`)

Idempotent — chạy lại không lỗi:
1. Tìm user theo email (`admin.auth.admin.listUsers()`), tạo nếu chưa có (set `app_metadata.role` + `email_confirm: true`).
2. Upsert `profiles` theo id (onConflict id).
3. Upsert `rooms` theo `(manager_id, name)` — 4 room: "Phòng Live 1", "Phòng Live 2", "Phòng Live 3", "Phòng Hàng hiệu".
4. Upsert `sessions` theo (staff_id, date, start_time, room_id):
   - Hôm nay: 1 LIVE (đang chạy), 1 COMPLETED (có revenue/orders), 1 SCHEDULED.
   - Hôm qua: 2 COMPLETED có revenue/orders.
   - +3 ngày tới: mỗi ngày 1 SCHEDULED.
5. Log summary.

Seed data:
| Email | Password | Role | Manager | Display name |
|-------|----------|------|---------|--------------|
| `admin@metub.vn` | `admin123` | admin | — | Admin Hệ thống |
| `manager@metub.vn` | `manager123` | manager | — | Quản lý Đội Live |
| `staff1@metub.vn` | `staff123` | staff | manager | Ngọc (Staff 1) |
| `staff2@metub.vn` | `staff123` | staff | manager | Tuấn (Staff 2) |

### 4.7 Input normalization & async consistency

- **Normalize:** mọi so sánh string dùng value đã trim + lowercase (email). Overlap so sánh time qua `toMinutes()` (không so chuỗi). Date dùng định dạng ISO `YYYY-MM-DD` thống nhất toàn app.
- **Async consistency (complete/cancel/start):** server action luôn **select session trước** (snapshot) rồi mới update; nếu session không tồn tại hoặc RLS chặn → trả `{ ok:false, error }`. Update có điều kiện state: dùng `update(...).eq('id', id).eq('status', expectedStatus)` và check `data.length` — nếu 0 nghĩa là đã bị người khác đổi state giữa chừng → trả lỗi "Phiên đã được cập nhật, vui lòng tải lại".
- **Client optimistic:** KHÔNG dùng optimistic update (MVP) — sau mutation `invalidateQueries` + refetch là đủ.

### 4.8 UI design tokens (`app/globals.css`)

```css
@import "tailwindcss";
@theme {
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  --color-ink: #0a0a0a;      /* chữ chính */
  --color-paper: #ffffff;    /* nền */
  --color-ash: #f5f5f5;      /* nền phụ / hover */
  --color-mist: #e5e5e5;     /* border */
  --color-grey: #737373;     /* chữ phụ */
}
/* toàn app: font-mono, đen trắng, không bo góc */
html { font-family: var(--font-mono); }
* { border-radius: 0 !important; }
```

- Status badge: SCHEDULED = viền đen chữ đen "Đã lên lịch"; LIVE = nền đen chữ trắng + nhấp nháy "ĐANG LIVE"; COMPLETED = "Đã hoàn thành" (text đen); CANCELLED = gạch ngang "Đã huỷ".
- Live highlight trong bảng: cả dòng nền đen chữ trắng.
- Component primitives: `Button` (variant: `primary` nền đen chữ trắng / `outline` viền đen / `ghost` / `danger` viền đỏ? — MVP đen trắng: danger = nền trắng viền đen chữ đen, text "Huỷ" kèm dấu ✕), `Input` (viền `border border-ink bg-paper focus:ring-2 ring-ink outline-none`), `Select` (native styled), `Table` (bảng vuông, header nền `bg-ash`), `Popover` (panel tuyệt đối, viền đen, shadow cứng), `Toast` (nền đen chữ trắng, góc vuông), `EmptyState` (text xám "Chưa có dữ liệu").

## 5. Vertical Slices

> Tất cả slice đều **AFK** (AI tự làm, không cần human giữa chừng). Trình tự phụ thuộc đúng thứ tự dưới đây. Mỗi slice phải pass quality gates trước khi chuyển slice sau.
> Khi BUILD: load skill `test-driven-development` + `incremental-implementation` trước slice đầu tiên. KHÔNG gom test vào cuối — test viết trong slice.

---

### Slice 1: Setup + Auth + Middleware — AFK
**Xuyên suốt:** scaffold → supabase clients → login/logout → middleware + guard → formatters (test)

**User story:** "Tôi đăng nhập bằng email/password, app tự đưa tôi vào đúng trang của vai của mình."

**ACs:**
- [ ] Project Next.js App Router + TS strict + Tailwind v4 + pnpm chạy được `pnpm dev`.
- [ ] `.env.example` + `.env.local` (URL, anon, service role) + `.gitignore` chặn `.env*`.
- [ ] Supabase clients: `lib/supabase/client.ts`, `server.ts`, `admin.ts` (server-only).
- [ ] `/login` hiển thị form email/password (RHF + zod), lỗi tiếng Việt.
- [ ] Login thành công → redirect theo role: admin→`/admin`, manager→`/dashboard`, staff→`/sessions`.
- [ ] Chưa login vào trang khác → redirect `/login`. Vào `/login` khi đã login → redirect về trang của role.
- [ ] Staff vào `/admin` → redirect `/sessions`. Manager vào `/sessions` OK.
- [ ] Logout (nút ở header) → signOut + redirect `/login`.
- [ ] `(app)/layout.tsx` guard: user bị `disabled` → redirect `/login?error=disabled` với thông báo.
- [ ] `formatVnd`, `formatDate`, `formatTime`, `formatTimeRange` đúng + có unit test.

**File mapping:** 🟢 `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `eslint.config.mjs`, `vitest.config.ts`, `.gitignore`, `.env.example`, `middleware.ts`, `app/layout.tsx`, `app/globals.css`, `app/login/page.tsx`, `app/(app)/layout.tsx`, `app/(app)/page.tsx` (redirect placeholder), `components/ui/*` (button, input, select, toast, card, spinner), `components/layout/app-shell.tsx`, `page-header.tsx`, `nav-links.tsx`, `features/auth/**`, `lib/supabase/**`, `lib/formatters.ts`, `lib/utils.ts`, `lib/constants.ts`, `hooks/use-toast.ts` (hoặc trong ui/toast), `tests/formatters.test.ts`.

**Logic:** middleware theo 3.5; `loginAction`/`logoutAction` theo 4.4; `requireUser` theo 3.5.

**Tests (RED → GREEN):** `tests/formatters.test.ts` — formatVnd(1234567)='1.234.567 ₫', formatVnd(0)='0 ₫'; formatTime('14:30:00')='14:30'; formatTimeRange('14:00:00','15:30:00')='14:00 - 15:30'; formatDate('2026-08-23')='23/08/2026'.

**Verify:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Manual: `pnpm dev` → `/login` hiển thị.

---

### Slice 2: Data layer + RLS + Seed — AFK
**Xuyên suốt:** SQL migration → domain types → normalize functions → route handlers GET → seed script

**User story:** "Có database với phân quyền đúng ở DB, có sẵn dữ liệu demo để demo ngay."

**ACs:**
- [ ] Migration `0001_init.sql` theo 3.4 (bảng, enum, index, trigger, RLS policies) áp dụng được trên Supabase SQL Editor.
- [ ] Domain types: `Role`, `SessionStatus`, `Profile`, `Room`, `Session` (camelCase) + normalize functions trong `lib/services` hoặc `features/*/types.ts`.
- [ ] Route handlers GET: `/api/sessions`, `/api/rooms`, `/api/users` (trả data theo role, RLS enforce).
- [ ] `pnpm seed` chạy được, idempotent, tạo đủ 4 user + 4 room + sessions trải state (hôm nay LIVE/COMPLETED/SCHEDULED, hôm qua COMPLETED, vài ngày tới SCHEDULED).
- [ ] Kiểm thử tay: login từng role thấy đúng scope (staff chỉ session mình; manager thấy team).

**File mapping:** 🟢 `supabase/migrations/0001_init.sql`, `scripts/db.ts`, `scripts/seed.ts`, `app/api/sessions/route.ts`, `app/api/rooms/route.ts`, `app/api/users/route.ts`, `lib/query-keys.ts`, `lib/constants.ts` (ROLE_LABEL, STATUS_LABEL), `features/sessions/types.ts`, `features/rooms/types.ts`, `features/admin/types.ts`, `features/dashboard/types.ts`.

**Logic:** query theo 4.5; seed theo 4.6; normalize map `room_id→roomId`, `staff_id→staffId`, `start_time→startTime`, `end_time→endTime`, `deleted_at→deletedAt`, `manager_id→managerId`.

**Tests:** tối thiểu — `features/sessions/types.ts` schema test nếu có refine (endTime > startTime) — đặt trong slice 3 cùng state-machine. Slice này test normalize nếu cần (giữ đơn giản).

**Verify:** apply SQL trên Supabase SQL Editor (không tự chạy migration trong code — MVP dùng SQL Editor manual; ghi step trong README). `pnpm seed` log đủ 4 users. `pnpm typecheck && pnpm lint && pnpm test && pnpm build`.

---

### Slice 3: Staff Sessions (list/create/start/complete/cancel/edit + overlap warning) — AFK
**Xuyên suốt:** state-machine + overlap (tests) → server actions → route handler GET sessions → `/sessions` page

**User story:** "Staff thấy lịch của mình, đặt lịch mới, start, nhập kết quả, hoàn thành, huỷ, sửa — và được cảnh báo nếu trùng giờ."

**ACs:**
- [ ] `/sessions` (staff): bảng session của mình, sort theo ngày+giờ, hiển thị room (tên + "đã xoá" nếu deleted), giờ, status badge, revenue/orders nếu có.
- [ ] Tạo session: form (RHF+zod) chọn room (chỉ room của manager mình — từ `/api/rooms`), date, start/end (end > start). Mặc định staff = mình. Nếu có session trùng (cùng ngày, cùng room HOẶC cùng staff, scheduled/live, overlap) → hiển thị cảnh báo nhẹ (danh sách session trùng) NHƯNG vẫn cho lưu.
- [ ] Start: nút trên dòng SCHEDULED → LIVE.
- [ ] Complete: dòng LIVE có nút "Nhập kết quả" → **popup nhỏ** 2 input revenue/orders (bắt buộc, ≥0, orders nguyên) → COMPLETED + lưu kết quả.
- [ ] Sửa kết quả: dòng COMPLETED có nút → popup tương tự → update revenue/orders.
- [ ] Cancel: dòng SCHEDULED có nút "Huỷ" (confirm inline) → CANCELLED.
- [ ] Sửa thông tin: dòng SCHEDULED có nút "Sửa" → form (room/date/start/end) prefilled + overlap warning như tạo → update.
- [ ] Action sai state bị chặn cả UI (nút ẩn) lẫn server (`assertTransition`).
- [ ] Manager xem `/sessions`: bảng toàn team (giống dashboard nhưng không có today summary — hoặc link qua dashboard). **Ghi chú:** `/sessions` cho manager chỉ cần render cùng bảng; summary chỉ ở dashboard.
- [ ] Unit tests: state-machine + overlap + session schema.

**File mapping:** 🟢 `features/sessions/lib/state-machine.ts`, `features/sessions/lib/overlap.ts`, `features/sessions/actions.ts`, `features/sessions/services/session-service.ts`, `features/sessions/queries.ts`, `features/sessions/components/*`, `app/(app)/sessions/page.tsx`, `tests/state-machine.test.ts`, `tests/overlap.test.ts`.

**Logic:** theo 4.1, 4.2, 4.4. `SessionForm` dùng chung cho create + edit (prop `session?`). `ResultPopover` dùng chung cho complete + edit result (prop `session`). Overlap warning component nhận `overlaps` từ action trả về.

**Tests:**
- `state-machine.test.ts`: canTransition(scheduled,'live')=true; canTransition(scheduled,'completed')=false; canTransition(live,'cancelled')=false; canTransition(completed,'live')=false; canEditInfo(scheduled)=true, canEditInfo('live')=false; canEditResult(completed)=true, canEditResult('live')=false; assertTransition throw khi invalid.
- `overlap.test.ts`: hasOverlap('14:00'-'15:00','14:30'-'16:00')=true; hasOverlap('14:00'-'15:00','15:00'-'16:00')=false (điểm chạm); findOverlappingSessions: cùng staff khác room trùng giờ → match; cùng room khác staff → match; khác ngày → không; status cancelled → bỏ qua; excludeId loại chính nó khi sửa.
- Session schema: endTime ≤ startTime → invalid.

**Verify:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Manual demo: login staff1 → tạo session trùng giờ với session có sẵn → thấy warning nhưng lưu được → start → complete nhập revenue → sửa kết quả → cancel session khác.

---

### Slice 4: Manager Dashboard — AFK
**Xuyên suốt:** dashboard route handler → queries → filter → UI (team table + today summary)

**User story:** "Manager nhìn toàn đội: phiên nào đang live, hôm nay đơn và tiền bao nhiêu, lọc theo ngày/room/staff."

**ACs:**
- [ ] `/dashboard` (manager): khu vực **Today summary** — tổng đơn (orders) + tiền (VND) của các session hôm nay COMPLETED + số phiên LIVE hiện tại (dòng chữ đen trắng, không KPI card).
- [ ] Bảng toàn team: Room, Staff, Thời gian, Status, Kết quả (revenue/orders). **Highlight phiên LIVE** (cả dòng nền đen chữ trắng).
- [ ] Filter: ngày (date input), room (select room team), staff (select staff team) — query params, TanStack Query key theo filter; empty state khi không có kết quả.
- [ ] Manager thao tác được trên bảng dashboard? — **KHÔNG** (F-MGR-04 thao tác session nằm ở `/sessions`; dashboard chỉ xem + filter). Điều hướng sang `/sessions` để thao tác.
- [ ] Staff vào `/dashboard` → redirect `/sessions` (middleware).

**File mapping:** 🟢 `app/api/dashboard/route.ts`, `features/dashboard/queries.ts`, `features/dashboard/types.ts`, `features/dashboard/components/team-sessions-table.tsx`, `today-summary.tsx`, `filter-bar.tsx`, `app/(app)/dashboard/page.tsx`.

**Logic:** route handler 4.5 — tính `today` server-side (lọc date = hôm nay Asia/Ho_Chi_Minh + status='completed' → sum revenue/orders; đếm status live). Client: `useDashboard(filters)` → render. FilterBar update URL search params → query key thay đổi → refetch. Reuse `StatusBadge`, `Table` từ components/ui.

**Tests:** không có logic thuần mới (today summary tính trong route handler — kiểm thử tay). Nếu tách hàm `computeTodaySummary(sessions)` vào lib → unit test: sum đúng, chỉ tính completed, chỉ tính date hôm nay.

**Verify:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Manual: login manager → thấy 1 LIVE highlight, today summary = tổng đơn/tiền của session COMPLETED hôm nay, filter ngày khác → bảng đổi.

---

### Slice 5: Rooms CRUD (soft delete) — AFK
**Xuyên suốt:** room actions → `/rooms` page → hiển thị deleted trong sessions

**User story:** "Manager thêm/sửa/xoá mềm phòng; phiên cũ vẫn hiện tên phòng kèm nhãn 'đã xoá'."

**ACs:**
- [ ] `/rooms` (manager): bảng room team (tên, trạng thái active/đã xoá, số session tham chiếu — nếu làm được đơn giản, không bắt buộc).
- [ ] Thêm room: form nhỏ (tên, RHF+zod, trim, 1-100 ký tự).
- [ ] Sửa tên room.
- [ ] Xoá mềm: nút "Xoá" → confirm → `deleted_at = now()`. Room chuyển sang trạng thái "Đã xoá" (không xoá cứng).
- [ ] Sessions hiển thị room deleted: tên room kèm nhãn "đã xoá" (xám) — áp dụng ở `/sessions` (slice 3) và dashboard (slice 4). **Chú ý:** khi tạo/sửa session, danh sách room chọn KHÔNG bao gồm room đã xoá (chỉ room active).
- [ ] Staff: không truy cập `/rooms` (middleware chặn).

**File mapping:** 🟢 `features/rooms/actions.ts`, `features/rooms/queries.ts`, `features/rooms/types.ts`, `features/rooms/components/rooms-table.tsx`, `room-form.tsx`, `app/(app)/rooms/page.tsx`. 🟡 `features/sessions/services/session-service.ts` (đã join `deleted_at` — render nhãn), `features/sessions/components/session-form.tsx` (lọc room active).

**Logic:** theo 4.4 rooms. `softDeleteRoom` chỉ update `deleted_at` — session giữ nguyên. Không cho xoá cứng ở UI lẫn server.

**Tests:** schema room (trim + length). Không có logic thuần khác.

**Verify:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Manual: manager tạo room → tạo session dùng room → xoá mềm room → session cũ vẫn hiện "Tên room (đã xoá)".

---

### Slice 6: Admin Users (list/create/disable-enable) — AFK
**Xuyên suốt:** admin actions (service role) → `/api/users` → `/admin` page

**User story:** "Admin tạo account cho manager/staff, khoá/mở khoá user."

**ACs:**
- [ ] `/admin` (admin): bảng users — email, vai trò (tiếng Việt), manager (nếu staff), trạng thái active/disabled, nút Disable/Enable.
- [ ] Tạo account: form (RHF+zod) — email, password (min 6), role select (admin/manager/staff). Nếu role=staff → bắt buộc chọn manager (select từ danh sách manager đang active).
- [ ] Tạo thành công → toast + refetch list.
- [ ] Disable: user không login được (guard `(app)/layout.tsx` check status → redirect). Enable: khôi phục.
- [ ] Manager/Staff vào `/admin` → redirect (middleware).
- [ ] Lỗi (email trùng, password yếu) → toast tiếng Việt.

**File mapping:** 🟢 `features/admin/actions.ts`, `features/admin/queries.ts`, `features/admin/types.ts`, `features/admin/components/users-table.tsx`, `create-user-form.tsx`, `app/(app)/admin/page.tsx`. 🟡 `app/api/users/route.ts` (đã tạo slice 2 — bổ sung managerName join).

**Logic:** theo 4.4 admin. `GET /api/users`: service role `listUsers` + profiles join manager name (`profiles.manager_id → profiles.display_name`). Disable/enable: `setUserStatusAction` update profiles.status. Lưu ý: user đang login bị disable → lần request sau guard redirect; không cần revoke session (MVP).

**Tests:** schema createUser (role=staff → managerId required). Không có logic thuần khác.

**Verify:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. Manual: admin tạo staff mới (chọn manager) → login staff mới OK → disable → login lại bị chặn → enable → login OK.

---

### Slice 7: Polish UI — AFK
**Xuyên suốt:** design tokens → component polish → empty/loading states → responsive → copy tiếng Việt → README

**User story:** "App nhìn như CLI command-code: đen trắng, vuông, sạch, tiếng Việt chuẩn."

**ACs:**
- [ ] Toàn app dùng design tokens (3.8): font mono, đen/trắng/xám, không bo góc, border đồng nhất.
- [ ] Empty states: bảng rỗng → "Chưa có phiên nào." / "Chưa có phòng nào." / "Chưa có tài khoản nào."
- [ ] Loading states: spinner (nền đen chữ trắng "Đang tải...") cho mọi bảng.
- [ ] Toast hiển thị lỗi/thành công tiếng Việt cho mọi mutation.
- [ ] Responsive tối thiểu: bảng cuộn ngang trên mobile (`overflow-x-auto`), header nav đủ dùng.
- [ ] Tiếng Việt không dấu lỗi: kiểm tra toàn copy (không i18n).
- [ ] README.md: hướng dẫn setup (env, Supabase migration, seed, deploy Vercel), demo accounts.
- [ ] Deploy Vercel public thành công (link demo).

**File mapping:** 🟡 toàn `app/`, `components/`, `features/*/components` (polish), 🟢 `README.md`.

**Logic:** rà soát theo design tokens; đảm bảo `max-w-[xxx]` (không `max-w-sm` vì Tailwind v4). Kiểm tra contrast (đen/trắng). Kiểm tra các nút/action không sót copy tiếng Việt.

**Tests:** không có logic mới. Chạy full gates.

**Verify:** `pnpm typecheck && pnpm lint && pnpm test && pnpm build`; deploy Vercel + smoke test 3 roles.

---

## 6. Cách verify

- **Mỗi slice (bắt buộc):** `pnpm typecheck` → `pnpm lint` → `pnpm test` → `pnpm build` (chạy lần lượt, không bỏ bước).
- **Unit tests:** `pnpm test` (Vitest) — files: `tests/formatters.test.ts`, `tests/state-machine.test.ts`, `tests/overlap.test.ts` (+ schema tests nếu có).
- **Manual smoke (sau slice 3+):** 4 seed accounts login; staff1 tạo/start/complete/cancel; manager dashboard + filter; manager room soft delete; admin tạo/disable user.
- **Deploy:** Vercel — env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Supabase cloud: apply migration + disable signup (Authentication → Providers → Email → disable "Allow new users to sign up").
- **Rollback:** nếu verify fail → fix rồi retry; nếu lỗi migration trên Supabase → drop schema và re-apply (MVP, data seed lại được). Không bao giờ bypass quality gates.

## 7. Rủi ro & Open Items

1. ⚠️ **RLS rooms cho staff** (policy `rooms_select_staff`) — khác plan-context ("staff không xem room trực tiếp") nhưng cần cho F-STAFF-02 (chọn room) + join hiển thị tên room. **Cần user confirm** trước slice 2 (chấp nhận mở rộng này hay yêu cầu cách khác).
2. **Supabase project + env keys từ user** — bắt buộc có trước slice 2 (URL + anon + service role). User tạo project free tier.
3. **Migration chạy thủ công trên SQL Editor** (không dùng migration runner trong code) — MVP. Ghi rõ trong README.
4. **`GET /api/users` dùng service role** — phải tự check role admin trong handler trước (không để service role lộ qua API công khai).
5. **Staff join room khi query sessions** — đã giải quyết bằng policy mở rộng (item 1).
6. **Update có điều kiện state** (chống race) — dùng `.eq('status', expected)` pattern (4.7); test tay.
7. **Admin disable user đang online** — chặn ở request tiếp theo (guard), không revoke session ngay — chấp nhận cho MVP.
8. **Không có trang đổi password** — password do admin cấp, out of scope (đã chốt).
9. **Manager không tạo session** (F-MGR-03 loại bỏ) — nếu demo cần "manager đặt lịch cho staff" thì phải mở lại; hiện giữ đúng discuss-3.

## 8. ADR Candidates

| # | Quyết định | Lý do (khó đảo ngược / ngạc nhiên / trade-off) |
|---|-----------|------------------------------------------------|
| 1 | **Data layer = Server actions (mutations) + Route handlers GET + TanStack Query (reads)**, thay vì server components fetch thuần | Khó đảo ngược (cấu trúc API), gây ngạc nhiên so với Next.js best-practice mặc định, trade-off: thêm route handlers nhưng client state cập nhật dễ + đúng yêu cầu TanStack Query |
| 2 | **Không bảng teams — team = tập hợp theo `manager_id`** (staff.manager_id, room.manager_id) | Khó đảo ngược (schema), gây ngạc nhiên (ban đầu đề xuất bảng teams), trade-off: không có tên team riêng nhưng tối giản cho MVP |
| 3 | **RLS mở rộng: staff đọc được room của manager mình** | Lệch với quyết định gốc "staff không xem room", trade-off bảo mật nhỏ vs chức năng form tạo session + join tên room |
| 4 | **Disable/enable qua `profiles.status`** (không dùng ban/revoke JWT) | Trade-off: user đang online bị chặn ở request kế tiếp thay vì tức thì; đơn giản, đủ MVP |
