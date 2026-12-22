# Tổng hợp nâng cấp v2 (Bước 1 + Gói A, B, C)

## Bước 1 — Vá lỗi, bảo mật & chuẩn hóa
- Hỗ trợ `DATABASE_URL` + SSL (sẵn sàng cho Managed PostgreSQL) song song `DB_HOST/DB_USER...`.
- Tự seed tài khoản demo (`demo@example.com` / `demo123`) kèm dữ liệu giao dịch 6 tháng và 4 ngân sách mẫu bên trong `pg_advisory_lock(727)`.
- Chuẩn hóa múi giờ `UTC+7`, kiểm tra ngày lịch thực, giới hạn `note` 255 ký tự đồng bộ FE/BE, hủy `setTimeout` toast cũ, gọi `.trim()` trước regex email.
- Tách `db-secret` và `JWT_SECRET` (`app-secret`) khỏi Git; thêm `backend/.env.example`, bổ sung volume bền vững + `healthcheck` cho `docker-compose.yml`, thêm `livenessProbe` + `resources` cho K8s.

## Gói A — Giao diện & trải nghiệm
- Trang **Tổng quan (`/dashboard`)** với 3 thẻ KPI, **biểu đồ tròn Donut** (SVG thuần, tương tác hover + legend), **biểu đồ cột 6 tháng** (endpoint `GET /api/stats/trend`) và widget tiến độ ngân sách.
- Nút chuyển đổi **Sáng / Tối** trên thanh điều hướng (`ThemeContext`, lưu `localStorage`).
- Giao diện **dạng thẻ trên điện thoại** (`<= 640px`) thay bảng cuộn ngang, kèm nút `+` nổi ở trang Giao dịch.

## Gói B — Nghiệp vụ giao dịch & tiện ích
- Mở rộng `GET /api/transactions`: tìm kiếm (`q`), sắp xếp (`sort`), phân trang (`page`, `limit`), trả tổng thu/chi toàn bộ kết quả lọc trực tiếp từ SQL.
- **Xuất CSV** (`GET /api/transactions/export`) có UTF-8 BOM cho Excel và chống CSV Formula Injection.

## Gói C — Quản lý cá nhân
- **Ngân sách tháng (`/budgets`)**: đặt hạn mức chi theo danh mục, cảnh báo Xanh/Vàng/Đỏ, sao chép từ tháng trước.
- **Danh mục riêng (`/categories`)**: 12 danh mục mặc định + CRUD danh mục cá nhân, chặn xóa khi đang có giao dịch hoặc ngân sách liên kết; kiểm tra quyền sở hữu danh mục khi tạo/sửa giao dịch.
- **Hồ sơ & đổi mật khẩu (`/profile`)**: thống kê tài khoản, đổi họ tên cập nhật ngay Navbar, đổi mật khẩu (khóa đổi mật khẩu riêng đối với `demo@example.com` dùng chung).
