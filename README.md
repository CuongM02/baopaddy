# Baopaddy

Game nông trại và khám phá 3D thư giãn trên trình duyệt: một bạn nhỏ đội nón lá (hoặc capy, mèo, cáo... tùy bạn chọn), mảnh vườn nhỏ và cả thung lũng vùng cao với sáu ngôi làng.

**Chơi ngay:** https://cuongm02.github.io/baopaddy/ (Chrome hoặc Edge trên máy tính chạy đẹp nhất, điện thoại cũng chơi được)

Mỗi người chơi có vườn riêng, lưu ngay trong trình duyệt của mình.

**Chơi cùng bạn bè** (phím P, hoặc Chơi cùng trong Cài đặt): một người tạo phòng rồi gửi mã hoặc link mời, những người khác nhập mã để vào. Trong phòng mọi người thấy nhau đi lại, nhảy, cưỡi trâu khắp thung lũng, vào chơi được nhà tự ghép của nhau, có tên trên đầu và chấm trên bản đồ; vườn và bản lưu vẫn của riêng từng người. Các máy nối thẳng với nhau (WebRTC qua PeerJS), không cần máy chủ riêng. Người tạo phòng thoát thì phòng đóng.

## Phím
Di chuyển WASD, Space nhảy, E làm, F việc phụ, Tab gùi, B xây, J sổ tay, C chế tạo, O tủ đồ, V góc nhìn thứ nhất, M bản đồ, P chơi cùng, Esc cài đặt (âm thanh, đồ họa, đổi mùa, trợ giúp), 1–9 chọn dụng cụ.

Tự ghép nhà: chặt cây, đập đá lấy nguyên liệu, bấm B chọn Nhà gỗ, đá hoặc tre, rồi đặt từng mảnh (móng, cột, tường, cửa, sàn tầng, cầu thang, mái, lan can). Phím 1–9 chọn mảnh, 0 dỡ, Q đổi vật liệu, R xoay.

## Chạy và sửa code
Cần Node.js 18 trở lên.
1. `npm install` rồi `npm run dev`, mở địa chỉ hiện ra
2. `npm run build` ra bản web trong `dist/web/`; `npm run single` gộp thành một file `dist/baopaddy.html`
3. Đẩy lên nhánh `main` thì GitHub Actions tự build và đăng lại trang web

Thư viện: three (MIT), n8ao (CC0), postprocessing (Zlib), peerjs (MIT). Mô hình, texture và nhạc đều sinh bằng code trong project.
