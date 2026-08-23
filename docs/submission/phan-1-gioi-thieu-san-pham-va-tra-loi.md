# Bài nộp — Phần 1: Dựng sản phẩm chạy thật (Đề A)

**Ứng viên:** Phạm Quang Dũng
**Ngày nộp:** 23/08/2026

---

## 1. Thông tin sản phẩm

### Sản phẩm

| Mục | Thông tin |
|-----|-----------|
| **Link sản phẩm** | https://live-ops-one.vercel.app |
| **Link mã nguồn** | https://github.com/d24111997/live-ops |
| **Giới thiệu** | Công cụ hỗ trợ vận hành Live Commerce: bảng theo dõi lịch phiên live theo phòng, nhập nhanh kết quả sau phiên (doanh thu, số đơn), tổng hợp view cho quản lý nhìn toàn đội. |
| **Công nghệ** | Next.js + Supabase, deploy Vercel. |

### Tài khoản demo (3 roles)

| Role | Email | Password | Quyền |
|------|-------|----------|-------|
| **Manager** | `manager1@metub.vn` | `passwordmanager1` | Xem toàn bộ session + kết quả của team, thao tác session team, quản lý phòng live (CRUD) |
| **Staff** | `staff1@metub.vn` | `passwordstaff1` | Tự tạo/quản lý session của mình: đặt lịch, bắt đầu, nhập kết quả, hoàn thành, huỷ, sửa |
| **Admin** | `admin1@metub.vn` | `passwordadmin1` | Quản lý tài khoản: tạo, sửa (tên, chuyển manager, reset mật khẩu), khoá/mở khoá |

> Có thêm tài khoản demo phụ: `manager2@metub.vn` / `passwordmanager2`, `staff2@metub.vn` / `passwordstaff2`...

### Giới thiệu

- **Staff:** tạo phiên live (phòng + ngày + giờ); bắt đầu, hoàn thành, nhập kết quả (doanh thu, số đơn) sau phiên, huỷ, sửa thông tin
- **Manager:** dashboard nhìn toàn đội — toàn bộ phiên của đội, kết quả hôm nay (đơn + tiền VND); quản lý phòng live
- **Admin:** quản lý tài khoản hệ thống

---

## 2. Trả lời 5 câu hỏi Phần 1

### Câu 1 — Bạn đã dùng công cụ AI nào, cho việc gì cụ thể?

- **Opencode** — công cụ chính dựng toàn bộ sản phẩm: phân tích yêu cầu, thiết kế kiến trúc, viết code + tests
- **Deepseek V4 Flahs** - LLM 
- **ChatGPT** — hỗ trợ giai đoạn đầu: phân tích đề bài, thảo luận phạm vi sản phẩm
- **Supabase** — database

### Câu 2 — Chỗ nào AI làm tốt, chỗ nào bạn phải tự sửa vì AI làm sai?

**AI làm tốt:**
- Tạo nhanh khung sản phẩm chạy được từ mô tả ngắn: kiến trúc App Router + Supabase RLS + server actions theo đúng pattern, code sạch và đồng bộ (91 test pass, typecheck/lint/build clean).
- Tự động hoá các vòng lặp chất lượng: viết unit test trước, code review, security audit, phát hiện lỗ hổng phân quyền.
- Xử lý nhanh các vấn đề thực tế: lệch múi giờ seed, format tiền Việt Nam (VND), lỗi self-join PostgREST.

**Phải tự sửa vì AI làm sai:**
- **Lỗi phân quyền RLS:** AI viết policy ban đầu đọc sai claim role (`auth.jwt() ->> 'role'` luôn trả `'authenticated'`) — phải tự debug và sửa sang `auth.jwt() -> 'app_metadata' ->> 'role'`.
- **Lỗ hổng bảo mật:** policy update thiếu `with check` cho phép staff sửa session của người khác — phát hiện qua security audit, phải sửa + thêm DB trigger chặn.
- **Lỗi self-join PostgREST** (500) khi lấy tên manager — AI viết theo cách thông thường nhưng Supabase không hỗ trợ, phải đổi sang query riêng + map bằng Map.
- **Quyết định sản phẩm vượt scope:** AI đề xuất chức năng ngoài phạm vi (vd manager tạo session cho staff) — phải chốt lại scope và loại bỏ.

### Câu 3 — Nếu có thêm 1 tuần nữa, bạn sẽ làm gì tiếp để nó sẵn sàng cho người dùng thật?

1. **Dọn dữ liệu demo** — `pnpm reset` về bộ data sạch, chuẩn bị sẵn kịch bản demo cho interviewer.
2. **Làm mượt UX còn sót:** thêm trạng thái "Đang lọc..." khi lọc dashboard, ẩn phòng đã xoá khỏi bộ lọc, cải thiện loading state chung.
3. **Siết bảo mật production:** thu hẹp CSP (bỏ `unsafe-inline`/`unsafe-eval`), thêm rate limiting cho login, kiểm tra RLS select đang lỏng ở bảng rooms.
4. **Thêm thông báo realtime** (Supabase Realtime) để staff/manager thấy phiên LIVE cập nhật tức thì.
5. **Viết tài liệu hướng dẫn sử dụng + vận hành** (admin guide, vận hành hằng ngày).

### Câu 4 — Thứ gì đã không kịp làm, và vì sao bạn cắt nó?

- **Realtime/notification** — cần thiết cho vận hành thật nhưng MVP chấp nhận reload/refetch thủ công để giữ scope nhỏ, chạy được.
- **Tự đăng ký tài khoản / quên mật khẩu** — ngoài scope: admin chủ động tạo account, không cần signup self-service.
- **Biểu đồ/KPI nâng cao** — MVP chỉ cần số đơn + doanh thu; chart là phase sau.
- **i18n** — sản phẩm demo tiếng Việt, không cần đa ngôn ngữ.
- **CI/CD tự động** — deploy Vercel tự động từ GitHub, đủ cho demo; pipeline phức tạp cắt để tập trung vào sản phẩm.
- Lý do chung: đề bài khuyến khích *"làm nhỏ nhưng chạy được, quan trọng hơn làm to mà dở dang"* — ưu tiên đúng phạm vi, đúng chất lượng.

### Câu 5 — Nếu triển khai thật cho METUB, rủi ro lớn nhất là gì?

1. **Sai quy trình vận hành thật** — sản phẩm dựng theo giả định lý thuyết; thực tế METUB có thể vận hành khác (nhiều người cùng chỉnh lịch, thay đổi phòng phút chót, chuyển staff giữa manager). Cần pilot với 1-2 team thật trước khi mở rộng.
2. **Bảo mật dữ liệu** — sản phẩm chứa thông tin doanh thu kinh doanh; RLS select hiện vẫn lỏng ở bảng rooms (lộ tên phòng của team khác khi có session), cần rà soát kỹ chính sách dữ liệu trước khi đưa dữ liệu thật.
3. **Áp dụng thất bại** — công cụ nội bộ thường chết vì không ai dùng: thiếu đào tạo, thiếu người đứng tên vận hành, không đo được hiệu quả. Cần người phụ trách + KPI rõ ràng ngay từ đầu.
4. **Phụ thuộc AI trong bảo trì** — code sinh nhanh bằng AI nhưng người bảo trì cần hiểu sâu; nếu không có tài liệu và quy trình, nợ kỹ thuật tăng nhanh.

---

*Hết tài liệu Phần 1.*
