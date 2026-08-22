# Code Review 1 — metub-live-ops (MVP Next.js + Supabase)

**Ngày:** 2026-08-23
**Phạm vi review:** `plan.md` (context), `app/`, `features/`, `components/`, `hooks/`, `lib/`, `middleware.ts`, `scripts/`, `supabase/migrations/0001_init.sql`, `tests/`
**Quality gates đã chạy:**
- `pnpm typecheck` — ✅ pass
- `pnpm lint` — ✅ pass
- `pnpm test` — ✅ 75 tests / 8 files pass
- `pnpm build` — ✅ pass

---

## Review Summary

**Verdict: Minor Only** — không có Critical. Toàn bộ quality gates pass, logic thuần (state machine, overlap, formatters, normalize) đúng và có test đầy đủ, RLS + race-check làm đúng theo plan. Có 3-4 Medium nên xử lý trước khi hardening production (RLS cho phép manager insert session, `manager_id` chưa được validate là manager thật, disabled user vẫn gọi được server action, cảnh báo overlap không hiển thị được chi tiết). Tất cả đều là trade-off đã ghi nhận trong plan hoặc lệch nhỏ so với spec.

---

## Bảng phát hiện theo axis

### 1. Correctness

| Severity | File:Line | Mô tả | Đề xuất fix |
|----------|-----------|-------|-------------|
| Medium | `features/sessions/components/session-form.tsx:117-121` + `sessions-table.tsx:198-205` | **OverlapWarning chi tiết không bao giờ hiển thị.** Sau khi lưu, `setOverlaps()` được set nhưng `onDone?.()` (đóng form/popup) chạy ngay trong cùng batch → component unmount trước khi render list. User chỉ thấy toast đếm số phiên trùng, không thấy danh sách — lệch spec F-STAFF-08 "hiển thị danh sách session trùng". | Khi có overlap: không đóng form (hoặc render warning ở mức bảng/dòng), hoặc đưa chi tiết overlap vào toast. |
| Medium | `features/auth/lib/guards.ts:36-47` | **Server actions/API routes không check `profiles.status`** — user bị disable vẫn gọi được `createSession`/`completeSession`/`/api/users`... nếu còn giữ cookie. Plan ghi nhận trade-off "chặn ở request kế tiếp (guard)" nhưng guard chỉ chạy ở layout (page render), không chặn mutation/API. | Cân nhắc thêm check status trong `requireUser`/`requireApiUser` (1 query profile) — hoặc giữ nguyên nếu chấp nhận trade-off MVP và ghi rõ giới hạn. |
| Low | `features/sessions/actions.ts:144-177` | `startSession` cho phép start session **ngày khác hôm nay** (scheduled ở tương lai/quá khứ vẫn start được). Không nằm trong plan nhưng là business rule đáng cân nhắc ("chỉ start phiên hôm nay"). | Thêm check `date === todayIso()` trong action nếu muốn chặt. |
| Low | `features/rooms/actions.ts:79-88` | `softDeleteRoom` dùng `.is('deleted_at', null)` nhưng **không check số row affected** — xoá mềm 2 lần vẫn trả `ok:true` im lặng. | Check `.select('id')` + length như pattern race-check các action khác. |
| Low | `features/admin/actions.ts:69-86` | `setUserStatusAction` **không có zod validation** (userId không check uuid, status không check enum) — TS chỉ bảo vệ tĩnh; DB check constraint bắt được giá trị xấu nhưng nên validate ở boundary. | Dùng schema nhỏ `z.object({ userId: z.string().uuid(), status: z.enum(['active','disabled']) })`. |
| Low | `app/api/dashboard/route.ts:30` + `features/dashboard/types.ts:31-47` | Khi lọc `date ≠ hôm nay`, card "KẾT QUẢ HÔM NAY" tính trên sessions đã lọc → hiển thị 0 (dễ hiểu nhầm). | Có thể tính summary từ query không lọc date, hoặc ẩn card khi filter date ≠ today. |

### 2. Readability

| Severity | File:Line | Mô tả | Đề xuất fix |
|----------|-----------|-------|-------------|
| Low | `features/sessions/services/session-service.ts:41-54` | `fetchSessionById` — **dead code**, không nơi nào import. | Xoá hoặc dùng trong actions (hiện actions tự query). |
| Low | `lib/today.ts:12-18` | `dateIsoOffset` chỉ dùng trong test, không dùng ở app (seed tự có `toIso`). | Xoá hoặc tái dùng ở seed cho nhất quán. |
| Low | `lib/supabase/client.ts` | `createSupabaseBrowserClient` — **dead code**, không nơi nào import (login dùng server action, không cần browser client). | Xoá. |
| Low | `lib/query-keys.ts:10` | `queryKeys.managers` — không dùng. | Xoá. |
| Low | `components/ui/card.tsx`, `components/ui/badge.tsx`, `hooks/use-toast.ts` | Không được import ở đâu (chỉ re-export). | Xoá hoặc đánh dấu dùng sau. |
| Low | `features/sessions/components/sessions-table.tsx:24-27, 202-223` | Prop `onOpenCreate` khai báo nhưng không dùng; popup dùng **IIFE trong JSX** (khó đọc). | Bỏ prop thừa; tách IIFE thành biến/hàm render. |
| Low | `features/rooms/components/room-form.tsx:9,42` | Prop `onDone` không ai truyền. | Bỏ hoặc dùng. |
| Low | `features/sessions/components/result-popover.tsx:27-31` | Khai báo lại `interface Session` cục bộ (chỉ id/revenue/orders) thay vì import domain type — dễ lệch sau này. | Import `Session` từ `features/sessions/types` (đã có prop tương thích). |
| Low | `features/sessions/components/status-badge.tsx:23-25` | Ternary no-op: `status === 'completed' ? 'text-ink' : 'text-ink'`. | Rút gọn class. |

### 3. Architecture

| Severity | File:Line | Mô tả | Đề xuất fix |
|----------|-----------|-------|-------------|
| Medium | `supabase/migrations/0001_init.sql:90-94` | **RLS `sessions_insert_team` cho phép manager insert session của staff** — mâu thuẫn boundary F-MGR-03 ("manager không tạo session"). App chặn ở action (`requireUser(['staff'])`) nhưng DB-level vẫn cho phép nếu ai đó gọi API trực tiếp bằng manager JWT. Plan có liệt kê policy này nhưng boundary nói ngược — nên chốt một hướng. | Nếu giữ boundary: **xoá policy** `sessions_insert_team` (defense-in-depth đúng "RLS enforce"). |
| Medium | `features/admin/actions.ts:45-54` + RLS `sessions_select_team`/`rooms_select_staff` (migration:86-89, 76-78) | **`manager_id` không được validate là user role=manager (đang active)** ở server action lẫn DB. Nếu admin (hoặc request crafted) set `manager_id` của staff B = id staff A → `sessions_select_team` của A sẽ select được session của B (vì `p.manager_id = auth.uid()`), leak dữ liệu giữa 2 staff. | Trong `createUserAction`: kiểm tra managerId tồn tại + `role='manager'` + `status='active'` trước khi insert; cân nhắc trigger/constraint DB để đảm bảo. |
| Low | `app/(app)/layout.tsx:8-24` | Layout dùng `getCurrentUser()` + redirect thủ công thay vì `requirePageUser` — 2 pattern guard song song. | Dùng `requirePageUser` cho nhất quán (nhưng phải giữ check disabled riêng). |
| OK | — | Data flow đúng plan: mutation qua server action + read qua route handler GET + TanStack Query (key factory), normalize ở service layer, `invalidateQueries` sau mutation, không optimistic update. FSD nhẹ rõ ràng. | — |

### 4. Security

| Severity | File:Line | Mô tả | Đề xuất fix |
|----------|-----------|-------|-------------|
| Medium | (giống Correctness #2) | Disabled user vẫn gọi được server actions/API (auth chỉ check role). | Xem fix ở trên. |
| Low | `features/auth/actions.ts:25-28` | Không có rate-limit/brute-force protection cho login (dựa vào Supabase Auth mặc định). Chấp nhận MVP. | Ghi chú; cân nhắc Rate Limit Vercel khi production. |
| OK | — | **Service role key an toàn**: `lib/supabase/admin.ts` có `server-only`, chỉ import trong admin actions + `/api/users` (đã check role admin trước) + seed. `.env.local` gitignored (đã verify `git check-ignore`). | — |
| OK | — | Không SQL injection: mọi query qua Supabase client parameterized (`.eq`, `.in`). Không XSS: React escape mặc định, dữ liệu render dạng text. Không leak PII ra log (chỉ `console.log` summary ở seed). | — |
| OK | — | RLS phủ đủ bảng, có `with check` cho update/insert (đã fix theo git log), staff không xoá session (không có policy delete), không hard DELETE room. | — |
| OK | — | Middleware guard đúng: chưa login → `/login`; đã login vào `/login` hoặc `/` → `ROLE_HOME`; role không khớp path → redirect; matcher loại `/api` (route tự check). | — |

### 5. Performance

| Severity | File:Line | Mô tả | Đề xuất fix |
|----------|-----------|-------|-------------|
| Low | `features/sessions/actions.ts:16-26` | `loadActiveSessionsByDate` filter `date` + `status` nhưng không có index phù hợp (các index hiện có đều bắt đầu bằng `staff_id`/`room_id`/`status` đơn lẻ) → scan lớn khi data nhiều. | Thêm index `(date)` hoặc `(status, date)` — data MVP nhỏ nên không urgent. |
| Low | `features/dashboard/components/dashboard-page-view.tsx:14-24` | Dashboard chạy **3 query song song** (`useDashboard` + `useRooms` + `useSessions`) — `useSessions()` không filter trả toàn bộ team sessions, trùng dữ liệu với `dashboard.sessions` (chỉ để build staff filter). | Derive danh sách staff từ `dashboardQuery.data.sessions` (có `staff` ref) → giảm 1 request. |
| Low | `features/sessions/services/session-service.ts:17-20` | `fetchSessions` select `*` (gồm revenue/orders/created_at/updated_at) dù list chỉ cần ~8 cột. | Select cột cần thiết (`id, room_id, staff_id, date, start_time, end_time, status, revenue, orders, room:rooms(...), staff:profiles(...)`). |
| Low | `app/api/users/route.ts:27-29` | `listUsers({ perPage: 1000 })` không phân trang thật (cap 1000). Chấp nhận MVP, đáng theo dõi khi scale. | Đánh dấu TODO phân trang khi số user > 1000. |
| OK | — | Không N+1 (1 query + 2 join `room`/`staff`); RLS scope ngay từ query (staff không fetch thừa); bundle ổn (First Load JS ~102-143 kB, middleware 90 kB). | — |

---

## Kết luận

**Verdict: MINOR ONLY** — đủ điều kiện merge theo chuẩn MVP.

**Không có Critical.** Điểm mạnh đáng ghi nhận:
- State machine + overlap là logic thuần sạch, đúng spec (điểm chạm không tính trùng, excludeId khi sửa), 75 tests phủ tốt.
- Race-check chuẩn: `update().eq('status', expected)` + check số row — chống double-complete/cancel giữa chừng.
- RLS khá đầy đủ (có `with check`, trigger updated_at, index, soft delete room, không policy delete session).
- Service role key giới hạn server-only đúng cách; route `/api/users` check role admin trước khi dùng admin client.
- Tuân thủ boundaries chính: staff không tạo session cho người khác (staff_id từ session), không hard delete, admin không vào sessions/dashboard.

**Ưu tiên xử lý trước khi hardening production:**
1. (Medium) Cân nhắc gỡ policy `sessions_insert_team` để RLS thực sự enforce "manager không tạo session".
2. (Medium) Validate `managerId` là manager active thật trong `createUserAction` (chống leak data qua RLS team policy).
3. (Medium) Quyết định: disabled user còn cookie vẫn gọi được server action — chấp nhận MVP (đã ghi plan) hay bổ sung check status trong guard.
4. (Medium) Fix UX overlap: hiển thị được danh sách phiên trùng sau khi lưu (không chỉ toast đếm).
