# Code Review 2 — Re-verify fixes (metub-live-ops)

**Ngày:** 2026-08-23
**Phạm vi:** Verify các fix từ `code-review-1.md` + `security-audit-1.md` (commit `1c0483d`).
**Quality gates đã chạy lại:**
- `pnpm typecheck` — ✅ pass
- `pnpm lint` — ✅ pass
- `pnpm test` — ✅ 75 tests / 8 files pass
- `pnpm build` — ✅ pass

---

## Review Summary

**Verdict: Minor Only** — toàn bộ fix chính đều đúng và đủ, không hồi quy phân quyền. Còn **1 finding mới Medium** (cache `statusCache` không reset theo request — stale sau khi admin mở khoá user) và **1 Low/UX regression** (disabled user bị redirect về `/login` không kèm `?error=disabled` + code fetch status thừa trong layout).

---

## Bảng fix + status

| # | Fix yêu cầu | File | Status | Ghi chú |
|---|-------------|------|--------|---------|
| 1 | `guards.ts` — getCurrentUser fetch `profiles.status`, disabled → null; requireUser phân biệt disabled vs chưa login | `features/auth/lib/guards.ts:29-42, 56-82` | ✅ Fix đúng | Có per-request intent nhưng dùng **module-level variable** → stale cache (xem Finding mới bên dưới). `requireApiUser` (`lib/api-helpers.ts:11-24`) dùng chung `getCurrentUser` → **API routes cũng chặn disabled** ✅ |
| 2 | Migration — xoá `sessions_insert_team`; trigger `trg_sessions_validate` state machine + revenue/orders + room ∈ team + chặn staff disabled | `supabase/migrations/0001_init.sql:59-116, 150-151` | ✅ Fix đúng | Trigger M3: state machine đúng (scheduled→live/cancelled, live→completed, completed/cancelled bất biến); revenue/orders chỉ đổi khi old ∈ (live, completed); completed không âm. M4: room ∈ team staff + staff disabled bị chặn ở INSERT/đổi room. Trigger chạy quyền owner → RLS không ảnh hưởng. Policy `sessions_insert_team` đã xoá kèm comment rõ |
| 3 | `createUserAction` validate managerId (role='manager' AND active); `setUserStatusAction` zod + check rows | `features/admin/actions.ts:13-16, 39-50, 92-110` | ✅ Fix đúng | managerId validate qua service role client trước khi createUser; setStatus có `setStatusSchema` (uuid + enum) + check `updated.length === 0` |
| 4 | `next.config.ts` — security headers | `next.config.ts:3-26` | ✅ Fix đúng | X-Frame-Options DENY, nosniff, Referrer-Policy, HSTS, CSP (self-only + supabase connect-src, frame-ancestors none, base-uri/form-action self). CSP còn `unsafe-inline`/`unsafe-eval` trong script-src — chấp nhận được cho Next.js + MVP, nên siết khi production |
| 5a | Xoá dead code | `hooks/use-toast.ts`, `lib/supabase/client.ts`, `components/ui/card.tsx`, `components/ui/badge.tsx` DELETED; `lib/query-keys.ts:10` bỏ `managers`; `features/sessions/services/session-service.ts` bỏ `fetchSessionById` | ✅ Fix đúng | Đã verify không còn reference nào tới các module/export này |
| 5b | `softDeleteRoom` check rows | `features/rooms/actions.ts:79-89` | ✅ Fix đúng | `.select('id')` + check `updated.length === 0` → "Phòng không tồn tại hoặc đã xoá." |
| 5c | Dashboard 2 queries | `features/dashboard/components/dashboard-page-view.tsx:19-24` | ✅ Fix đúng | Bỏ `useSessions`, derive danh sách staff từ `dashboardQuery.data.sessions` |
| 5d | `fetchSessions` select cột cụ thể | `features/sessions/services/session-service.ts:16-21` | ✅ Fix đúng | Select đủ 11 cột cần + 2 relation, bỏ `*` |
| 5e | Index `(status, date)` | `supabase/migrations/0001_init.sql:51` | ✅ Fix đúng | `idx_sessions_status_date` |
| 5f | Overlap warning giữ form mở khi có overlaps | `features/sessions/components/session-form.tsx:61-78` | ✅ Fix đúng | Chỉ `onDone?.()` khi `resultOverlaps.length === 0`; khi có overlap giữ form + render `OverlapWarning` danh sách |
| 5g | Lows linh tinh | `result-popover.tsx` import domain `Session`; `status-badge.tsx` bỏ ternary no-op; `sessions-table.tsx` bỏ prop `onOpenCreate` thừa | ✅ Fix đúng | |

---

## Finding mới (từ chính fix #1)

| Severity | File:Line | Mô tả | Đề xuất fix |
|----------|-----------|-------|-------------|
| **Medium** | `features/auth/lib/guards.ts:10` | **`statusCache` là module-level variable, không reset theo request.** Trong Next.js (server actions/route handlers chạy chung process), cache keyed theo `user.id` nhưng **không bao giờ bị xoá**. Kịch bản: admin disable user A → A bị chặn (cache `{id: A, disabled: true}`) → admin enable lại A → **request sau của A vẫn đọc cache cũ → bị chặn oan cho tới khi process restart**. Đây là regression tiềm ẩn của fix #1. | Dùng `import { cache } from 'react'` để wrap `getCurrentUser` (request-scoped), hoặc bỏ cache, hoặc lưu status vào `request`/`AsyncLocalStorage`. Đơn giản nhất: `export const getCurrentUser = cache(async () => {...})` — React cache tự reset mỗi request. |
| Low | `app/(app)/layout.tsx:8-23` | **UX regression nhỏ:** giờ `getCurrentUser()` trả null khi disabled → layout `redirect('/login')` **không kèm `?error=disabled`** → người dùng bị khoá thấy login form thường, mất thông báo "Tài khoản đã bị khoá" (trước đây có). Đoạn fetch `profiles.status` ở layout:15-22 giờ là **dead code** (không bao giờ chạm tới user disabled vì đã bị redirect ở dòng 10). | Redirect `/?error=disabled` khi user null (cần phân biệt disabled vs chưa login ở layout, hoặc `requirePageUser` trả thêm reason), và bỏ đoạn fetch status thừa. |
| Low | `features/admin/actions.ts:40-50` | Race hiếm: giữa lúc validate managerId và insert profile, manager có thể bị disable. | Chấp nhận cho MVP; nếu muốn chặt, validate lại trong cùng transaction/trigger. |
| Info | `next.config.ts:12` | CSP `script-src 'unsafe-inline' 'unsafe-eval'` — cần thiết cho Next.js hiện tại; khi lên production nên thử siết bằng nonce/hash. | Theo dõi khi hardening. |
| Info | Migration không idempotent khi đã apply bản cũ trên Supabase | `create type/table/policy` sẽ lỗi "already exists". | Đã ghi trong plan (rollback = drop schema re-apply) — chấp nhận MVP; nếu cần, viết migration mới `0002_*.sql` thay vì sửa `0001`. |

---

## Regression check (không có hồi quy)

- ✅ **Manager không tạo session:** `createSession` vẫn `requireUser(['staff'])` (`actions.ts:53`) + policy `sessions_insert_team` đã xoá → chặn 2 lớp (app + DB).
- ✅ **Staff/manager/admin scope:** middleware + `requirePageUser` + RLS giữ nguyên hành vi; trigger chỉ thêm validate, không thay đổi quyền đọc.
- ✅ **Staff disabled:** bị chặn ở 3 lớp — layout guard (getCurrentUser null), server actions (`requireUser`), DB trigger (`sessions_validate` raise) + RLS `rooms_select_staff` có `status='active'`.
- ✅ **Race-check** (`.eq('status', expected)` + check row) giữ nguyên ở mọi action.
- ✅ **75 tests pass**, build OK, bundle không đổi đáng kể (~102-143 kB).

---

## Kết luận

**Verdict: MINOR ONLY** — đủ điều kiện merge.

**Cần xử lý trước hardening production (1 item):**
1. **(Medium)** Fix `statusCache` stale trong `guards.ts` — dùng `cache()` của React (request-scoped) — nếu không, admin enable lại user vẫn bị chặn tới khi restart process.

**Có thể xử lý sau (Low/UX):**
2. Layout redirect `/?error=disabled` khi disabled (khôi phục thông báo), bỏ fetch status thừa trong layout.
