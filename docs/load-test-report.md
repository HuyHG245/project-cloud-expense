# Ket qua kiem thu tu dong — Expense Tracker v2.0

- **Che do chay:** `load`
- **Thoi gian (ICT +07):** 21:54:01 23/12/26 -> 21:54:21 23/12/26
- **Thoi gian (UTC, doi chieu Render Logs):** 2026-12-23T14:54:01.005Z -> 2026-12-23T14:54:21.745Z
- **Frontend URL:** https://project-cloud-expense.vercel.app
- **Backend URL:** https://project-cloud-expense.onrender.com
- **Tong ket:** 3 PASS · 0 WARN · 0 FAIL

| Nhom | Hang muc | Trang thai | Chi tiet |
| --- | --- | --- | --- |
| T5 | Wake-up /api/ready | **PASS** | 200 (218ms) {"ok":true} |
| LOAD | Error rate < 2% | **PASS** | 0.00% (0/330) |
| LOAD | Latency p95 < 1500ms | **PASS** | p95=151ms (Total=330, OK=330, Err=0 (0.00%), RPS=16.09, min=74ms, avg=106ms, p50=97ms, p95=151ms, p99=336ms, max=381ms) |

## Ket qua kiem thu tai nhe (Node.js Load Test)

| Chi so | Gia tri |
| --- | --- |
| Concurrency / Thoi gian | 10 VU / 20.5s |
| Tong request / RPS | 330 / 16.09 req/s |
| Thanh cong / Loi (%) | 330 / 0 (0.00%) |
| avg / p50 / p95 / p99 / max | 106ms / 97ms / 151ms / 336ms / 381ms |

## Cac request API da gui (de doi chieu T7 tren Render Application logs)

```text
GET /api/ready -> 200 (218ms)
```
