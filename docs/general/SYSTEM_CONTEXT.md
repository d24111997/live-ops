# SYSTEM_CONTEXT — metub-live-ops

## Mục tiêu dự án

MVP "Công cụ hỗ trợ vận hành Live Commerce" — bài test phỏng vấn METUB (Technology Delivery Partner, Phần 1 Đề A). Giúp điều phối phiên live commerce: theo dõi lịch phiên live theo phòng, nhập nhanh kết quả sau phiên (doanh thu, số đơn), tổng hợp view cho quản lý nhìn toàn đội.

## Tech Stack

| Layer | Công nghệ |
|-------|-----------|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript (strict) |
| Data/Auth | Supabase cloud (Postgres + Auth + RLS), `@supabase/ssr` |
| Server state | TanStack Query (reads qua route handlers, mutations qua server actions) |
| Form | react-hook-form + zod |
| Styling | Tailwind CSS v4 + design tokens (đen trắng, vuông, CLI-style) |
| Package | pnpm |
| Deploy | Vercel (public) — chưa deploy |

## System Boundaries

- **GỒM:** auth email/password (3 roles), staff sessions (create/start/complete/cancel/edit + overlap warning), manager dashboard (team + highlight LIVE + today summary + filter), rooms CRUD (soft delete), admin accounts (CRUD + disable/enable), seed/reset scripts, RLS + trigger DB, 85 unit tests.
- **KHÔNG GỒM (đã chốt):** signup self-service, forgot password/OTP/email verify, đổi password user-tự-đổi, i18n, Realtime, notification, analytics/chart, storage, CI, manager tạo session, DELETE cứng (session/room — room soft delete), admin xem sessions/dashboard, đổi email/role qua admin.

## Roles

| Role | Quyền |
|------|-------|
| **Admin** | Quản lý account: list/create/update (tên, manager, reset pass)/disable-enable. KHÔNG xem sessions/dashboard. |
| **Manager** | Xem toàn bộ session team + dashboard (highlight LIVE + kết quả hôm nay) + filter; thao tác session team (start/complete/cancel/sửa); rooms CRUD. KHÔNG tạo session. |
| **Staff** | Tự tạo/quản lý session của mình (staff_id = mình); start/complete (nhập kết quả)/cancel/sửa thông tin/sửa kết quả; cảnh báo trùng giờ. |

## Môi trường

- Dev: `pnpm dev` (mặc định port 3000)
- Database: Supabase cloud project `gsfdjnxvchdxhrkyaxkr` (free tier) — migration đã apply, signup disabled
- Env keys: `.env.local` (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY)
