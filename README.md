# Sổ Chi Tiêu (Expense Tracker v2.0)

Ứng dụng web quản lý thu chi cá nhân theo kiến trúc 3 tầng (**React/Vite + Node.js/Express + PostgreSQL**), phát triển xuyên suốt từ bài tập giữa kỳ (Docker & Kubernetes trên Multipass) lên đồ án cuối kỳ môn **Điện toán đám mây (Cloud Computing)** triển khai công khai trên **Vercel + Render + Neon (Singapore)**.

- **Web App (Live):** https://project-cloud-expense.vercel.app
- **Backend Health Check:** https://project-cloud-expense.onrender.com/api/health
- **Backend Ready Check:** https://project-cloud-expense.onrender.com/api/ready
- **Backend Info:** https://project-cloud-expense.onrender.com/api/info
- **Tài khoản demo:** `demo@example.com` / `demo123` *(đã seed dữ liệu 6 tháng và 4 hạn mức mẫu; khóa đổi mật khẩu riêng cho tài khoản demo)*

> **Lưu ý Cold Start (Render Free):** Backend gói miễn phí tự tạm ngủ khi không có truy cập; lần gọi đầu tiên sau khi ngủ có thể trễ ≥ 50 giây. Trước khi demo hoặc chấm điểm, mở `/api/ready` trước 1–2 phút để đánh thức server.

---

## 1. Mô tả đề tài & Thành viên nhóm (Nhóm 12)

Đề tài **Quản lý chi tiêu cá nhân** đáp ứng đầy đủ các chức năng cốt lõi:
- Đăng ký / đăng nhập bảo mật bằng `bcryptjs` và `JWT` (hạn 8 giờ), phân tách dữ liệu theo `user_id`.
- CRUD giao dịch Thu/Chi, lọc nâng cao (loại, danh mục, khoảng ngày), tìm kiếm theo ghi chú/danh mục, sắp xếp, phân trang và tính tổng thu/chi trực tiếp từ SQL.
- Tính năng mở rộng v2: trang **Tổng quan** (3 KPI, biểu đồ Donut, cột 6 tháng), **Ngân sách tháng** (sao chép tháng trước, cảnh báo hạn mức), **Danh mục riêng** (12 danh mục mặc định + CRUD, chặn xóa 409 khi còn liên kết), **Tài khoản** (đổi họ tên, đổi mật khẩu), **Xuất CSV** (UTF-8 BOM, chống CSV Injection), giao diện **Sáng/Tối**, responsive thẻ trên mobile (≤ 640px).

| STT | Họ và tên | MSSV | GitHub | Vai trò chính | Tỷ lệ đóng góp |
| --- | --- | --- | --- | --- | --- |
| 1 | [Điền] | [Điền] | `hungpham29122006-star` | [Điền] | [%] |
| 2 | [Điền] | [Điền] | `HuyHG245` | [Điền] | [%] |
| 3 | [Điền] | [Điền] | [Điền] | [Điền] | [%] |
| 4 | [Điền] | [Điền] | [Điền] | [Điền] | [%] |
| 5 | [Điền] | [Điền] | [Điền] | [Điền] | [%] |

---

## 2. Sơ đồ kiến trúc

![Sơ đồ kiến trúc Sổ Chi Tiêu v2.0](docs/architecture.png)

*(File nguồn vector đặt tại `docs/architecture.svg`. Luồng chính: Người dùng → Vercel CDN (HTTPS) → Render Docker Express API (HTTPS, CORS + JWT) → Neon PostgreSQL Direct connection TLS `verify-full`.)*

---

## 3. Công nghệ & Dịch vụ Cloud

| Tầng | Công nghệ / Dịch vụ | Khu vực & Gói | Vai trò |
| --- | --- | --- | --- |
| Frontend | React, Vite, Axios, Nginx (local/K8s) trên **Vercel** | Global CDN · Hobby ($0/tháng) | Giao diện SPA, HTTPS tự động, `vercel.json` chống 404 F5 |
| Backend | Node.js 20 Alpine, Express, `pg`, `bcryptjs`, `jsonwebtoken` trên **Render** | Singapore · Free ($0/tháng, 0.1 CPU, 512 MB RAM) | REST API, Docker runtime, Health Check `/api/health`, `[HTTP]` stdout logs |
| Database | PostgreSQL trên **Neon** (4 bảng: `users`, `categories`, `transactions`, `budgets`) | AWS Asia Pacific 1 (Singapore) · Free ($0/tháng) | Lưu trữ bền vững ngoài container, dùng Direct connection (bỏ `-pooler`) cho `pg_advisory_lock(727)` |
| CI/CD | **GitHub Actions** + Auto-deploy Vercel/Render | — | Kiểm tra syntax, build FE & Docker tự động mỗi lần push/PR |
| Kế thừa giữa kỳ | **Docker Compose** & **Kubernetes** (Multipass 3 node: `cp`, `worker1`, `worker2`, Flannel) | Local | Thử nghiệm cục bộ, scale, rolling update, failover |

**Lý do chọn region Singapore:** Giảm độ trễ mạng từ người dùng Việt Nam tới Backend và giữa Backend với Database (cùng đặt tại Singapore).

---

## 4. Cách chạy trên máy cá nhân (Local)

### Cách 1: Docker Compose (khuyến nghị)
```bash
git clone [https://github.com/hungpham29122006-star/project-cloud-expense.git](https://github.com/hungpham29122006-star/project-cloud-expense.git)
cd project-cloud-expense
docker compose up --build
```
Mở `http://localhost:3000` (API: `http://localhost:8080/api/health`, `http://localhost:8080/api/ready`). Đăng nhập thử bằng `demo@example.com` / `demo123`.

### Cách 2: Chạy nhanh Frontend chế độ Mock (không cần Docker/DB)
```bash
cd frontend
npm install
# PowerShell: $env:VITE_USE_MOCK="true"; npm run dev
VITE_USE_MOCK=true npm run dev
```
Mở `http://localhost:5173`.

---

## 5. Build Docker image & thống nhất tag phiên bản

```bash
docker build --build-arg APP_VERSION=v2 -t hoanggiahuy/expense-backend:v2 ./backend
docker build --build-arg VITE_API_URL="" --build-arg VITE_USE_MOCK=false -t hoanggiahuy/expense-frontend:v2 ./frontend
```
Thống nhất gắn Git tag / Release `v2.0` tương ứng với bản image `v2`.

---

## 6. Triển khai lên Cloud (Neon → Render → Vercel)

1. **Neon (PostgreSQL, AWS Singapore):** Tạo database, lấy **Direct connection string** (bỏ `-pooler`), thêm `?sslmode=verify-full`.
2. **Render (Web Service, Docker, Singapore):** Trỏ repo GitHub, **Root Directory:** `backend`, **Health Check Path:** `/api/health`, cấu hình biến `NODE_ENV`, `APP_VERSION`, `DB_SSL`, `SEED_DEMO`, `DATABASE_URL`, `JWT_SECRET` (Generate), `CORS_ORIGIN`.
3. **Vercel (Vite, Root Directory `frontend`):** File `frontend/vercel.json` cấu hình rewrite SPA chống lỗi 404 khi F5. Đặt `VITE_API_URL=https://project-cloud-expense.onrender.com` (không có `/` cuối và không `/api`), `VITE_USE_MOCK=false`.
4. **Khóa CORS:** Cập nhật `CORS_ORIGIN=https://project-cloud-expense.vercel.app` trên Render (không để `*`, không dấu `/` cuối).

---

## 7. Danh sách biến môi trường (giá trị mẫu, không secret)

| Dịch vụ | Biến | Giá trị mẫu / Ghi chú |
| --- | --- | --- |
| Backend | `PORT` | `8080` |
| Backend | `APP_VERSION` | `v2` |
| Backend | `NODE_ENV` | `production` |
| Backend | `DATABASE_URL` | `postgresql://user:pass@host/neondb?sslmode=verify-full` |
| Backend | `DB_SSL` | `true` (khi dùng Managed DB Cloud) |
| Backend | `JWT_SECRET` | Chuỗi ngẫu nhiên dài ≥ 16 ký tự |
| Backend | `CORS_ORIGIN` | `https://project-cloud-expense.vercel.app` |
| Backend | `SEED_DEMO` | `true` (tự tạo `demo@example.com` / `demo123`) |
| Frontend | `VITE_API_URL` | `https://project-cloud-expense.onrender.com` (để trống khi chạy Compose/K8s) |
| Frontend | `VITE_USE_MOCK` | `false` (`true` khi demo dữ liệu giả LocalStorage) |

---

## 8. Kiểm thử (T1–T7), Backup & Xem Log/Metrics

- Kịch bản và biên bản kiểm thử chi tiết: xem [docs/test-results.md](docs/test-results.md).
- **Xem Logs trên Render Free:** Gói Free khóa *Request logs* tích hợp và *CPU/RAM application metrics*, nhưng **Application logs** miễn phí. Backend đã gắn middleware ghi dòng `[HTTP] METHOD URL -> STATUS (ms)` ra stdout (không log mật khẩu/token). Xem thêm **Network Metrics / Bandwidth** trên Render và **Observability** trên Vercel.
- **Sao lưu & khôi phục DB kiểm chứng:** Chạy `scripts/backup-restore.ps1` (Windows) hoặc `scripts/backup-restore.sh` (Linux/macOS) bằng `pg_dump` và `psql`.
- **Kiểm thử tải nhẹ (phù hợp gói Free):** Chạy `k6 run scripts/load-test.js`.

---

## 9. Cách xóa / tạm ngưng tài nguyên Cloud sau khi chấm

**CẢNH BÁO:** Chỉ thực hiện **SAU KHI** giảng viên đã hoàn tất chấm điểm và bảo vệ đồ án.
1. **Sao lưu lần cuối (nếu muốn giữ dữ liệu):** chạy `pg_dump "$DATABASE_URL" --no-owner --no-privileges -f final-backup.sql`.
2. **Render:** Vào Web Service `project-cloud-expense` → **Settings** → bấm **Suspend Web Service** (tạm ngưng) hoặc **Delete Web Service** (xóa hẳn).
3. **Vercel:** Vào project `project-cloud-expense` → **Settings → General** → **Delete Project**.
4. **Neon:** Vào project `project_cloudcomputing` → **Settings** → **Delete project** (xóa database & branch).
5. **Docker Hub (nếu có dùng):** Xóa repository/tag không còn sử dụng trong `hoanggiahuy/expense-*`.
6. **Thu hồi khóa cục bộ:** Xóa các file `.env` và file `.sql` chứa dữ liệu thật còn lưu trên máy cá nhân.

---

## Cấu trúc thư mục

```text
.
├── backend/              # Node.js/Express API, Dockerfile, .dockerignore, .env.example
├── frontend/             # React/Vite SPA, Dockerfile, nginx.conf, vercel.json, .env.example
├── k8s/                  # Manifest Kubernetes kế thừa từ bài giữa kỳ (đã tách secret)
├── docs/                 # architecture.png/.svg, test-results.md, mẫu secret/ingress, outlines
├── scripts/              # backup-restore (.ps1/.sh), load-test.js (k6)
├── .github/workflows/    # ci.yml (GitHub Actions CI)
├── docker-compose.yml    # Chạy local 3 service + volume pgdata + healthcheck
├── render.yaml           # IaC Blueprint cho Render
├── .env.example          # Mẫu biến môi trường tổng hợp
└── README.md             # Tài liệu hướng dẫn 9 mục
```

## Nguồn tham khảo
- Tài liệu chính thức: Docker, Kubernetes, Express, PostgreSQL, Neon, Render, Vercel, Vite, React Router, bcryptjs, jsonwebtoken.
- Mã nguồn ứng dụng & tài liệu do Nhóm 12 tự xây dựng và tinh chỉnh từ phiên bản giữa kỳ lên v2.0.