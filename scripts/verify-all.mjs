#!/usr/bin/env node
/**
 * Expense Tracker v2.0 - Automated Verification & Load Test Tool
 * Node.js 20+ (zero external dependencies)
 *
 * Modes:
 *   node scripts/verify-all.mjs                    # Full suite: Wake, T1(HTTP), T5, CORS, T2, T3(CRUD+CSV), T6, T7 window
 *   node scripts/verify-all.mjs --t4-create        # Create marker tx before restarting Render
 *   node scripts/verify-all.mjs --t4-verify        # Verify marker tx still exists after restart, then delete it
 *   node scripts/verify-all.mjs --t4-verify --keep # Keep marker tx (to screenshot on UI)
 *   node scripts/verify-all.mjs --load             # Lightweight load test (10 VU, 20s)
 *   node scripts/verify-all.mjs --test-ratelimit   # Verify 429 authRateLimit (blocks your IP for 15 min!)
 *
 * Optional flags:
 *   --base-api=https://project-cloud-expense.onrender.com
 *   --base-web=https://project-cloud-expense.vercel.app
 *   --concurrency=10 --duration=20
 */
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';

const args = process.argv.slice(2);
const hasFlag = (f) => args.includes(f);
const getOpt = (prefix, fallback) => {
  const hit = args.find((a) => a.startsWith(prefix + '='));
  return hit ? hit.slice(prefix.length + 1) : fallback;
};

const BASE_API = getOpt('--base-api', process.env.BASE_API || 'https://project-cloud-expense.onrender.com').replace(/\/+$/, '');
const BASE_WEB = getOpt('--base-web', process.env.BASE_WEB || 'https://project-cloud-expense.vercel.app').replace(/\/+$/, '');
const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@example.com';
const DEMO_PASS = process.env.DEMO_PASS || 'demo123';
const MARKER_FILE = path.join('scripts', '.t4-marker.json');
const REPORT_FILE = path.join('docs', 'verify-report.md');

const results = [];
const httpLogSummary = [];
const startedAt = new Date();

const fmtVN = (d) =>
  new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'medium',
  }).format(d);

const todayVN = () =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

const curMonthVN = () => todayVN().slice(0, 7);

function record(group, name, status, detail = '') {
  results.push({ group, name, status, detail });
  const icon = status === 'PASS' ? '\x1b[32m[PASS]\x1b[0m' : status === 'WARN' ? '\x1b[33m[WARN]\x1b[0m' : '\x1b[31m[FAIL]\x1b[0m';
  console.log(`${icon} [${group}] ${name}${detail ? ' — ' + detail : ''}`);
}

async function req(url, { method = 'GET', headers = {}, body, timeoutMs = 20000 } = {}) {
  const t0 = performance.now();
  const res = await fetch(url, {
    method,
    headers,
    body,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const ms = Math.round(performance.now() - t0);
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const text = new TextDecoder('utf-8').decode(bytes);
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {}
  if (url.startsWith(BASE_API)) {
    const p = url.slice(BASE_API.length) || '/';
    httpLogSummary.push(`${method} ${p} -> ${res.status} (${ms}ms)`);
  }
  return { status: res.status, headers: res.headers, bytes, text, json, ms, url: res.url };
}

const extractList = (d, keys) => {
  if (Array.isArray(d)) return d;
  for (const k of keys) if (Array.isArray(d?.[k])) return d[k];
  return [];
};
const extractId = (d) => d?.id ?? d?.transaction?.id ?? d?.item?.id ?? null;

async function wakeUp() {
  console.log(`\nDang danh thuc Backend (${BASE_API}/api/ready, toi da 95s cho Render Free cold start)...`);
  try {
    const r = await req(`${BASE_API}/api/ready`, { timeoutMs: 95000 });
    if (r.status === 200 && r.json?.ok === true) {
      record('T5', 'Wake-up /api/ready', 'PASS', `${r.status} (${r.ms}ms) ${r.text}`);
      return true;
    }
    record('T5', 'Wake-up /api/ready', 'FAIL', `HTTP ${r.status}: ${r.text.slice(0, 120)}`);
    return false;
  } catch (e) {
    record('T5', 'Wake-up /api/ready', 'FAIL', e.message);
    return false;
  }
}

async function loginDemo() {
  const r = await req(`${BASE_API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: DEMO_EMAIL, password: DEMO_PASS }),
  });
  if (r.status === 200 && r.json?.token) {
    record('T2', 'Dang nhap demo', 'PASS', `HTTP 200 (${r.ms}ms), user=${r.json.user?.email || DEMO_EMAIL}`);
    return r.json.token;
  }
  record('T2', 'Dang nhap demo', 'FAIL', `HTTP ${r.status}: ${r.text.slice(0, 120)}`);
  return null;
}

async function getExpenseCategory(token) {
  const r = await req(`${BASE_API}/api/categories`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const list = extractList(r.json, ['items', 'categories', 'data']);
  if (r.status === 200 && list.length > 0) {
    record('T2', 'Danh muc mac dinh', list.length >= 12 ? 'PASS' : 'WARN', `Co ${list.length} danh muc`);
    return list.find((c) => c.type === 'EXPENSE') || list[0];
  }
  record('T2', 'Danh muc mac dinh', 'FAIL', `HTTP ${r.status}: ${r.text.slice(0, 120)}`);
  return null;
}

function writeReport(mode, extraMd = '') {
  fs.mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
  const endedAt = new Date();
  const passCount = results.filter((r) => r.status === 'PASS').length;
  const warnCount = results.filter((r) => r.status === 'WARN').length;
  const failCount = results.filter((r) => r.status === 'FAIL').length;

  const rows = results.map(
    (r) => `| ${r.group} | ${r.name} | **${r.status}** | ${String(r.detail).replaceAll('|', '\\|').replaceAll('\n', ' ')} |`
  );

  const md = [
    `# Ket qua kiem thu tu dong — Expense Tracker v2.0`,
    ``,
    `- **Che do chay:** \`${mode}\``,
    `- **Thoi gian (ICT +07):** ${fmtVN(startedAt)} -> ${fmtVN(endedAt)}`,
    `- **Thoi gian (UTC, doi chieu Render Logs):** ${startedAt.toISOString()} -> ${endedAt.toISOString()}`,
    `- **Frontend URL:** ${BASE_WEB}`,
    `- **Backend URL:** ${BASE_API}`,
    `- **Tong ket:** ${passCount} PASS · ${warnCount} WARN · ${failCount} FAIL`,
    ``,
    `| Nhom | Hang muc | Trang thai | Chi tiet |`,
    `| --- | --- | --- | --- |`,
    ...rows,
    ``,
    extraMd,
    `## Cac request API da gui (de doi chieu T7 tren Render Application logs)`,
    ``,
    '```text',
    ...httpLogSummary.slice(0, 40),
    '```',
    ``,
  ].join('\n');

  fs.writeFileSync(REPORT_FILE, md, 'utf8');
  console.log(`\nDa luu bien ban tai: ${REPORT_FILE} (${passCount} PASS / ${warnCount} WARN / ${failCount} FAIL)`);
}

async function runT4Create() {
  if (!(await wakeUp())) return writeReport('t4-create');
  const token = await loginDemo();
  if (!token) return writeReport('t4-create');
  const cat = await getExpenseCategory(token);
  if (!cat) return writeReport('t4-create');

  const note = `[T4-PERSIST] ${Date.now()}`;
  const payload = {
    type: 'EXPENSE',
    amount: 55000,
    categoryId: cat.id,
    transactionDate: todayVN(),
    note,
  };
  const r = await req(`${BASE_API}/api/transactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  const id = extractId(r.json);
  if ((r.status === 200 || r.status === 201) && id !== null) {
    fs.writeFileSync(MARKER_FILE, JSON.stringify({ id, note, amount: payload.amount, transactionDate: payload.transactionDate, createdAt: new Date().toISOString() }, null, 2));
    record('T4', 'Tao giao dich danh dau', 'PASS', `id=${id}, note="${note}", amount=55000`);
    console.log('\n>>> BUOC TIEP THEO CHO T4:');
    console.log('1) Vao Render Dashboard -> project-cloud-expense -> Manual Deploy (hoac Restart).');
    console.log('2) Doi service chuyen lai Live.');
    console.log('3) Chay: node scripts/verify-all.mjs --t4-verify');
  } else {
    record('T4', 'Tao giao dich danh dau', 'FAIL', `HTTP ${r.status}: ${r.text.slice(0, 120)}`);
  }
  writeReport('t4-create');
}

async function runT4Verify() {
  if (!fs.existsSync(MARKER_FILE)) {
    record('T4', 'Doc marker', 'FAIL', `Khong tim thay ${MARKER_FILE}. Hay chay --t4-create truoc.`);
    return writeReport('t4-verify');
  }
  const marker = JSON.parse(fs.readFileSync(MARKER_FILE, 'utf8'));
  if (!(await wakeUp())) return writeReport('t4-verify');
  const token = await loginDemo();
  if (!token) return writeReport('t4-verify');

  const r = await req(`${BASE_API}/api/transactions?q=${encodeURIComponent(marker.note)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const list = extractList(r.json, ['items', 'transactions', 'data']);
  const found = list.find((t) => String(t.id) === String(marker.id) || t.note === marker.note);
  if (r.status === 200 && found && Number(found.amount) === Number(marker.amount)) {
    record('T4', 'Xac nhan du lieu sau restart', 'PASS', `Van con id=${found.id}, amount=${found.amount}, note="${found.note}"`);
    if (!hasFlag('--keep')) {
      const del = await req(`${BASE_API}/api/transactions/${found.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      record('T4', 'Don dep giao dich test', del.status === 200 || del.status === 204 ? 'PASS' : 'WARN', `DELETE -> ${del.status}`);
      fs.unlinkSync(MARKER_FILE);
    } else {
      console.log('(--keep duoc bat: giu lai giao dich de ban chup anh tren UI)');
    }
  } else {
    record('T4', 'Xac nhan du lieu sau restart', 'FAIL', `Khong tim thay marker sau restart (HTTP ${r.status})`);
  }
  writeReport('t4-verify');
}

async function runLoadTest() {
  const concurrency = Math.min(25, Math.max(1, Number(getOpt('--concurrency', '10')) || 10));
  const durationSec = Math.min(60, Math.max(5, Number(getOpt('--duration', '20')) || 20));
  if (!(await wakeUp())) return writeReport('load');

  console.log(`\nChay kiem thu tai nhe: ${concurrency} VU dong thoi trong ${durationSec}s (phu hop Render Free 0.1 CPU)...`);
  const stopAt = Date.now() + durationSec * 1000;
  const latencies = [];
  let ok = 0;
  let errors = 0;

  const tStart = performance.now();
  async function worker(idx) {
    let n = 0;
    while (Date.now() < stopAt) {
      const target = n++ % 2 === 0 ? '/api/health' : '/api/info';
      const t0 = performance.now();
      try {
        const res = await fetch(`${BASE_API}${target}`, { signal: AbortSignal.timeout(15000) });
        const ms = performance.now() - t0;
        latencies.push(ms);
        if (res.status === 200) ok++;
        else errors++;
        await res.arrayBuffer();
      } catch {
        latencies.push(performance.now() - t0);
        errors++;
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  await Promise.all(Array.from({ length: concurrency }, (_, i) => worker(i)));
  const elapsedSec = (performance.now() - tStart) / 1000;
  latencies.sort((a, b) => a - b);
  const pct = (p) => latencies.length ? Math.round(latencies[Math.min(latencies.length - 1, Math.floor((p / 100) * latencies.length))]) : 0;
  const total = ok + errors;
  const avg = latencies.length ? Math.round(latencies.reduce((a, b) => a + b, 0) / latencies.length) : 0;
  const rps = (total / elapsedSec).toFixed(2);
  const errRate = total ? ((errors / total) * 100).toFixed(2) : '0.00';

  const summary = `Total=${total}, OK=${ok}, Err=${errors} (${errRate}%), RPS=${rps}, min=${pct(0)}ms, avg=${avg}ms, p50=${pct(50)}ms, p95=${pct(95)}ms, p99=${pct(99)}ms, max=${pct(100)}ms`;
  record('LOAD', 'Error rate < 2%', Number(errRate) < 2 ? 'PASS' : 'FAIL', `${errRate}% (${errors}/${total})`);
  record('LOAD', 'Latency p95 < 1500ms', pct(95) < 1500 ? 'PASS' : 'WARN', `p95=${pct(95)}ms (${summary})`);

  const extra = [
    `## Ket qua kiem thu tai nhe (Node.js Load Test)`,
    ``,
    `| Chi so | Gia tri |`,
    `| --- | --- |`,
    `| Concurrency / Thoi gian | ${concurrency} VU / ${elapsedSec.toFixed(1)}s |`,
    `| Tong request / RPS | ${total} / ${rps} req/s |`,
    `| Thanh cong / Loi (%) | ${ok} / ${errors} (${errRate}%) |`,
    `| avg / p50 / p95 / p99 / max | ${avg}ms / ${pct(50)}ms / ${pct(95)}ms / ${pct(99)}ms / ${pct(100)}ms |`,
    ``,
  ].join('\n');
  writeReport('load', extra);
}

async function runRateLimitTest() {
  if (!(await wakeUp())) return writeReport('ratelimit');
  console.log('\nCanh bao: test nay se co y sai mat khau nhieu lan de kich hoat HTTP 429 (tam khoa IP 15 phut!).');
  let hit429 = false;
  for (let i = 1; i <= 18; i++) {
    const r = await req(`${BASE_API}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: DEMO_EMAIL, password: 'wrong-password-rl-test' }),
    });
    console.log(`  Lan ${i}: HTTP ${r.status}`);
    if (r.status === 429) {
      hit429 = true;
      record('SEC', 'authRateLimit (HTTP 429)', 'PASS', `Kich hoat tai lan thu ${i}: ${r.text.slice(0, 100)}`);
      break;
    }
  }
  if (!hit429) record('SEC', 'authRateLimit (HTTP 429)', 'WARN', 'Chua thay 429 sau 18 lan (kiem tra da push ban va Lenh 3 len Render chua)');
  writeReport('ratelimit');
}

async function runFullSuite() {
  console.log(`=== Expense Tracker v2.0 Verification ===`);
  console.log(`Web: ${BASE_WEB} | API: ${BASE_API}`);
  console.log(`Bat dau: ${fmtVN(startedAt)} (ICT +07) | ${startedAt.toISOString()} (UTC)`);

  // T5: Wake up & Health endpoints
  const awake = await wakeUp();
  for (const ep of ['/health', '/api/health', '/api/info']) {
    try {
      const r = await req(`${BASE_API}${ep}`);
      const ok = r.status === 200 && (ep === '/api/info' ? Boolean(r.json?.version) : r.json?.ok === true);
      record('T5', `GET ${ep}`, ok ? 'PASS' : 'FAIL', `HTTP ${r.status} (${r.ms}ms) ${r.text.slice(0, 100)}`);
    } catch (e) {
      record('T5', `GET ${ep}`, 'FAIL', e.message);
    }
  }

  // Mục 3.4: CORS verification
  try {
    const rGood = await req(`${BASE_API}/api/health`, { headers: { Origin: BASE_WEB } });
    const acaoGood = rGood.headers.get('access-control-allow-origin') || '';
    if (acaoGood === BASE_WEB) {
      record('SEC', 'CORS_ORIGIN khoa dung domain Vercel', 'PASS', `ACAO=${acaoGood}`);
    } else if (acaoGood === '*') {
      record('SEC', 'CORS_ORIGIN khoa dung domain Vercel', 'WARN', `Dang de '*' — hay khoa thanh ${BASE_WEB} tren Render!`);
    } else {
      record('SEC', 'CORS_ORIGIN khoa dung domain Vercel', 'FAIL', `ACAO="${acaoGood}" (ky vong "${BASE_WEB}")`);
    }

    const rBad = await req(`${BASE_API}/api/health`, { headers: { Origin: 'https://evil-check.example' } });
    const acaoBad = rBad.headers.get('access-control-allow-origin') || '';
    record(
      'SEC',
      'CORS tu choi origin la',
      acaoBad !== '*' && acaoBad !== 'https://evil-check.example' ? 'PASS' : 'WARN',
      `ACAO cho origin la="${acaoBad}"`
    );
  } catch (e) {
    record('SEC', 'Kiem tra CORS', 'FAIL', e.message);
  }

  // T1: Frontend HTTPS + SPA fallback check
  for (const route of ['/', '/transactions', '/budgets', '/categories', '/dashboard']) {
    try {
      const r = await req(`${BASE_WEB}${route}`);
      const isHttps = r.url.startsWith('https://');
      const hasRoot = r.text.includes('id="root"') || r.text.toLowerCase().includes('<html');
      record('T1', `GET FE ${route}`, r.status === 200 && isHttps && hasRoot ? 'PASS' : 'FAIL', `HTTP ${r.status} HTTPS=${isHttps} (${r.ms}ms)`);
    } catch (e) {
      record('T1', `GET FE ${route}`, 'FAIL', e.message);
    }
  }

  if (!awake) {
    writeReport('full');
    process.exitCode = 1;
    return;
  }

  // T2: Auth demo + read stats/budgets
  const token = await loginDemo();
  let expCat = null;
  if (token) {
    expCat = await getExpenseCategory(token);
    const authHdr = { Authorization: `Bearer ${token}` };
    const m = curMonthVN();
    for (const ep of [`/api/auth/me`, `/api/stats/monthly?month=${m}`, `/api/stats/trend?month=${m}&months=6`, `/api/budgets?month=${m}`]) {
      const r = await req(`${BASE_API}${ep}`, { headers: authHdr });
      record('T2', `GET ${ep}`, r.status === 200 ? 'PASS' : 'FAIL', `HTTP ${r.status} (${r.ms}ms)`);
    }
  }

  // T3: CRUD + Filter + CSV UTF-8 BOM (auto cleanup)
  if (token && expCat) {
    const authHdr = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const marker = `[AUTO-TEST-${Date.now()}]`;
    let createdId = null;
    try {
      const c = await req(`${BASE_API}/api/transactions`, {
        method: 'POST',
        headers: authHdr,
        body: JSON.stringify({
          type: 'EXPENSE',
          amount: 12345,
          categoryId: expCat.id,
          transactionDate: todayVN(),
          note: marker,
        }),
      });
      createdId = extractId(c.json);
      record('T3', 'Them giao dich (POST)', (c.status === 200 || c.status === 201) && createdId !== null ? 'PASS' : 'FAIL', `HTTP ${c.status}, id=${createdId}`);

      if (createdId !== null) {
        const f1 = await req(`${BASE_API}/api/transactions?type=EXPENSE&q=${encodeURIComponent(marker)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const found1 = extractList(f1.json, ['items', 'transactions', 'data']).some((t) => String(t.id) === String(createdId));
        record('T3', 'Xem & loc giao dich (GET)', f1.status === 200 && found1 ? 'PASS' : 'FAIL', `HTTP ${f1.status}, found=${found1}`);

        const u = await req(`${BASE_API}/api/transactions/${createdId}`, {
          method: 'PUT',
          headers: authHdr,
          body: JSON.stringify({
            type: 'EXPENSE',
            amount: 23456,
            categoryId: expCat.id,
            transactionDate: todayVN(),
            note: `${marker} EDITED`,
          }),
        });
        record('T3', 'Sua giao dich (PUT)', u.status === 200 ? 'PASS' : 'FAIL', `HTTP ${u.status}`);

        const f2 = await req(`${BASE_API}/api/transactions?q=${encodeURIComponent(`${marker} EDITED`)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const item2 = extractList(f2.json, ['items', 'transactions', 'data']).find((t) => String(t.id) === String(createdId));
        record('T3', 'Xac nhan gia tri sau sua', f2.status === 200 && Number(item2?.amount) === 23456 ? 'PASS' : 'FAIL', `amount=${item2?.amount}`);
      }

      const csv = await req(`${BASE_API}/api/transactions/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const hasBom = csv.bytes.length >= 3 && csv.bytes[0] === 0xef && csv.bytes[1] === 0xbb && csv.bytes[2] === 0xbf;
      const isCsv = (csv.headers.get('content-type') || '').includes('text/csv');
      record('T3', 'Xuat CSV UTF-8 BOM', csv.status === 200 && isCsv && hasBom ? 'PASS' : 'WARN', `HTTP ${csv.status}, csv=${isCsv}, BOM=${hasBom}`);
    } finally {
      if (createdId !== null) {
        const d = await req(`${BASE_API}/api/transactions/${createdId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        record('T3', 'Xoa giao dich (DELETE + don dep)', d.status === 200 || d.status === 204 ? 'PASS' : 'FAIL', `HTTP ${d.status}`);
      }
    }
  }

  // T6: Invalid inputs / Auth errors / Resilience
  const unauth = await req(`${BASE_API}/api/transactions`);
  record('T6', 'Thieu JWT token -> 401', unauth.status === 401 ? 'PASS' : 'FAIL', `HTTP ${unauth.status}`);

  const badPw = await req(`${BASE_API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: DEMO_EMAIL, password: 'wrong-password-check' }),
  });
  record('T6', 'Sai mat khau -> 401/400', badPw.status === 401 || badPw.status === 400 ? 'PASS' : 'FAIL', `HTTP ${badPw.status} ${badPw.text.slice(0, 80)}`);

  if (token && expCat) {
    const authHdr = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const badJson = await req(`${BASE_API}/api/transactions`, { method: 'POST', headers: authHdr, body: '{bad-json' });
    record('T6', 'JSON hong -> 400', badJson.status === 400 ? 'PASS' : 'FAIL', `HTTP ${badJson.status}`);

    const negAmt = await req(`${BASE_API}/api/transactions`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({ type: 'EXPENSE', amount: -5000, categoryId: expCat.id, transactionDate: todayVN(), note: 'neg' }),
    });
    record('T6', 'So tien am -> 400', negAmt.status === 400 ? 'PASS' : 'FAIL', `HTTP ${negAmt.status}`);

    const zeroAmt = await req(`${BASE_API}/api/transactions`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({ type: 'EXPENSE', amount: 0, categoryId: expCat.id, transactionDate: todayVN(), note: 'zero' }),
    });
    record('T6', 'So tien bang 0 -> 400', zeroAmt.status === 400 ? 'PASS' : 'FAIL', `HTTP ${zeroAmt.status}`);

    const emptyBody = await req(`${BASE_API}/api/transactions`, { method: 'POST', headers: authHdr, body: '{}' });
    record('T6', 'Bo trong truong bat buoc -> 400', emptyBody.status === 400 ? 'PASS' : 'FAIL', `HTTP ${emptyBody.status}`);

    const longNote = await req(`${BASE_API}/api/transactions`, {
      method: 'POST',
      headers: authHdr,
      body: JSON.stringify({ type: 'EXPENSE', amount: 1000, categoryId: expCat.id, transactionDate: todayVN(), note: 'A'.repeat(501) }),
    });
    record('T6', 'Ghi chu qua dai (>500) -> 400', longNote.status === 400 ? 'PASS' : 'FAIL', `HTTP ${longNote.status}`);

    const badBudget = await req(`${BASE_API}/api/budgets`, {
      method: 'PUT',
      headers: authHdr,
      body: JSON.stringify({ categoryId: expCat.id, month: curMonthVN(), limitAmount: -100 }),
    });
    record('T6', 'Ngan sach am -> 400', badBudget.status === 400 ? 'PASS' : 'FAIL', `HTTP ${badBudget.status}`);

    const badId = await req(`${BASE_API}/api/transactions/not-a-number`, { headers: { Authorization: `Bearer ${token}` } });
    record('T6', 'ID khong hop le -> 400/404', badId.status === 400 || badId.status === 404 ? 'PASS' : 'FAIL', `HTTP ${badId.status}`);
  }

  const stillUp = await req(`${BASE_API}/api/health`);
  record('T6', 'Server van song sau loat loi', stillUp.status === 200 && stillUp.json?.ok === true ? 'PASS' : 'FAIL', `HTTP ${stillUp.status}`);

  // T7 helper
  const endedAt = new Date();
  console.log('\n>>> HUONG DAN CHUP MINH CHUNG T7 NGAY BAY GIO:');
  console.log(`Mo Render Dashboard -> project-cloud-expense -> Logs -> Application logs`);
  console.log(`Tim cac dong [HTTP] trong khoang: ${fmtVN(startedAt)} - ${fmtVN(endedAt)} (ICT +07)`);
  console.log(`(Chup ro cac dong -> 200, -> 400 va -> 401; kiem tra khong lo mat khau hay token.)`);

  writeReport('full');
  if (results.some((r) => r.status === 'FAIL')) process.exitCode = 1;
}

if (hasFlag('--t4-create')) await runT4Create();
else if (hasFlag('--t4-verify')) await runT4Verify();
else if (hasFlag('--load')) await runLoadTest();
else if (hasFlag('--test-ratelimit')) await runRateLimitTest();
else await runFullSuite();