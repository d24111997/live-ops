# PLAN CONTEXT — metub-live-ops

**Ngày:** 2026-08-23
**Dự án:** METUB Technology Delivery Partner — Phần 1 MVP (Đề A) — `metub-live-ops`
**Vị trí:** `/Users/dungpham/Documents/10.Util_Scripts/29.metub-test` (root — khởi tạo project ngay tại đây)

---

## 1. Nguồn tài liệu (đọc trước khi plan)

| File | Nội dung |
|------|----------|
| `test-req.md` | Đề bài gốc — Phần 1 (Đề A), 5 câu hỏi kèm |
| `discuss-1.md` | Quyết định product gốc: 3 roles, data model, workflow, out-of-scope |
| `discuss-2.md` | Toàn bộ quyết định kiến trúc: Supabase Auth+RLS, mô hình manager-staff, state model, routing, design |
| `discuss-3.md` | Feature list cuối (14 features) + traceability map — **source of truth cho scope** |
| `20.fe_cv_extract/docs/` | **Tham chiếu architecture conventions** (prj 20): FSD layers, coding rules, quality gates |

## 2. Scope — Feature list (source of truth: discuss-3.md)

### Auth chung
- F-AUTH-01 Đăng nhập (email/password, Supabase Auth, không signup)
- F-AUTH-02 Phân quyền role (admin/manager/staff) qua RLS + middleware redirect
- F-AUTH-03 Đăng xuất

### Staff
- F-STAFF-01 Xem lịch session của mình (staff_id = mình; quá khứ + sắp tới)
- F-STAFF-02 Tạo session (mặc định staff_id = mình)
- F-STAFF-03 Start (SCHEDULED → LIVE)
- F-STAFF-04 Nhập kết quả + Complete (popup nhỏ, revenue + orders bắt buộc ≥ 0)
- F-STAFF-05 Sửa kết quả đã nhập (COMPLETED)
- F-STAFF-06 Cancel (SCHEDULED → CANCELLED, không xoá)
- F-STAFF-07 Cập nhật thông tin session (room/ngày/giờ, chỉ SCHEDULED, của mình)
- F-STAFF-08 Cảnh báo trùng giờ (tạo + sửa; nhẹ, không chặn)

### Manager (bao trùm Staff)
- F-MGR-01 Xem toàn bộ session team + highlight LIVE
- F-MGR-02 Xem kết quả hôm nay (đơn + tiền VND, team)
- F-MGR-03 ❌ LOẠI BỎ — manager không tạo session cho staff
- F-MGR-04 Thao tác session team (Start/Complete/Cancel/sửa kết quả/sửa thông tin)
- F-MGR-05 Quản lý room CRUD — **xoá mềm**: session cũ giữ nguyên, tên room hiển thị kèm "đã xoá"
- F-MGR-06 Xem lịch theo filter (ngày/room/staff)

### Admin
- F-ADMIN-01 Xem danh sách account
- F-ADMIN-02 Tạo account (email/password/role; staff → chọn manager)
- F-ADMIN-03 Disable/Enable account

## 3. Quyết định kiến trúc ĐÃ CHỐT

### Stack & project
- **Next.js (App Router) + TypeScript strict + Tailwind v4 + TanStack Query + react-hook-form + zod**
- Dùng `@supabase/ssr` (browser + server client), middleware auth + role redirect
- Deploy: Vercel public. Supabase cloud (free tier) — user cần cung cấp URL + anon + service role key
- Package manager: pnpm. Repo: git init tại root 29.metub-test

### Auth & permissions
- Supabase Auth email/password, **disable signup**
- Role: lưu `app_metadata.role` (JWT claims cho middleware/RLS)
- Bảng `profiles`: id (FK auth.users), role, manager_id (nullable — staff thuộc manager), status (active/disabled), display_name
- Admin tạo user qua **server route** dùng service_role key (Supabase Admin API), tạo cả auth user + profile
- Disable = chặn login (check status trong middleware/route handler)
- RLS:
  - profile: user thấy profile mình; admin thấy tất cả
  - rooms: manager thấy room mình (manager_id = auth.uid()); staff không xem room trực tiếp (chỉ qua session)
  - sessions: staff thấy session staff_id = mình; manager thấy session của staff thuộc team mình
- Middleware: unauthenticated → /login; redirect theo role: admin→/admin, manager→/dashboard, staff→/sessions

### Data model
```
profiles:  id (uuid PK FK auth.users), role (text), manager_id (uuid FK profiles NULL), display_name, status (active/disabled), created_at
rooms:     id (uuid PK), manager_id (FK profiles), name, deleted_at (timestamptz NULL — soft delete), created_at
sessions:  id (uuid PK), room_id (FK rooms), staff_id (FK profiles), date (date), start_time (time), end_time (time),
           status (scheduled|live|completed|cancelled), revenue (numeric ≥ 0), orders (int ≥ 0), created_at, updated_at
```
- Không bảng teams — team = tập hợp theo manager_id
- 1 session = 1 room + 1 staff
- Timezone: Asia/Ho_Chi_Minh

### Session state machine
```
SCHEDULED ──Start──▶ LIVE ──Complete(+revenue/orders)──▶ COMPLETED
    └──Cancel──▶ CANCELLED
```
- Không DELETE. Chuyển manual. Chỉ SCHEDULED sửa được thông tin (F-STAFF-07). Kết quả sửa được sau COMPLETED (F-STAFF-05).
- Ai thao tác: staff session mình + manager team (bao trùm)

### UI/Design
- **Đen trắng, vuông (không bo góc), CLI-style** — tham khảo web command code
- Design tokens (Tailwind v4) — màu: đen/trắng/xám; không border-radius
- UI tiếng Việt (không i18n)
- Font: monospace-approach phù hợp CLI-style? (planner quyết định chi tiết — giữ đen trắng/vuông)

### Routing
- `/login` — `/admin` — `/dashboard` — `/sessions` — `/rooms` (+ middleware)

### Manager dashboard
- 1 bảng sessions toàn team (highlight LIVE) + khu vực kết quả hôm nay (tổng đơn + tiền VND)
- Filter: ngày/room/staff
- KHÔNG chart/KPI phức tạp

### Admin UI
- Tối thiểu: danh sách account + tạo account + disable/enable (không sửa role, không reset password)

## 4. Quality & Testing

- **Unit test logic chính**: overlap/trùng giờ check, formatters (VND, datetime), state transition validation — thuần tuý + testable
- Không test sâu UI/component (user: project không triển khai test sâu)
- Quality gates local (không CI): `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- Tham chiếu `test-plan-general.md` vault (ECG/11_Testing/E2E_Testing/test-plan-general.md) nếu cần strategy — nhưng MVP này Classicist, ít mock

## 5. Seed data

- 1 admin + 1 manager + 2 staff (thuộc manager) + vài rooms + sessions trải đủ state:
  - Hôm nay: LIVE / COMPLETED (có revenue) / SCHEDULED
  - Hôm qua: COMPLETED có revenue
  - Vài ngày tới: SCHEDULED
- Seed qua server script (service role) — tạo auth users + profiles + rooms + sessions

## 6. Boundaries (KHÔNG làm)

- Không signup / forgot password / OTP / email verify / đổi password
- Không i18n, không Realtime, không notification, không analytics/chart, không storage
- Không dialog chi tiết session (chỉ popup nhỏ nhập kết quả)
- Không DELETE cứng (session/room đều giữ — room soft delete)
- Không manager tạo session cho staff
- Không CI
- Không xem session/dashboard cho admin
- Không chặn cứng trùng giờ (chỉ cảnh báo)

## 7. Env cần từ user

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, admin tạo user + seed)
- Supabase project: bật RLS, disable signup, thêm profiles trigger (tự tạo profile khi sign up qua admin API? — dùng trigger hoặc tạo thủ công trong server route)

## 8. Confirm sau PLAN review

- ✅ **RLS mở rộng cho staff đọc room team mình** — user đồng ý (plan §3.4 + ADR #3). Staff chỉ đọc, không sửa.
- ✅ User tự tạo Supabase project free tier + cấp URL/anon/service role key (env trước slice 2).
- ✅ Plan approved → BUILD theo plan.md, 7 slices AFK.

