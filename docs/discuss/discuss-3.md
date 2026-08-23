# Discussion 3: Feature List — MVP Live Commerce Ops

**Ngày:** 2026-08-23
**Dự án:** METUB Technology Delivery Partner — Phần 1 MVP (Đề A) — `metub-live-ops`
**Mục tiêu:** Liệt kê toàn bộ chức năng (features) của app, trace từng chức năng về nguồn yêu cầu trong đề bài (test-req.md) và discuss-1/2 — đảm bảo KHÔNG vượt quá phạm vi MVP cần thiết. User chốt: không cần user scenarios (project không triển khai test sâu).

---

## 0. Nguồn yêu cầu (Traceability Base)

| Nguồn | Nội dung liên quan |
|-------|-------------------|
| **test-req.md (Đề A)** | "bảng theo dõi lịch phiên live theo phòng", "nhập nhanh kết quả sau phiên (doanh thu, số đơn)", "tự tổng hợp thành một view cho quản lý nhìn toàn đội", "điều phối việc này", "làm nhỏ nhưng chạy được" |
| **discuss-1.md** | 3 roles, data model (User/Room/Session), workflow chính, dashboard, seed, out-of-scope list, nguyên tắc build |
| **discuss-2.md** | Auth Supabase + RLS, mô hình manager-staff (không bảng teams), state model session, manager view (bảng + kết quả hôm nay), admin UI tối thiểu, design đen trắng/vuông, routing, seed cụ thể |

---

## 1. Danh sách chức năng (Features) theo Role

### 1.1 Auth chung (tất cả roles)

| ID | Chức năng | Chi tiết | Trace |
|----|-----------|----------|-------|
| F-AUTH-01 | Đăng nhập | Email + password (Supabase Auth). Không có đăng ký self-service. | test-req: "đến tay người dùng thật"; discuss-1: "Auth cơ bản username/password"; discuss-2: không signup |
| F-AUTH-02 | Phân quyền theo role | Role (admin/manager/staff) enforced qua RLS + middleware redirect. | discuss-1: 3 roles; discuss-2: RLS + app_metadata |
| F-AUTH-03 | Đăng xuất | Nút logout, xoá session. | discuss-2: Q30 logout mặc định |

### 1.2 Staff

| ID | Chức năng | Chi tiết | Trace |
|----|-----------|----------|-------|
| F-STAFF-01 | Xem lịch phiên live của mình | Danh sách session có `staff_id = mình` (staff là người tạo/quản lý session của mình) — quá khứ + sắp tới, hiển thị room, giờ, status, kết quả nếu có. | test-req: "theo dõi lịch phiên live theo phòng"; discuss-1: "Staff quản lý lịch phiên live"; discuss-2: staff chỉ thấy session của mình |
| F-STAFF-02 | Tạo session (mặc định staff = mình) | Đặt lịch: chọn room + ngày + start/end. Session tự có staff_id = mình. | discuss-1: workflow "Staff quản lý lịch phiên live" + discuss-2: "staff và manager đều có thể đặt lịch", "mặc định chính mình" |
| F-STAFF-03 | Bắt đầu phiên (Start) | SCHEDULED → LIVE (nút trên dòng). | discuss-2: state model |
| F-STAFF-04 | Nhập kết quả phiên + Hoàn thành | LIVE → COMPLETED, popup nhỏ nhập revenue + orders (bắt buộc, >= 0). | test-req: "nhập nhanh kết quả sau phiên (doanh thu, số đơn)"; discuss-1: "nhập kết quả phiên live" |
| F-STAFF-05 | Sửa kết quả đã nhập | COMPLETED → sửa revenue/orders (session của mình). | discuss-2: "staff cũng có thể sửa kết quả" |
| F-STAFF-06 | Huỷ phiên | SCHEDULED → CANCELLED (không xoá). | discuss-2: state model, không DELETE |
| F-STAFF-07 | Cập nhật thông tin session | Sửa room / ngày / start-end của session SCHEDULED (của mình) — đổi lịch khi chưa bắt đầu. Không sửa khi đã LIVE/COMPLETED/CANCELLED. | discuss-2 Q18: "Staff cũng sửa được"; user 2026-08-23: staff quản lý session thì phải cập nhật được giờ/phòng |
| F-STAFF-08 | Cảnh báo trùng giờ | Khi tạo/sửa session trùng room hoặc trùng giờ với session khác → cảnh báo nhẹ, không chặn. | discuss-2: Q34 "cảnh báo nhẹ" |

### 1.3 Manager (bao trùm Staff)

| ID | Chức năng | Chi tiết | Trace |
|----|-----------|----------|-------|
| F-MGR-01 | Xem toàn bộ session của team | Bảng sessions của tất cả staff dưới quyền, highlight phiên đang LIVE. | test-req: "tự tổng hợp thành một view cho quản lý nhìn toàn đội"; discuss-1: "xem dashboard toàn đội"; discuss-2: "1 bảng sessions, highlight live" |
| F-MGR-02 | Xem kết quả hôm nay | Khu vực tổng: số đơn + tiền (VND) hôm nay của team. | test-req: "tự tổng hợp... nhìn toàn đội"; discuss-2: "1 khu vực cho kết quả hôm nay (đơn + tiền)" |
| F-MGR-03 | ~~Tạo session cho staff~~ | **LOẠI BỎ** — Manager KHÔNG tạo session live cho staff. Staff tự tạo session của mình. | User chốt 2026-08-23: "manager không tạo session live cho staff" |
| F-MGR-04 | Thao tác session team | Start / Complete / Cancel / sửa kết quả / sửa thông tin session (room, giờ, ngày) cho mọi session của team. | discuss-1: "quyền bao trùm Staff" |
| F-MGR-05 | Quản lý phòng live (CRUD) | Thêm / sửa tên / **xoá mềm** room của team mình. Xoá mềm: dữ liệu giữ nguyên, session lịch sử vẫn còn — hiển thị tên room kèm nhãn "đã xoá". | discuss-1: "quản lý phòng live"; discuss-2: "Có CRUD room"; user 2026-08-23: "xóa là xóa mềm, session hiển thị thêm dòng đã xóa ở tên room" |
| F-MGR-06 | Xem lịch theo filter | Lọc session theo ngày / room / staff (trong team). | discuss-1: "filter cơ bản: Date, Room, Staff" |

### 1.4 Admin

| ID | Chức năng | Chi tiết | Trace |
|----|-----------|----------|-------|
| F-ADMIN-01 | Xem danh sách account | Danh sách user (email, role, manager nếu staff, trạng thái). | discuss-1: "quản lý account"; discuss-2: admin UI tối thiểu |
| F-ADMIN-02 | Tạo account | Email + password + role. Nếu staff → chọn manager chủ quản. | discuss-1: "tạo account cho Manager và Staff"; discuss-2: admin tạo qua Supabase Admin API |
| F-ADMIN-03 | Disable / Enable account | Khoá / mở khoá user (không xoá). | discuss-2: admin UI tối thiểu |

---

## 2. Map Feature ↔ Yêu cầu đề bài (traceability)

| Yêu cầu trong test-req.md | Chức năng đáp ứng |
|---------------------------|-------------------|
| "bảng theo dõi lịch phiên live theo phòng" | Staff: Xem lịch phiên live của mình · Manager: Xem toàn bộ session của team, Xem lịch theo filter |
| "nhập nhanh kết quả sau phiên (doanh thu, số đơn)" | Staff: Nhập kết quả phiên + Hoàn thành, Sửa kết quả đã nhập · Manager: Thao tác session team |
| "tự tổng hợp thành một view cho quản lý nhìn toàn đội" | Manager: Xem toàn bộ session của team, Xem kết quả hôm nay |
| "điều phối việc này" (lên lịch, quản lý phiên) | Staff: Tạo session, Cập nhật thông tin session · Manager: Thao tác session team |

---

## 3. Câu hỏi mở (nếu có, chờ chốt)

*(Đã hết câu hỏi — toàn bộ quyết định đã chốt.)*

---
