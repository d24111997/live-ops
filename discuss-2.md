# Discussion 2: Kiến trúc & Stack cho MVP Live Commerce Ops

**Ngày:** 2026-08-22
**Dự án:** METUB Technology Delivery Partner — Phần 1 MVP (Đề A)
**Mục tiêu:** Chốt kiến trúc, tech stack, auth, deploy strategy cho MVP

---

## Bối cảnh

Tiếp nối discuss-1.md (đã chốt: Đề A, 3 roles Admin/Manager/Staff, data model User/Live Room/Live Session, dashboard KPI, seed data, scope loại trừ). Phiên này làm rõ các quyết định kiến trúc còn mở.

## Q1 — Hạn nộp

- **Câu hỏi:** Hạn nộp là khi nào? (Ảnh hưởng trực tiếp scope & mức độ polish.)
- **Trả lời:** *(chờ user)*

## Q2 — Tech stack

- **Câu hỏi:** Stack chính cho MVP?
  - **A. Next.js full-stack + Supabase** — 1 repo, deploy Vercel, ít moving parts
  - **B. React (Vite) + Express API + Supabase** — tách FE/BE rõ ràng, deploy Render
  - **C. Khác** (bạn đề xuất)
- **Đề xuất của tôi:** A — Next.js + Supabase. Gọn nhất cho MVP, dễ demo end-to-end, không cần quản 2 server riêng.

## Q3 — Supabase scope

- **Câu hỏi:** Dùng Supabase ở mức nào?
  - **A. Chỉ dùng Postgres (DB)** — auth tự code đơn giản (bảng user + bcrypt + cookie session)
  - **B. Dùng cả Auth (email/password)** — Supabase quản auth, username ánh xạ qua email
  - **C. Full suite** (Auth + DB + Storage) — Storage chưa có nhu cầu thấy rõ
- **Đề xuất của tôi:** A hoặc B đều chạy được; nếu muốn đúng tinh thần "làm quen Supabase" thì B; nếu muốn demo role-based nhanh & đơn giản thì A.

## Q4 — Deploy strategy

- **Câu hỏi:** Deploy lên mạng public hay chạy local?
  - **A. Deploy public** (Vercel + Supabase cloud) — có link demo thật, lợi thế lớn khi bảo vệ
  - **B. Local-first** — chạy máy local + video demo 3-5 phút
- **Đề xuất của tôi:** A — đề bài khuyến khích "link/file sản phẩm chạy được", buổi bảo vệ có thể yêu cầu chạy thử trực tiếp.

---

## Kết quả Q1–Q4

**Q1 — Hạn nộp:** Gần tới, nhưng vẫn yêu cầu mức độ polish cao. Scope = core workflow trong discuss-1, làm chắc, không phình.
**Q2 — Tech stack:** Next.js + Supabase. **Yêu cầu: architect theo prj 20 (20.fe_cv_extract) — best practice dù project nhỏ.**
**Q3 — Supabase scope:** User chưa rõ khả năng Supabase → cần tôi giới thiệu.
**Q4 — Deploy:** Deploy public (Vercel + Supabase cloud).

## Tham chiếu architecture prj 20 (20.fe_cv_extract)

- **Stack:** React 19 + Vite + TS strict, TanStack Router (file-based), TanStack Query (server state, key factory), Zustand (client state), Tailwind v4 + design tokens, react-hook-form + zod, shadcn/ui dùng sau cùng.
- **Layers:** `routes/` (thin, parse params → render feature) → `features/` (nghiệp vụ, tự chứa components/hooks/services/types, import xuyên feature qua public API) → `hooks/` (dùng chung) → `services/` (API call, query key factory) → `components/` (UI primitives) → `lib/` (utils thuần) → `stores/`.
- **Conventions:** không `any`, `interface` cho object, `type` cho union; component lo UI, hook lo logic; form = RHF + zod; error tập trung ở hook/service + toast; normalize API snake_case→camelCase; quality gates: typecheck + lint + test + build, không bypass.

## Giới thiệu Supabase — áp dụng cho MVP này

Supabase = suite nguồn mở gồm Postgres, Auth, Storage, Realtime, Edge Functions, Studio (UI quản lý). Cho MVP live commerce ops:

| Thành phần | Dùng gì trong MVP | Mức độ cần |
|-----------|-------------------|------------|
| **Postgres** | Bảng users/profiles, rooms, sessions, sessions result | BẮT BUỘC |
| **Auth (email/password)** | Login cho 3 roles, session quản lý sẵn, Admin API tạo user cho Staff/Manager | BẮT BUỘC |
| **RLS (Row Level Security)** | Enforce phân quyền ở DB: Manager chỉ thấy room của mình, Staff chỉ thấy session được giao — trả lời đúng yêu cầu "phân quyền enforced ở backend/database" | NÊN (tự nhiên với Supabase) |
| **Realtime** | Dashboard Manager cập nhật khi Staff nhập kết quả session — wow factor demo | TÙY CHỌN (bonus) |
| **Storage** | Chưa có nhu cầu (ảnh, file) | KHÔNG |
| **Edge Functions** | Chưa cần | KHÔNG |

**Pattern role-based chuẩn:** role (admin/manager/staff) lưu trong `app_metadata` của Auth user → RLS policies đọc qua `auth.jwt() ->> 'role'`. Login bằng email/password, không cần tự viết bcrypt/session.

---

## Q5–Q8 — Supabase Auth làm rõ (user chưa hiểu, cần giải thích)

**User hỏi:**
1. Dùng auth Supabase thì có phức tạp không? Có cần tự so password/id nữa không?
2. App nội bộ không có đăng ký — user đều do admin set — thì email/password kiểu gì?
3. Realtime tốn thêm gì?
4. Admin không cần UI tạo account — chỉ seed admin, admin dùng để quản lý account.

**Giải thích:**

### Auth Supabase KHÔNG phức tạp — không tự so password/session
- Supabase Auth xử lý toàn bộ: hash password (bcrypt), tạo session, refresh token, cookie. Bạn **không viết** bcrypt, không tự so password, không tự quản session.
- Code phía FE chỉ cần 1 lệnh login: `supabase.auth.signInWithPassword({ email, password })` → trả về session → app dùng session đó cho mọi request.
- **App nội bộ không đăng ký → rất hợp Supabase:** tắt public signup (`disable_signup`), KHÔNG ai tự đăng ký được.
- Admin tạo account bằng **Admin API** (`supabase.auth.admin.createUser()`): gọi từ server-side (Node/Next.js API route) bằng service_role key → tạo user với email/password/role tuỳ ý. Role lưu trong `app_metadata.role`.
- Flow: **Admin (UI hoặc seed script) tạo account → user nhận email/password từ admin → user login lần đầu → đổi password (tuỳ chọn)**. Hoàn toàn không có self-registration.

### Realtime tốn thêm gì?
- **Tiền:** không. Free tier Supabase realtime chỉ giới hạn concurrent connections (~200) — MVP vài người dùng không đáng kể.
- **Công sức:** ~20-30 dòng code. Bật realtime cho bảng `live_sessions` (1 lệnh SQL), FE subscribe `postgres_changes` khi dashboard mở, unsubscribe khi unmount. Không cần server push riêng.
- **Trade-off:** thêm chút logic phức tạp ở client (subscribe lifecycle, optimistic update khi self-mutation trùng realtime event). Nếu deadline gấp, có thể bỏ — refetch sau mutation vẫn demo được.

### Admin UI
- Chốt: không cần trang Admin UI đầy đủ cho demo. Seed admin trước. Nhưng để chứng minh "Admin quản lý account" (trong discuss-1), có 2 lựa chọn:
  - **A. Trang Admin tối thiểu:** Admin login → tạo user (email/password/role) + disable/enable user. Khoảng 1 trang, chứng minh workflow "Admin tạo account cho Manager và Staff".
  - **B. Không UI:** chỉ seed sẵn account, admin không có gì để làm trong demo.
- (Chờ user chọn)

---

## Chốt Q5–Q8

- **Auth:** ✅ Dùng **Supabase Auth + RLS**. Không self-registration (disable signup). Admin tạo account qua Admin API, role trong `app_metadata.role`, RLS enforce phân quyền ở DB.
- **Admin UI:** ✅ Trang **Admin tối thiểu** — tạo account (email/password/role) + disable/enable user.
- **Realtime:** ❌ Bỏ. Dashboard refetch sau mutation.

---

## Q9 — Chi tiết Live Session & nhập kết quả

**Câu hỏi:** Cách nhập kết quả sau phiên?
- **A. Trong trang chi tiết session** — click session → trang/dialog, nhập revenue + orders, bấm Complete
- **B. Form nhanh ngay trên lịch** — mỗi session có nút, mở dialog nhỏ nhập 2 số
- **Đề xuất:** B — nhanh, đúng yêu cầu "nhập nhanh kết quả sau phiên".

**Câu hỏi:** Status của session chuyển thế nào?
- discuss-1: SCHEDULED → LIVE → COMPLETED / CANCELLED
- **Ai chuyển LIVE?** Manager hay Staff?
- **Staff nhập kết quả có cần "bắt đầu live" trước không, hay nhập trực tiếp từ SCHEDULED → COMPLETED?**
- **Đề xuất:** Staff bấm "Start" khi bắt đầu (SCHEDULED→LIVE), bấm "Complete + nhập kết quả" khi kết thúc (LIVE→COMPLETED). Có nút Cancel từ SCHEDULED. Đơn giản, đủ demo workflow.

**Câu hỏi:** Session nào được phép sửa kết quả sau khi COMPLETED?
- **A. Staff sở hữu session + Manager room đó sửa được**
- **B. Chỉ trong vòng X giờ, sau đó khoá**
- **Đề xuất:** A — MVP không cần lock thời gian.

## Q10 — Dashboard Manager

**Câu hỏi:** Manager nhìn toàn đội — nhìn room nào?
- **A. Chỉ room của mình** (RLS: manager_id = user) — đúng phân quyền thật
- **B. Tất cả room** — vi phạm phân quyền, kém thuyết phục demo
- **Đề xuất:** A

**Câu hỏi:** Manager dashboard gồm những gì? (discuss-1: Today's Sessions, Completed, Upcoming, Revenue, Orders + bảng tổng hợp + filter)
- **Đề xuất:** 4 KPI card + bảng sessions (Room, Staff, Time, Status, Revenue, Orders) + filter Date/Room/Staff. Không chart.

## Q11 — Staff view

**Câu hỏi:** Staff nhìn lịch của mình — scope ngày nào?
- **A. Hôm nay + sắp tới** (upcoming)
- **B. Toàn bộ lịch (quá khứ + tương lai)**
- **Đề xuất:** B — xem lịch sử cũng cần, data model đơn giản (không phân trang phức tạp).

## Q12 — Data model & seed

**Câu hỏi:** Seed data scope?
- discuss-1: 1 admin, 2 manager, 3 staff, 3 rooms, 10–20 sessions
- **Bao gồm session đã COMPLETED với revenue/orders để dashboard có số liệu luôn?** → Đề xuất: có, trải vài ngày quá khứ + hôm nay + vài sắp tới.
- **Timezone nào?** → Đề xuất: Asia/Ho_Chi_Minh (mặc định VN). Confirmation?

## Q13 — Testing & quality (chuẩn prj 20)

**Câu hỏi:** Mức test cho MVP?
- **A. Unit test cho logic quan trọng (hooks, helpers, RLS policy đã được test qua Supabase?) + build/lint/typecheck**
- **B. Unit test rộng hơn (components) + integration**
- **Đề xuất:** A — đủ chứng minh chất lượng, không tốn thời gian vào test thừa.

---

## Chốt Q9–Q13 (một phần) + Mở Q14 — mô hình tổ chức

- **Nhập kết quả:** ✅ Dialog nhanh trên lịch.
- **Status flow:** ✅ Staff Start (SCHEDULED→LIVE), Staff Complete + nhập kết quả (LIVE→COMPLETED), Cancel từ SCHEDULED. **Staff cũng sửa được kết quả sau khi hoàn thành.**
- **Seed:** ✅ Có session COMPLETED có revenue/orders.
- **Timezone:** ✅ Asia/Ho_Chi_Minh.
- **Test:** ✅ Unit test logic chính.

**User phản hồi Q10 (Manager scope):** *"bạn có hiểu manager và staff là ntn k vậy? manager có quyền quản lý room, thì sao lại k thấy room toàn đội của mình nhỉ? hay là ý bạn sẽ có nhiều manager và nhiều đội khác nhau"*

→ Cần làm rõ **mô hình tổ chức**: 1 team chung hay nhiều team, manager quản lý room nào, staff gắn với gì.

---


## Chốt Q14 — Mô hình tổ chức

**User chốt: Nhiều team riêng biệt.**
- Staff **thuộc team** của 1 Manager.
- Room **thuộc quyền quản lý** của Manager chủ quản (team đó).
- Staff của team có thể quản lý phiên live trên **các room thuộc manager chủ quản**.
- Manager nhìn **toàn bộ team của mình**: rooms, staff, sessions.
- Admin quản lý account toàn hệ thống.

→ Data model cần thêm khái niệm team. Ẩn số: cần bảng `teams` riêng hay dùng `manager_id` làm khóa tổ chức?

## Q15 — Entity Team

**Câu hỏi:** Mô hình hóa team thế nào?
- **A. Bảng `teams` riêng** (id, name, manager_id) — staff.team_id, room.team_id, tên team hiển thị rõ, mở rộng tốt
- **B. Không có bảng teams** — staff.manager_id + room.manager_id, team = tập hợp theo manager (đơn giản, ít bảng)
- **Đề xuất:** A nếu muốn hiển thị tên team & nhiều manager/team thật; B nếu muốn tối giản. Với "nhiều team riêng biệt" + polish cao → **A**.

## Q16 — Admin tạo account & team

**Câu hỏi:** Khi Admin tạo account thì flow thế nào?
- **A.** Admin tạo Manager → mặc định kèm tạo team (tên team = tên manager hoặc nhập riêng). Tạo Staff → chọn team (dropdown các team đã có).
- **B.** Admin tạo team trước, rồi tạo user gán vào team.
- **Đề xuất:** A — gọn hơn (1 flow tạo Manager là tạo luôn team), Staff chọn team có sẵn.

## Q17 — Session phân công

**Câu hỏi:** Manager tạo session chọn gì?
- Room (của team mình) + Staff (của team mình) + date/start/end.
- **Có cần Staff có thể xem session của team (không phải của mình) không?** → Đề xuất: KHÔNG — staff chỉ thấy session được giao (đúng phân quyền).

---

## Chốt Q15–Q17 (điều chỉnh)

- **Team:** ✅ **Không bảng teams.** Mô hình theo manager: `staff.manager_id`, `room.manager_id`. Team = tập hợp staff/room dưới 1 manager. Admin tạo Manager, rồi tạo Staff thuộc quyền quản lý của Manager đó (chọn manager khi tạo staff). Room thuộc manager chủ quản.
- **Staff scope:** Staff chỉ thấy session được giao cho mình (chưa chốt — chờ làm rõ session).

## User hỏi lại: "Session là cái gì, ở đâu ra?"

**Giải thích — Session chính là "phiên live" trong yêu cầu gốc:**

- test-req.md Đề A: *"theo dõi **lịch phiên live** theo phòng, nhập nhanh **kết quả sau phiên** (doanh thu, số đơn)"*
- discuss-1 §2.1: Manager *"quản lý lịch phiên live, phân công Staff"*; Staff *"quản lý lịch phiên live được giao, nhập kết quả phiên live"*
- discuss-1 §3: Live Session = id, room_id, staff_id, date, start_time, end_time, status, revenue, orders
- discuss-1 Workflow chính: **Manager tạo/phân công session → Staff nhìn lịch → Staff live → Staff nhập Revenue + Orders → Manager nhìn dashboard**

→ **Session = 1 phiên live cụ thể** (1 room, 1 staff phụ trách, 1 khung giờ). Manager tạo session khi lên lịch live (đặt room + staff + giờ), staff thực hiện và nhập kết quả. Không có session thì không có lịch, không có nhập kết quả, không có dashboard.

## Q18 — Xác nhận lại vai trò tạo session

**Câu hỏi:** Ai tạo session (đặt lịch live)?
- **A. Manager tạo session** (chọn room + staff + date/time) — đúng discuss-1, đúng vai "quản lý lịch phiên live"
- **B. Staff tự tạo session** của mình — không hợp vì staff không "quản lý lịch" theo discuss-1
- **Đề xuất:** A

---

## Chốt Q18 — Quyền tạo/sửa session

- ✅ **Staff VÀ Manager đều đặt lịch phiên live.**
- ✅ Quản lý lịch + nhập kết quả = quyền Staff.
- ✅ Manager có quyền **bao trùm** Staff (sửa/tạo mọi session của team).
- ✅ Manager: quản lý phòng live (room CRUD), dashboard toàn đội.
- ✅ Staff cũng sửa được session (của mình).

## Q19 — Phạm vi khi Staff tạo session

**Câu hỏi:** Khi Staff tạo session, staff đó chọn ai phụ trách?
- **A. Mặc định chính mình** (staff tạo → session của mình, chọn room + giờ) — đơn giản, không đụng phân quyền
- **B. Chọn bất kỳ staff trong team** — staff có thể đặt lịch giúp đồng nghiệp (gần quyền manager)
- **Đề xuất:** A — đúng nhất mô hình "staff quản lý lịch của mình". Manager thì chọn bất kỳ staff team.

## Q20 — Xoá session

**Câu hỏi:** Có được xoá session không?
- **A. Chỉ Cancel (không xoá)** — trạng thái CANCELLED, giữ lịch sử
- **B. Xoá được session chưa bắt đầu** (SCHEDULED), CANCELLED giữ
- **Đề xuất:** B — thực tế vận hành, vẫn giữ lịch sử khi đã diễn ra.

## Q21 — Ngôn ngữ UI

**Câu hỏi:** UI dùng tiếng Việt hay tiếng Anh? (app nội bộ METUB, demo cho team VN)
- **A. Tiếng Việt** — gần người dùng nội bộ
- **B. Tiếng Anh** — chuẩn công nghệ
- **C. i18n (cả 2)** — tốn thêm công, MVP có thể chưa cần
- **Đề xuất:** A — demo thuyết phục với team vận hành VN. (Nếu cần i18n đầy đủ như prj 20 thì C.)

## Q22 — Đổi mật khẩu lần đầu

**Câu hỏi:** User do admin tạo — có bắt đổi password lần đầu không?
- **A. Không bắt buộc** — dùng luôn password admin đặt, có trang đổi mật khẩu tuỳ chọn
- **B. Bắt buộc đổi lần đầu** — chuẩn bảo mật hơn, thêm 1 flow
- **Đề xuất:** A — đủ MVP, giảm flow.

---

## Chốt Q19–Q22

- **Staff tạo session:** ✅ Mặc định gán cho chính mình.
- **Ngôn ngữ UI:** ✅ Tiếng Việt.
- **Đổi mật khẩu:** ✅ KHÔNG có trang đổi mật khẩu — bảo mật ngoài scope MVP (admin cấp password cố định).
- **Xoá session:** Chờ user duyệt state model.

## Q23 — Đề xuất state model đơn giản cho Session (MVP)

**Yêu cầu user:** mô tả state session, MVP nên đơn giản.

### Đề xuất: 3 states — không xoá

```
SCHEDULED ──(Start, bởi staff phụ trách)──▶ LIVE ──(Complete + nhập kết quả)──▶ COMPLETED
    │
    └──(Cancel, bởi staff/manager)──▶ CANCELLED
```

| State | Ý nghĩa | Ai chuyển | Chuyển thành |
|-------|---------|-----------|--------------|
| **SCHEDULED** | Đã đặt lịch, chưa bắt đầu | Staff phụ trách / Manager | Start → LIVE; Cancel → CANCELLED |
| **LIVE** | Đang diễn ra | Staff phụ trách | Complete (kèm nhập revenue/orders) → COMPLETED |
| **COMPLETED** | Đã xong, có kết quả | Staff phụ trách / Manager | — (kết thúc) |
| **CANCELLED** | Huỷ, không có kết quả | Staff phụ trách / Manager | — (kết thúc) |

**Quy tắc:**
- **Không có DELETE** — chỉ Cancel. Giữ lịch sử, đơn giản nhất.
- Session chỉ chuyển theo chiều thuận: SCHEDULED → LIVE → COMPLETED, hoặc SCHEDULED → CANCELLED.
- Staff phụ trách + Manager team đó được thao tác (Start/Complete/Cancel/Sửa kết quả).
- Kết quả (revenue, orders) chỉ nhập khi **Complete**, sửa được sau đó (staff phụ trách / manager).
- **Tự động:** có thể tự chuyển LIVE→COMPLETED theo giờ kết thúc? → KHÔNG, MVP giữ manual, đơn giản.

Nếu đồng ý 3 states + không xoá → chốt. Có muốn thêm state nào không?

---

## Chốt Q23 — State model session

✅ **3 states, không xoá:**
- SCHEDULED → (Start) → LIVE → (Complete + nhập kết quả) → COMPLETED
- SCHEDULED → (Cancel) → CANCELLED
- Không DELETE. Chuyển manual (không auto theo giờ). Staff phụ trách + Manager thao tác được.

## Q24 — Design / UI chuẩn prj 20

**Câu hỏi:** Mức độ design?
- **A. Design tokens (prj 20 style)** — màu/thương hiệu METUB, spacing, typography chuẩn, không cần design system cồng kềnh
- **B. Tailwind thuần, tối giản** — nhanh, ít polish
- **Đề xuất:** A — user yêu cầu polish cao, best practice prj 20.

## Q25 — Dashboard Manager cụ thể

**Câu hỏi:** Dashboard Manager gồm gì?
- KPI: Hôm nay (số session, completed, upcoming, tổng revenue, tổng orders)
- Bảng: Room, Staff, Time, Status, Revenue, Orders
- Filter: Date / Room / Staff
- **Có cần KPI so sánh hôm qua / tuần trước không?** → Đề xuất: KHÔNG, MVP đơn giản.

## Q26 — Admin UI scope

**Câu hỏi:** Admin trang quản lý account gồm những gì?
- **A.** Danh sách user + tạo user (email/password/role + manager nếu staff) + disable/enable
- **B.** A + sửa user (đổi role, đổi manager, reset password)
- **Đề xuất:** B — polish cao, vẫn gọn.

## Q27 — CI & quality gates (chuẩn prj 20)

**Câu hỏi:** Có cần CI (GitHub Actions) không?
- **A. Có** — lint + typecheck + test + build tự động khi push/PR
- **B. Không** — chỉ chạy local
- **Đề xuất:** A — thể hiện best practice, không tốn nhiều.

---

## Chốt Q24–Q27 (điều chỉnh quan trọng)

- **Design:** ✅ Có design token. **Màu đen trắng.** **Không bo góc — mọi thứ vuông.** Tham khảo UI của web **command code** (CLI-style, tối giản, chữ rõ, bảng rõ).
- **Dashboard:** ❌ KHÔNG KPI dashboard như tôi đề xuất. User nhấn: đề bài chỉ yêu cầu **view tổng hợp** — *có gì đang live, các phiên live có kết quả thế nào*. → Dashboard = tổng hợp trạng thái + kết quả, không phải KPI card.
- **Admin UI:** ✅ Tối thiểu (list + tạo + disable/enable; không sửa).
- **CI:** ❌ Không CI — chạy local.

## Q28 — Làm rõ "view tổng hợp cho quản lý"

**User nhấn mạnh từ đề bài:** *"tự tổng hợp thành một view cho quản lý nhìn toàn đội"* — view này là gì?

**Đề xuất (bám sát đề):**
- **Trạng thái tức thời:** danh sách phiên **đang LIVE** ngay bây giờ (room nào, staff nào, từ giờ nào) — "có gì đang live"
- **Kết quả hôm nay:** các phiên hôm nay đã COMPLETED — revenue/orders từng phiên + tổng
- **Lịch tổng quan:** sắp tới (upcoming) + đã xong (completed) theo ngày/phòng — "các phiên live có kết quả thế nào"
- **Không chart, không so sánh, không KPI phức tạp** — chỉ tổng hợp rõ ràng, một cái nhìn toàn đội.

**Câu hỏi:** Bạn muốn manager view cụ thể gì?
- **A. Như đề xuất trên** — Live now + hôm nay + upcoming theo team
- **B. Chỉ bảng danh sách sessions (filter theo ngày/room/staff)** — đơn giản nhất
- **C. Ý khác của bạn**

---

## Chốt Q28 — Manager view tổng hợp

✅ **Manager view:**
- **1 bảng sessions** (toàn team): highlight phiên **đang LIVE** (nổi bật lên)
- **1 khu vực kết quả hôm nay:** tổng **đơn hàng + tiền** hôm nay
- Không chart, không so sánh KPI phức tạp.

## Q29 — Còn thiếu: chi tiết cần chốt

1. **Manager dashboard** = trang riêng hay section trong trang lịch? (Đề xuất: trang riêng `/dashboard` + trang lịch `/sessions` cho cả manager/staff, manager thấy team, staff thấy mình)
2. **Staff có thấy "kết quả hôm nay" không?** (Đề xuất: staff chỉ thấy lịch session của mình + nhập kết quả; kết quả hôm nay là view manager)
3. **Room management** — manager CRUD room (thêm/sửa/đổi tên room)? (discuss-1: manager quản lý phòng live → có CRUD)
4. **Staff disable/enable ảnh hưởng session cũ?** (Đề xuất: không ảnh hưởng — lịch sử giữ nguyên)
5. **Manager có nhiều room — session chỉ 1 room?** (Xác nhận: 1 session = 1 room)
6. **Đơn vị tiền tệ** — VND (₫)? Giả định VND.
7. **Demo account seed** — 1 admin + 2 manager (mỗi manager vài room + staff) + staff + sessions trải vài ngày. OK?

---

## Chốt Q29

- **Trang:** ✅ Trang riêng — `/dashboard` (manager) + `/sessions` (lịch; staff thấy mình, manager thấy team).
- **Staff thấy kết quả hôm nay:** ✅ Chỉ manager.
- **Room CRUD:** ✅ Manager CRUD room team mình.
- **Tiền tệ:** ✅ VND (₫).
- **Seed demo:** ✅ **1 admin + 1 manager + 2 staff** (gọn). Manager quản vài room; staff thuộc manager; sessions trải vài ngày có COMPLETED.

## Q30 — Các câu hỏi nhỏ cuối

1. **Login page** — màn login đơn giản (email + password)? ✅ mặc định.
2. **Logout** — nút logout trong header? ✅ mặc định.
3. **1 session = 1 staff duy nhất?** (không nhiều staff 1 session) → mặc định 1 staff. OK?
4. **Có cần xem chi tiết 1 session?** (click vào session → xem thông tin + lịch sử + sửa kết quả) → Đề xuất: có dialog chi tiết khi click (đủ để sửa kết quả).
5. **Repo** — tạo repo git mới trong `29.metub-test` hay dùng subfolder? Đề xuất: khởi tạo project trong thư mục này (VD `metub-live-ops/`).
6. **Package manager** — pnpm (chuẩn prj 20)? ✅ mặc định.

## Tổng kết những gì đã chốt (sẽ chuyển sang PLAN)

- **Đề:** Công cụ vận hành Live Commerce (Đề A).
- **Roles:** Admin (quản account tối thiểu) / Manager (quản room, session team, dashboard) / Staff (lịch của mình + nhập kết quả).
- **Mô hình:** Manager quản lý staff + rooms (không bảng teams; team = tập hợp theo manager). Nhiều manager độc lập.
- **Auth:** Supabase Auth + RLS, không signup, admin tạo account (email/password/role; staff chọn manager).
- **Data:** users (auth), rooms, sessions. Session: 3 states SCHEDULED/LIVE/COMPLETED/CANCELLED, không xoá, manual chuyển, 1 session = 1 room + 1 staff.
- **Flow:** Manager/Staff tạo session → Staff Start → Complete + nhập revenue/orders → Manager xem dashboard.
- **Manager view:** bảng sessions (highlight LIVE) + khu vực kết quả hôm nay (đơn + tiền VND).
- **Tech:** Next.js + Supabase (Auth+RLS), deploy Vercel public. Design đen trắng, vuông, CLI-style (command code), Tailwind v4 + tokens. Tiếng Việt. Không Realtime. Không CI. Không đổi password.
- **Test:** Unit test logic chính. Quality gates local: typecheck + lint + test + build.
- **Seed:** 1 admin + 1 manager + 2 staff + vài room + sessions (có COMPLETED).

---

## Chốt Q30 (phần cuối)

- **1 session = 1 staff:** ✅
- **Chi tiết session:** ✅ Không dialog — thao tác trực tiếp trên dòng của bảng.
- **Repo:** ✅ Khởi tạo project **ngay tại root `29.metub-test`** (cạnh docs).

## Q31 — Làm rõ cách nhập kết quả (mâu thuẫn tiềm ẩn)

Q9 trước đã chọn "Dialog nhanh trên lịch" để nhập revenue/orders. Giờ user chốt "không dialog" — cần xác định:
- **A. Không dialog chi tiết session, nhưng NHẬP KẾT QUẢ vẫn dùng form nhỏ** (dialog/popover/inline edit trên row) — vì không thể nhập 2 số mà không có form.
- **B. Hoàn toàn không popup — inline edit ngay trên dòng** (row chuyển thành 2 input revenue/orders, Enter để lưu).
- Đề xuất: **B** — inline edit trên dòng, đúng tinh thần "không dialog", nhanh, CLI-style.

---

## Chốt Q31

✅ **Nhập kết quả = form nhỏ popup** (không phải dialog chi tiết). Không có trang/dialog chi tiết session. Thao tác khác (start/complete/cancel) trực tiếp trên dòng.

## Q32 — Phân quyền chi tiết (matrix)

| Hành động | Staff (session mình) | Manager (team mình) | Admin |
|-----------|---------------------|---------------------|-------|
| Xem session | Chỉ session mình | Toàn team | ? |
| Tạo session | Có (mặc định mình) | Có (chọn staff team) | ? |
| Start/Complete/Cancel | Session mình | Session team | ? |
| Sửa kết quả | Session mình | Session team | ? |
| Quản lý room | ❌ | Có (CRUD team) | ? |
| Quản lý account | ❌ | ❌ | Có |
| Xem dashboard | ❌ (chỉ manager) | Có | ? |

**Câu hỏi:** Admin có cần xem sessions/dashboard không? (Đề xuất: Admin chỉ quản account, KHÔNG xem sessions — tối thiểu. Hoặc Admin thấy mọi thứ để demo?)

## Q33 — Validation nhập kết quả

- revenue/orders: số không âm? Cho phép 0? (Đề xuất: >= 0, orders nguyên)
- Required khi Complete? (Đề xuất: bắt buộc nhập cả 2 khi Complete, mặc định 0 nếu không có)

## Q34 — Xung đột lịch

- 1 room, 1 staff — có chặn tạo 2 session trùng giờ (cùng room hoặc cùng staff)? (Đề xuất: KHÔNG chặn trong MVP — đơn giản; chỉ là cảnh báo nhẹ nếu rảnh)

## Q35 — Seed chi tiết

- 1 admin, 1 manager (tên gì?), 2 staff, vài room, sessions: hôm nay + hôm qua + vài ngày tới (bao nhiêu? có mấy cái COMPLETED?)

---

## Chốt Q32–Q35

- **Admin:** ✅ Chỉ quản account — KHÔNG xem sessions/dashboard.
- **Validation:** ✅ revenue >= 0, orders nguyên >= 0, bắt buộc cả 2 khi Complete (mặc định 0).
- **Xung đột lịch:** ✅ Không chặn cứng, chỉ cảnh báo nhẹ khi trùng room/staff.
- **Seed:** ✅ Trải đủ state: hôm nay (LIVE/COMPLETED/SCHEDULED) + hôm qua (COMPLETED revenue) + vài ngày tới (SCHEDULED).

## Q36 — Cấu trúc trang & routing (Next.js App Router)

**Đề xuất:**
- `/login` — đăng nhập
- `/` → redirect theo role: admin → `/admin`, manager → `/dashboard`, staff → `/sessions`
- `/admin` — quản lý account (admin)
- `/dashboard` — view tổng hợp (manager)
- `/sessions` — lịch phiên live (staff: mình; manager: team)
- `/rooms` — quản lý room (manager)
- Middleware bảo vệ auth + role redirect.

**Câu hỏi:** OK với routing này? Có cần trang `/rooms` riêng hay gộp vào dashboard?

## Q37 — Tên project & package

**Câu hỏi:** Tên project? (VD: `metub-live-ops`, `metub-ops`, ...). Package name dùng chung.

## Q38 — Môi trường Supabase

**Câu hỏi:** Dùng Supabase cloud (mới tạo project, có URL + keys) hay local (supabase CLI)? 
- Đề xuất: **Cloud** — deploy public Vercel cần cloud project. User cần tạo project trên supabase.com (free tier) và cung cấp URL + anon key + service role key (env).

---

## Chốt Q36–Q38

- **Routing:** ✅ Trang riêng: `/login`, `/admin`, `/dashboard`, `/sessions`, `/rooms` + middleware auth/role redirect.
- **Tên project:** ✅ `metub-live-ops`.
- **Supabase:** ✅ Cloud (free tier). User tạo project + cung cấp URL + anon key + service role key (env). Deploy Vercel.

---

# TỔNG KẾT DISCUSS 2 — MỌI QUYẾT ĐỊNH ĐÃ CHỐT

## Product
- **Đề:** Đề A — Công cụ hỗ trợ vận hành Live Commerce (MVP, polish cao).
- **Roles (3):** Admin (quản account tối thiểu) / Manager (room, session team, dashboard) / Staff (lịch mình + nhập kết quả).
- **Mô hình tổ chức:** Manager quản staff + rooms. KHÔNG bảng teams — team = tập hợp theo `manager_id`. Nhiều manager độc lập.
- **Ngôn ngữ UI:** Tiếng Việt. **Design:** đen trắng, vuông (không bo góc), CLI-style tham khảo command code. Design tokens + Tailwind v4.

## Auth & Data
- Supabase Auth (email/password) + RLS. Không signup. Admin tạo account (email/password/role; staff chọn manager). Không đổi password. Role trong `app_metadata`.
- Tables: users (auth + profile), rooms (manager_id, name), sessions (room_id, staff_id, date, start, end, status, revenue, orders).
- Session states: SCHEDULED → LIVE → COMPLETED; SCHEDULED → CANCELLED. Không DELETE. Manual. 1 session = 1 room + 1 staff.

## Workflow
- Manager/Staff tạo session (staff mặc định gán mình; manager chọn staff team).
- Staff Start → Complete + nhập revenue/orders (form popup nhỏ). Sửa kết quả được (staff session mình / manager team).
- Manager dashboard: 1 bảng sessions team (highlight LIVE) + khu vực kết quả hôm nay (đơn + tiền VND).
- Room CRUD (manager). Admin UI tối thiểu (list + tạo + disable/enable).

## Technical
- **Stack:** Next.js (App Router) + TypeScript strict + Tailwind v4 + design tokens + RHF/zod (form) + TanStack Query (server state) — chuẩn prj 20 nhưng Next.js thay Vite.
- **Supabase:** Auth + RLS, cloud, Vercel deploy public.
- **Không:** Realtime, CI, chart, đổi password, dialog chi tiết, chặn cứng trùng giờ (cảnh báo nhẹ), i18n.
- **Validation:** revenue/orders >= 0, bắt buộc khi Complete.
- **Test:** Unit test logic chính (hooks/helpers/RLS). Quality gates local: typecheck + lint + test + build.
- **Seed:** 1 admin + 1 manager + 2 staff + vài room + sessions trải đủ state (hôm nay LIVE/COMPLETED/SCHEDULED, hôm qua COMPLETED revenue, vài ngày tới SCHEDULED).

---
