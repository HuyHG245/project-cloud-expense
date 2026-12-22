# Dàn ý báo cáo Cloud Computing (10–20 trang)
1. **Giới thiệu**: đề tài Sổ Chi Tiêu cá nhân (Expense Tracker), mục tiêu, phân công thành viên & tỷ lệ đóng góp.
2. **Kiến trúc & luồng dữ liệu**: kiến trúc 3 tầng (React/Nginx → Express API → PostgreSQL), sơ đồ cụm K8s / Cloud, bảng IP & cấu hình.
3. **Tính năng ứng dụng (v1 → v2)**: đăng nhập JWT, CRUD + tìm kiếm/phân trang/xuất CSV, biểu đồ Donut & 6 tháng, ngân sách tháng, danh mục riêng, hồ sơ & dark mode.
4. **Đóng gói Docker & quản lý cấu hình/Secret**: multi-stage build Frontend, `USER node` Backend, `.dockerignore`, tag phiên bản (`v1`/`v2`), tách `db-secret` & `app-secret`.
5. **Triển khai Kubernetes / Cloud**: Namespace, Deployment, `topologySpreadConstraints`, `tolerationSeconds: 30`, PVC, Probe (`/api/health`, `/api/ready`), Ingress + HTTPS.
6. **Vận hành & kiểm thử (T1–T7 + K8s)**: Scale 4 replicas, Rolling Update `v1 → v2` & Rollback, Failover tắt `worker2`, kiểm thử T1–T7 kèm ảnh minh chứng.
7. **Giám sát, bảo mật & chi phí**: logs/metrics, firewall/MFA, bảng ước tính chi phí 1 tháng, sao lưu & khôi phục DB (`pg_dump`/`psql`).
8. **Khó khăn, bài học & hướng phát triển**: swap, cgroup, secret management, seed dữ liệu demo, CI/CD, HPA, Managed DB.
