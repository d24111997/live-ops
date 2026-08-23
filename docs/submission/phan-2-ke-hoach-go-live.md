# Bài nộp — Phần 2: Đưa một dự án đến go-live

**Ứng viên:** Phạm Quang Dũng  
**Ngày nộp:** 23/08/2026

---

## Bối cảnh

Nền tảng quản lý và chạy quảng cáo bằng AI đã code xong hơn một tháng, nhưng chưa ai đưa vào dùng: chưa có người hiểu vận hành quảng cáo để đi sát các bên mua quảng cáo thật và xử lý vấn đề phát sinh. Sản phẩm nằm im, không ai đứng tên.

---

## Câu 1 — Go-live với dự án này nghĩa là gì — bạn định nghĩa "thành công" bằng tiêu chí đo được nào?

Go-live có thể hiểu đơn giản là ngày đưa sản phẩm ra công chúng - bấm nút public là xong phần đó
Go-live còn là khi sản phẩm có được sự sống, không phải ngày public, mà là khi có người dùng thật bước vào và dùng nó.
Với dự án này thì rõ ràng: nó đã code xong nhưng không ai dùng - nên nó không đủ để gọi là go-live. 
Tôi chọn định nghĩa go-live cho dự án này là khi sản phẩm mang lại giá trị thật cho khách hàng: khách hàng thật bắt đầu chi tiền quảng cáo qua nền tảng và quay lại dùng tiếp

Từ định nghĩa đó, tôi cụ thể hóa thành 2 tầng chỉ số:

**Tầng 1 — Sản phẩm có người dùng thật:**
- Có **10 khách hàng đầu tiên** thật sự dùng sản phẩm, không phải tài khoản thử nghiệm
- Khách **chi tiền thật** vào nền tảng để chạy quảng cáo
- Khách **hài lòng ở mức "wow"**: dùng đúng nhu cầu của họ, tự nguyện giới thiệu cho người khác

**Tầng 2 — Sản phẩm có giá trị kinh doanh:**
- **Tiền được chi ra đều đặn**: tổng chi tiêu quảng cáo tăng đều theo tháng, khách nào nạp tiền rồi chi ra để chạy quảng cáo.
- **ROAS đạt ngưỡng thoả thuận**: doanh thu thu về / chi tiêu quảng cáo đạt mức kì vọng mà 2 bên đã thỏa thuận từ đầu. Đây là 1 chỉ số mà tôi tìm hiểu và thấy phù hợp cho trường hợp này.
- **Khách tiếp tục nạp tiền** — chứng minh họ thấy giá trị và tiếp tục dùng

Đối với tôi sản phẩm thành công là giúp khách hàng đạt được mục đích của họ. Mục đích của chạy quảng cáo là giúp khách tiêu được tiền, quảng bá sản phẩm, gia tăng doanh thu và tương tác. Mọi chỉ số đều đo từ góc đó.

---

## Câu 2 — 30 ngày đầu bạn làm gì, theo thứ tự nào?

**Nhóm 1 — Tìm hiểu sản phẩm, bối cảnh dự án và lên kế hoạch:**

1. **Tìm hiểu lịch sử và các bên liên quan của sản phẩm** — ý tưởng này do ai nghĩ ra, ai đã tư vấn về nghiệp vụ quảng cáo, ai là người hiểu về vận hành quảng cáo, ai là các bên mua quảng cáo thật, những vấn đề gì đã từng phát sinh hoặc có thể phát sinh, ai có khả năng xử lý những vấn đề đó,... 
2. **Xác định nguồn lực công ty trao cho dự án** — ngân sách, nhân sự, kênh quảng bá — để biết mình có gì trong tay trước khi lên kế hoạch.
3. **Xác định vấn đề thực sự** đang khiến sản phẩm nằm im — thiếu người vận hành? thiếu người hỗ trợ khách? thiếu gì khác?
4. **Kiểm chứng ý tưởng qua những gì tìm hiểu được** — từ các câu trả lời ở phía trên, đánh giá sản phẩm này có giải quyết đúng bài toán thật không, có ai thực sự cần không.
5. **Tự dùng thử sản phẩm** — nạp tiền thật vào, chạy quảng cáo cho chính phần mềm vận hành quảng cáo này, để kiểm chứng sản phẩm từ góc người dùng thật và có dữ liệu thật đầu tiên.
6. **Sắp xếp lại kế hoạch ngắn hạn và trung hạn** cho sản phẩm mới chưa có người dùng — dựa trên tất cả những gì đã tìm hiểu và kiểm chứng ở trên.

**Nhóm 2 — Thực hiện: theo dõi, hỗ trợ và cải tiến:**

7. **Tìm cách lấp khoảng trống sản phẩm** — dựa vào các nguồn lực được trao, sắp xếp ai sẽ làm gì. Trở thành người lấp khoảng trống đó nếu cần.
8. **Hỗ trợ những khách hàng đầu tiên sát sao** — để thấy vấn đề thật là gì và cải thiện sản phẩm, dù là ở góc độ nào: tính năng, vận hành, chăm sóc khách hàng, giải đáp thắc mắc.
9. **Theo dõi sát và xử lý vấn đề** — tiền có được chi ra không, ROAS thế nào, khách có dùng lại không; xử lý vấn đề phát sinh trong ngày, ghi nhận phản hồi để cải thiện.

Tôi hiểu rằng kế hoạch trên còn chung chung và chưa có các cột mốc đo lường cụ thể. Điều đó có chủ đích: hiện tại tôi chưa có đủ thông tin về sản phẩm, bối cảnh dự án và nguồn lực được trao. Khi đã hoàn thành phần tìm hiểu ở trên, tôi sẽ cụ thể hoá thành các cột mốc đo được — vì lúc đó tôi đã đủ dữ liệu để đặt mốc thực tế hơn.

---

## Câu 3 — Bạn cần làm việc với những ai, và cần gì từ họ?

| Ai | Cần gì từ họ |
|----|--------------|
| **Người quyết định** | Uỷ quyền rõ ràng, chốt nguồn lực (ngân sách, nhân sự) |
| **Người nắm giữ thông tin về sản phẩm** | Thông tin thường tản mát ở nhiều nơi — cần họ để hiểu sản phẩm, hoặc ít nhất biết mỗi thông tin nên hỏi ai |
| **Người hiểu về vận hành quảng cáo** | Chia sẻ quy trình làm việc thật, bài toán thật, các vấn đề đã từng phát sinh khi chạy quảng cáo thật |
| **Bên mua quảng cáo thật** | Cho biết nhu cầu thật, cách họ làm việc hiện tại và thiện ý dùng thử sản phẩm |
| **Đội kỹ thuật** | Kiến thức về kỹ thuật của sản phẩm |

---

## Câu 4 — Rủi ro lớn nhất khiến dự án tiếp tục nằm im là gì, và bạn chặn nó thế nào?

Rủi ro lớn nhất: không có người đủ quan tâm đến dự án. Không ai đủ quan tâm để hiểu nó, để quyết định nó nên sống — nên lớn lên thế nào — hay nên chết dứt khoát. Một sản phẩm không có chủ sẽ không chết ngay mà chết từ từ, kéo theo lãng phí.

Cách chặn: tôi sẽ là người đó. Tôi có kinh nghiệm với những dự án mới — nhìn chúng lớn lên và cả nhìn chúng chết đi — nên tôi hiểu giá trị của việc dứt khoát. Tôi rất sẵn lòng để có thêm đứa con tinh thần tiếp theo. Tôi nhận trách nhiệm hiểu dự án đến cùng và cam kết giúp nó sống một cuộc đời đáng sống, hoặc nên chết — kèm số liệu và lý do.

---

## Câu 5 — Nếu sau 2 tuần bạn phát hiện sản phẩm này không đáng triển khai nữa, bạn sẽ làm gì?

1. Xác định được chi phí, lợi ích và tiềm năng của dự án nếu tiếp tục. 
2. Xác định được chi phí tối thiểu để duy trì dự án, có thể dự án cần chờ 1 tín hiệu rõ hơn từ thị trường.
3. Đặt deadline cho sự kết thúc của dự án. Một dự án sống vật vờ, tốn kém mà nếu duy trì vĩnh viễn thì thật ngu ngốc.
Cần có giới hạn cho dự án, cũng như dũng khí để ra quyết định đó.
4. Mong muốn của người quyết định. Công ty có thể còn nhiều mục tiêu kinh doanh. Tôi có thể đưa ra số liệu và khuyến nghị. Nhưng người trao nguồn lực sẽ là người quyết định cuối cùng. Họ có thể nhìn thấy mục tiêu mà tôi không thấy.
5. Đưa ra kết luận: tiếp tục dự án (với 1 kế hoạch hành động) hay duy trì tối thiểu hay dừng dự án 1 cách dứt khoát.

---

*Hết tài liệu Phần 2.*
