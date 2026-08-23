# ARCHITECTURE — metub-live-ops

## 1. Tổng quan

Next.js App Router full-stack + Supabase (Auth + RLS). Mọi quyết định ghi nhận trong `discuss/discuss-2.md` (kiến trúc) + `discuss/discuss-3.md` (scope). Conventions tham chiếu prj 20 (FSD nhẹ).

## 2. Layers & Trách nhiệm

```
app/                    # Routes + route handlers (API)
├── login/              #   Trang đăng nhập (public)
├── (app)/              #   Route group có guard: admin, dashboard, sessions, rooms
├── api/                #   Route handlers GET: sessions, dashboard, rooms, users
components/             # UI primitives (ui/), layout (app-shell, page-header, nav-links), providers
features/               # Nghiệp vụ theo feature: auth, sessions, dashboard, rooms, admin
├── <feature>/actions.ts        # Server actions (mutations) — 'use server'
├── <feature>/queries.ts        # Query keys + hooks (TanStack Query)
├── <feature>/components/       # Component của feature
├── <feature>/lib/              # Logic thuần: state-machine, overlap
├── <feature>/types.ts          # Domain types + zod schemas + normalize
hooks/                  # Hooks dùng chung
lib/                    # Supabase clients, formatters, query-keys, constants, today, utils
supabase/migrations/    # SQL migration (schema + RLS + triggers)
scripts/                # seed.ts, reset-seed.ts, db.ts
tests/                  # Unit tests (Vitest)
```

**Nguyên tắc:** Component lo UI; Hook lo logic; Server actions lo mutation (validate zod → guard → RLS); Route handlers GET phục vụ TanStack Query; normalize snake_case→camelCase ở service/types layer.

## 3. Data Flow

1. **Login:** `LoginForm` (RHF+zod) → `loginAction` (server action `signInWithPassword`) → check disabled → redirect theo role (`ROLE_HOME`).
2. **Đọc:** client component → TanStack Query hook → `GET /api/*` (server client + RLS) → normalize → render.
3. **Ghi:** client form → server action (zod → `requireUser` → server client/RLS) → `{ ok, error? }` → toast → `invalidateQueries`.
4. **Admin tạo/sửa user:** server action → check role admin → service role client (`auth.admin.createUser/updateUserById`) → upsert profiles → rollback nếu fail.
5. **Seed/Reset:** `pnpm seed` / `pnpm reset` — service role, idempotent.

## 4. Data Model (Supabase Postgres)

### profiles (1-1 auth.users)
`id (PK FK auth.users) · role (admin|manager|staff) · manager_id (FK profiles NULL — staff) · display_name · status (active|disabled) · created_at`

### rooms
`id (PK) · manager_id (FK profiles — manager chủ quản) · name (1-100) · deleted_at (NULL = active, soft delete) · created_at`

### sessions
`id (PK) · room_id (FK rooms) · staff_id (FK profiles) · date · start_time · end_time (end > start) · status (scheduled|live|completed|cancelled) · revenue (numeric ≥0) · orders (int ≥0) · created_at · updated_at`

## 5. RLS Policies (đầy đủ trong `supabase/migrations/0001_init.sql`)

- **Role source:** `auth.jwt() -> 'app_metadata' ->> 'role'` (⚠️ KHÔNG dùng `auth.jwt() ->> 'role'` — claim gốc = 'authenticated').
- **profiles:** user select profile mình; admin select/insert/update tất cả; manager select profile staff team mình (`manager_id = auth.uid()`).
- **rooms:** manager select/insert/update/delete (soft) room mình; staff select room của manager mình (cho form tạo session + join tên room).
- **sessions:** staff select/insert/update session `staff_id = mình`; manager select/update session của staff team mình (`exists profiles p where p.id = sessions.staff_id and p.manager_id = auth.uid()`). KHÔNG policy delete. KHÔNG policy insert cho manager (đã xoá `sessions_insert_team`).
- **Update policies LUÔN có `using` + `with check`** (chống đổi chủ).

## 6. Auth & Guard

- `middleware.ts` — auth + role redirect (pattern `@supabase/ssr`), matcher loại login/static/api.
- `features/auth/lib/guards.ts` — `getCurrentUser = cache(...)` (React request-scoped), check `profiles.status` (disabled → null); `requireUser(roles?)`, `requirePageUser`, `requireApiUser`.
- Disabled chặn 3 lớp: middleware/guard → loginAction → DB trigger.

## 7. DB Triggers

- `trg_sessions_updated_at` — tự set `updated_at`.
- `trg_sessions_validate` (function `sessions_validate`) — BEFORE INSERT OR UPDATE: enforce state machine, revenue theo status, room ∈ team, staff active.

## 8. Design

- Đen trắng, vuông (không border-radius), CLI-style, font mono, tiếng Việt. Design tokens Tailwind v4 trong `app/globals.css` (`@theme`: ink/paper/ash/mist/grey).
- Status badge: SCHEDULED "Đã lên lịch" (viền đen), LIVE "ĐANG LIVE" (nền đen trắng, nhấp nháy), COMPLETED "Đã hoàn thành", CANCELLED "Đã huỷ" (gạch ngang). Row LIVE highlight cả dòng.
