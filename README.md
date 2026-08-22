# metub-live-ops

Công cụ vận hành Live Commerce — bảng theo dõi lịch phiên live theo phòng, nhập nhanh kết quả (doanh thu, số đơn), tổng hợp view cho quản lý nhìn toàn đội.

- **Stack:** Next.js 15 (App Router) + TypeScript strict + Tailwind v4 + TanStack Query + react-hook-form + zod + Supabase (Auth + RLS)
- **UI:** đen trắng, vuông (không bo góc), CLI-style, tiếng Việt, font mono
- **Deploy:** Vercel (public) + Supabase cloud (free)

## Demo accounts (sau khi seed)

| Email | Password | Role |
|-------|----------|------|
| `admin@metub.vn` | `admin123` | Admin — quản lý tài khoản |
| `manager@metub.vn` | `manager123` | Manager — dashboard toàn đội, quản lý phòng |
| `staff1@metub.vn` | `staff123` | Staff — quản lý lịch phiên của mình |
| `staff2@metub.vn` | `staff123` | Staff |

## 1. Setup local

```bash
pnpm install
```

Copy env:

```bash
cp .env.example .env.local
```

Điền 3 giá trị từ Supabase project (**Settings → API**):

| Env | Lấy từ |
|-----|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key (secret — chỉ dùng server-side) |

## 2. Tạo Supabase project

1. Tạo project free tại https://supabase.com (region gần Việt Nam — Singapore).
2. **Authentication → Providers → Email** → bật Email, **tắt "Allow new users to sign up"** (không cho signup self-service).
3. Copy 3 keys ở mục 1 vào `.env.local`.

## 3. Migration (SQL Editor)

Mở **SQL Editor** trong Supabase dashboard → paste toàn bộ nội dung `supabase/migrations/0001_init.sql` → **Run**.

Script tạo: bảng `profiles`, `rooms`, `sessions` + enum + index + trigger `updated_at` + **RLS policies** (phân quyền enforced ở DB):

- `profiles`: user thấy profile mình; admin thấy tất cả; admin insert/update
- `rooms`: manager toàn quyền room mình; staff đọc room của manager mình (chọn phòng khi tạo session + hiển thị tên phòng)
- `sessions`: staff session mình; manager session của staff team mình; **không ai xoá session** (không có DELETE policy)

> ⚠️ Nếu migration lỗi giữa chừng: bảng chưa tạo hết → **Drop schema và chạy lại** (MVP, dữ liệu seed lại được):
> `drop schema public cascade; create schema public;` rồi Run lại script.

## 4. Seed dữ liệu demo

Seed idempotent — chạy lại bao nhiêu lần cũng được, không nhân đôi dữ liệu:

```bash
pnpm seed
```

Tạo 4 user auth + profiles + 4 phòng + sessions trải đủ trạng thái:
- Hôm nay: 1 LIVE, 1 COMPLETED (có doanh thu/đơn), 1 SCHEDULED
- Hôm qua: 2 COMPLETED
- 3 ngày tới: mỗi ngày 1 SCHEDULED

> Seed cần `SUPABASE_SERVICE_ROLE_KEY` thật trong `.env.local`. Chạy lại để "reset" dữ liệu session demo.

## 5. Chạy local

```bash
pnpm dev
```

Mở http://localhost:3000 → login bằng demo account.

## 6. Quality gates

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Unit tests (Vitest, Classicist — ít mock): `tests/`
- `formatters.test.ts` — VND/date/time
- `state-machine.test.ts` — chuyển trạng thái session
- `overlap.test.ts` — check trùng giờ
- `session-types.test.ts` — zod schemas + normalize
- `room-types.test.ts` — room schema + normalize
- `dashboard-summary.test.ts` — tổng hợp kết quả hôm nay

## 7. Deploy Vercel

1. Push repo lên GitHub.
2. Vercel → Import project → Framework: Next.js (mặc định).
3. **Environment Variables** (3 keys như mục 1 — service role cũng cần cho admin tạo user + seed).
4. Deploy. Lần đầu sau deploy: chạy migration + `pnpm seed` nếu chưa làm ở local (hoặc chạy seed trên máy local trước khi deploy — DB dùng chung).

## Phân quyền

| Route | Admin | Manager | Staff |
|-------|-------|---------|-------|
| `/admin` | ✅ | redirect | redirect |
| `/dashboard` | redirect | ✅ | redirect |
| `/sessions` | redirect | ✅ (toàn team) | ✅ (của mình) |
| `/rooms` | redirect | ✅ | redirect |

- Role lấy từ `app_metadata.role` (JWT claim) — RLS + middleware + layout guard đọc cùng nguồn.
- Disable account = update `profiles.status` → request kế tiếp bị chặn ở layout guard (redirect `/login?error=disabled`).

## Quy tắc nghiệp vụ (MVP)

- Session: `SCHEDULED → LIVE → COMPLETED`, `SCHEDULED → CANCELLED`. Không xoá, chỉ huỷ.
- Nhập kết quả (doanh thu ≥ 0, số đơn nguyên ≥ 0) bắt buộc khi hoàn thành; sửa được sau khi COMPLETED.
- Trùng giờ (cùng phòng HOẶC cùng nhân viên, cùng ngày, scheduled/live): **cảnh báo nhẹ, không chặn**.
- Phòng: xoá **mềm** (`deleted_at`) — session cũ giữ nguyên, tên phòng hiển thị kèm nhãn "đã xoá".
- Manager không tạo session cho staff; admin không xem sessions/dashboard.
