# Security Audit Report #3 (Final Re-verify) — metub-live-ops

- **Ngày:** 2026-08-23
- **Cơ sở:** re-verify vòng fix thứ 2 (từ `security-audit-2.md` + `code-review-2.md`)
- **Kết luận:** **PASS** — không còn High/Medium. Chỉ còn Low/Info chấp nhận được cho MVP (ghi rõ bên dưới).
- **Chỉ đọc + báo cáo — không sửa source code.**

## Verification commands

| Command | Kết quả |
|---------|---------|
| `pnpm typecheck` | ✅ pass |
| `pnpm lint` | ✅ pass |
| `pnpm test` | ✅ 75/75 tests pass |
| `pnpm build` | ✅ pass |

## Bảng fix verify (vòng 2)

| # | Fix yêu cầu | Status | Ghi chú |
|---|-------------|--------|---------|
| 1 | `getCurrentUser = cache(...)` React request-scoped; `isProfileDisabled()` | ✅ **Fixed** | `guards.ts:18-45` — `cache()` từ react (memoize per-request, không stale cross-request); `isProfileDisabled` tách riêng (guards.ts:48-56) |
| 2 | `loginAction` chặn disabled ngay sau signIn | ✅ **Fixed** | `auth/actions.ts:41-51` — fetch profile, disabled → `signOut()` + trả lỗi "Tài khoản đã bị khoá." |
| 3 | UUID validate actions sessions (5) + rooms (2) | ✅ **Fixed** | `sessionIdSchema` (sessions/types.ts:38) dùng ở cả 5 action; `roomIdSchema` (rooms/types.ts:13) dùng ở updateRoom + softDeleteRoom; createSession/room validate qua schema có sẵn UUID |
| 4 | Trigger `sessions_validate`: staff active MỌI insert/update | ✅ **Fixed** | `0001_init.sql:68-77` — check staff tồn tại + active **ngoài** block room (mọi INSERT/UPDATE); state machine + revenue theo status + room ∈ team giữ nguyên |
| 5 | Confirmation vòng trước (disable chặn action/API, xoá insert_team, managerId validate, security headers) | ✅ **Confirmed** | Xem bảng dưới |

## Verify 7 nhóm audit gốc

### 1. Auth & session — ✅
- `getCurrentUser` dùng React `cache()` — đúng pattern, hết bug stale `statusCache` module-level (audit-2 Finding E cũ).
- Chỉ còn 3 nơi gọi `auth.getUser()`: `guards.ts:22,71,94` — tất cả bên trong guard/login phân biệt disabled. Không có route handler / action nào gọi thẳng.
- `requireUser` (guards.ts:62-81): disabled → "Tài khoản đã bị khoá."; `requirePageUser` (87-103): disabled → redirect `/login?error=disabled`.
- Login chặn disabled ngay tại action (trả lỗi + signOut) — không còn trải nghiệm "đăng nhập xong bị redirect".

### 2. Authorization (RLS) — ✅
- Không `for all` / `using true`; mọi update policy đủ `using + with check`; role claim đọc nhất quán từ `auth.jwt() -> 'app_metadata' ->> 'role'`.
- `sessions_insert_team` đã xoá (line 154) — manager không insert session, enforce ở DB.
- Trigger `trg_sessions_validate` (lines 62-119) là defense-in-depth authoritative:
  - Staff active mọi insert/update (lines 68-77) — **đã fix finding A của audit-2** (check ngoài block room).
  - State machine: scheduled→live/cancelled, live→completed, cuối không đổi (91-102).
  - Revenue/orders chỉ đổi khi old.status live/completed (104-109); completed không âm (111-114).
  - Room ∈ team khi insert/đổi room (79-89).

### 3. Service role key — ✅
- `lib/supabase/admin.ts` server-only; không có browser client (grep `createBrowserClient` = 0).
- `/api/users` + `createUserAction` check role admin **trước** khi tạo admin client.
- managerId validate dùng service role client (admin/actions.ts:41-45) — tránh RLS team leak.

### 4. Input validation — ✅
- Mọi server action zod validate: sessions (5) id + payload, rooms (2) id + payload, admin createUser + setStatus (UUID + enum), login.
- `staff_id` không bao giờ nhận từ input (lấy từ session `user.id`).

### 5. Injection / IDOR — ✅
- Parameterized queries toàn bộ (không template SQL).
- IDOR chặn 3 lớp: RLS with check → trigger room/status/disabled → server action guard + conditional update `.eq('status', …)`.

### 6. Secrets — ✅
- Không hardcode key trong source/UI (seed password là Low chấp nhận cho local, ghi rõ).
- `.gitignore` có `!.env.example`; `.env.local` bị ignore.
- Service role key không bao giờ vào client bundle.

### 7. Race condition / mass assignment — ✅
- start/complete/cancel vẫn dùng conditional update `.eq('status', …)` — chống double submit.
- Mass assignment: payload zod whitelist + staff_id/manager_id ép từ session.

## Findings còn lại (Low/Info — chấp nhận cho MVP)

| # | Severity | Finding | Location | Ghi chú |
|---|----------|---------|----------|---------|
| A | **Low** | CSP `script-src 'unsafe-inline' 'unsafe-eval'` — giảm hiệu quả chống XSS nếu có | `next.config.ts:12` | Chấp nhận cho MVP (cần cho Next dev); siết khi production: bỏ unsafe-eval, nonce/hash cho inline |
| B | **Low** | Seed hardcode mật khẩu yếu (`admin123`, `staff123`) | `scripts/seed.ts:17-20` | Chỉ dùng local dev; cấm chạy seed trên production; đổi password mạnh nếu staging deploy |
| C | **Info** | API routes trả `error.message` Supabase/DB chi tiết (500) | `app/api/*/route.ts` | Low risk (authenticated only); nên log server-side + message generic khi production |
| D | **Info** | `fetchSessions` filter param (date/roomId/staffId) từ query string không validate định dạng — an toàn (parameterized + RLS scope), chỉ có thể gây 500 | `session-service.ts:27-29`, `app/api/sessions/route.ts` | Nên thêm zod ở route handler nếu muốn chắc chắn |

## Đã dọn sạch (không còn tồn tại)

- ❌ `fetchSessionById` dead code — đã xoá khỏi `session-service.ts` (còn `fetchSessions` duy nhất).
- ❌ `createSupabaseBrowserClient` — đã xoá (lib/supabase chỉ còn admin.ts + server.ts).
- ❌ `statusCache` module-level stale — thay bằng React `cache()`.
- ❌ Trigger check disabled chỉ khi đổi room — đã chuyển ra check mọi insert/update.
- ❌ Action session/room thiếu UUID validate — đã thêm `sessionIdSchema`/`roomIdSchema`.
- ❌ Login không chặn disabled ngay — đã fix.

## Kết luận

**PASS** — sẵn sàng cho MVP. Không còn lỗ hổng High/Medium; không còn đường bypass `getCurrentUser` status check (grep xác nhận mọi action/API route đều qua guard). Các Low/Info còn lại (CSP unsafe-inline, seed password, error message, filter param validation) là phòng thủ bổ sung khi lên production, không chặn release MVP.
