# Code Review 3 — Re-verify vòng fix 2 (metub-live-ops)

**Ngày:** 2026-08-23
**Phạm vi:** Verify vòng fix 2 từ `code-review-2.md` + `security-audit-2.md` (commit `e988967`).
**Quality gates đã chạy lại:**
- `pnpm typecheck` — ✅ pass
- `pnpm lint` — ✅ pass
- `pnpm test` — ✅ 75 tests / 8 files pass
- `pnpm build` — ✅ pass (sau khi clean `.next` — lỗi đầu tiên chỉ do cache cũ `middleware-manifest.json` bị thiếu, không phải lỗi code)

---

## Review Summary

**Verdict: PASS** — cả 5 fix vòng 2 đều đúng ý đồ, không còn finding nào từ các vòng trước còn sót, không hồi quy phân quyền. Còn lại chỉ là **2 suggestion nhỏ không chặn merge** (kèm bên dưới).

---

## Bảng fix + status

| # | Fix yêu cầu | File | Status | Ghi chú |
|---|-------------|------|--------|---------|
| 1 | `guards.ts` — `getCurrentUser = cache(...)` request-scoped, bỏ module variable `statusCache`; thêm `isProfileDisabled(userId)` | `features/auth/lib/guards.ts:18-45, 48-56` | ✅ Fix đúng | `cache()` từ `react` wrap toàn bộ — memoize theo request, **hết stale cache giữa các request** (finding Medium vòng 2 đã giải quyết triệt để). `isProfileDisabled` tách riêng, dùng chung trong `requireUser` (trả "Tài khoản đã bị khoá.") và `requirePageUser` (redirect `?error=disabled`) |
| 2 | `(app)/layout.tsx` — bỏ fetch status dead code, dùng `requirePageUser()`, disabled → `/login?error=disabled` | `app/(app)/layout.tsx:5-13` | ✅ Fix đúng | Layout chỉ còn 8 dòng: gọi `requirePageUser()`; bỏ hẳn fetch `profiles.status` thừa. Redirect disabled có `?error=disabled` (khôi phục thông báo, đúng UX) |
| 3 | UUID validate id action: `sessionIdSchema`/`roomIdSchema` | `features/sessions/types.ts:38`, `features/sessions/actions.ts` (updateSession:89, startSession:148, completeSession:189, cancelSession:239, updateSessionResult:280 — đủ **5/5**), `features/rooms/types.ts:13`, `features/rooms/actions.ts` (updateRoom:38, softDeleteRoom:70 — đủ **2/2**) | ✅ Fix đúng | `z.string().uuid()` chặn id rác ở boundary trước khi query; error tiếng Việt rõ ràng |
| 4 | Trigger `sessions_validate` — check staff active cho MỌI INSERT/UPDATE | `supabase/migrations/0001_init.sql:66-81` | ✅ Fix đúng | Block staff check **được kéo ra ngoài** (trước `if new.room_id is distinct from old.room_id or tg_op = 'INSERT'`): `select p.manager_id, p.status` chạy mọi INSERT/UPDATE; staff không tồn tại hoặc disabled → raise. State machine + room ∈ team + revenue/orders rules giữ nguyên đúng |
| 5 | `loginAction` chặn disabled ngay | `features/auth/actions.ts:41-51` | ✅ Fix đúng | Sau khi signIn thành công, fetch `profiles.status` → disabled: `signOut()` + trả lỗi "Tài khoản đã bị khoá. Liên hệ quản trị viên." (không để user đăng nhập rồi redirect) |

---

## Regression check (không có hồi quy)

- ✅ **Phân quyền 3 roles:** middleware + `requirePageUser` + `requireApiUser` + RLS giữ nguyên; `requireUser` vẫn phân biệt đúng disabled vs chưa login.
- ✅ **Manager không tạo session:** `createSession` staff-only (`requireUser(['staff'])`) + policy `sessions_insert_team` đã xoá + trigger không cho phép manager path nào mới.
- ✅ **RLS + trigger đúng:** trigger chạy quyền owner (không bị RLS chặn), staff disabled bị chặn ở cả 3 lớp (guard → action → DB trigger).
- ✅ **Race-check** (`.eq('status', expected)` + check row) giữ nguyên ở mọi action.
- ✅ **75 tests pass**, bundle không đổi đáng kể (~102-143 kB).

---

## Suggestion còn lại (không chặn merge)

| Severity | File:Line | Mô tả | Đề xuất |
|----------|-----------|-------|---------|
| Suggestion | `features/auth/lib/guards.ts:62-81, 87-104` | `requireUser`/`requirePageUser` gọi `getUser()` **lần 2** khi user null (chỉ để phân biệt disabled vs chưa login) — tốn thêm 1 call `auth.getUser()` + 1 query profile mỗi request fail. | Nếu muốn tối ưu: để `getCurrentUser` trả thêm reason (vd `{ ok, reason: 'disabled' | 'no_session' }`) hoặc dùng `sessionStorage` cờ khi login bị chặn. Chấp nhận được vì chỉ chạy khi user null/disabled. |
| Suggestion | `supabase/migrations/0001_init.sql` | Migration không idempotent khi đã apply bản cũ (create type/table/policy lỗi "already exists"). | Chấp nhận MVP (rollback = drop schema re-apply, đã ghi plan); khi lên production nên chuyển sang migration file mới (`0002_*.sql`). |
| Suggestion | `features/auth/actions.ts:42-51` | Login disabled chặn sau khi `signInWithPassword` thành công → user đã bị "đăng nhập" 1 nhịp rồi signOut. An toàn (có signOut), chỉ hơi thừa 1 bước. | Có thể check profile trước signIn bằng service role nếu muốn trả lỗi sớm hơn — nhưng sẽ lộ thông tin tài khoản tồn tại. Giữ cách hiện tại là đúng. |

---

## Kết luận

**Verdict: PASS** — không còn issue chặn merge. Toàn bộ findings từ `code-review-1.md`, `security-audit-1.md`, `code-review-2.md`, `security-audit-2.md` đã được xử lý đúng và đủ qua 2 vòng fix; quality gates pass sạch; không hồi quy phân quyền 3 roles. Các suggestion còn lại chỉ là tối ưu nhỏ, có thể để sau.
