# Baopaddy

Game nông trại và khám phá 3D thư giãn trên trình duyệt: một bạn nhỏ đội nón lá (hoặc capy, mèo, cáo... tùy bạn chọn), mảnh vườn nhỏ, thung lũng vùng cao với sáu ngôi làng, và bên ngoài là núi lửa, sa mạc, rừng già, đồng băng, biển cùng các hòn đảo.

**Chơi ngay:** https://cuongm02.github.io/baopaddy/ (Chrome hoặc Edge trên máy tính chạy đẹp nhất, điện thoại cũng chơi được)

Mỗi người chơi có vườn riêng, lưu ngay trong trình duyệt của mình.

**Chơi cùng bạn bè** (phím P, hoặc Chơi cùng trong Cài đặt): một người tạo phòng rồi gửi mã hoặc link mời, những người khác nhập mã để vào. Trong phòng mọi người thấy nhau đi lại, nhảy, cưỡi trâu khắp thung lũng, vào chơi được nhà tự ghép của nhau, ghé thăm vườn và tưới cây giúp, vẫy chào, nhảy múa và nhắn tin cho nhau, có tên trên đầu và chấm trên bản đồ; vườn và bản lưu vẫn của riêng từng người. Các máy nối thẳng với nhau (WebRTC qua PeerJS), không cần máy chủ riêng. Người tạo phòng thoát thì phòng đóng.

## Phím
Di chuyển WASD, Space nhảy, E làm, F việc phụ, Tab gùi, B xây, J sổ tay, G gọi Chim Lạc, C chế tạo, O tủ đồ, V góc nhìn thứ nhất, M bản đồ, P chơi cùng, T biểu cảm, Enter nhắn tin, Esc cài đặt (âm thanh, đồ họa, đổi mùa, trợ giúp), 1–9 chọn dụng cụ, 0 cầm vũ khí (E đánh, Q né, H ăn hồi máu, R đổi vũ khí), N uống nước. Mở gùi (Tab) thì kéo các ô trên thanh công cụ để đổi chỗ hoặc cất bớt.

Tự ghép nhà: chặt cây, đập đá lấy nguyên liệu, bấm B chọn Nhà gỗ, đá hoặc tre, rồi đặt từng mảnh (móng, cột, tường, cửa, sàn tầng, cầu thang, mái, lan can). Phím 1–9 chọn mảnh, 0 dỡ, Q đổi vật liệu, R xoay.

Dân làng: ai có dấu chấm than trên đầu là đang cần giúp, nói chuyện để nhận việc, xong thì quay lại nhận quà. Cứ ba ngày có một phiên chợ ở sân đình Làng Lúa. Trên sườn Núi Tuyết có Hang Pha Lê: pha lê, nấm sáng, hồ ngầm và một bạn thú rất hiếm.

Quặng và dụng cụ: đập tảng quặng bằng cuốc chim, nấu thành thỏi ở lò luyện, rồi nâng dụng cụ ở bàn chế tạo qua sáu bậc: gỗ, đồng, sắt, bạc, vàng, kim cương. Bậc càng cao thì chặt và đập càng nhanh. Có năm hầm mỏ để đi sâu vào tìm quặng quý.

Ra khơi: đóng thuyền thúng hoặc thuyền buồm, thả ở cầu tàu bờ đông. Lặn xuống biển có san hô, tàu đắm, thành cổ và Thuồng Luồng ở Vực Thẳm. Đánh trống đồng trên Đảo Hải Âu để kết bạn với Chim Lạc rồi cưỡi bay đi khắp nơi (Space lên, Q xuống).

Giữ sức: nhân vật có bốn thanh máu, thức ăn, nước uống và sức bền. Bấm H để ăn, N để uống ở ao, suối, giếng hoặc uống bầu nước mang theo. Chạy, bơi, né, đánh thì tốn sức bền, nghỉ là hồi. Đói khát không làm xỉu, và tắt được trong Cài đặt.

Đánh quái: ngoài vườn và làng có hơn hai mươi loại quái. Có con lúc nào cũng gặp, có con chỉ ra ban đêm, khi mưa, mùa đông, đêm trăng tròn, hoặc khi chặt quá nhiều cây. Bảy bộ lạc quái dựng trại khắp bản đồ để đi săn đồ, bốn đàn tế cổ để gọi trùm. Làm kiếm, giáo, búa, cung và mũ, áo, quần, giày giáp ở bàn chế tạo, cũng sáu bậc từ gỗ tới kim cương. Mỗi ngày có vài rương bí mật hiện ở chỗ khuất, có khi được cả vũ khí, áo giáp. Không thích đánh nhau thì vào Cài đặt chọn Quái vật: Hiền hoặc Tắt.

Trồng cây: cầm cuốc đào gốc cây đã chặt là được một cây con, bấm B chọn Trồng cây. Khoảng bốn ngày trong game là lớn.

## Chạy và sửa code
Cần Node.js 18 trở lên.
1. `npm install` rồi `npm run dev`, mở địa chỉ hiện ra
2. `npm run build` ra bản web trong `dist/web/`; `npm run single` gộp thành một file `dist/baopaddy.html`
3. Đẩy lên nhánh `main` thì GitHub Actions tự build và đăng lại trang web

Thư viện: three (MIT), n8ao (CC0), postprocessing (Zlib), peerjs (MIT). Mô hình, texture và nhạc đều sinh bằng code trong project.
