# Implementation Review Report — metub-live-ops

Ngày: 2026-08-23
Phạm vi: 7 slices trong `plan.md` — BUILD đã hoàn thành, quality gates pass (56 tests), smoke test API đạt.

---

## Verdict: **Minor Only** (PASS với vài lệch nhỏ — không có Fix Required)

Không có lỗi chặn. Toàn bộ 7 slice + RLS được implement đúng theo plan, lệch duy nhất ở 4 điểm nhỏ (dead code OverlapWarning, manager tạo session, race-check thiếu ở 2 action, seed dùng UTC).

---

## 1. Bảng AC Coverage

### Slice 1: Setup + Auth + Middleware

| AC | Status | Ghi chú |
|----|--------|---------|
| Next.js App Router + TS strict + Tailwind v4 + pnpm | PASS | `package.json`, `tsconfig.json` (`strict: true`), `next.config.ts` (reactStrictMode), `app/globals.css` (@import tailwindcss) |
| `.env.example` + `.env.local` + `.gitignore` chặn `.env*` | PASS | `.env.example` đủ 3 keys; `.gitignore` chặn `.env`, `.env.local`, `.env.*` |
| Supabase clients: client/server/admin (server-only) | PASS | `lib/supabase/client.ts`, `server.ts`, `admin.ts` (`import 'server-only'`) |
| `/login` RHF + zod, lỗi tiếng Việt | PASS | `features/auth/components/login-form.tsx` + `features/auth/actions.ts` (loginSchema) |
| Login → redirect theo role | PASS | `loginAction` redirect `ROLE_HOME[role]` (auth/actions.ts:41); middleware đồng bộ |
| Chưa login → `/login`; đã login vào `/login`/`/` → trang role | PASS | `middleware.ts:49-74` |
| Staff vào `/admin` → `/sessions`; manager vào `/sessions` OK | PASS | `ROLE_PATHS` (middleware.ts:11-15) |
| Logout header | PASS | `AppShell` gọi `logoutAction` → signOut + redirect /login |
| Guard disabled → `/login?error=disabled` | PASS | `app/(app)/layout.tsx:22-24` + hiển thị ở `app/login/page.tsx:22-26` |
| Formatters đúng + unit test | PASS | `lib/formatters.ts` + `tests/formatters.test.ts` (9 tests) |

### Slice 2: Data layer + RLS + Seed

| AC | Status | Ghi chú |
|----|--------|---------|
| Migration `0001_init.sql` theo 3.4 | PASS | bảng/enum/index/trigger/RLS đủ, xem mục 3 dưới |
| Domain types + normalize | PASS | `features/{sessions,rooms,admin,dashboard}/types.ts` — `normalizeSession/Room/UserRow` |
| Route handlers GET theo role | PASS | `/api/sessions`, `/api/rooms`, `/api/users` — `requireApiUser` + RLS enforce |
| `pnpm seed` idempotent, đủ 4 user + 4 room + sessions trải state | PASS | `scripts/seed.ts` — upsert theo email/room/session key, chạy lại không nhân đôi |
| Kiểm thử tay scope từng role | PASS | smoke test API đã xác nhận: staff chỉ session mình, manager team, admin all |

### Slice 3: Staff Sessions

| AC | Status | Ghi chú |
|----|--------|---------|
| Bảng session mình, sort ngày+giờ, room + "đã xoá", status, revenue/orders | PASS | `sessions-table.tsx` — `fetchSessions` order date/start_time |
| Tạo session: RHF+zod, chọn room active, end>start, cảnh báo trùng nhưng vẫn lưu | **Partial** | Server action tính overlaps đúng (actions.ts:73-79); UI chỉ toast "trùng lịch với N phiên" (session-form.tsx:66) — KHÔNG liệt kê danh sách phiên trùng như `OverlapWarning` plan 4.2 yêu cầu. Component `OverlapWarning` tạo ra nhưng không được dùng (dead code) |
| Start: SCHEDULED → LIVE | PASS | `startSession` + assertTransition + `.eq('status','scheduled')` race-check |
| Complete + popup nhập revenue/orders bắt buộc ≥0 | PASS | `result-popover.tsx` (mode complete) + `completeSession` |
| Sửa kết quả COMPLETED | PASS | `result-popover.tsx` (mode edit) + `updateSessionResult` |
| Cancel SCHEDULED (confirm inline) | PASS | `sessions-table.tsx:153-177` confirm "Chắc chắn?" |
| Sửa thông tin SCHEDULED prefilled + warning | PASS | `SessionForm` prop `session?` dùng chung create/edit |
| Action sai state bị chặn UI lẫn server | PASS | nút ẩn qua `canStart/...` + server `assertTransition` |
| Manager xem `/sessions` toàn team (không summary) | PASS | `showStaff` + link sang dashboard |
| Unit tests state-machine + overlap + schema | PASS | `tests/state-machine.test.ts` (14), `overlap.test.ts` (13), `session-types.test.ts` (10) |

### Slice 4: Manager Dashboard

| AC | Status | Ghi chú |
|----|--------|---------|
| Today summary: tổng đơn + tiền VND + số LIVE hôm nay | PASS | `computeTodaySummary` (dashboard/types.ts) + `TodaySummary` component — dòng chữ, không KPI card |
| Bảng toàn team + highlight LIVE (nền đen chữ trắng) | PASS | `team-sessions-table.tsx:57` `bg-ink text-paper` |
| Filter ngày/room/staff + empty state | PASS | `filter-bar.tsx` URL search params → query key đổi → refetch |
| Dashboard chỉ xem, thao tác sang `/sessions` | PASS | `DashboardTableFooter` link "/sessions" |
| Staff vào `/dashboard` → redirect | PASS | `ROLE_PATHS` middleware |

### Slice 5: Rooms CRUD (soft delete)

| AC | Status | Ghi chú |
|----|--------|---------|
| `/rooms` bảng room team + trạng thái | PASS | `rooms-table.tsx` — "Hoạt động"/"Đã xoá" |
| Thêm room RHF+zod trim 1-100 | PASS | `room-form.tsx` + `createRoomSchema` |
| Sửa tên room | PASS | `updateRoom` + inline edit |
| Xoá mềm confirm → `deleted_at = now()` | PASS | `softDeleteRoom` (`.is('deleted_at', null)`), không DELETE cứng |
| Sessions hiển thị "đã xoá"; form tạo/sửa chỉ room active | PASS | `sessions-table.tsx:115`, `team-sessions-table.tsx:63`, `session-form.tsx:81` `activeRooms`; `/api/rooms` staff lọc `deleted_at is null` |
| Staff không truy cập `/rooms` | PASS | middleware ROLE_PATHS |

### Slice 6: Admin Users

| AC | Status | Ghi chú |
|----|--------|---------|
| `/admin` bảng users: email, role, manager, status, Disable/Enable | PASS | `users-table.tsx` |
| Tạo account: email, password min 6, role; staff → bắt buộc manager | PASS | `createUserFormSchema.superRefine` + server `createUserSchema.superRefine` |
| Tạo thành công → toast + refetch | PASS | `create-user-form.tsx` mutation + invalidate |
| Disable chặn login; Enable khôi phục | PASS | layout guard redirect; smoke test xác nhận |
| Manager/Staff vào `/admin` → redirect | PASS | middleware |
| Lỗi email trùng/password yếu → toast tiếng Việt | PASS | error message từ Supabase + toast |

### Slice 7: Polish UI

| AC | Status | Ghi chú |
|----|--------|---------|
| Design tokens: mono, đen/trắng/xám, không bo góc, border đồng nhất | PASS | `globals.css` @theme + `* { border-radius: 0 !important }` |
| Empty states tiếng Việt | PASS | "Chưa có phiên nào." / "Chưa có phòng nào." / "Chưa có tài khoản nào." |
| Loading states spinner | PASS | `Spinner` ("Đang tải...") cho mọi bảng |
| Toast lỗi/thành công tiếng Việt mọi mutation | PASS | `toast.tsx` + gọi ở từng mutation |
| Responsive tối thiểu `overflow-x-auto` | PASS | `Table` bọc div overflow-x-auto |
| Copy tiếng Việt, không i18n | PASS | toàn bộ UI copy tiếng Việt; không thấy i18n dep |
| README.md hướng dẫn setup + demo accounts | PASS | `README.md` — env, migration, seed, deploy Vercel, bảng phân quyền |
| Deploy Vercel public | **UNVERIFIED** | không verify được từ source; README có hướng dẫn. Smoke test API đạt (đã xác nhận ngoài) |

---

## 2. RLS — verify chi tiết (`supabase/migrations/0001_init.sql`)

| Yêu cầu | Status | Ghi chú |
|---------|--------|---------|
| Role đọc từ `app_metadata.role` | PASS | toàn bộ policy dùng `auth.jwt() -> 'app_metadata' ->> 'role'` (khác plan 3.4 dùng `auth.jwt() ->> 'role'` — **đúng hơn**, vì claim gốc `role` = 'authenticated'; comment ở dòng 65-66 giải thích) |
| Update có `using` + `with check` | PASS | `profiles_update_admin` (69), `rooms_update_manager` (80), `sessions_update_own` (95-97), `sessions_update_team` (98-106) — đầy đủ, tốt hơn plan (plan chỉ ghi using) |
| Staff chỉ session mình | PASS | `sessions_select_own` (85) |
| Manager session team | PASS | `sessions_select_team` (86-89) |
| Rooms soft delete (không policy delete cứng room/session) | PASS | rooms có `rooms_delete_manager` (81) nhưng server chỉ dùng `update deleted_at`; sessions KHÔNG có policy delete (107) |
| Staff đọc room manager mình | PASS | `rooms_select_staff` (76-78) — mở rộng đã được plan xác nhận (mục 3.4 warning + risk 1) |
| Policy bổ sung `profiles_select_team_members` (71) | PASS | **Cần thiết** — manager join staff display_name + subquery RLS `sessions_select_team`/`rooms_select_staff` cần select policy trên profiles; plan không liệt kê nhưng đúng chức năng |
| Insert admin profiles | PASS | `profiles_insert_admin` with check |
| `chk_sessions_result_requires_completed` | PASS | dòng 44-46 |
| `updated_at` trigger | PASS | dòng 53-56 |

Không phát hiện lỗ hổng RLS. Smoke test qua API xác nhận: insert/update với check đúng phân quyền.

---

## 3. Issues / Lệch plan

### Minor (không chặn, nên sửa)

1. **`OverlapWarning` là dead code + warning trùng giờ không liệt kê danh sách**
   - `features/sessions/components/overlap-window.tsx` được tạo (đúng file mapping slice 3) nhưng **không được import ở đâu**.
   - Plan 4.2/AC slice 3: "hiển thị cảnh báo nhẹ (**danh sách session trùng**)". Thực tế: `session-form.tsx:64-68` chỉ toast `"Đã lưu. Cảnh báo trùng lịch với ${overlaps.length} phiên."` — không hiện danh sách. Chức năng "cảnh báo + vẫn lưu" vẫn đạt; chỉ lệch UX so với plan.
   - Gợi ý: render `<OverlapWarning overlaps={...}/>` trong `SessionForm` sau khi mutation thành công.

2. **Manager có thể tạo session (lệch plan 4.4)**
   - Plan 4.4: "Manager (không tạo — **nút ẩn; action chỉ cho staff**)". Thực tế:
     - `features/sessions/actions.ts:53` — `requireUser(['staff', 'manager'])` (action cho cả manager).
     - `sessions-page-view.tsx:18` — nút "+ Tạo phiên mới" render không điều kiện → manager thấy và tạo được session với `staff_id = chính mình`.
   - Không vi phạm RLS (`sessions_insert_own` cho phép), không phá vỡ giới hạn "manager không tạo session **cho staff**", nhưng lệch chỉ dẫn plan. Nên giới hạn action staff-only + ẩn nút cho manager (pass `showCreate` theo role).

3. **Race-condition check (plan 4.7) thiếu ở 2 action**
   - `updateSession` (actions.ts:109-120) và `updateSessionResult` (284-290) dùng `.eq('status', expected)` nhưng **không `.select()` + check `updated.length === 0`** như `startSession`/`completeSession`/`cancelSession`. Nếu state đổi giữa select và update → update thành no-op nhưng vẫn trả `{ ok: true }` (user thấy "Đã cập nhật" nhưng data không đổi). Plan 4.7 yêu cầu trả lỗi "Phiên đã được cập nhật, vui lòng tải lại".
   - Không phải lỗi bảo mật; là lỗ hổng consistency hiếm gặp (single-user MVP). Nên thêm check row-count cho đồng bộ.

4. **Seed dùng UTC cho ngày — có thể lệch "hôm nay" so với dashboard Asia/Ho_Chi_Minh**
   - `scripts/seed.ts:111` — `toIso = (d) => d.toISOString().slice(0, 10)` (UTC). Dashboard dùng `lib/today.ts` `todayIso()` (Asia/Ho_Chi_Minh).
   - Nếu chạy seed trong khoảng 00:00–06:59 giờ Việt Nam → session "hôm nay" bị gán ngày hôm trước (UTC) → dashboard "KẾT QUẢ HÔM NAY" = 0, không highlight LIVE hôm nay. Nên dùng `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })` cho thống nhất.

### Ghi chú khác (không phải issue)

- `app/(app)/page.tsx` (redirect placeholder) — có đúng plan.
- `Card`, `Badge`, `formatDateLong` tạo ra nhưng không dùng — plan liệt kê chúng trong file mapping/§4.3 (formatDateLong ghi "tuỳ chọn") → không coi là lệch.
- `hooks/use-toast.ts` re-export từ `components/ui/toast.tsx` — plan cho phép 1 trong 2 nơi; làm cả hai vô hại.
- Middleware matcher không loại trừ `/login` như plan mô tả, nhưng xử lý trong code (`isLoginPath`) — tương đương và đúng chức năng.
- `GET /api/sessions` không dùng tham số `scope=own|team` như plan 4.5, mà dựa hoàn toàn RLS — đơn giản hơn và đúng yêu cầu "RLS enforce".

---

## 4. Kết luận

| Hạng mục | Kết quả |
|----------|---------|
| Files khớp plan | **yes** (mọi file 🟢 trong mapping đều tồn tại; không thấy file ngoài scope) |
| ACs full coverage | **yes** (1 Partial: hiển thị danh sách trùng giờ; 1 UNVERIFIED: deploy link) |
| Logic implement đúng | **yes** (state machine, overlap, race-check phần lớn, normalize, summary) |
| Conventions | **yes** (TS strict, FSD nhẹ, key factory, shared formatters, RHF+zod, tiếng Việt) |
| Boundaries (không làm quá scope) | **yes** — không manager tạo session *cho staff* ngoài phạm vi, không DELETE cứng, không realtime/CI/i18n/chart/dialog chi tiết, admin không xem sessions/dashboard |
| Quality gates | **pass** — typecheck ✓, lint ✓, test 56/56 ✓, build ✓ |
| RLS | **đúng** — app_metadata.role, using+with check, staff own / manager team, rooms soft delete, không policy delete session |

**Verdict: Minor Only** — 4 điểm minor nêu ở mục 3 (đáng fix cho khớp plan/chất lượng, không chặn release). Không có Fix Required.
