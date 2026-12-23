const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const os = require('os');

const app = express();

// Nhan dung IP client phia sau reverse proxy (Render / Ingress Nginx)
app.set('trust proxy', 1);

// Chan cung neu chay production voi secret yeu hoac mac dinh
const isWeakSecret = !process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-secret' || process.env.JWT_SECRET.length < 16;
if (process.env.NODE_ENV === 'production' && isWeakSecret) {
  console.error('[FATAL] JWT_SECRET is missing or too short (< 16 chars) in production.');
  process.exit(1);
}

// Rate limiter gon trong bo nho cho dang nhap / dang ky (15 lan / 15 phut / IP)
const authBuckets = new Map();
function authRateLimit(req, res, next) {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxReqs = 15;
  const entry = authBuckets.get(ip) || [];
  const fresh = entry.filter((t) => now - t < windowMs);
  if (fresh.length >= maxReqs) {
    return res.status(429).json({ error: 'Bạn thao tác quá nhanh, vui lòng thử lại sau 15 phút.' });
  }
  fresh.push(now);
  authBuckets.set(ip, fresh);
  if (authBuckets.size > 5000) {
    for (const [k, v] of authBuckets) {
      if (v.every((t) => now - t >= windowMs)) authBuckets.delete(k);
    }
  }
  next();
}
app.use(express.json({ limit: '100kb' }));

const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
    })
  : new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'expense',
      password: process.env.DB_PASSWORD || 'expense',
      database: process.env.DB_NAME || 'expense',
    });

const SECRET = process.env.JWT_SECRET || 'dev-secret';
const VERSION = process.env.APP_VERSION || 'v2';
const PORT = Number(process.env.PORT || 8080);
const DEMO_EMAIL = 'demo@example.com';

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'dev-secret')) {
  console.warn('[WARN] JWT_SECRET chưa được cấu hình an toàn cho môi trường production!');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------- Date helpers (UTC+7 — giờ Việt Nam) ----------
const pad2 = (n) => String(n).padStart(2, '0');
const vnIso = () => new Date(Date.now() + 7 * 3600 * 1000).toISOString();
const vnToday = () => vnIso().slice(0, 10);
const vnCurrentMonth = () => vnIso().slice(0, 7);

function isValidMonth(str) {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(str || '');
}

function isValidDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}`;
}

function clampDate(ym, day) {
  const [y, m] = ym.split('-').map(Number);
  const maxDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const today = vnToday();
  let d = Math.min(day, maxDay);
  if (ym === today.slice(0, 7)) {
    d = Math.min(d, Number(today.slice(8, 10)));
  }
  return `${ym}-${pad2(Math.max(1, d))}`;
}

// ---------- CORS ----------
app.use((req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': process.env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  });
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ---------- Schema & Migration (tương thích ngược từ v1) ----------
const DEFAULT_CATEGORIES = [
  ['Ăn uống', 'EXPENSE'],
  ['Di chuyển', 'EXPENSE'],
  ['Nhà ở', 'EXPENSE'],
  ['Mua sắm', 'EXPENSE'],
  ['Giải trí', 'EXPENSE'],
  ['Sức khoẻ', 'EXPENSE'],
  ['Giáo dục', 'EXPENSE'],
  ['Khác', 'EXPENSE'],
  ['Lương', 'INCOME'],
  ['Thưởng', 'INCOME'],
  ['Đầu tư', 'INCOME'],
  ['Khác', 'INCOME'],
];

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('INCOME','EXPENSE'))
);

ALTER TABLE categories ADD COLUMN IF NOT EXISTS user_id INT REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_name_type_key;

CREATE UNIQUE INDEX IF NOT EXISTS idx_cat_global_unique
  ON categories (LOWER(name), type) WHERE user_id IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_cat_user_unique
  ON categories (user_id, LOWER(name), type) WHERE user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES categories(id),
  type TEXT NOT NULL CHECK (type IN ('INCOME','EXPENSE')),
  amount NUMERIC(14,0) NOT NULL CHECK (amount > 0),
  transaction_date DATE NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_tx_user_date ON transactions (user_id, transaction_date);

CREATE TABLE IF NOT EXISTS budgets (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  month TEXT NOT NULL CHECK (month ~ '^\\d{4}-(0[1-9]|1[0-2])$'),
  limit_amount NUMERIC(14,0) NOT NULL CHECK (limit_amount > 0),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, category_id, month)
);
CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON budgets (user_id, month);
`;

async function seedDefaultCategories(client) {
  for (const [name, type] of DEFAULT_CATEGORIES) {
    await client.query(
      `INSERT INTO categories (name, type, user_id)
       SELECT $1, $2, NULL
       WHERE NOT EXISTS (
         SELECT 1 FROM categories WHERE user_id IS NULL AND LOWER(name) = LOWER($1) AND type = $2
       )`,
      [name, type]
    );
  }
}

async function seedDemoData(client) {
  const existing = await client.query('SELECT id FROM users WHERE email=$1', [DEMO_EMAIL]);
  if (existing.rowCount > 0) return;

  const hash = await bcrypt.hash('demo123', 8);
  const u = await client.query(
    'INSERT INTO users (email, full_name, password_hash) VALUES ($1,$2,$3) RETURNING id',
    [DEMO_EMAIL, 'Tài khoản demo', hash]
  );
  const userId = u.rows[0].id;

  const cats = (await client.query('SELECT id, name, type FROM categories WHERE user_id IS NULL')).rows;
  const catId = (type, name) => cats.find((c) => c.type === type && c.name === name)?.id;

  const cur = vnCurrentMonth();
  const m1 = shiftMonth(cur, -1);
  const m2 = shiftMonth(cur, -2);
  const m3 = shiftMonth(cur, -3);
  const m4 = shiftMonth(cur, -4);
  const m5 = shiftMonth(cur, -5);

  const samples = [
    // 5 tháng trước
    ['INCOME',  7500000, 'Lương',     clampDate(m5, 1),  'Lương tháng'],
    ['EXPENSE', 2200000, 'Nhà ở',     clampDate(m5, 2),  'Tiền phòng trọ'],
    ['EXPENSE', 1100000, 'Ăn uống',   clampDate(m5, 10), 'Chi phí ăn uống'],
    ['EXPENSE',  320000, 'Di chuyển', clampDate(m5, 16), 'Xăng xe & gửi xe'],
    ['EXPENSE',  280000, 'Giải trí',  clampDate(m5, 22), 'Xem phim & cà phê'],
    // 4 tháng trước
    ['INCOME',  7500000, 'Lương',     clampDate(m4, 1),  'Lương tháng'],
    ['INCOME',  1200000, 'Thưởng',    clampDate(m4, 15), 'Làm thêm dự án nhỏ'],
    ['EXPENSE', 2200000, 'Nhà ở',     clampDate(m4, 2),  'Tiền phòng trọ'],
    ['EXPENSE', 1350000, 'Ăn uống',   clampDate(m4, 9),  'Ăn uống cả tháng'],
    ['EXPENSE',  850000, 'Mua sắm',   clampDate(m4, 18), 'Mua áo khoác'],
    ['EXPENSE',  400000, 'Giáo dục',  clampDate(m4, 21), 'Khóa học trực tuyến'],
    // 3 tháng trước
    ['INCOME',  8000000, 'Lương',     clampDate(m3, 1),  'Lương tháng'],
    ['EXPENSE', 2200000, 'Nhà ở',     clampDate(m3, 2),  'Tiền phòng trọ'],
    ['EXPENSE', 1200000, 'Ăn uống',   clampDate(m3, 11), 'Ăn uống & siêu thị'],
    ['EXPENSE',  500000, 'Sức khoẻ',  clampDate(m3, 14), 'Khám răng định kỳ'],
    ['EXPENSE',  300000, 'Di chuyển', clampDate(m3, 20), 'Xăng xe'],
    // 2 tháng trước
    ['INCOME',  8000000, 'Lương',     clampDate(m2, 1),  'Lương tháng'],
    ['INCOME',   900000, 'Đầu tư',    clampDate(m2, 18), 'Lãi tiết kiệm'],
    ['EXPENSE', 2200000, 'Nhà ở',     clampDate(m2, 2),  'Tiền phòng trọ'],
    ['EXPENSE', 1480000, 'Ăn uống',   clampDate(m2, 8),  'Ăn uống & liên hoan'],
    ['EXPENSE',  650000, 'Mua sắm',   clampDate(m2, 15), 'Tai nghe không dây'],
    ['EXPENSE',  350000, 'Giải trí',  clampDate(m2, 24), 'Đi chơi cuối tuần'],
    // Tháng trước
    ['INCOME',  8000000, 'Lương',     clampDate(m1, 1),  'Lương tháng trước'],
    ['INCOME',  1500000, 'Thưởng',    clampDate(m1, 15), 'Thưởng tiến độ'],
    ['EXPENSE', 2200000, 'Nhà ở',     clampDate(m1, 2),  'Tiền phòng trọ'],
    ['EXPENSE',  950000, 'Ăn uống',   clampDate(m1, 6),  'Ăn trưa & đi chợ'],
    ['EXPENSE',  380000, 'Giáo dục',  clampDate(m1, 10), 'Mua sách chuyên ngành'],
    ['EXPENSE',  260000, 'Di chuyển', clampDate(m1, 14), 'Đổ xăng'],
    ['EXPENSE',  420000, 'Mua sắm',   clampDate(m1, 20), 'Đồ dùng cá nhân'],
    ['EXPENSE',  210000, 'Giải trí',  clampDate(m1, 25), 'Xem phim cuối tuần'],
    // Tháng hiện tại
    ['INCOME',  8500000, 'Lương',     clampDate(cur, 1), 'Lương tháng này'],
    ['INCOME',  1000000, 'Thưởng',    clampDate(cur, 12), 'Hỗ trợ dự án'],
    ['EXPENSE', 2200000, 'Nhà ở',     clampDate(cur, 1), 'Tiền phòng trọ'],
    ['EXPENSE',  480000, 'Ăn uống',   clampDate(cur, 3), 'Đi chợ đầu tháng'],
    ['EXPENSE',  320000, 'Ăn uống',   clampDate(cur, 6), 'Cơm trưa văn phòng'],
    ['EXPENSE',  180000, 'Di chuyển', clampDate(cur, 7), 'Đổ xăng'],
    ['EXPENSE',  290000, 'Giải trí',  clampDate(cur, 9), 'Cà phê & xem phim'],
    ['EXPENSE',  460000, 'Ăn uống',   clampDate(cur, 11), 'Ăn tối cùng nhóm'],
    ['EXPENSE',  250000, 'Sức khoẻ',  clampDate(cur, 13), 'Mua thuốc & vitamin'],
    ['EXPENSE',  160000, 'Di chuyển', clampDate(cur, 15), 'Đổ xăng lần 2'],
    ['EXPENSE',  540000, 'Mua sắm',   clampDate(cur, 17), 'Phụ kiện học tập'],
  ];

  for (const [type, amount, name, date, note] of samples) {
    const cid = catId(type, name);
    if (!cid) continue;
    await client.query(
      `INSERT INTO transactions (user_id, category_id, type, amount, transaction_date, note)
       VALUES ($1,$2,$3,$4,$5,$6)`,
      [userId, cid, type, amount, date, note]
    );
  }

  // Ngân sách mẫu cho tháng hiện tại để minh họa xanh / vàng / đỏ
  const demoBudgets = [
    ['Nhà ở',     2200000], // 100% -> đỏ
    ['Ăn uống',   1500000], // ~84% -> vàng
    ['Di chuyển',  600000], // ~57% -> xanh
    ['Giải trí',   300000], // ~97% -> vàng
  ];
  const demoMonths = [cur, m1, m2, m3, m4, m5];
  for (const month of demoMonths) {
    for (const [name, limit] of demoBudgets) {
      const cid = catId('EXPENSE', name);
      if (!cid) continue;
      await client.query(
        `INSERT INTO budgets (user_id, category_id, month, limit_amount)
         VALUES ($1,$2,$3,$4) ON CONFLICT (user_id, category_id, month) DO NOTHING`,
        [userId, cid, month, limit]
      );
    }
  }

  console.log('Demo account seeded:', DEMO_EMAIL);
}

async function init() {
  for (let i = 0; i < 60; i++) {
    let client;
    let locked = false;
    let failed = false;
    try {
      client = await pool.connect();
      await client.query('SELECT pg_advisory_lock(727)');
      locked = true;
      await client.query(SCHEMA);
      await seedDefaultCategories(client);
      if (process.env.SEED_DEMO !== 'false') {
        await seedDemoData(client);
      }
      console.log('DB ready');
      return;
    } catch (e) {
      failed = true;
      console.log('Waiting for DB...', e.message);
      await sleep(2000);
    } finally {
      if (client) {
        if (locked && !failed) {
          await client.query('SELECT pg_advisory_unlock(727)').catch(() => {});
        }
        client.release(failed);
      }
    }
  }
  throw new Error('Could not connect to database after 60 attempts');
}

// ---------- Common helpers ----------
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const parseId = (raw) => {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
};

async function auth(req, res, next) {
  try {
    const hdr = req.headers.authorization || '';
    const token = hdr.startsWith('Bearer ') ? hdr.slice(7).trim() : '';
    if (!token) throw new Error('missing token');
    const payload = jwt.verify(token, SECRET);
    const tvRes = await pool.query('SELECT token_version FROM users WHERE id = $1', [payload.id]);
    if (!tvRes.rowCount || Number(payload.tv ?? 0) !== Number(tvRes.rows[0].token_version)) {
      return bad(res, 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại', 401);
    }
    req.user = payload;
    next();
  } catch (err) {
    if (
      err.message === 'missing token' ||
      err.name === 'JsonWebTokenError' ||
      err.name === 'TokenExpiredError' ||
      err.name === 'NotBeforeError'
    ) {
      return bad(res, 'Phiên đăng nhập hết hạn, vui lòng đăng nhập lại', 401);
    }
    next(err);
  }
}

const makeAuth = (u) => ({
  token: jwt.sign({ id: u.id, tv: u.token_version ?? 0 }, SECRET, { expiresIn: '8h' }),
  user: { id: u.id, email: u.email, fullName: u.full_name },
});

function escapeCsvCell(val) {
  let s = String(val ?? '');
  // Chống CSV / Excel Formula Injection
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

// ---------- Request Logger (mien phi tren Render Application logs) ----------
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});
// ---------- Health / Info ----------
app.get('/health', (_, res) => res.json({ ok: true }));
app.get('/api/health', (_, res) => res.json({ ok: true }));
app.get('/api/ready', async (_, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch {
    res.status(503).json({ ok: false, error: 'Database unavailable' });
  }
});
app.get('/api/info', (_, res) => res.json({ version: VERSION, pod: os.hostname() }));

// ---------- Auth & Profile ----------
app.post('/api/auth/register', authRateLimit, wrap(async (req, res) => {
  const { fullName, email, password } = req.body || {};
  const name = String(fullName || '').trim();
  const mail = String(email || '').trim().toLowerCase();
  if (!name || name.length > 100) return bad(res, 'Họ tên không hợp lệ (1–100 ký tự)');
  if (!/^\S+@\S+\.\S+$/.test(mail)) return bad(res, 'Email không hợp lệ');
  if (!password || String(password).length < 6) return bad(res, 'Mật khẩu tối thiểu 6 ký tự');
  try {
    const hash = await bcrypt.hash(String(password), 8);
    const r = await pool.query(
      'INSERT INTO users (email, full_name, password_hash) VALUES ($1,$2,$3) RETURNING *',
      [mail, name, hash]
    );
    res.status(201).json(makeAuth(r.rows[0]));
  } catch (e) {
    if (e.code === '23505') return bad(res, 'Email đã được sử dụng', 409);
    throw e;
  }
}));

app.post('/api/auth/login', authRateLimit, wrap(async (req, res) => {
  const { email, password } = req.body || {};
  const r = await pool.query('SELECT * FROM users WHERE email=$1', [String(email || '').trim().toLowerCase()]);
  const u = r.rows[0];
  if (!u || !(await bcrypt.compare(String(password || ''), u.password_hash))) {
    return bad(res, 'Sai email hoặc mật khẩu', 401);
  }
  res.json(makeAuth(u));
}));

app.get('/api/auth/me', auth, wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT u.id, u.email, u.full_name, u.created_at,
       (SELECT COUNT(*)::int FROM transactions WHERE user_id = u.id) AS tx_count,
       (SELECT COUNT(*)::int FROM categories WHERE user_id = u.id) AS cat_count,
       (SELECT COUNT(*)::int FROM budgets WHERE user_id = u.id) AS budget_count
     FROM users u WHERE u.id = $1`,
    [req.user.id]
  );
  const u = r.rows[0];
  if (!u) return bad(res, 'Không tìm thấy tài khoản', 404);
  res.json({
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    createdAt: u.created_at,
    isDemo: u.email === DEMO_EMAIL,
    stats: {
      transactionCount: u.tx_count,
      customCategoryCount: u.cat_count,
      budgetCount: u.budget_count,
    },
  });
}));

app.put('/api/auth/profile', auth, wrap(async (req, res) => {
  const name = String(req.body?.fullName || '').trim();
  if (!name || name.length > 100) return bad(res, 'Họ tên không hợp lệ (1–100 ký tự)');
  const r = await pool.query(
    'UPDATE users SET full_name=$1 WHERE id=$2 RETURNING id, email, full_name',
    [name, req.user.id]
  );
  if (!r.rowCount) return bad(res, 'Không tìm thấy tài khoản', 404);
  const u = r.rows[0];
  res.json({ id: u.id, email: u.email, fullName: u.full_name });
}));

app.put('/api/auth/password', auth, wrap(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const r = await pool.query('SELECT id, email, password_hash FROM users WHERE id=$1', [req.user.id]);
  const u = r.rows[0];
  if (!u) return bad(res, 'Không tìm thấy tài khoản', 404);
  if (u.email === DEMO_EMAIL) {
    return bad(res, 'Không thể đổi mật khẩu của tài khoản demo dùng chung.', 403);
  }
  if (!currentPassword || !(await bcrypt.compare(String(currentPassword), u.password_hash))) {
    return bad(res, 'Mật khẩu hiện tại không đúng', 400);
  }
  if (!newPassword || String(newPassword).length < 6) {
    return bad(res, 'Mật khẩu mới tối thiểu 6 ký tự', 400);
  }
  if (String(newPassword) === String(currentPassword)) {
    return bad(res, 'Mật khẩu mới phải khác mật khẩu hiện tại', 400);
  }
  const hash = await bcrypt.hash(String(newPassword), 8);
  await pool.query('UPDATE users SET password_hash = $1, token_version = token_version + 1 WHERE id = $2', [hash, req.user.id]);
  res.json({ ok: true, message: 'Đổi mật khẩu thành công' });
}));

// ---------- Categories (mặc định + tùy chỉnh của từng user) ----------
app.get('/api/categories', auth, wrap(async (req, res) => {
  const r = await pool.query(
    `SELECT c.id, c.name, c.type,
       (c.user_id IS NULL) AS "isDefault",
       COUNT(t.id)::int AS "txCount"
     FROM categories c
     LEFT JOIN transactions t ON t.category_id = c.id AND t.user_id = $1
     WHERE c.user_id IS NULL OR c.user_id = $1
     GROUP BY c.id, c.name, c.type, c.user_id
     ORDER BY c.type DESC, (c.user_id IS NOT NULL), c.id`,
    [req.user.id]
  );
  res.json(r.rows);
}));

app.post('/api/categories', auth, wrap(async (req, res) => {
  const name = String(req.body?.name || '').trim();
  const type = req.body?.type;
  if (!name || name.length > 50) return bad(res, 'Tên danh mục không hợp lệ (1–50 ký tự)');
  if (!['INCOME', 'EXPENSE'].includes(type)) return bad(res, 'Loại danh mục không hợp lệ');

  const dup = await pool.query(
    `SELECT 1 FROM categories
     WHERE type=$1 AND LOWER(name)=LOWER($2) AND (user_id IS NULL OR user_id=$3)`,
    [type, name, req.user.id]
  );
  if (dup.rowCount > 0) return bad(res, 'Danh mục này đã tồn tại', 409);

  const r = await pool.query(
    `INSERT INTO categories (name, type, user_id) VALUES ($1,$2,$3)
     RETURNING id, name, type, FALSE AS "isDefault", 0 AS "txCount"`,
    [name, type, req.user.id]
  );
  res.status(201).json(r.rows[0]);
}));

app.put('/api/categories/:id', auth, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return bad(res, 'ID danh mục không hợp lệ');
  const name = String(req.body?.name || '').trim();
  if (!name || name.length > 50) return bad(res, 'Tên danh mục không hợp lệ (1–50 ký tự)');

  const existing = await pool.query('SELECT id, type, user_id FROM categories WHERE id=$1', [id]);
  const cat = existing.rows[0];
  if (!cat || (cat.user_id !== null && cat.user_id !== req.user.id)) {
    return bad(res, 'Không tìm thấy danh mục', 404);
  }
  if (cat.user_id === null) return bad(res, 'Không thể sửa danh mục mặc định của hệ thống', 403);

  const dup = await pool.query(
    `SELECT 1 FROM categories
     WHERE id<>$1 AND type=$2 AND LOWER(name)=LOWER($3) AND (user_id IS NULL OR user_id=$4)`,
    [id, cat.type, name, req.user.id]
  );
  if (dup.rowCount > 0) return bad(res, 'Tên danh mục đã tồn tại', 409);

  const r = await pool.query(
    `UPDATE categories SET name=$1 WHERE id=$2 AND user_id=$3
     RETURNING id, name, type, FALSE AS "isDefault"`,
    [name, id, req.user.id]
  );
  const cnt = await pool.query(
    'SELECT COUNT(*)::int AS c FROM transactions WHERE category_id=$1 AND user_id=$2',
    [id, req.user.id]
  );
  res.json({ ...r.rows[0], txCount: cnt.rows[0].c });
}));

app.delete('/api/categories/:id', auth, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return bad(res, 'ID danh mục không hợp lệ');

  const existing = await pool.query('SELECT id, user_id FROM categories WHERE id=$1', [id]);
  const cat = existing.rows[0];
  if (!cat || (cat.user_id !== null && cat.user_id !== req.user.id)) {
    return bad(res, 'Không tìm thấy danh mục', 404);
  }
  if (cat.user_id === null) return bad(res, 'Không thể xóa danh mục mặc định của hệ thống', 403);

  const usedTx = await pool.query('SELECT 1 FROM transactions WHERE category_id=$1 LIMIT 1', [id]);
  if (usedTx.rowCount > 0) {
    return bad(res, 'Không thể xóa danh mục đang có giao dịch liên kết', 409);
  }
  const usedBudget = await pool.query('SELECT 1 FROM budgets WHERE category_id=$1 LIMIT 1', [id]);
  if (usedBudget.rowCount > 0) {
    return bad(res, 'Không thể xóa danh mục đang gắn ngân sách tháng', 409);
  }

  await pool.query('DELETE FROM categories WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  res.sendStatus(204);
}));

// ---------- Transactions (lọc, tìm kiếm, sắp xếp, phân trang, xuất CSV) ----------
const TX_SELECT = `SELECT t.id, t.type, t.amount::float8 AS amount, t.category_id AS "categoryId",
  c.name AS "categoryName", to_char(t.transaction_date,'YYYY-MM-DD') AS "transactionDate", t.note
  FROM transactions t JOIN categories c ON c.id = t.category_id`;

const SORT_MAP = {
  date_desc: 't.transaction_date DESC, t.id DESC',
  date_asc: 't.transaction_date ASC, t.id ASC',
  amount_desc: 't.amount DESC, t.transaction_date DESC, t.id DESC',
  amount_asc: 't.amount ASC, t.transaction_date DESC, t.id DESC',
};

const getTx = async (id, uid) =>
  (await pool.query(`${TX_SELECT} WHERE t.id=$1 AND t.user_id=$2`, [id, uid])).rows[0];

function buildTxFilters(query, userId) {
  const { type, categoryId, from, to, q } = query;
  const where = ['t.user_id=$1'];
  const args = [userId];
  const add = (cond, v) => { args.push(v); where.push(cond.replace(/\?/g, '$' + args.length)); };

  if (type) {
    if (!['INCOME', 'EXPENSE'].includes(type)) return { error: 'Loại giao dịch không hợp lệ' };
    add('t.type=?', type);
  }
  if (categoryId) {
    const cid = parseId(categoryId);
    if (!cid) return { error: 'Danh mục không hợp lệ' };
    add('t.category_id=?', cid);
  }
  if (from) {
    if (!isValidDate(from)) return { error: 'Ngày bắt đầu không hợp lệ (YYYY-MM-DD)' };
    add('t.transaction_date>=?', from);
  }
  if (to) {
    if (!isValidDate(to)) return { error: 'Ngày kết thúc không hợp lệ (YYYY-MM-DD)' };
    add('t.transaction_date<=?', to);
  }
  if (q && String(q).trim()) {
    add('(t.note ILIKE ? OR c.name ILIKE ?)', `%${String(q).trim()}%`);
  }
  return { whereSql: where.join(' AND '), args };
}

app.get('/api/transactions/export', auth, wrap(async (req, res) => {
  const f = buildTxFilters(req.query, req.user.id);
  if (f.error) return bad(res, f.error);
  const orderBy = SORT_MAP[req.query.sort] || SORT_MAP.date_desc;

  const r = await pool.query(
    `${TX_SELECT} WHERE ${f.whereSql} ORDER BY ${orderBy}`,
    f.args
  );

  const header = ['Ngày', 'Loại', 'Danh mục', 'Số tiền (VNĐ)', 'Ghi chú'];
  const lines = [header.map(escapeCsvCell).join(',')];
  for (const row of r.rows) {
    const [y, m, d] = row.transactionDate.split('-');
    lines.push([
      `${d}/${m}/${y}`,
      row.type === 'INCOME' ? 'Khoản thu' : 'Khoản chi',
      row.categoryName,
      row.amount,
      row.note,
    ].map(escapeCsvCell).join(','));
  }

  // UTF-8 BOM để Microsoft Excel mở tiếng Việt đúng dấu
  res.set({
    'Content-Type': 'text/csv; charset=utf-8',
    'Content-Disposition': `attachment; filename="so-chi-tieu-${vnToday()}.csv"`,
  });
  res.send('\uFEFF' + lines.join('\r\n'));
}));

app.get('/api/transactions', auth, wrap(async (req, res) => {
  const f = buildTxFilters(req.query, req.user.id);
  if (f.error) return bad(res, f.error);
  const orderBy = SORT_MAP[req.query.sort] || SORT_MAP.date_desc;

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const offset = (page - 1) * limit;

  const agg = await pool.query(
    `SELECT
       COUNT(*)::int AS total,
       COALESCE(SUM(CASE WHEN t.type='INCOME' THEN t.amount ELSE 0 END), 0)::float8 AS "totalIncome",
       COALESCE(SUM(CASE WHEN t.type='EXPENSE' THEN t.amount ELSE 0 END), 0)::float8 AS "totalExpense"
     FROM transactions t
     JOIN categories c ON c.id = t.category_id
     WHERE ${f.whereSql}`,
    f.args
  );

  const itemsRes = await pool.query(
    `${TX_SELECT} WHERE ${f.whereSql} ORDER BY ${orderBy} LIMIT $${f.args.length + 1} OFFSET $${f.args.length + 2}`,
    [...f.args, limit, offset]
  );

  const { total, totalIncome, totalExpense } = agg.rows[0];
  res.json({
    items: itemsRes.rows,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    totalIncome,
    totalExpense,
  });
}));

async function parseTx(b, userId) {
  const type = b.type;
  const amount = Math.round(Number(b.amount));
  const categoryId = parseId(b.categoryId);
  const date = b.transactionDate;
  const note = String(b.note || '').trim();

  if (!['INCOME', 'EXPENSE'].includes(type)) return { error: 'Loại giao dịch không hợp lệ' };
  if (!Number.isFinite(amount) || amount <= 0 || amount > 99999999999999) {
    return { error: 'Số tiền phải lớn hơn 0 và nhỏ hơn 100 nghìn tỷ' };
  }
  if (!categoryId) return { error: 'Danh mục không hợp lệ' };
  if (!isValidDate(date)) return { error: 'Ngày không hợp lệ (YYYY-MM-DD)' };
  if (note.length > 255) return { error: 'Ghi chú tối đa 255 ký tự' };

  const c = await pool.query(
    `SELECT 1 FROM categories
     WHERE id=$1 AND type=$2 AND (user_id IS NULL OR user_id=$3)`,
    [categoryId, type, userId]
  );
  if (!c.rowCount) return { error: 'Danh mục không hợp lệ hoặc không khớp loại giao dịch' };
  return { v: [type, amount, categoryId, date, note] };
}

app.post('/api/transactions', auth, wrap(async (req, res) => {
  const p = await parseTx(req.body || {}, req.user.id);
  if (p.error) return bad(res, p.error);
  const r = await pool.query(
    `INSERT INTO transactions (user_id, type, amount, category_id, transaction_date, note)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
    [req.user.id, ...p.v]
  );
  res.status(201).json(await getTx(r.rows[0].id, req.user.id));
}));

app.put('/api/transactions/:id', auth, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return bad(res, 'ID giao dịch không hợp lệ');
  const p = await parseTx(req.body || {}, req.user.id);
  if (p.error) return bad(res, p.error);
  const r = await pool.query(
    `UPDATE transactions SET type=$3, amount=$4, category_id=$5, transaction_date=$6, note=$7
     WHERE id=$1 AND user_id=$2 RETURNING id`,
    [id, req.user.id, ...p.v]
  );
  if (!r.rowCount) return bad(res, 'Không tìm thấy giao dịch', 404);
  res.json(await getTx(r.rows[0].id, req.user.id));
}));

app.delete('/api/transactions/:id', auth, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return bad(res, 'ID giao dịch không hợp lệ');
  const r = await pool.query('DELETE FROM transactions WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  if (!r.rowCount) return bad(res, 'Không tìm thấy giao dịch', 404);
  res.sendStatus(204);
}));

// ---------- Stats ----------
app.get('/api/stats/monthly', auth, wrap(async (req, res) => {
  const month = req.query.month || vnCurrentMonth();
  if (!isValidMonth(month)) return bad(res, 'month phải có dạng YYYY-MM');
  const start = month + '-01';
  const range = `t.user_id=$1 AND t.transaction_date >= $2::date AND t.transaction_date < ($2::date + interval '1 month')`;
  const sums = await pool.query(
    `SELECT t.type, COALESCE(SUM(t.amount),0)::float8 AS total, COUNT(*)::int AS cnt
     FROM transactions t WHERE ${range} GROUP BY t.type`,
    [req.user.id, start]
  );
  const by = await pool.query(
    `SELECT c.id AS "categoryId", c.name AS "categoryName", SUM(t.amount)::float8 AS total
     FROM transactions t JOIN categories c ON c.id=t.category_id
     WHERE ${range} AND t.type='EXPENSE'
     GROUP BY c.id, c.name ORDER BY total DESC`,
    [req.user.id, start]
  );
  const get = (k) => (sums.rows.find((r) => r.type === k) || { total: 0, cnt: 0 });
  const inc = get('INCOME');
  const exp = get('EXPENSE');
  res.json({
    month,
    income: inc.total,
    expense: exp.total,
    balance: inc.total - exp.total,
    txCount: inc.cnt + exp.cnt,
    byCategory: by.rows,
  });
}));

app.get('/api/stats/trend', auth, wrap(async (req, res) => {
  const endMonth = req.query.month || vnCurrentMonth();
  if (!isValidMonth(endMonth)) return bad(res, 'month phải có dạng YYYY-MM');
  const count = Math.min(12, Math.max(3, parseInt(req.query.months, 10) || 6));
  const startMonth = shiftMonth(endMonth, -(count - 1));
  const startDate = startMonth + '-01';
  const endExclusive = shiftMonth(endMonth, 1) + '-01';

  const r = await pool.query(
    `SELECT to_char(t.transaction_date, 'YYYY-MM') AS month, t.type, COALESCE(SUM(t.amount), 0)::float8 AS total
     FROM transactions t
     WHERE t.user_id=$1 AND t.transaction_date >= $2::date AND t.transaction_date < $3::date
     GROUP BY 1, 2`,
    [req.user.id, startDate, endExclusive]
  );

  const series = [];
  for (let i = 0; i < count; i++) {
    const m = shiftMonth(startMonth, i);
    const income = r.rows.find((x) => x.month === m && x.type === 'INCOME')?.total || 0;
    const expense = r.rows.find((x) => x.month === m && x.type === 'EXPENSE')?.total || 0;
    series.push({ month: m, income, expense, balance: income - expense });
  }
  res.json(series);
}));

// ---------- Budgets (Ngân sách tháng) ----------
app.get('/api/budgets', auth, wrap(async (req, res) => {
  const month = req.query.month || vnCurrentMonth();
  if (!isValidMonth(month)) return bad(res, 'month phải có dạng YYYY-MM');
  const start = month + '-01';

  const r = await pool.query(
    `SELECT b.id, b.category_id AS "categoryId", c.name AS "categoryName",
       b.month, b.limit_amount::float8 AS "limitAmount",
       COALESCE(SUM(t.amount), 0)::float8 AS spent
     FROM budgets b
     JOIN categories c ON c.id = b.category_id
     LEFT JOIN transactions t ON t.user_id = b.user_id
       AND t.category_id = b.category_id
       AND t.type = 'EXPENSE'
       AND t.transaction_date >= $2::date
       AND t.transaction_date < ($2::date + interval '1 month')
     WHERE b.user_id = $1 AND b.month = $3
     GROUP BY b.id, b.category_id, c.name, b.month, b.limit_amount`,
    [req.user.id, start, month]
  );

  const items = r.rows
    .map((row) => ({
      ...row,
      remaining: row.limitAmount - row.spent,
      percent: row.limitAmount > 0 ? Math.round((row.spent / row.limitAmount) * 100) : 0,
    }))
    .sort((a, b) => b.percent - a.percent || b.limitAmount - a.limitAmount);

  res.json(items);
}));

app.put('/api/budgets', auth, wrap(async (req, res) => {
  const categoryId = parseId(req.body?.categoryId);
  const month = req.body?.month || vnCurrentMonth();
  const limitAmount = Math.round(Number(req.body?.limitAmount));

  if (!categoryId) return bad(res, 'Danh mục không hợp lệ');
  if (!isValidMonth(month)) return bad(res, 'Tháng không hợp lệ (YYYY-MM)');
  if (!Number.isFinite(limitAmount) || limitAmount <= 0 || limitAmount > 99999999999999) {
    return bad(res, 'Hạn mức phải lớn hơn 0 và nhỏ hơn 100 nghìn tỷ');
  }

  const c = await pool.query(
    `SELECT 1 FROM categories WHERE id=$1 AND type='EXPENSE' AND (user_id IS NULL OR user_id=$2)`,
    [categoryId, req.user.id]
  );
  if (!c.rowCount) return bad(res, 'Chỉ đặt ngân sách cho danh mục khoản chi hợp lệ');

  const r = await pool.query(
    `INSERT INTO budgets (user_id, category_id, month, limit_amount)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT (user_id, category_id, month)
     DO UPDATE SET limit_amount = EXCLUDED.limit_amount
     RETURNING id, category_id AS "categoryId", month, limit_amount::float8 AS "limitAmount"`,
    [req.user.id, categoryId, month, limitAmount]
  );
  res.json(r.rows[0]);
}));

app.delete('/api/budgets/:id', auth, wrap(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) return bad(res, 'ID ngân sách không hợp lệ');
  const r = await pool.query('DELETE FROM budgets WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  if (!r.rowCount) return bad(res, 'Không tìm thấy ngân sách', 404);
  res.sendStatus(204);
}));

app.post('/api/budgets/copy-prev', auth, wrap(async (req, res) => {
  const month = req.body?.month || vnCurrentMonth();
  if (!isValidMonth(month)) return bad(res, 'Tháng không hợp lệ (YYYY-MM)');
  const prevMonth = shiftMonth(month, -1);

  const r = await pool.query(
    `INSERT INTO budgets (user_id, category_id, month, limit_amount)
     SELECT user_id, category_id, $2, limit_amount
     FROM budgets
     WHERE user_id = $1 AND month = $3
     ON CONFLICT (user_id, category_id, month) DO NOTHING
     RETURNING id`,
    [req.user.id, month, prevMonth]
  );
  res.json({ copied: r.rowCount, fromMonth: prevMonth, toMonth: month });
}));

// ---------- Errors ----------
app.use((req, res) => bad(res, 'Không tìm thấy', 404));
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return bad(res, 'JSON không hợp lệ');
  if (err.code === '22P02') return bad(res, 'Dữ liệu đầu vào không hợp lệ');
  if (err.code === '23503') return bad(res, 'Dữ liệu tham chiếu không hợp lệ hoặc đang được sử dụng', 409);
  console.error(err);
  bad(res, 'Lỗi máy chủ', 500);
});

init()
  .then(() => app.listen(PORT, () => console.log(`Expense API ${VERSION} on :${PORT}`)))
  .catch((err) => {
    console.error('Startup failed:', err.message);
    process.exit(1);
  });
