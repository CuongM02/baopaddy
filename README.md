# Baopaddy

Game nông trại và khám phá 3D thư giãn trên trình duyệt: một chú capybara đội nón lá, mảnh vườn nhỏ và cả thung lũng vùng cao với sáu ngôi làng.

**Chơi ngay:** https://cuongm02.github.io/baopaddy/ (Chrome hoặc Edge trên máy tính chạy đẹp nhất, điện thoại cũng chơi được)

Mỗi người chơi có vườn riêng, lưu ngay trong trình duyệt của mình.

## Phím
Di chuyển WASD, Space nhảy, E làm, F việc phụ, Tab gùi, B xây, J sổ tay, C chế tạo, V tủ đồ, M bản đồ, 1–9 chọn dụng cụ.

## Chạy và sửa code
Cần Node.js 18 trở lên.
1. `npm install` rồi `npm run dev`, mở địa chỉ hiện ra
2. `npm run build` ra bản web trong `dist/web/`; `npm run single` gộp thành một file `dist/baopaddy.html`
3. Đẩy lên nhánh `main` thì GitHub Actions tự build và đăng lại trang web

Thư viện: three (MIT), n8ao (CC0), postprocessing (Zlib). Mô hình, texture và nhạc đều sinh bằng code trong project.
