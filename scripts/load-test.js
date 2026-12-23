import http from 'k6/http';
import { check, sleep } from 'k6';

// Mo /api/ready truoc 1-2 phut de danh thuc Render Free roi moi chay:
// k6 run scripts/load-test.js
const BASE = __ENV.BASE_URL || 'https://project-cloud-expense.onrender.com';

export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '20s', target: 10 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.02'],    // Ty le loi < 2%
    http_req_duration: ['p(95)<1500'], // 95% request < 1.5s tren goi Free 0.1 CPU
  },
};

export default function () {
  const h = http.get(`${BASE}/api/health`);
  check(h, { 'health 200': (r) => r.status === 200 });

  const info = http.get(`${BASE}/api/info`);
  check(info, { 'info 200': (r) => r.status === 200 });

  sleep(0.5);
}