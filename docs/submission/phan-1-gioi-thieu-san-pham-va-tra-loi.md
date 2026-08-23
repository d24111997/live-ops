# Bài nộp — Phần 1: Dựng sản phẩm chạy thật (Đề A)

**Ứng viên:** Phạm Quang Dũng
**Ngày nộp:** 23/08/2026

---

## 1. Thông tin sản phẩm

### Sản phẩm

| Mục | Thông tin |
|-----|-----------|
| **Đường dẫn sản phẩm** | https://live-ops-one.vercel.app |
| **Đường dẫn mã nguồn** | https://github.com/d24111997/live-ops |
| **Giới thiệu** | Công cụ hỗ trợ vận hành Live Commerce: bảng theo dõi lịch phiên live theo phòng, nhập nhanh kết quả sau phiên (doanh thu, số đơn), tổng hợp cho quản lý nhìn toàn đội. |
| **Công nghệ** | Next.js + Supabase, deploy Vercel. |

### Tài khoản demo (3 vai trò)

| Vai trò | Email | Mật khẩu | Quyền |
|------|-------|----------|-------|
| **Quản lý** | `manager1@metub.vn` | `passwordmanager1` | Xem toàn bộ phiên + kết quả của đội, thao tác phiên đội, quản lý phòng live (CRUD) |
| **Nhân viên** | `staff1@metub.vn` | `passwordstaff1` | Tự tạo/quản lý phiên của mình: đặt lịch, bắt đầu, nhập kết quả, hoàn thành, huỷ, sửa |
| **Quản trị** | `admin1@metub.vn` | `passwordadmin1` | Quản lý tài khoản: tạo, sửa (tên, chuyển Quản lý, reset mật khẩu), khoá/mở khoá |

> Có thêm tài khoản demo phụ: `manager2@metub.vn` / `passwordmanager2`, `staff2@metub.vn` / `passwordstaff2`...

### Giới thiệu

- **Nhân viên:** tạo phiên live (phòng + ngày + giờ); bắt đầu, hoàn thành, nhập kết quả (doanh thu, số đơn) sau phiên, huỷ, sửa thông tin
- **Quản lý:** bảng tổng quan nhìn toàn đội — toàn bộ phiên của đội, kết quả hôm nay (đơn + tiền VND); quản lý phòng live
- **Quản trị:** quản lý tài khoản hệ thống

---

## 2. Trả lời 5 câu hỏi Phần 1

### Câu 1 — Bạn đã dùng công cụ AI nào, cho việc gì cụ thể?

- **Opencode** — công cụ chính dựng toàn bộ sản phẩm: phân tích yêu cầu, thiết kế kiến trúc, viết code + tests
- **Deepseek V4 Flash** - LLM 
- **ChatGPT** — hỗ trợ giai đoạn đầu: phân tích đề bài, thảo luận phạm vi sản phẩm
- **Supabase** — database

### Câu 2 — Chỗ nào AI làm tốt, chỗ nào bạn phải tự sửa vì AI làm sai?

**AI làm tốt:**
- Tạo nhanh khung sản phẩm chạy được từ mô tả ngắn: kiến trúc App Router + Supabase + server actions theo đúng pattern, code sạch và đồng bộ (91 test pass, typecheck/lint/build clean).
- Tự động hoá các vòng lặp chất lượng: viết unit test trước, code review, security audit, phát hiện lỗ hổng phân quyền.
- Xử lý nhanh các vấn đề thực tế: lệch múi giờ seed, format tiền Việt Nam (VND), lỗi self-join PostgREST.

**Phải tự sửa vì AI làm sai:**
- Tôi chỉ tự sửa những phần rất nhỏ về text. Còn lại toàn bộ code do AI viết. Tôi đóng vai **hậu kiểm và quyết định**: đọc kết quả, rà soát theo hiểu biết nghiệp vụ, phát hiện chỗ AI làm sai, rồi ra yêu cầu cụ thể để AI sửa. Tôi không tự gõ code — công việc của tôi là đánh giá đúng/sai, chốt hướng, và kiểm soát AI sửa cho đúng.

- Tôi thiết kế workflow, để AI tham gia cùng tôi thảo luận làm rõ yêu cầu, sau đó lên kế hoạch, triển khai code, tự hoàn thiện với các vòng kiểm tra. Tôi hậu kiểm cuối cùng và đưa ra các yêu cầu thay đổi.

- Khi hậu kiểm, tôi phát hiện AI **vượt scope:** AI đề xuất chức năng ngoài phạm vi (ví dụ Quản lý tạo phiên cho Nhân viên) — tôi chốt lại scope và bắt AI loại bỏ.

- AI thường bỏ qua các edge case. Tôi kiểm tra, phát hiện các bất thường và yêu cầu AI sửa, cũng như quyết định các case đặc biệt này sẽ xử lý như thế nào (ví dụ: khi chuyển Nhân viên sang Quản lý khác, tên phòng của các phiên cũ bị mất — AI đề xuất fix triệt để bằng snapshot dữ liệu, tôi quyết định chọn hướng đơn giản hơn là mở rộng quyền đọc và chấp nhận rủi ro nhỏ)

### Câu 3 — Nếu có thêm 1 tuần nữa, bạn sẽ làm gì tiếp để nó sẵn sàng cho người dùng thật?

1. **Cho người dùng thật dùng thử ngay** — đưa sản phẩm vào một nhóm vận hành thật, quan sát họ dùng để đảm bảo sản phẩm khớp với yêu cầu thực tế, không có nghiệp vụ nào bị hiểu sai.
2. **Thay dữ liệu demo bằng dữ liệu thật** — bỏ dữ liệu mẫu, nạp dữ liệu thật của đội vận hành vào hệ thống để việc chuyển đổi và thích nghi với công cụ mới dễ dàng.
3. **Làm mượt các vấn đề giao diện và trải nghiệm** — dựa trên phản hồi khi dùng thử, xử lý các điểm khó dùng, chưa rõ ràng.
4. **Triển khai backend và cơ sở dữ liệu thật** — trong demo, Supabase lộ rõ các điểm yếu về tạo dữ liệu khởi đầu, nâng cấp - cập nhật cơ sở dữ liệu, phân quyền, ... nên cần chuyển sang backend và cơ sở dữ liệu khác.
5. **Làm kĩ hơn các yếu tố bảo mật** — rà soát phân quyền, dữ liệu nhạy cảm, chính sách truy cập trước khi đưa vào sử dụng chính thức.
6. **Nếu còn thời gian** — lấy ý kiến từ người dùng và triển khai thêm các cải tiến cho sản phẩm.
7. **Xây dựng hệ thống tài liệu dự án** — xây dựng tài liệu song song với quá trình phát triển, bổ sung các tài liệu hướng dẫn sử dụng cho người dùng cuối. 

### Câu 4 — Thứ gì đã không kịp làm, và vì sao bạn cắt nó?

- **Xác minh nghiệp vụ với bên liên quan** — do thời gian có hạn (48 giờ) và tính chất của bài test, chưa có trao đổi với các bên liên quan để xác định rõ bài toán: quy trình thay đổi phút chót, cách ghi nhận doanh thu thực tế, dashboard phục vụ quyết định gì. Toàn bộ sản phẩm dựng trên giả định hợp lý, chưa được kiểm chứng bằng thực tế vận hành.
- **Các edge case chưa xử lý hết** — mới xử lý được một phần (ví dụ chuyển Nhân viên sang Quản lý khác), còn nhiều case chưa đoán biết hết: khoá tài khoản Quản lý khi đang có Nhân viên và phòng bên dưới, xoá phòng khi đang có phiên đã lên lịch, ...
- **Audit và ghi log thao tác** — chưa kịp làm: chưa theo dõi được ai đã làm gì (tạo, sửa, huỷ phiên...), cần thiết khi vận hành thật.
- **Cơ sở dữ liệu thật thay cho Supabase** — chưa kịp: chủ đích dùng Supabase cho bài demo, nhưng không ngờ nó có nhiều hạn chế về tạo dữ liệu khởi đầu, nâng cấp - cập nhật cơ sở dữ liệu, phân quyền, ... nên để lại, chuyển sang cơ sở dữ liệu thật phù hợp ở giai đoạn sau.
- **Trạng thái đang tải (loading)** — chưa kịp làm: chưa chọn được giao diện phù hợp, và từng gặp lỗi kéo dài với trạng thái này nên quyết định để lại sau cho chắc chắn.

### Câu 5 — Nếu triển khai thật cho METUB, rủi ro lớn nhất là gì?

1. **Sai quy trình vận hành thật** — sản phẩm dựng theo giả định lý thuyết; thực tế METUB có thể vận hành khác (nhiều người cùng chỉnh lịch, thay đổi phòng phút chót, chuyển Nhân viên giữa Quản lý). Có thể cần thí điểm trước khi mở rộng.
2. **Bảo mật dữ liệu** — sản phẩm chứa thông tin doanh thu kinh doanh; chưa rõ yêu cầu về bảo mật thông tin. Cần rà soát và chốt yêu cầu bảo mật với pháp chế.
3. **Áp dụng thất bại** — Cần có đào tạo, hướng dẫn sử dụng phù hợp. Quá trình chuyển đổi không làm thay đổi quy trình làm việc hiện tại được là tốt nhất. Cần theo dõi, tư vấn trong quá trình đưa vào sử dụng. 

---

*Hết tài liệu Phần 1.*
