# PROGRESS — metub-live-ops (bài test METUB — Đề A)

> File track tiến độ toàn bộ yêu cầu đề bài (`test-req.md`). Update sau mỗi mục hoàn thành.

**Cập nhật lần cuối:** 2026-08-23
**Link production:** https://live-ops-one.vercel.app

---

## Phần 1 — Dựng sản phẩm chạy thật (Đề A)

| # | Mục | Trạng thái | Ghi chú |
|---|-----|-----------|---------|
| 1 | Bảng theo dõi lịch phiên live theo phòng (staff xem/tạo/sửa/huỷ + manager team view) | ✅ | F-STAFF-01..08, F-MGR-01 |
| 2 | Nhập nhanh kết quả sau phiên (doanh thu, số đơn) + sửa kết quả | ✅ | F-STAFF-04/05, validation ≥0, format VND |
| 3 | View tổng hợp cho quản lý (dashboard team + kết quả hôm nay + filter) | ✅ | F-MGR-02/06 |
| 4 | 3 roles phân quyền + RLS enforced DB + rooms CRUD + admin accounts | ✅ | RLS + trigger, soft delete, disable/enable |
| 5 | Deploy Vercel production (link public) | ✅ | https://live-ops-one.vercel.app |
| 6 | Fix edge case chuyển manager (mất tên phòng) — policy rooms_select + API filter | ✅ | policy mở rộng staff+manager, `/api/rooms` filter manager_id |
| 7 | Push GitHub (commit `646ed8c`) | ✅ | https://github.com/d24111997/live-ops |
| 8 | Xác nhận link public cho interviewer (không auth, không giới hạn người xem) | ✅ | Production deployment public |

## Phần 1 — 5 câu trả lời ngắn (kèm nộp)

| # | Câu | Trạng thái |
|---|-----|-----------|
| 1 | Đã dùng công cụ AI nào, cho việc gì cụ thể? | ⏳ |
| 2 | Chỗ nào AI làm tốt, chỗ nào phải tự sửa vì AI làm sai? | ⏳ |
| 3 | Nếu có thêm 1 tuần nữa, sẽ làm gì để sẵn sàng cho người dùng thật? | ⏳ |
| 4 | Thứ gì đã không kịp làm, và vì sao cắt nó? | ⏳ |
| 5 | Nếu triển khai thật cho METUB, rủi ro lớn nhất là gì? | ⏳ |

## Phần 2 — Kế hoạch go-live (1-2 trang)

| # | Nội dung | Trạng thái |
|---|----------|-----------|
| 1 | Go-live nghĩa là gì — tiêu chí thành công đo được | ⏳ |
| 2 | 30 ngày đầu làm gì, theo thứ tự | ⏳ |
| 3 | Làm việc với ai, cần gì từ họ | ⏳ |
| 4 | Rủi ro lớn nhất khiến dự án nằm im, chặn thế nào | ⏳ |
| 5 | Sau 2 tuần phát hiện không đáng triển khai, làm gì | ⏳ |

## Phần 3 — Phán đoán ưu tiên (4 việc A/B/C/D)

| # | Nội dung | Trạng thái |
|---|----------|-----------|
| 1 | Thứ tự làm 4 việc + lý do | ⏳ |
| 2 | Việc nào đề xuất giao người khác / hoãn | ⏳ |

## Phần 4 — Ghi chú cách dùng AI

| # | Nội dung | Trạng thái |
|---|----------|-----------|
| 1 | 1-2 tháng gần đây học/thử AI gì, biết từ đâu, áp dụng được gì | ⏳ |

---

## Backlog

| ID | Mục | Trạng thái |
|----|-----|-----------|
| BL-004 | `pnpm reset` dọn data test (testadmin, staff chuyển manager, phiên test) trước demo | ⏳ |
| BL-003 | Ẩn room đã xoá khỏi filter Phòng (dashboard) | ⏳ chờ chốt |
| BL-002 | Thêm lại "Đang lọc..." (local state — có thể làm sạch) | ⏳ |
| — | q-test.md cập nhật credentials mới | ⏳ |

---

## Lịch sử

- 2026-08-23: Deploy Vercel + smoke test 3 roles production + fix edge case chuyển manager + filter rooms API + chuyển 5 staff sang Manager số 1
