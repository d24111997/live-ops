# DOMAIN_REFERENCE — metub-live-ops

## Thuật ngữ nghiệp vụ

| Thuật ngữ | Định nghĩa |
|-----------|-----------|
| **Live Commerce** | Bán hàng qua phiên phát trực tiếp (live stream) — METUB vận hành nhiều phiên/ngày trên đội ngũ phòng live |
| **Phiên live (Session)** | 1 phiên phát trực tiếp cụ thể: 1 room + 1 staff phụ trách + 1 khung giờ (date, start_time, end_time). Là đơn vị trung tâm của app. |
| **Phòng live (Room)** | Phòng/studio phát sóng, thuộc quyền quản lý của 1 Manager (`manager_id`). Có thể xoá mềm. |
| **Team (đội)** | Tập hợp staff + rooms dưới 1 Manager. KHÔNG có bảng teams riêng — team = tập hợp theo `manager_id`. |
| **Staff (Nhân viên)** | Người tự chủ lịch phiên của mình: tự tạo session, start, nhập kết quả (doanh thu + đơn), hoàn thành, huỷ, sửa. |
| **Manager (Quản lý)** | Quản lý phòng + giám sát toàn team (dashboard), thao tác được mọi session của team (bao trùm staff). KHÔNG tạo session cho staff. |
| **Admin (Quản trị)** | Quản lý tài khoản hệ thống (không tham gia vận hành). |

## Session State Machine

```
SCHEDULED ──(Start, staff/manager)──▶ LIVE ──(Complete + nhập revenue/orders)──▶ COMPLETED
    └──(Cancel, staff/manager)──▶ CANCELLED
```

| State | Ý nghĩa | Chuyển thành |
|-------|---------|--------------|
| `scheduled` | Đã đặt lịch, chưa bắt đầu | `live` (Start), `cancelled` (Cancel) |
| `live` | Đang diễn ra | `completed` (Complete + nhập kết quả) |
| `completed` | Đã xong, có kết quả | — (kết thúc; kết quả sửa được) |
| `cancelled` | Đã huỷ, không kết quả | — (kết thúc) |

**Quy tắc:** không DELETE session; chuyển manual (không auto theo giờ); 1 session = 1 room + 1 staff; chỉ session `scheduled` sửa được thông tin (room/ngày/giờ); kết quả (revenue ≥ 0, orders nguyên ≥ 0) nhập khi Complete (bắt buộc) và sửa được sau COMPLETED.

## Business Rules (enforce ở DB trigger `trg_sessions_validate` + app)

1. **State machine:** scheduled→live/cancelled; live→completed; completed/cancelled bất biến.
2. **Kết quả:** revenue/orders chỉ đổi khi status cũ ∈ {live, completed}; completed không âm.
3. **Room ∈ team:** room của session phải thuộc cùng manager với staff (chặn staff tạo session ở room team khác).
4. **Staff active:** session không thể gán cho staff bị disabled.
5. **Trùng giờ:** KHÔNG chặn cứng — chỉ cảnh báo nhẹ (cùng ngày + cùng room HOẶC cùng staff + status scheduled/live + overlap giờ).
6. **Xoá room = soft delete** (`deleted_at`): session cũ giữ nguyên, tên room hiển thị kèm nhãn "đã xoá". Room đã xoá không hiện trong form chọn khi tạo/sửa session.

## Phân quyền tóm tắt

| Hành động | Staff (session mình) | Manager (team) | Admin |
|-----------|---------------------|----------------|-------|
| Xem session | ✅ | ✅ | ❌ |
| Tạo session | ✅ (staff = mình) | ❌ | ❌ |
| Start/Complete/Cancel/Sửa | ✅ (của mình) | ✅ (cả team) | ❌ |
| Rooms | ❌ (chỉ đọc tên) | ✅ CRUD | ❌ |
| Accounts | ❌ | ❌ | ✅ CRUD + disable/enable |
| Dashboard | ❌ | ✅ | ❌ |
