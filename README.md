# Nhóm 12 — Ứng dụng Quản lý Chi tiêu Cá nhân (Expense Tracker) v2

Dự án xuyên suốt môn **Cloud Computing**: đóng gói ứng dụng Web Quản lý Chi tiêu 3 tầng (Frontend React/Vite + Nginx, Backend Node.js/Express, CSDL PostgreSQL) bằng Docker và triển khai trên Kubernetes / Cloud.

- **Docker Hub Registry:**
  - Frontend: `hoanggiahuy/expense-frontend` (tags: `v1`, `v2`)
  - Backend: `hoanggiahuy/expense-backend` (tags: `v1`, `v2`)
- **Tài khoản demo (tự động seed khi khởi động Backend với `SEED_DEMO=true`):**
  - Email: `demo@example.com`
  - Mật khẩu: `demo123`

---

## 1. Tính năng nổi bật (v2)

- **Xác thực & Hồ sơ cá nhân:** Đăng ký, đăng nhập (JWT), cập nhật họ tên, đổi mật khẩu, xem thống kê tài khoản (`/profile`).
- **Giao dịch nâng cao:** Thêm/sửa/xóa, lọc theo loại/danh mục/khoảng ngày, **tìm kiếm** theo ghi chú/danh mục, **sắp xếp**, **phân trang** (tính tổng thu/chi trực tiếp bằng SQL), **xuất CSV** chuẩn UTF-8 BOM mở đúng tiếng Việt trên Excel.
- **Tổng quan trực quan (`/dashboard`):** 3 thẻ KPI (Tổng thu, Tổng chi, Số dư), **biểu đồ tròn (Donut)** tỉ trọng chi tiêu theo danh mục, **biểu đồ cột 6 tháng** thu–chi, widget tiến độ ngân sách tháng.
- **Ngân sách tháng (`/budgets`):** Đặt hạn mức chi tiêu theo từng danh mục, cảnh báo theo ngưỡng (Xanh < 80%, Vàng 80–99%, Đỏ ≥ 100%), sao chép hạn mức từ tháng trước.
- **Quản lý danh mục riêng (`/categories`):** Giữ 12 danh mục mặc định hệ thống, cho phép thêm/sửa/xóa danh mục cá nhân (chặn xóa khi đang có giao dịch hoặc ngân sách liên kết).
- **Trải nghiệm người dùng:** Chuyển đổi **Sáng / Tối** (lưu `localStorage`), giao diện **dạng thẻ trên điện thoại** kèm nút `+` nổi, múi giờ chuẩn Việt Nam (`UTC+7`).
- **Vận hành & Cloud-ready:** Hỗ trợ `DATABASE_URL` + SSL cho Managed PostgreSQL, `/health`, `/api/health`, `/api/ready`, `/api/info`, advisory lock khi nhiều replica cùng khởi động, không chứa secret thật trong file YAML trên Git.

---

## 2. Cấu trúc thư mục

```text
project-cloud-expense/
├── backend/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── api/         # client.js, index.js, mock.js
│       ├── components/  # Navbar, ProtectedRoute, FilterBar, TransactionTable, TransactionForm, Charts
│       ├── context/     # AuthContext, ThemeContext
│       ├── pages/       # Login, Register, Dashboard, Transactions, Budgets, Categories, Profile, NotFound
│       └── utils/       # format.js
├── k8s/
│   ├── 00-namespace.yaml
│   ├── 01-postgres.yaml
│   ├── 02-backend.yaml
│   └── 03-frontend.yaml
├── docs/
│   ├── CHANGELOG_V2.md
│   ├── k8s-ingress.example.yaml
│   ├── k8s-secret.example.yaml
│   ├── REPORT_OUTLINE.md
│   └── SLIDES_OUTLINE.md
└── docker-compose.yml
```

---

## 3. Chạy thử trên máy cá nhân

### Cách 1: Docker Compose (Khuyên dùng)

```bash
docker compose up --build
```

- Giao diện web: `http://localhost:3000`
- Backend health check: `http://localhost:8080/health` và `http://localhost:8080/api/ready`
- Dữ liệu PostgreSQL được giữ bền vững qua Docker volume `pgdata`.

### Cách 2: Chạy riêng Frontend ở chế độ Mock (không cần backend)

```bash
cd frontend
cp .env.example .env      # Windows: copy .env.example .env
npm install
npm run dev               # http://localhost:5173
```

---

## 4. Build & đẩy Docker Image (v2)

```bash
cd backend
docker build --build-arg APP_VERSION=v2 -t hoanggiahuy/expense-backend:v2 .
docker push hoanggiahuy/expense-backend:v2

cd ../frontend
docker build -t hoanggiahuy/expense-frontend:v2 .
docker push hoanggiahuy/expense-frontend:v2
```

*(Lưu ý: khi triển khai Frontend tách riêng trên PaaS như Vercel/Cloudflare Pages, truyền `VITE_API_URL=https://<domain-backend>` và `VITE_USE_MOCK=false`.)*

---

## 5. Triển khai lên Kubernetes (không lộ secret trên Git)

```bash
# Bước 1: Tạo namespace
kubectl apply -f k8s/00-namespace.yaml

# Bước 2: Tạo Secret trực tiếp trên cluster (THAY mật khẩu và JWT_SECRET thật)
kubectl create secret generic db-secret -n expense \
  --from-literal=POSTGRES_USER=expense \
  --from-literal=POSTGRES_PASSWORD='<MAT_KHAU_MANH>' \
  --from-literal=POSTGRES_DB=expense

kubectl create secret generic app-secret -n expense \
  --from-literal=JWT_SECRET='<CHUOI_NGAU_NHIEN_DAI_32_KY_TU>'

# Bước 3: Áp dụng các manifest ứng dụng
kubectl apply -f k8s/
kubectl get pods,svc,pvc -n expense -o wide
```

*(Khi nâng cấp từ v1 lên v2, schema tự động thêm cột `user_id` vào `categories` và tạo bảng `budgets` một cách an toàn qua `pg_advisory_lock(727)` — không làm mất dữ liệu giao dịch cũ.)*

---

## 6. Danh sách API chính (v2)

| Method | Endpoint | Chức năng |
| --- | --- | --- |
| GET | `/health`, `/api/health`, `/api/ready`, `/api/info` | Kiểm tra sống, sẵn sàng DB, version & hostname Pod |
| POST | `/api/auth/register`, `/api/auth/login` | Đăng ký, đăng nhập (JWT 8 giờ) |
| GET | `/api/auth/me` | Lấy thông tin người dùng & số liệu thống kê |
| PUT | `/api/auth/profile`, `/api/auth/password` | Đổi họ tên, đổi mật khẩu |
| GET/POST/PUT/DELETE | `/api/categories`, `/api/categories/:id` | Xem (mặc định + riêng), thêm, sửa, xóa danh mục riêng |
| GET/POST/PUT/DELETE | `/api/transactions`, `/api/transactions/:id` | Danh sách (lọc/tìm/sắp xếp/phân trang + tổng SQL), CRUD |
| GET | `/api/transactions/export` | Xuất CSV (UTF-8 BOM, chống CSV injection) |
| GET | `/api/stats/monthly?month=YYYY-MM` | Tổng thu/chi/số dư & theo danh mục chi |
| GET | `/api/stats/trend?month=YYYY-MM&months=6` | Xu hướng thu–chi 6 tháng gần nhất |
| GET/PUT/DELETE | `/api/budgets`, `/api/budgets/:id` | Xem tiến độ ngân sách tháng, đặt/cập nhật, xóa |
| POST | `/api/budgets/copy-prev` | Sao chép ngân sách từ tháng trước |
