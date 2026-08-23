-- metub-live-ops — schema + RLS + triggers + indexes
-- Chạy thủ công trên Supabase SQL Editor.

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
create index idx_sessions_status_date on public.sessions(status, date);

-- updated_at trigger
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger trg_sessions_updated_at before update on public.sessions
  for each row execute function public.set_updated_at();

-- ===== Defense-in-depth: validate state machine + room ownership ở DB =====
-- M3: chặn bypass state machine qua client (update trực tiếp bằng anon key).
-- M4: staff chỉ được tạo/đổi session sang room thuộc cùng manager của mình.
create or replace function public.sessions_validate() returns trigger language plpgsql as $$
declare
  v_room_manager uuid;
  v_staff_manager uuid;
  v_staff_status text;
begin
  -- Check staff tồn tại + active cho MỌI INSERT/UPDATE (không chỉ khi đổi room)
  select p.manager_id, p.status into v_staff_manager, v_staff_status
    from public.profiles p where p.id = new.staff_id;

  if v_staff_manager is null then
    raise exception 'Nhân viên không tồn tại';
  end if;
  if v_staff_status = 'disabled' then
    raise exception 'Tài khoản nhân viên đã bị khoá';
  end if;

  -- M4: cross-check room ∈ team (insert + update)
  if new.room_id is distinct from old.room_id or tg_op = 'INSERT' then
    select r.manager_id into v_room_manager from public.rooms r where r.id = new.room_id;

    if v_room_manager is null then
      raise exception 'Phòng không tồn tại';
    end if;
    if v_staff_manager <> v_room_manager then
      raise exception 'Phòng không thuộc đội của nhân viên';
    end if;
  end if;

  -- M3: state machine
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if old.status = 'scheduled' and new.status not in ('live', 'cancelled') then
      raise exception 'Chuyển trạng thái không hợp lệ: scheduled chỉ được sang live/cancelled';
    end if;
    if old.status = 'live' and new.status <> 'completed' then
      raise exception 'Chuyển trạng thái không hợp lệ: live chỉ được sang completed';
    end if;
    if old.status in ('completed', 'cancelled') then
      raise exception 'Chuyển trạng thái không hợp lệ: trạng thái cuối không đổi';
    end if;
  end if;

  -- M3: revenue/orders chỉ đổi khi status cũ live (hoàn thành) hoặc completed (sửa kết quả)
  if tg_op = 'UPDATE'
     and (new.revenue is distinct from old.revenue or new.orders is distinct from old.orders)
     and old.status not in ('live', 'completed') then
    raise exception 'Kết quả chỉ nhập khi phiên LIVE hoặc sửa sau COMPLETED';
  end if;

  -- M3: completed bắt buộc có kết quả hợp lệ
  if new.status = 'completed' and (new.revenue < 0 or new.orders < 0) then
    raise exception 'Kết quả phiên không được âm';
  end if;

  return new;
end $$;
create trigger trg_sessions_validate before insert or update on public.sessions
  for each row execute function public.sessions_validate();

-- RLS enable
alter table public.profiles enable row level security;
alter table public.rooms    enable row level security;
alter table public.sessions enable row level security;

-- RLS policies: profiles
create policy profiles_select_own        on public.profiles for select using (id = auth.uid());
-- Lưu ý: role tuỳ chỉnh nằm ở app_metadata.role (JWT claim gốc `role` = 'authenticated'),
-- nên mọi policy phải đọc qua auth.jwt() -> 'app_metadata' ->> 'role'
create policy profiles_select_admin      on public.profiles for select using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy profiles_insert_admin      on public.profiles for insert with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy profiles_update_admin      on public.profiles for update using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin') with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
-- manager select profile của staff trong team mình (cần cho join tên staff + subquery RLS của sessions)
create policy profiles_select_team_members on public.profiles for select using (manager_id = auth.uid());

-- RLS policies: rooms
-- manager: toàn quyền room mình; staff: đọc room của manager mình (form tạo session + join tên room)
-- Bổ sung (edge case chuyển manager): staff đọc được room mình có session; manager đọc được room mà staff team mình có session
-- (kể cả room thuộc manager khác — session cũ giữ room_id của team cũ, join hiển thị tên phòng phải chạy được).
-- RLS của bảng sessions áp dụng cho subquery → không phơi room ngoài phạm vi session của team.
create policy rooms_select_manager on public.rooms for select using (
  manager_id = auth.uid()
  or exists (select 1 from public.sessions s
             where s.room_id = rooms.id
               and exists (select 1 from public.profiles p
                           where p.id = s.staff_id and p.manager_id = auth.uid()))
);
create policy rooms_select_staff    on public.rooms for select using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.manager_id = rooms.manager_id and p.status = 'active')
  or exists (select 1 from public.sessions s where s.staff_id = auth.uid() and s.room_id = rooms.id)
);
create policy rooms_insert_manager   on public.rooms for insert with check (manager_id = auth.uid());
create policy rooms_update_manager   on public.rooms for update using (manager_id = auth.uid()) with check (manager_id = auth.uid());
create policy rooms_delete_manager   on public.rooms for delete using (manager_id = auth.uid());

-- RLS policies: sessions
-- staff: session mình; manager: session của staff thuộc team mình
create policy sessions_select_own    on public.sessions for select using (staff_id = auth.uid());
create policy sessions_select_team   on public.sessions for select using (
  exists (select 1 from public.profiles p
          where p.id = sessions.staff_id and p.manager_id = auth.uid())
);
create policy sessions_insert_own    on public.sessions for insert with check (staff_id = auth.uid());
-- KHÔNG có sessions_insert_team: manager không tạo session (F-MGR-03 loại bỏ) — RLS enforce ở DB
create policy sessions_update_own    on public.sessions for update
  using (staff_id = auth.uid())
  with check (staff_id = auth.uid());
create policy sessions_update_team   on public.sessions for update
  using (
    exists (select 1 from public.profiles p
            where p.id = sessions.staff_id and p.manager_id = auth.uid())
  )
  with check (
    exists (select 1 from public.profiles p
            where p.id = sessions.staff_id and p.manager_id = auth.uid())
  );
-- Không có policy delete sessions → không ai xoá session
