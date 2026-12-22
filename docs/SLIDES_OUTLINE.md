# Thuyết trình (9–11 slide)
1. Tiêu đề & thành viên
2. Bài toán & tính năng nổi bật (v2)
3. Kiến trúc hệ thống & sơ đồ triển khai
4. Đóng gói Docker & Docker Hub (`v1`/`v2`)
5. Hạ tầng Kubernetes / Cloud & bảo mật Secret
6. DEMO ứng dụng: tài khoản demo → Tổng quan biểu đồ → Giao dịch/CSV → Ngân sách/Danh mục/Dark mode
7. DEMO vận hành: Scale 4 → Rolling Update `v1 → v2` → Rollback
8. DEMO chịu lỗi: Tắt `worker2` & giải thích (~40s + `tolerationSeconds: 30`)
9. Kiểm thử, giám sát & ước tính chi phí
10. Khó khăn, bài học & Q&A

## Câu hỏi vấn đáp hay gặp
- Pod / ReplicaSet / Deployment khác nhau thế nào? Service chọn Pod bằng gì?
- NodePort vs ClusterIP vs Ingress + HTTPS?
- Rolling update (`maxSurge`/`maxUnavailable`) và Rollback hoạt động ra sao?
- Secret base64 có phải mã hóa bảo mật không? Vì sao phải tách khỏi Git?
- Vì sao DB dùng `strategy: Recreate` và `pg_advisory_lock(727)` ở Backend?
- Tắt `worker2` mất bao lâu để Pod reschedule sang `worker1`?
- Vì sao `VITE_API_URL` để trống khi chạy Docker/K8s và Nginx proxy `/api/`?
