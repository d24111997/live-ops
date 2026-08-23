# Security Audit Report #2 (Re-verify) — metub-live-ops

- **Ngày:** 2026-08-23
- **Cơ sở:** re-verify các fix từ `security-audit-1.md` + `code-review-1.md`
- **Kết luận:** **PASS** — toàn bộ High/Medium đã fix đúng; còn sót vài Low/Minor không chặn release.
- **Chỉ đọc + báo cáo — không sửa source code.**

## Verification commands

| Command | Kết quả |
|---------|---------|
| `pnpm typecheck` | ✅ pass |
| `pnpm lint` | ✅ pass |
| `pnpm test` | ✅ 75/75 tests pass |
| `pnpm build` | ✅ pass |

## Bảng fix verify

| # | Severity (trước) | Fix yêu cầu | Status | Ghi chú |
|---|------------------|-------------|--------|---------|
| 1 | **High** | Disabled bypass — `getCurrentUser()` check `profiles.status` | ✅ **Fixed** | `guards.ts:29-42` + per-request cache; disabled → null |
| 2 | **Med** | RLS — xoá `sessions_insert_team` + trigger `trg_sessions_validate` | ✅ **Fixed** | Trigger enforce state machine + room ∈ team + staff active |
| 3 | **Med** | managerId phải là profile role='manager' AND active | ✅ **Fixed** | `admin/actions.ts:40-50` dùng service role client |
| 4 | **Med** | Security headers (X-Frame-Options, nosniff, HSTS, CSP, Referrer-Policy) | ✅ **Fixed** | `next.config.ts:3-26` |
| 5 | **Med** | `setUserStatusAction` zod validate + check row affected | ✅ **Fixed** | `admin/actions.ts:13-16, 92-110` |
| 6 | Low | UUID validate actions, `.env.example`, dead code | ⚠️ **Partial** | `.env.example` tracked ✅, `client.ts` xoá ✅; `fetchSessionById` dead code còn lại, action `id` chưa validate UUID riêng |

## Chi tiết verify

### 1. [HIGH] Disabled bypass — ✅ FIXED, không còn đường bypass
- `features/auth/lib/guards.ts:29-42` — `getCurrentUser()` fetch `profiles.status`; `disabled` hoặc thiếu profile → trả `null`. Cache per-request tránh query lặp.
- `requireUser` (guards.ts:56-82) phân biệt disabled ("Tài khoản đã bị khoá.") vs chưa đăng nhập.
- **Grep toàn bộ codebase:** chỉ còn 3 nơi gọi `auth.getUser()` trực tiếp:
  1. `middleware.ts:43` — chỉ redirect page-level, không expose data (layout chặn sau đó).
  2. `guards.ts:21` — chính guard.
  3. `guards.ts:65` — bên trong `requireUser` để phân biệt disabled.
- **Không có** route handler hoặc server action nào gọi `getUser()`/Supabase trực tiếp mà không qua `requireUser`/`requireApiUser`.
- Tất cả server actions (`features/sessions/actions.ts` ×5, `features/rooms/actions.ts` ×3, `features/admin/actions.ts` ×2) đều qua `requireUser`. Tất cả API routes (`/api/users|rooms|sessions|dashboard`) đều qua `requireApiUser` → `getCurrentUser`.
- **`setUserStatusAction` cũng qua `requireUser(['admin'])`** → admin bị disable tự mở khoá bản thân bị chặn (getCurrentUser trả null khi disabled). Lỗ hổng H1 đã đóng.
- Kết luận: **hết đường bypass qua guard**. Đây là fix quan trọng nhất và đã đúng.

### 2. [MED] RLS + trigger — ✅ FIXED
- `0001_init.sql:151` — `sessions_insert_team` đã xoá (manager không insert session, enforce ở DB).
- Trigger `trg_sessions_validate` (lines 62-116) verify:
  - ✅ **State machine:** `scheduled→live/cancelled`, `live→completed`, `completed/cancelled` là trạng thái cuối (raise exception nếu vi phạm).
  - ✅ **Revenue/orders:** chỉ được đổi khi `old.status in ('live','completed')`; completed không âm.
  - ✅ **Room ∈ team:** insert + update (khi đổi room) check `rooms.manager_id = staff.manager_id`; room tồn tại; staff tồn tại; staff `active`.
  - ✅ Chặn bypass state machine qua anon key trực tiếp.
- ⚠️ Gap nhỏ (Low, xem Finding mới #A): check "staff disabled" chỉ nằm trong block `room_id is distinct from old.room_id or tg_op = 'INSERT'` — **UPDATE không đổi room thì không check disabled**. Với RLS update trực tiếp qua anon key, disabled staff (còn token) vẫn start/complete session mình. Đã bị chặn ở tầng app (H1) nên không khai thác được trong thực tế, nhưng nên đưa check disabled ra ngoài block room.

### 3. [MED] managerId validate — ✅ FIXED
- `admin/actions.ts:40-50` — trước khi tạo staff, query profile qua **service role client** (`admin.from('profiles')`) → check `role === 'manager' && status === 'active'`; sai → "Quản lý không hợp lệ." Đúng ý đồ: không bị RLS team leak chặn (dùng service role), không cho trỏ tới admin/staff/disabled.

### 4. [MED] Security headers — ✅ FIXED
- `next.config.ts` — `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS `max-age=63072000; includeSubDomains; preload`, CSP có `frame-ancestors 'none'`, `connect-src 'self' https://*.supabase.co`, `base-uri 'self'`, `form-action 'self'`.
- ⚠️ CSP dùng `script-src 'unsafe-inline' 'unsafe-eval'` — cần thiết cho Next dev/hot-reload; chấp nhận được cho MVP nhưng nên siết khi tách production (xem Finding mới #B).

### 5. [MED] setUserStatusAction — ✅ FIXED
- `admin/actions.ts:13-16` — `setStatusSchema` validate `userId: z.string().uuid()` + `status: z.enum(['active','disabled'])`.
- Check row affected (lines 108-110): update `.select('id')`, không có row → "Không tìm thấy tài khoản." (không còn "thành công" khi user không tồn tại).

### 6. Lows — ⚠️ PARTIAL
- ✅ `.env.example` — giờ được git track (`.gitignore:24-25` có `!.env.example`; `git ls-files` hiện `.env.example`).
- ✅ `lib/supabase/client.ts` (`createSupabaseBrowserClient`) — **đã xoá** (lib/supabase chỉ còn `admin.ts`, `server.ts`); login dùng server action, không cần browser client.
- ⚠️ `fetchSessionById` (`session-service.ts:41-51`) — **vẫn còn, dead code** (không nơi nào import).
- ⚠️ Các action session (`updateSession/startSession/completeSession/cancelSession/updateSessionResult`) nhận `id` chưa validate UUID tại boundary — DB reject value sai, không khai thác được (guard + RLS chặn scope), chỉ gây 500. Low còn sót.

## Findings mới (từ re-verify)

| # | Severity | Finding | Location | Đề xuất |
|---|----------|---------|----------|---------|
| A | **Low** | Trigger `sessions_validate` chỉ check staff disabled khi INSERT hoặc đổi room — UPDATE cùng room không check. Disabled staff (token cũ) qua anon key vẫn start/complete session mình | `supabase/migrations/0001_init.sql:69-86` | Chuyển check `v_staff_status = 'disabled'` ra khỏi block room (check cho mọi INSERT/UPDATE) |
| B | **Low** | CSP `script-src 'unsafe-inline' 'unsafe-eval'` — không chống được XSS nếu có | `next.config.ts:12` | Siết CSP cho production build (bỏ unsafe-eval, dùng nonce/hash nếu cần) |
| C | **Low** | `fetchSessionById` dead code còn lại | `features/sessions/services/session-service.ts:41-51` | Xoá (fix dở từ code-review-1) |
| D | **Low** | Session action `id` không validate UUID ở boundary (các action khác ngoài `setUserStatusAction`) | `features/sessions/actions.ts:88,144,182,229,267` | Thêm `z.string().uuid()` hoặc check regex đầu action |
| E | **Info** | `loginAction` không chặn disabled trước khi login — disabled vẫn đăng nhập thành công rồi bị layout redirect `/login?error=disabled` (an toàn, chỉ lạ UX) | `features/auth/actions.ts:24-41` | Check `profiles.status` trong loginAction, trả lỗi "Tài khoản đã bị khoá." ngay |
| F | **Info** | `(app)/layout.tsx:14-24` fetch profile status dư — đã redundant với `getCurrentUser` (lưu 1 query mỗi request) | `app/(app)/layout.tsx:14-24` | Bỏ block, dựa vào `getCurrentUser` |

## Không còn tồn tại (đã verify hết 7 nhóm audit gốc)

- **Auth/session:** @supabase/ssr pattern đúng; guards dùng `getUser()` không `getSession()`; cookie handling chuẩn.
- **Authorization RLS:** không `for all`/`using true`; mọi update có `using + with check`; role claim đọc từ `app_metadata.role` nhất quán.
- **Service role key:** `admin.ts` server-only; `/api/users` + `createUserAction` check role admin **trước** khi dùng service role.
- **Input validation:** mọi action zod-validate payload; `staff_id` từ session, không nhận từ input.
- **Injection/IDOR:** parameterized queries; IDOR chặn bởi RLS + with check + trigger room-ownership.
- **Secrets:** không hardcode key; `.env.example` placeholder; seed fail-fast; `.env.local` bị ignore.
- **Race condition:** conditional update `.eq('status', …)` giữ nguyên — chống double submit start/complete.

## Khuyến nghị tổng hợp

1. (Không chặn release) Bổ sung fix A — đưa check staff-disabled ra ngoài block room trong trigger (1 dòng dịch chuyển).
2. Dọn dead code `fetchSessionById` (C) và UUID-validate các action session id (D) — thời lượng nhỏ.
3. Siết CSP (B) khi chuẩn bị production.
4. Cân nhắc E/F cho UX gọn hơn.
