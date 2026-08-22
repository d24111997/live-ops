# Security Audit Report — metub-live-ops (MVP Next.js + Supabase)

- **Ngày:** 2026-08-23
- **Phạm vi:** `app/`, `features/`, `lib/`, `middleware.ts`, `scripts/`, `supabase/migrations/0001_init.sql`, `.env.example`, `.gitignore`, `package.json`
- **Kết luận:** **Fix Required** — 1 High (disabled account bypass) phải fix trước release; các Medium theo sprint.
- **Chỉ đọc + báo cáo — không sửa source code.**

## Summary

| Severity | Count |
|----------|-------|
| Critical | 0 |
| High | 1 |
| Medium | 4 |
| Low | 4 |
| Info | 3 |

## Bảng lỗ hổng

| # | Severity | Vấn đề | Vị trí | Trạng thái |
|---|----------|--------|--------|-----------|
| 1 | **High** | Tài khoản bị disable vẫn dùng được API + server actions; admin bị disable có thể tự mở khoá chính mình | `lib/supabase/server.ts` → `features/auth/lib/guards.ts:13-47`, `app/(app)/layout.tsx:14-24`, `features/admin/actions.ts:69-86` | Chưa fix |
| 2 | **Medium** | State machine/business rule bị bypass qua client: RLS cho phép staff/manager update trực tiếp session của mình qua anon key (public) mà không qua server actions | `supabase/migrations/0001_init.sql:95-106` | Chưa fix |
| 3 | **Medium** | Staff tạo session với room của manager khác — thiếu cross-check room ∈ team ở RLS insert | `supabase/migrations/0001_init.sql:90-94`, `features/sessions/actions.ts:57-67` | Chưa fix |
| 4 | **Medium** | Thiếu security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options) | `next.config.ts:3-6`, `middleware.ts:87-89` | Chưa fix |
| 5 | **Low** | `setUserStatusAction` không zod-validate input (status/userId) — dựa vào CHECK constraint DB | `features/admin/actions.ts:69-86` | Chưa fix |
| 6 | **Low** | Error message lộ chi tiết nội bộ Supabase/DB ra client | `app/api/*/route.ts` (500 handlers), các action `error.message` | Chưa fix |
| 7 | **Low** | `.env.example` bị gitignore bởi pattern `.env.*` — template không được commit, người mới clone không có file mẫu | `.gitignore:29` | Chưa fix |
| 8 | **Low** | Seed script hardcode mật khẩu yếu (`admin123`, `staff123`) trong source | `scripts/seed.ts:16-21` | Chưa fix |
| 9 | **Low** | Query param `date/roomId/staffId` ở API không được validate (chỉ dựa vào parameterized query); action nhận `id` không check UUID | `app/api/sessions/route.ts:16-19`, `app/api/dashboard/route.ts:17-20`, `features/sessions/actions.ts:88` | Chưa fix |
| 10 | **Info** | Rate-limit login dựa vào built-in của Supabase Auth — nên xác nhận đã bật | — | Theo dõi |
| 11 | **Info** | Thay đổi `app_metadata.role` không có hiệu lực ngay với session đang đăng nhập (JWT cũ đến khi refresh) | `features/auth/lib/guards.ts:21-23` | Theo dõi |
| 12 | **Info** | Cookie flags (httpOnly/secure/sameSite) — mặc định @supabase/ssr ok, nên verify trên môi trường deploy thật | `lib/supabase/server.ts:16-28`, `middleware.ts:24-36` | Theo dõi |

---

## Findings chi tiết

### [HIGH] Tài khoản bị disable vẫn giữ quyền gọi API + server actions; admin bị disable tự mở khoá được

- **Location:**
  - `features/auth/lib/guards.ts:13-47` — `getCurrentUser()` / `requireUser()` chỉ check session + `app_metadata.role`, **không check `profiles.status`**
  - `lib/api-helpers.ts:6-21` — `requireApiUser()` cùng logic, không check status
  - `middleware.ts:41-67` — chỉ check role, không check status
  - `features/admin/actions.ts:69-86` — `setUserStatusAction()` chỉ cần role admin + session hợp lệ
  - `app/(app)/layout.tsx:14-24` — đây là **nơi duy nhất** chặn disabled user, nhưng chỉ cover page rendering

- **Description:** Khi admin disable một user, hệ thống chỉ update `profiles.status = 'disabled'`. Auth session của user đó vẫn còn nguyên và JWT role claim không đổi. Guard dùng cho server actions (`requireUser`), API routes (`requireApiUser`) và middleware đều không kiểm tra status — chỉ có layout `(app)` redirect. Kết quả: user bị disable vẫn gọi được mọi action/API theo role của họ.

- **Impact:**
  - Disabled staff vẫn tạo/start/complete/cancel session, sửa kết quả.
  - Disabled manager vẫn quản lý rooms.
  - **Disabled admin vẫn gọi `setUserStatusAction({ userId: chính mình, status: 'active' })` để tự mở khoá** — vô hiệu hoá hoàn toàn biện pháp "disable account". Đây là control bypass thực sự.

- **Proof of concept:**
  1. Admin disable user A (role admin) → `profiles.status = 'disabled'`.
  2. A vẫn giữ session cookie cũ.
  3. A gọi trực tiếp server action `setUserStatusAction({ userId: A.id, status: 'active' })` → thành công (vì `requireUser(['admin'])` chỉ check role) → tài khoản tự mở khoá.
  4. Tương tự, disabled staff vẫn gọi `createSession` / `completeSession` bình thường.

- **Recommendation:** Check status ở tầng guard dùng chung (một lần duy nhất), không chỉ ở layout:
  ```ts
  // features/auth/lib/guards.ts — bổ sung vào getCurrentUser()
  const supabase = await createSupabaseServerClient();
  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile || profile.status === 'disabled') return null; // → các guard redirect/401/403
  ```
  Lưu ý: cần cache/throttle query này (mỗi request đều gọi). Ngoài ra, ở middleware có thể skip việc này vì layout đã chặn page — nhưng **phải** check ở `requireUser` + `requireApiUser` để chặn API/actions. Cân nhắc thêm trigger DB xoá session khi disable (chặn tận gốc).

---

### [MEDIUM] State machine / business rule bypass qua client — RLS cho phép update trực tiếp

- **Location:** `supabase/migrations/0001_init.sql:95-106` (`sessions_update_own`, `sessions_update_team`)
- **Description:** RLS cho phép staff update session của mình (và manager update session trong team) trực tiếp qua API Supabase. Anon key là public (nằm trong bundle browser — `lib/supabase/client.ts`), nên bất kỳ user nào cũng có thể mở DevTools và gọi:
  ```js
  const supabase = createClient(NEXT_PUBLIC_URL, NEXT_PUBLIC_ANON_KEY);
  await supabase.auth.setSession(session); // dùng session cookie/access token
  await supabase.from('sessions')
    .update({ status: 'completed', revenue: 999999999, orders: 1 })
    .eq('id', 'session-của-mình');
  ```
  Toàn bộ enforcement (state machine `assertTransition`, conditional update `.eq('status','scheduled'/'live')`, zod validate, overlap check) chỉ nằm trong server actions — **không phải ranh giới bảo mật** vì client có thể gọi Supabase trực tiếp.
- **Impact:** Staff tự ý chuyển trạng thái (scheduled → completed thẳng, bỏ qua live), tự nhập revenue/orders tuỳ ý sau khi hoàn thành, sửa room/giờ không qua overlap check. Phá vỡ quy tắc nghiệp vụ "kết quả chỉ nhập khi LIVE".
- **Recommendation:** Chọn 1 trong 2 (nên kết hợp):
  1. Thu hẹp RLS update chỉ còn các cột an toàn bằng trigger kiểm tra trạng thái hợp lệ trong DB (authoritative):
     ```sql
     create or replace function public.check_session_update() returns trigger as $$
     begin
       -- chỉ cho phép transition hợp lệ qua trigger; cấm update trực tiếp quá 1 bước
       if (old.status = 'scheduled' and new.status not in ('live','cancelled')) then
         raise exception 'Invalid transition';
       end if;
       if (old.status <> 'live' and new.status = 'completed') then
         raise exception 'Only live sessions can be completed';
       end if;
       if (old.status = 'live' and (new.status <> 'completed' or new.revenue is null)) then
         raise exception 'Live session must complete with result';
       end if;
       return new;
     end $$ language plpgsql;
     create trigger trg_sessions_state before update on public.sessions
       for each row execute function public.check_session_update();
     ```
  2. Bỏ hẳn RLS update cho sessions và chuyển mọi state transition sang security-definer function / service role (server actions hiện tại + `createAdminClient`), đổi policy thành `for update using (false)`.

---

### [MEDIUM] Staff tạo session với room của manager khác (thiếu cross-check ownership)

- **Location:** `supabase/migrations/0001_init.sql:90-94` (`sessions_insert_own`), `features/sessions/actions.ts:57-67`
- **Description:** `sessions_insert_own` chỉ check `staff_id = auth.uid()`. RLS không kiểm tra room được tham chiếu có thuộc manager của staff hay không. Staff (có quyền select rooms của manager mình) vẫn insert session trỏ tới `room_id` bất kỳ — miễn biết/đoán UUID.
- **Impact:** Staff có thể đưa session của mình vào phòng của manager khác → làm hỏng lịch phòng người khác, room manager thấy session "lạ" trong phòng mình, overlap check room-based bị lệch. Vi phạm mô hình "phòng thuộc team".
- **Proof of concept:** Staff của manager M1 gọi `createSession({ roomId: <uuid room của M2>, ... })` → insert thành công vì RLS chỉ check staff_id.
- **Recommendation:** Bổ sung cross-check room ∈ team vào `sessions_insert_own` (và `sessions_update_own`):
  ```sql
  create policy sessions_insert_own on public.sessions for insert with check (
    staff_id = auth.uid()
    and exists (
      select 1 from public.rooms r, public.profiles p
      where r.id = room_id
        and r.manager_id = p.manager_id
        and p.id = auth.uid()
        and p.status = 'active'
    )
  );
  ```

---

### [MEDIUM] Thiếu security headers cơ bản

- **Location:** `next.config.ts:3-6` (không có `headers()`), `middleware.ts:87-89` (matcher bỏ qua `_next/static`, `api`…)
- **Description:** Không có CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy. Next.js mặc định không bật các header này (ngoài một số header nhỏ).
- **Impact:** Tăng bề mặt tấn công nếu có XSS/clickjacking sau này; không có HSTS trên domain production. App nội bộ nên mức ảnh hưởng thấp nhưng nên bật sẵn.
- **Recommendation:** Thêm `headers()` vào `next.config.ts`:
  ```ts
  headers: async () => [{
    source: '/(.*)',
    headers: [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      // CSP cơ bản nếu không dùng inline style/script phức tạp:
      // { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://<project>.supabase.co" },
    ],
  }],
  ```

---

### [LOW] `setUserStatusAction` thiếu zod validation

- **Location:** `features/admin/actions.ts:69-86`
- **Description:** Không giống các action khác (đều `safeParse`), action này nhận `{ userId, status }` và truyền thẳng vào `.update()`. TypeScript type `AccountStatus` không có tác dụng ở runtime — client có thể gửi `status: 'bogus'` hoặc `userId` không phải UUID.
- **Impact:** Hiện không khai thác được vì DB có CHECK constraint `status in ('active','disabled')` và cột UUID sẽ reject value sai → chỉ là lỗi 500 với message DB. Rủi ro thấp nhưng dễ phát sinh lỗi.
- **Recommendation:**
  ```ts
  const setStatusSchema = z.object({
    userId: z.string().uuid(),
    status: z.enum(['active', 'disabled']),
  });
  const parsed = setStatusSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: 'Dữ liệu không hợp lệ.' };
  ```

---

### [LOW] Error message lộ chi tiết nội bộ

- **Location:** `app/api/users/route.ts:44-47`, `app/api/rooms/route.ts:32-35`, `app/api/sessions/route.ts:24-27`, `app/api/dashboard/route.ts:26-29`; các action trả `error.message` trực tiếp.
- **Description:** `error.message` từ Supabase/PostgREST (vd thông tin constraint, relation) được trả nguyên trạng cho client qua JSON error và toast UI.
- **Impact:** Rò rỉ thông tin nội bộ DB/schema cho authenticated user; không phải vector khai thác trực tiếp.
- **Recommendation:** Log chi tiết server-side (`console.error`), trả message generic cho client: `{ error: 'Không thể hoàn thành thao tác.' }`.

---

### [LOW] `.env.example` bị gitignore

- **Location:** `.gitignore:29` (`.env.*`), file `.env.example` hiện không được git track.
- **Description:** Pattern `.env.*` chặn luôn `.env.example` — template placeholder không bao giờ được commit. Dev mới clone repo không có file mẫu để biết cần env gì (chỉ có `pnpm seed` fail-fast nhắc).
- **Impact:** Không phải lỗ hổng bảo mật (không chứa key thật) nhưng giảm khả năng onboarding và dễ dẫn tới việc ai đó tự tạo file env sai.
- **Recommendation:** Thêm exception:
  ```
  .env*
  !.env.example
  ```

---

### [LOW] Seed script hardcode mật khẩu yếu

- **Location:** `scripts/seed.ts:16-21` (`admin123`, `manager123`, `staff123`)
- **Description:** Mật khẩu mặc định nằm trong source (seed data).
- **Impact:** Nếu môi trường staging/demo được seed và deploy, account `admin@metub.vn / admin123` bị brute-force dễ dàng.
- **Recommendation:** Chỉ dùng cho local dev; đổi mật khẩu seed mạnh hơn, cảnh báo trong README, hoặc đọc password từ env `SEED_PASSWORD`. Với production, cấm chạy seed.

---

### [LOW] Query params API không validate; action `id` không check UUID

- **Location:** `app/api/sessions/route.ts:16-19`, `app/api/dashboard/route.ts:17-20`, `features/sessions/actions.ts:88,144,182,229,267`, `features/rooms/actions.ts:37,66`, `features/admin/actions.ts:69`
- **Description:** `date/roomId/staffId` từ query string được truyền thẳng vào `.eq()` — an toàn với SQL injection (parameterized) nhưng giá trị sai định dạng (vd `date=xyz`) gây lỗi DB và rơi vào catch trả 500 với message nội bộ. Các action nhận `id` từ client không validate UUID trước khi query.
- **Impact:** Thấp — chỉ gây lỗi/500, không có vector khai thác dữ liệu (RLS vẫn chặn scope).
- **Recommendation:** Validate bằng zod (hoặc regex) tại boundary của route handler trước khi query:
  ```ts
  const filterSchema = z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    roomId: z.string().uuid().optional(),
    staffId: z.string().uuid().optional(),
  });
  ```

---

### [INFO] Rate-limit login

- Supabase Auth có built-in rate limiting trên endpoint `signInWithPassword` (IP-based throttling). Nên xác nhận đã bật trên Supabase dashboard và cân nhắc thêm giới hạn cho server action nếu deploy sau proxy.

### [INFO] Thay đổi `app_metadata.role` không có hiệu lực ngay

- JWT role claim được cache trong access token của session đang đăng nhập. Nếu admin đổi role qua `auth.admin.updateUser`, user cũ vẫn giữ role cũ đến khi token refresh (Supabase tự refresh, thường trong ~1h). Với MVP chấp nhận được; cân nhắc ghi chú vận hành.

### [INFO] Cookie flags

- `@supabase/ssr` mặc định set cookie với `httpOnly`, `sameSite=lax`, `secure` trong production. Verify trên môi trường deploy thật (qua DevTools) rằng `sb-*-auth-token` có `HttpOnly; Secure; SameSite=Lax`.

---

## Positive Observations

- **Pattern @supabase/ssr chuẩn:** middleware + server client dùng `getAll/setAll` đúng cách; guards dùng `auth.getUser()` (không phải `getSession()` — tránh token giả mạo).
- **Service role key an toàn:** `lib/supabase/admin.ts` có `import 'server-only'`, không bao giờ vào client bundle; `/api/users` và `createUserAction` đều check `admin` role **trước** khi tạo admin client.
- **RLS rất tốt:** mọi policy đều scoped (không có `for all` / `using true`); update policy đủ `using + with check`; role claim đọc nhất quán từ `auth.jwt() -> 'app_metadata' ->> 'role'`; không có delete policy nào — session không thể bị xoá.
- **Input validation:** gần như mọi server action đều zod validate (uuid, date/time regex, endTime > startTime, revenue/orders ≥ 0); `staff_id` luôn lấy từ session (`user.id`), không nhận từ input — chống mass assignment tốt.
- **Race condition / double submit:** start/complete/cancel dùng conditional update `.eq('status', …)` — chống double-transition hiệu quả.
- **Secrets:** không hardcode key nào trong source; `.gitignore` chặn `.env*`; `.env.example` chỉ chứa placeholder; seed fail-fast khi thiếu env thật.
- **XSS:** không dùng `dangerouslySetInnerHTML`; mọi dữ liệu render qua React escaping.
- **Login:** message lỗi generic ("Email hoặc mật khẩu không đúng") — không lộ user enumeration; không có public signup.

## Recommendations tổng hợp

1. **Ưu tiên cao nhất:** đưa check `profiles.status` vào `getCurrentUser()` (guard dùng chung) — chặn disabled user khỏi mọi API + actions; đây là control "disable account" đang bị bypass.
2. Chuyển enforcement state-machine từ server actions xuống DB (trigger) hoặc bỏ RLS update trực tiếp — đóng lỗ hổng bypass qua anon key.
3. Bổ sung cross-check room ∈ team vào RLS insert/update sessions.
4. Bật security headers trong `next.config.ts`.
5. Dọn các Low: zod-validate `setUserStatusAction` + query params, che error message, `!.env.example` trong gitignore, đổi password seed.
6. Xác nhận rate-limit Supabase Auth + cookie flags trên production.
