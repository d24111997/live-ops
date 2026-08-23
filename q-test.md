Hướng dẫn chạy local để test:
Chạy local
cd /Users/dungpham/Documents/10.Util_Scripts/29.metub-test

# 1. Nếu chưa có node_modules
pnpm install

# 2. Start dev server
pnpm dev
Mở http://localhost:3000 — app sẽ redirect về /login.
Test theo 3 roles (đã seed sẵn)
Role	Email	Password	Vào trang
Admin	admin@metub.vn	admin123	/admin — tạo/disable account
Manager	manager@metub.vn	manager123	/dashboard — bảng team + kết quả hôm nay + /rooms
Staff	staff1@metub.vn / staff2@metub.vn	staff123	/sessions — lịch + tạo/start/complete/cancel
Flow test nhanh
Staff1 (login staff1@metub.vn):
1. Xem lịch — thấy 5 session của mình (1 LIVE, 1 COMPLETED, 1 SCHEDULED hôm nay + 2 hôm qua)
2. "+ Tạo phiên mới" → chọn room + ngày + giờ → tạo (nếu trùng giờ sẽ thấy cảnh báo nhưng vẫn lưu)
3. Session SCHEDULED → bấm Start → thành LIVE (đen nổi bật)
4. Bấm Nhập kết quả → popup nhập doanh thu + đơn → Complete
5. Thử sửa kết quả / Cancel session khác
Manager (manager@metub.vn):
1. /dashboard — thấy toàn bộ 10+ session của team, phiên LIVE highlight, khu vực "Kết quả hôm nay" (đơn + tiền)
2. Filter theo ngày/room/staff
3. /rooms — thêm/sửa/xoá mềm room (xoá → session cũ hiện "đã xoá")
4. Vào /sessions — thấy toàn team, KHÔNG có nút tạo (đúng)
Admin (admin@metub.vn):
1. /admin — danh sách 4 accounts
2. Tạo staff mới (chọn manager) → login thử
3. Disable user → login bị chặn "Tài khoản đã bị khoá"
Test phân quyền: logout → login lại mỗi role, thử vào URL của role khác (vd staff mở /admin) → bị redirect về đúng trang của mình.
Lưu ý: .env.local đã có key thật nên chạy thẳng được. Nếu pnpm dev lỗi port 3000 bận → đổi pnpm dev -- -p 3001.