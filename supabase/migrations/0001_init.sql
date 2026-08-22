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
-- Lưu ý: role tuỳ chỉnh nằm ở app_metadata.role (JWT claim gốc `role` = 'authenticated'),
-- nên mọi policy phải đọc qua auth.jwt() -> 'app_metadata' ->> 'role'
create policy profiles_select_admin      on public.profiles for select using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy profiles_insert_admin      on public.profiles for insert with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
create policy profiles_update_admin      on public.profiles for update using (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin') with check (auth.jwt() -> 'app_metadata' ->> 'role' = 'admin');
-- manager select profile của staff trong team mình (cần cho join tên staff + subquery RLS của sessions)
create policy profiles_select_team_members on public.profiles for select using (manager_id = auth.uid());

-- RLS policies: rooms
-- manager: toàn quyền room mình; staff: đọc room của manager mình (form tạo session + join tên room)
create policy rooms_select_manager on public.rooms for select using (manager_id = auth.uid());
create policy rooms_select_staff    on public.rooms for select using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.manager_id = rooms.manager_id and p.status = 'active')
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
create policy sessions_insert_team   on public.sessions for insert with check (
  exists (select 1 from public.profiles p
          where p.id = sessions.staff_id and p.manager_id = auth.uid())
);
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
