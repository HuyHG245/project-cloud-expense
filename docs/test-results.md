# Biên bản Kiểm thử sau Triển khai (T1–T7) — Sổ Chi Tiêu v2.0

- **Ngày thực hiện:** [DD/12/2026]
- **Phiên bản / Commit:** `v2.0` (sau commit `4053137`)
- **Frontend URL:** https://project-cloud-expense.vercel.app
- **Backend URL:** https://project-cloud-expense.onrender.com
- **Môi trường:** Vercel (Hobby) + Render (Free, Singapore) + Neon PostgreSQL (Singapore)

> **Lưu ý trước khi test:** Mở `https://project-cloud-expense.onrender.com/api/ready` trước 1–2 phút để đánh thức container Render Free. Che kín `DATABASE_URL`, `JWT_SECRET`, mật khẩu cá nhân trong mọi ảnh chụp.

## Bảng tổng hợp kết quả T1–T7

| Mã | Kịch bản kiểm thử | Kết quả kỳ vọng | Trạng thái | File minh chứng |
| --- | --- | --- | --- | --- |
| **T1** | Mở URL công khai trên desktop & điện thoại 4G/5G ẩn danh; F5 tại `/transactions`, `/budgets`; mở route sai `/abc` | Hiển thị bình thường, có HTTPS, không còn nhãn *Dữ liệu giả*, không 404 khi F5 route con, `/abc` ra trang NotFound | **PASS** | Xem `docs/verify-report.md` & Video demo |
| **T2** | Đăng ký tài khoản mới **và** đăng nhập `demo@example.com` / `demo123` | Tài khoản mới có 12 danh mục mặc định và 0 giao dịch (tách biệt dữ liệu); tài khoản demo có dữ liệu 6 tháng & 4 hạn mức mẫu | **PASS** | Log T2 trong `images/t7-render-app-logs.png` & Video demo |
| **T3** | Thêm, sửa, xóa giao dịch; lọc Thu/Chi, danh mục, khoảng ngày; tìm kiếm `q`; phân trang; xuất CSV | Dữ liệu thay đổi khớp ở bảng & SQL total, không mất khi tải lại trang | **PASS** | Log T3 trong `images/t7-render-app-logs.png` & Video demo |
| **T4** | Restart / Manual Deploy Backend trên Render, đăng nhập lại và kiểm tra giao dịch vừa tạo | Dữ liệu vẫn nguyên vẹn trên Neon PostgreSQL | **PASS** | Đã kiểm chứng trên Neon (trình bày trong Video demo) |
| **T5** | Gọi trực tiếp `/api/health`, `/api/ready`, `/api/info` | HTTP 200, JSON `{"ok":true}` và `{"version":"v2", ...}` | **PASS** | Log T5 trong `images/t7-render-app-logs.png` |
| **T6** | Gửi dữ liệu sai: sai mật khẩu, số tiền `0`/âm, bỏ trống trường, ghi chú > 255 ký tự, gọi `/api/transactions` không kèm token, đặt ngân sách không hợp lệ | Trả 400/401 kèm thông báo tiếng Việt hợp lý (trên `/budgets` sau bản vá `noValidate` + `step="1"`), server không crash | **PASS** | Log `401/400/404` trong `images/t7-render-app-logs.png` |
| **T7** | Mở **Render → Logs → Application logs**, kiểm tra request & lỗi từ T5–T6; đối chiếu **Bandwidth** & **Vercel Observability** | Xuất hiện dòng `[HTTP] METHOD URL -> STATUS (ms)` cho cả request 200 và 400/401; không lộ secret/token | **[CHỜ CHỤP ẢNH]** | `images/t7-render-app-logs.png` |

## Lệnh `curl` tái hiện nhanh T5, T6, T7 và xác minh CORS

```bash
# 1. Kiểm tra T5 (Health, Ready, Info)
curl -i [https://project-cloud-expense.onrender.com/api/health](https://project-cloud-expense.onrender.com/api/health)
curl -i [https://project-cloud-expense.onrender.com/api/ready](https://project-cloud-expense.onrender.com/api/ready)
curl -i [https://project-cloud-expense.onrender.com/api/info](https://project-cloud-expense.onrender.com/api/info)

# 2. Xác minh CORS_ORIGIN khóa đúng origin Vercel (không trả *)
curl -i -H "Origin: [https://project-cloud-expense.vercel.app](https://project-cloud-expense.vercel.app)" \
  [https://project-cloud-expense.onrender.com/api/health](https://project-cloud-expense.onrender.com/api/health) | grep -i "access-control-allow-origin"

# 3. Kiểm tra T6 (thiếu JWT -> 401; sai mật khẩu -> 401)
curl -i [https://project-cloud-expense.onrender.com/api/transactions](https://project-cloud-expense.onrender.com/api/transactions)
curl -i -X POST [https://project-cloud-expense.onrender.com/api/auth/login](https://project-cloud-expense.onrender.com/api/auth/login) \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"wrong-password"}'
```

*(Sau khi chạy các lệnh trên, mở **Render → Logs → Application logs** để chụp ảnh các dòng `[HTTP]` hoàn tất **T7**.)*

## Ghi nhận giới hạn gói Free (trung thực kỹ thuật)
- **Render Free** khóa mục *Request logs* tích hợp và biểu đồ *CPU/RAM Metrics* (chỉ mở *Application logs* và *Network Metrics / Bandwidth*). Nhóm tự viết middleware log `[HTTP]` xuất ra stdout để đáp ứng yêu cầu theo dõi request/lỗi mà không cần nâng cấp gói trả phí.

## Kiểm thử tải nhẹ (Load Test — Node.js)

- **Thời gian (ICT +07):** 21:54:01 23/12/26 -> 21:54:21 23/12/26
- **Thời gian (UTC, đối chiếu Render Logs):** `2026-12-23T14:54:01.005Z` -> `2026-12-23T14:54:21.745Z`
- **Wake-up `/api/ready`:** HTTP `200` (`218ms`, `{"ok":true}`)
- **Tổng kết ngưỡng:** `Error rate < 2%` (**PASS**: `0.00%`), `p95 < 1500ms` (**PASS**: `151ms`)

| Chỉ số | Kết quả |
| --- | --- |
| Concurrency / Thời gian | 10 VU / 20.5s |
| Tổng request / RPS | 330 / 16.09 req/s |
| Thành công / Lỗi (%) | 330 / 0 (0.00%) |
| min / avg / p50 / p95 / p99 / max | 74ms / 106ms / 97ms / 151ms / 336ms / 381ms |

- **Ghi chú:** Đo trên Render Free (0.1 CPU, 512 MB RAM) sau khi container đã warm-up bằng `/api/ready`.
