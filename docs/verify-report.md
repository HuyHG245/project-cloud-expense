# Ket qua kiem thu tu dong — Expense Tracker v2.0

- **Che do chay:** `full`
- **Thoi gian (ICT +07):** 22:06:42 23/12/26 -> 22:06:48 23/12/26
- **Thoi gian (UTC, doi chieu Render Logs):** 2026-12-23T15:06:42.469Z -> 2026-12-23T15:06:48.126Z
- **Frontend URL:** https://project-cloud-expense.vercel.app
- **Backend URL:** https://project-cloud-expense.onrender.com
- **Tong ket:** 33 PASS · 0 WARN · 0 FAIL

| Nhom | Hang muc | Trang thai | Chi tiet |
| --- | --- | --- | --- |
| T5 | Wake-up /api/ready | **PASS** | 200 (462ms) {"ok":true} |
| T5 | GET /health | **PASS** | HTTP 200 (112ms) {"ok":true} |
| T5 | GET /api/health | **PASS** | HTTP 200 (104ms) {"ok":true} |
| T5 | GET /api/info | **PASS** | HTTP 200 (113ms) {"version":"v2","pod":"srv-dcl87jmk1f9s73fijqng-hibernate-65ddd8c49c-qdhpc"} |
| SEC | CORS_ORIGIN khoa dung domain Vercel | **PASS** | ACAO=https://project-cloud-expense.vercel.app |
| SEC | CORS tu choi origin la | **PASS** | ACAO cho origin la="https://project-cloud-expense.vercel.app" |
| T1 | GET FE / | **PASS** | HTTP 200 HTTPS=true (653ms) |
| T1 | GET FE /transactions | **PASS** | HTTP 200 HTTPS=true (594ms) |
| T1 | GET FE /budgets | **PASS** | HTTP 200 HTTPS=true (54ms) |
| T1 | GET FE /categories | **PASS** | HTTP 200 HTTPS=true (47ms) |
| T1 | GET FE /dashboard | **PASS** | HTTP 200 HTTPS=true (263ms) |
| T2 | Dang nhap demo | **PASS** | HTTP 200 (470ms), user=demo@example.com |
| T2 | Danh muc mac dinh | **PASS** | Co 13 danh muc |
| T2 | GET /api/auth/me | **PASS** | HTTP 200 (111ms) |
| T2 | GET /api/stats/monthly?month=2026-12 | **PASS** | HTTP 200 (130ms) |
| T2 | GET /api/stats/trend?month=2026-12&months=6 | **PASS** | HTTP 200 (125ms) |
| T2 | GET /api/budgets?month=2026-12 | **PASS** | HTTP 200 (126ms) |
| T3 | Them giao dich (POST) | **PASS** | HTTP 201, id=46 |
| T3 | Xem & loc giao dich (GET) | **PASS** | HTTP 200, found=true |
| T3 | Sua giao dich (PUT) | **PASS** | HTTP 200 |
| T3 | Xac nhan gia tri sau sua | **PASS** | amount=23456 |
| T3 | Xuat CSV UTF-8 BOM | **PASS** | HTTP 200, csv=true, BOM=true |
| T3 | Xoa giao dich (DELETE + don dep) | **PASS** | HTTP 204 |
| T6 | Thieu JWT token -> 401 | **PASS** | HTTP 401 |
| T6 | Sai mat khau -> 401/400 | **PASS** | HTTP 401 {"error":"Sai email hoặc mật khẩu"} |
| T6 | JSON hong -> 400 | **PASS** | HTTP 400 |
| T6 | So tien am -> 400 | **PASS** | HTTP 400 |
| T6 | So tien bang 0 -> 400 | **PASS** | HTTP 400 |
| T6 | Bo trong truong bat buoc -> 400 | **PASS** | HTTP 400 |
| T6 | Ghi chu qua dai (>500) -> 400 | **PASS** | HTTP 400 |
| T6 | Ngan sach am -> 400 | **PASS** | HTTP 400 |
| T6 | ID khong hop le -> 400/404 | **PASS** | HTTP 404 |
| T6 | Server van song sau loat loi | **PASS** | HTTP 200 |


## Cac request API da gui (de doi chieu T7 tren Render Application logs)

```text
GET /api/ready -> 200 (462ms)
GET /health -> 200 (112ms)
GET /api/health -> 200 (104ms)
GET /api/info -> 200 (113ms)
GET /api/health -> 200 (103ms)
GET /api/health -> 200 (102ms)
POST /api/auth/login -> 200 (470ms)
GET /api/categories -> 200 (125ms)
GET /api/auth/me -> 200 (111ms)
GET /api/stats/monthly?month=2026-12 -> 200 (130ms)
GET /api/stats/trend?month=2026-12&months=6 -> 200 (125ms)
GET /api/budgets?month=2026-12 -> 200 (126ms)
POST /api/transactions -> 201 (131ms)
GET /api/transactions?type=EXPENSE&q=%5BAUTO-TEST-1798038406268%5D -> 200 (116ms)
PUT /api/transactions/46 -> 200 (117ms)
GET /api/transactions?q=%5BAUTO-TEST-1798038406268%5D%20EDITED -> 200 (120ms)
GET /api/transactions/export -> 200 (99ms)
DELETE /api/transactions/46 -> 204 (115ms)
GET /api/transactions -> 401 (133ms)
POST /api/auth/login -> 401 (133ms)
POST /api/transactions -> 400 (115ms)
POST /api/transactions -> 400 (99ms)
POST /api/transactions -> 400 (105ms)
POST /api/transactions -> 400 (127ms)
POST /api/transactions -> 400 (135ms)
PUT /api/budgets -> 400 (114ms)
GET /api/transactions/not-a-number -> 404 (95ms)
GET /api/health -> 200 (88ms)
```
