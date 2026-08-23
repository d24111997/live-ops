METUB — Technology Delivery Partner

Phần 1 MVP — Công cụ hỗ trợ vận hành Live Commerce

1. Bối cảnh bài test

Vị trí: Technology Delivery Partner.

Phần 1 là phần có trọng số cao nhất. Chọn Đề A — Công cụ hỗ trợ vận hành.

METUB vận hành nhiều phiên live commerce mỗi ngày trên một đội ngũ phòng live. Mục tiêu là dựng một công cụ nhỏ giúp điều phối việc này.

Các ví dụ trong đề:

Theo dõi lịch phiên live theo phòng.

Nhập nhanh kết quả sau phiên: doanh thu, số đơn.

Tự tổng hợp thành một view cho quản lý nhìn toàn đội.

Nguyên tắc:

Làm nhỏ nhưng chạy được.

Quan trọng hơn làm to mà dở dang.

Sản phẩm phải có thể bấm vào và dùng được, dù còn thô.

Được dùng mọi công cụ AI.

Không nhờ người khác code hộ.

2. MVP scope

2.1 Roles

Có 3 role:

Admin

Tạo account cho Manager và Staff.

Quản lý account.

Manager

Quản lý phòng live.

Quản lý lịch phiên live.

Phân công Staff.

Xem dashboard toàn đội.

Có quyền bao trùm Staff.

Staff

Quản lý lịch phiên live được giao.

Nhập kết quả phiên live.

3. Data model dự kiến

User

id

username

password

role

Live Room

id

name

manager_id

status

Live Session

id

room_id

staff_id

date

start_time

end_time

status

revenue

orders

Session status dự kiến:

SCHEDULED

LIVE

COMPLETED

CANCELLED

Workflow chính:

Manager tạo/phân công session
→ Staff nhìn lịch của mình
→ Staff thực hiện live
→ Staff nhập Revenue + Orders
→ Manager nhìn dashboard

4. Authentication

Trong MVP:

Auth cơ bản bằng username/password.

Database dùng Supabase.

Đây là lần đầu sử dụng Supabase, nên mục tiêu cũng là dùng bài test này để làm quen với Supabase.

Không cần mở rộng auth thành một hệ thống phức tạp trong MVP.

Nếu có thêm thời gian cho phiên bản tiếp theo:

Authentication thật.

Phân quyền được enforce đúng ở backend/database.

Audit/logging.

5. Manager Dashboard

Dashboard nên tập trung vào thông tin vận hành, không cần phức tạp.

Ví dụ KPI:

Today's Sessions

Completed

Upcoming

Revenue

Orders

Bảng tổng hợp:

Room

Staff

Time

Status

Revenue

Orders

Có thể có filter cơ bản:

Date

Room

Staff

Không cần chart phức tạp nếu không cần thiết.

6. Seed / Demo data

Vì sau khi nộp sẽ có buổi bảo vệ 20 phút và có thể được yêu cầu chạy thử sản phẩm trực tiếp, MVP nên có sẵn dữ liệu demo.

Ví dụ:

Admin

Manager A

Manager B

Staff A

Staff B

Staff C

Room A

Room B

Room C

Khoảng 10–20 sessions

Mục tiêu là có thể login bằng các role khác nhau và demo ngay workflow.

7. Phạm vi không làm trong MVP

Không chủ động mở rộng thành một hệ thống production hoàn chỉnh.

Không cần:

Google OAuth

Email verification

OTP

Forgot password

RBAC phức tạp

Notification

Analytics nâng cao

Architecture phức tạp

Các feature không trực tiếp phục vụ workflow chính

Nguyên tắc: nếu một feature không cần thiết để chứng minh workflow vận hành chính thì có thể không làm.

Việc không làm một feature phải là một quyết định về scope, không phải chỉ vì "không kịp".

8. 5 câu hỏi kèm Phần 1

Câu 1

Bạn đã dùng công cụ AI nào, cho việc gì cụ thể?

Cần ghi lại:

AI tool/model đã dùng.

Dùng vào bước nào.

AI giúp phần nào trong quá trình build.

Câu 2

Chỗ nào AI làm tốt, chỗ nào bạn phải tự sửa vì AI làm sai?

Cần ghi lại:

Những phần AI làm tốt.

Những lỗi/hạn chế thực tế gặp phải.

Phần nào phải tự kiểm tra, sửa hoặc quyết định lại.

Câu 3

Nếu có thêm 1 tuần nữa, bạn sẽ làm gì tiếp để nó sẵn sàng cho người dùng thật?

Định hướng hiện tại:

Authentication thật.

Audit/logging.

Sau đó đưa cho người dùng thật sử dụng.

Lắng nghe feedback và quan sát workflow thực tế.

Từ feedback/usage mới quyết định các thay đổi tiếp theo.

Không chủ động thêm hàng loạt feature nếu chưa có nhu cầu từ người dùng.

Câu 4

Thứ gì đã không kịp làm, và vì sao bạn cắt nó?

Định hướng:

Những thứ không nằm trong workflow cốt lõi được chủ động loại khỏi MVP.

Không mô tả chúng đơn giản là "không kịp".

Giải thích rằng đây là quyết định scope để ưu tiên một sản phẩm nhỏ nhưng chạy hoàn chỉnh.

Có thể nêu rõ những feature đã cân nhắc nhưng chọn chưa làm.

Câu 5

Nếu triển khai thật cho METUB, rủi ro lớn nhất là gì?

Định hướng hiện tại:

Rủi ro lớn nhất: Adoption risk

Sản phẩm có thể chạy tốt về mặt kỹ thuật nhưng người dùng không thực sự sử dụng nó như một phần của workflow hàng ngày.

Ví dụ:

Manager vẫn dùng Excel/Google Sheets.

Staff vẫn báo kết quả qua chat.

App không có dữ liệu thực tế.

Dashboard vì vậy không có giá trị.

Cuối cùng mọi người quay lại cách cũ.

Đây là rủi ro lớn hơn việc MVP thiếu một số tính năng kỹ thuật.

Có thể nhìn rủi ro theo 3 tầng:

Adoption risk — lớn nhất

Người dùng không chuyển workflow hiện tại sang tool mới.

Operational risk

Tool không phản ánh đúng workflow thực tế.

Ví dụ cách phân phòng, phân Staff, lịch live hoặc cách ghi nhận doanh thu thực tế phức tạp hơn MVP.

Technical risk

Auth, permission, data integrity, audit... có vấn đề khi đưa vào sử dụng thật.

Hướng xử lý rủi ro adoption:

Đưa sản phẩm cho người dùng thật dùng.

Lắng nghe feedback.

Quan sát workflow thực tế.

Dựa trên usage và feedback để tiếp tục cải thiện.

9. Nguyên tắc chung khi build

Mục tiêu không phải tạo một sản phẩm hoàn hảo.

Mục tiêu là chứng minh được:

Build
→ Deploy/run được
→ Người dùng có thể sử dụng
→ Workflow có đầu vào và đầu ra rõ ràng
→ Manager có thể nhìn được kết quả
→ Có thể demo end-to-end

Ưu tiên:

Workflow chạy được.

Role và permission rõ ràng.

Dữ liệu có liên kết hợp lý.

UI đủ dễ dùng để demo.

Có seed data.

Sau đó mới thêm polish hoặc feature phụ.

Không overthinking scope.