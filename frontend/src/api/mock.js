// Dữ liệu giả trên localStorage (dùng khi VITE_USE_MOCK=true), khớp API backend v2.
import { currentMonth, shiftMonth, today } from '../utils/format.js';

const DB_KEY = 'expense_mock_db_v2';
const DEMO_EMAIL = 'demo@example.com';

const DEFAULT_CATEGORIES = [
  { id: 1, name: 'Ăn uống', type: 'EXPENSE', userId: null },
  { id: 2, name: 'Di chuyển', type: 'EXPENSE', userId: null },
  { id: 3, name: 'Nhà ở', type: 'EXPENSE', userId: null },
  { id: 4, name: 'Mua sắm', type: 'EXPENSE', userId: null },
  { id: 5, name: 'Giải trí', type: 'EXPENSE', userId: null },
  { id: 6, name: 'Sức khoẻ', type: 'EXPENSE', userId: null },
  { id: 7, name: 'Giáo dục', type: 'EXPENSE', userId: null },
  { id: 8, name: 'Khác', type: 'EXPENSE', userId: null },
  { id: 9, name: 'Lương', type: 'INCOME', userId: null },
  { id: 10, name: 'Thưởng', type: 'INCOME', userId: null },
  { id: 11, name: 'Đầu tư', type: 'INCOME', userId: null },
  { id: 12, name: 'Khác', type: 'INCOME', userId: null },
];

const pad2 = (n) => String(n).padStart(2, '0');
const clampDate = (ym, day) => {
  const [y, m] = ym.split('-').map(Number);
  const maxDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const td = today();
  let d = Math.min(day, maxDay);
  if (ym === td.slice(0, 7)) d = Math.min(d, Number(td.slice(8, 10)));
  return `${ym}-${pad2(Math.max(1, d))}`;
};

function seed() {
  const cur = currentMonth();
  const m1 = shiftMonth(cur, -1);
  const m2 = shiftMonth(cur, -2);
  const m3 = shiftMonth(cur, -3);
  const m4 = shiftMonth(cur, -4);
  const m5 = shiftMonth(cur, -5);

  const rawTx = [
    [1, 'INCOME',  7500000, 9,  clampDate(m5, 1),  'Lương tháng'],
    [1, 'EXPENSE', 2200000, 3,  clampDate(m5, 2),  'Tiền phòng trọ'],
    [1, 'EXPENSE', 1100000, 1,  clampDate(m5, 10), 'Chi phí ăn uống'],
    [1, 'EXPENSE',  320000, 2,  clampDate(m5, 16), 'Xăng xe & gửi xe'],
    [1, 'EXPENSE',  280000, 5,  clampDate(m5, 22), 'Xem phim & cà phê'],
    [1, 'INCOME',  7500000, 9,  clampDate(m4, 1),  'Lương tháng'],
    [1, 'INCOME',  1200000, 10, clampDate(m4, 15), 'Làm thêm dự án nhỏ'],
    [1, 'EXPENSE', 2200000, 3,  clampDate(m4, 2),  'Tiền phòng trọ'],
    [1, 'EXPENSE', 1350000, 1,  clampDate(m4, 9),  'Ăn uống cả tháng'],
    [1, 'EXPENSE',  850000, 4,  clampDate(m4, 18), 'Mua áo khoác'],
    [1, 'EXPENSE',  400000, 7,  clampDate(m4, 21), 'Khóa học trực tuyến'],
    [1, 'INCOME',  8000000, 9,  clampDate(m3, 1),  'Lương tháng'],
    [1, 'EXPENSE', 2200000, 3,  clampDate(m3, 2),  'Tiền phòng trọ'],
    [1, 'EXPENSE', 1200000, 1,  clampDate(m3, 11), 'Ăn uống & siêu thị'],
    [1, 'EXPENSE',  500000, 6,  clampDate(m3, 14), 'Khám răng định kỳ'],
    [1, 'EXPENSE',  300000, 2,  clampDate(m3, 20), 'Xăng xe'],
    [1, 'INCOME',  8000000, 9,  clampDate(m2, 1),  'Lương tháng'],
    [1, 'INCOME',   900000, 11, clampDate(m2, 18), 'Lãi tiết kiệm'],
    [1, 'EXPENSE', 2200000, 3,  clampDate(m2, 2),  'Tiền phòng trọ'],
    [1, 'EXPENSE', 1480000, 1,  clampDate(m2, 8),  'Ăn uống & liên hoan'],
    [1, 'EXPENSE',  650000, 4,  clampDate(m2, 15), 'Tai nghe không dây'],
    [1, 'EXPENSE',  350000, 5,  clampDate(m2, 24), 'Đi chơi cuối tuần'],
    [1, 'INCOME',  8000000, 9,  clampDate(m1, 1),  'Lương tháng trước'],
    [1, 'INCOME',  1500000, 10, clampDate(m1, 15), 'Thưởng tiến độ'],
    [1, 'EXPENSE', 2200000, 3,  clampDate(m1, 2),  'Tiền phòng trọ'],
    [1, 'EXPENSE',  950000, 1,  clampDate(m1, 6),  'Ăn trưa & đi chợ'],
    [1, 'EXPENSE',  380000, 7,  clampDate(m1, 10), 'Mua sách chuyên ngành'],
    [1, 'EXPENSE',  260000, 2,  clampDate(m1, 14), 'Đổ xăng'],
    [1, 'EXPENSE',  420000, 4,  clampDate(m1, 20), 'Đồ dùng cá nhân'],
    [1, 'EXPENSE',  210000, 5,  clampDate(m1, 25), 'Xem phim cuối tuần'],
    [1, 'INCOME',  8500000, 9,  clampDate(cur, 1), 'Lương tháng này'],
    [1, 'INCOME',  1000000, 10, clampDate(cur, 12), 'Hỗ trợ dự án'],
    [1, 'EXPENSE', 2200000, 3,  clampDate(cur, 1), 'Tiền phòng trọ'],
    [1, 'EXPENSE',  480000, 1,  clampDate(cur, 3), 'Đi chợ đầu tháng'],
    [1, 'EXPENSE',  320000, 1,  clampDate(cur, 6), 'Cơm trưa văn phòng'],
    [1, 'EXPENSE',  180000, 2,  clampDate(cur, 7), 'Đổ xăng'],
    [1, 'EXPENSE',  290000, 5,  clampDate(cur, 9), 'Cà phê & xem phim'],
    [1, 'EXPENSE',  460000, 1,  clampDate(cur, 11), 'Ăn tối cùng nhóm'],
    [1, 'EXPENSE',  250000, 6,  clampDate(cur, 13), 'Mua thuốc & vitamin'],
    [1, 'EXPENSE',  160000, 2,  clampDate(cur, 15), 'Đổ xăng lần 2'],
    [1, 'EXPENSE',  540000, 4,  clampDate(cur, 17), 'Phụ kiện học tập'],
  ];

  const transactions = rawTx.map(([userId, type, amount, categoryId, transactionDate, note], idx) => ({
    id: idx + 1, userId, type, amount, categoryId, transactionDate, note,
  }));

  const demoBudgetLimits = [
    [3, 2200000],
    [1, 1500000],
    [2,  600000],
    [5,  300000],
  ];
  let budgetId = 1;
  const budgets = [cur, m1, m2, m3, m4, m5].flatMap((month) =>
    demoBudgetLimits.map(([categoryId, limitAmount]) => ({
      id: budgetId++, userId: 1, categoryId, month, limitAmount,
    }))
  );

  return {
    nextUserId: 2,
    nextCatId: 13,
    nextTxId: transactions.length + 1,
    nextBudgetId: budgets.length + 1,
    users: [
      { id: 1, email: DEMO_EMAIL, password: 'demo123', fullName: 'Tài khoản demo', createdAt: new Date().toISOString() },
    ],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    transactions,
    budgets,
  };
}

function loadDb() {
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    try { return JSON.parse(raw); } catch { /* re-seed */ }
  }
  const db = seed();
  localStorage.setItem(DB_KEY, JSON.stringify(db));
  return db;
}

const saveDb = (db) => localStorage.setItem(DB_KEY, JSON.stringify(db));
const delay = () => new Promise((r) => setTimeout(r, 120));
const fail = (status, message) => {
  const err = new Error(message);
  err.response = { status, data: { error: message } };
  return err;
};

function currentUserId() {
  const token = localStorage.getItem('expense_token') || '';
  const m = token.match(/^mock-token-(\d+)$/);
  if (!m) throw fail(401, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.');
  return Number(m[1]);
}

const enrichTx = (db, tx) => ({
  ...tx,
  categoryName: db.categories.find((c) => c.id === tx.categoryId)?.name || 'Khác',
});

const publicUser = (u) => ({ id: u.id, email: u.email, fullName: u.fullName });

function filterAndSortTx(db, uid, params = {}) {
  let list = db.transactions.filter((t) => t.userId === uid);
  if (params.type) list = list.filter((t) => t.type === params.type);
  if (params.categoryId) list = list.filter((t) => t.categoryId === Number(params.categoryId));
  if (params.from) list = list.filter((t) => t.transactionDate >= params.from);
  if (params.to) list = list.filter((t) => t.transactionDate <= params.to);
  list = list.map((t) => enrichTx(db, t));
  if (params.q && String(params.q).trim()) {
    const q = String(params.q).trim().toLowerCase();
    list = list.filter((t) => t.note.toLowerCase().includes(q) || t.categoryName.toLowerCase().includes(q));
  }
  const sort = params.sort || 'date_desc';
  list.sort((a, b) => {
    if (sort === 'date_asc') return a.transactionDate.localeCompare(b.transactionDate) || a.id - b.id;
    if (sort === 'amount_desc') return b.amount - a.amount || b.transactionDate.localeCompare(a.transactionDate);
    if (sort === 'amount_asc') return a.amount - b.amount || b.transactionDate.localeCompare(a.transactionDate);
    return b.transactionDate.localeCompare(a.transactionDate) || b.id - a.id;
  });
  return list;
}

function validateTx(db, uid, body) {
  if (!['INCOME', 'EXPENSE'].includes(body.type)) return 'Loại giao dịch không hợp lệ.';
  if (!(Number.isFinite(Number(body.amount)) && Number(body.amount) > 0)) return 'Số tiền phải lớn hơn 0.';
  if (!body.transactionDate) return 'Vui lòng chọn ngày.';
  const note = String(body.note || '').trim();
  if (note.length > 255) return 'Ghi chú tối đa 255 ký tự.';
  const cat = db.categories.find(
    (c) => c.id === Number(body.categoryId) && c.type === body.type && (c.userId === null || c.userId === uid)
  );
  if (!cat) return 'Danh mục không tồn tại hoặc không khớp loại giao dịch.';
  return null;
}

function escapeCsvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export const mockApi = {
  // Auth & Profile
  async login(email, password) {
    await delay();
    const db = loadDb();
    const mail = String(email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === mail && u.password === String(password || ''));
    if (!user) throw fail(401, 'Sai email hoặc mật khẩu');
    return { token: `mock-token-${user.id}`, user: publicUser(user) };
  },
  async register({ fullName, email, password }) {
    await delay();
    const db = loadDb();
    const mail = String(email || '').trim().toLowerCase();
    const name = String(fullName || '').trim();
    if (!name) throw fail(400, 'Họ tên không hợp lệ');
    if (db.users.some((u) => u.email.toLowerCase() === mail)) throw fail(409, 'Email đã được sử dụng');
    const user = { id: db.nextUserId++, email: mail, password: String(password), fullName: name, createdAt: new Date().toISOString() };
    db.users.push(user);
    saveDb(db);
    return { token: `mock-token-${user.id}`, user: publicUser(user) };
  },
  async getProfile() {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const u = db.users.find((x) => x.id === uid);
    if (!u) throw fail(404, 'Không tìm thấy tài khoản');
    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      createdAt: u.createdAt,
      isDemo: u.email === DEMO_EMAIL,
      stats: {
        transactionCount: db.transactions.filter((t) => t.userId === uid).length,
        customCategoryCount: db.categories.filter((c) => c.userId === uid).length,
        budgetCount: db.budgets.filter((b) => b.userId === uid).length,
      },
    };
  },
  async updateProfile({ fullName }) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const u = db.users.find((x) => x.id === uid);
    if (!u) throw fail(404, 'Không tìm thấy tài khoản');
    const name = String(fullName || '').trim();
    if (!name || name.length > 100) throw fail(400, 'Họ tên không hợp lệ (1–100 ký tự)');
    u.fullName = name;
    saveDb(db);
    return publicUser(u);
  },
  async changePassword({ currentPassword, newPassword }) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const u = db.users.find((x) => x.id === uid);
    if (!u) throw fail(404, 'Không tìm thấy tài khoản');
    if (u.email === DEMO_EMAIL) throw fail(403, 'Không thể đổi mật khẩu của tài khoản demo dùng chung.');
    if (u.password !== String(currentPassword || '')) throw fail(400, 'Mật khẩu hiện tại không đúng');
    if (!newPassword || String(newPassword).length < 6) throw fail(400, 'Mật khẩu mới tối thiểu 6 ký tự');
    if (String(newPassword) === String(currentPassword)) throw fail(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');
    u.password = String(newPassword);
    saveDb(db);
    return { ok: true, message: 'Đổi mật khẩu thành công' };
  },

  // Categories
  async getCategories() {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    return db.categories
      .filter((c) => c.userId === null || c.userId === uid)
      .sort((a, b) => b.type.localeCompare(a.type) || Number(a.userId !== null) - Number(b.userId !== null) || a.id - b.id)
      .map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        isDefault: c.userId === null,
        txCount: db.transactions.filter((t) => t.userId === uid && t.categoryId === c.id).length,
      }));
  },
  async createCategory({ name, type }) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const trimmed = String(name || '').trim();
    if (!trimmed || trimmed.length > 50) throw fail(400, 'Tên danh mục không hợp lệ (1–50 ký tự)');
    if (!['INCOME', 'EXPENSE'].includes(type)) throw fail(400, 'Loại danh mục không hợp lệ');
    const dup = db.categories.some(
      (c) => (c.userId === null || c.userId === uid) && c.type === type && c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) throw fail(409, 'Danh mục này đã tồn tại');
    const cat = { id: db.nextCatId++, name: trimmed, type, userId: uid };
    db.categories.push(cat);
    saveDb(db);
    return { id: cat.id, name: cat.name, type: cat.type, isDefault: false, txCount: 0 };
  },
  async updateCategory(id, { name }) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const trimmed = String(name || '').trim();
    if (!trimmed || trimmed.length > 50) throw fail(400, 'Tên danh mục không hợp lệ (1–50 ký tự)');
    const cat = db.categories.find((c) => c.id === Number(id) && (c.userId === null || c.userId === uid));
    if (!cat) throw fail(404, 'Không tìm thấy danh mục');
    if (cat.userId === null) throw fail(403, 'Không thể sửa danh mục mặc định của hệ thống');
    const dup = db.categories.some(
      (c) => c.id !== cat.id && (c.userId === null || c.userId === uid) && c.type === cat.type && c.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (dup) throw fail(409, 'Tên danh mục đã tồn tại');
    cat.name = trimmed;
    saveDb(db);
    return {
      id: cat.id,
      name: cat.name,
      type: cat.type,
      isDefault: false,
      txCount: db.transactions.filter((t) => t.userId === uid && t.categoryId === cat.id).length,
    };
  },
  async deleteCategory(id) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const idx = db.categories.findIndex((c) => c.id === Number(id) && (c.userId === null || c.userId === uid));
    if (idx === -1) throw fail(404, 'Không tìm thấy danh mục');
    if (db.categories[idx].userId === null) throw fail(403, 'Không thể xóa danh mục mặc định của hệ thống');
    if (db.transactions.some((t) => t.categoryId === Number(id))) {
      throw fail(409, 'Không thể xóa danh mục đang có giao dịch liên kết');
    }
    if (db.budgets.some((b) => b.categoryId === Number(id))) {
      throw fail(409, 'Không thể xóa danh mục đang gắn ngân sách tháng');
    }
    db.categories.splice(idx, 1);
    saveDb(db);
  },

  // Transactions
  async getTransactions(params = {}) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const list = filterAndSortTx(db, uid, params);
    const total = list.length;
    const totalIncome = list.filter((t) => t.type === 'INCOME').reduce((s, t) => s + Number(t.amount), 0);
    const totalExpense = list.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + Number(t.amount), 0);
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(params.limit) || 10));
    const start = (page - 1) * limit;
    return {
      items: list.slice(start, start + limit),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      totalIncome,
      totalExpense,
    };
  },
  async exportTransactionsCsv(params = {}) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const list = filterAndSortTx(db, uid, params);
    const header = ['Ngày', 'Loại', 'Danh mục', 'Số tiền (VNĐ)', 'Ghi chú'];
    const lines = [header.map(escapeCsvCell).join(',')];
    for (const row of list) {
      const [y, m, d] = row.transactionDate.split('-');
      lines.push([
        `${d}/${m}/${y}`,
        row.type === 'INCOME' ? 'Khoản thu' : 'Khoản chi',
        row.categoryName,
        row.amount,
        row.note,
      ].map(escapeCsvCell).join(','));
    }
    return new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  },
  async createTransaction(body) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const err = validateTx(db, uid, body);
    if (err) throw fail(400, err);
    const tx = {
      id: db.nextTxId++,
      userId: uid,
      type: body.type,
      amount: Math.round(Number(body.amount)),
      categoryId: Number(body.categoryId),
      transactionDate: body.transactionDate,
      note: String(body.note || '').trim(),
    };
    db.transactions.push(tx);
    saveDb(db);
    return enrichTx(db, tx);
  },
  async updateTransaction(id, body) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const err = validateTx(db, uid, body);
    if (err) throw fail(400, err);
    const idx = db.transactions.findIndex((t) => t.id === Number(id) && t.userId === uid);
    if (idx === -1) throw fail(404, 'Không tìm thấy giao dịch');
    db.transactions[idx] = {
      ...db.transactions[idx],
      type: body.type,
      amount: Math.round(Number(body.amount)),
      categoryId: Number(body.categoryId),
      transactionDate: body.transactionDate,
      note: String(body.note || '').trim(),
    };
    saveDb(db);
    return enrichTx(db, db.transactions[idx]);
  },
  async deleteTransaction(id) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const idx = db.transactions.findIndex((t) => t.id === Number(id) && t.userId === uid);
    if (idx === -1) throw fail(404, 'Không tìm thấy giao dịch');
    db.transactions.splice(idx, 1);
    saveDb(db);
  },

  // Stats
  async getMonthlyStats(month) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const m = month || currentMonth();
    const list = db.transactions.filter((t) => t.userId === uid && t.transactionDate.startsWith(m));
    const income = list.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
    const expense = list.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
    const map = {};
    list.filter((t) => t.type === 'EXPENSE').forEach((t) => {
      const cat = db.categories.find((c) => c.id === t.categoryId);
      const name = cat?.name || 'Khác';
      if (!map[t.categoryId]) map[t.categoryId] = { categoryId: t.categoryId, categoryName: name, total: 0 };
      map[t.categoryId].total += t.amount;
    });
    const byCategory = Object.values(map).sort((a, b) => b.total - a.total);
    return { month: m, income, expense, balance: income - expense, txCount: list.length, byCategory };
  },
  async getMonthlyTrend(month, months = 6) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const end = month || currentMonth();
    const series = [];
    for (let i = months - 1; i >= 0; i--) {
      const m = shiftMonth(end, -i);
      const list = db.transactions.filter((t) => t.userId === uid && t.transactionDate.startsWith(m));
      const income = list.filter((t) => t.type === 'INCOME').reduce((s, t) => s + t.amount, 0);
      const expense = list.filter((t) => t.type === 'EXPENSE').reduce((s, t) => s + t.amount, 0);
      series.push({ month: m, income, expense, balance: income - expense });
    }
    return series;
  },

  // Budgets
  async getBudgets(month) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const m = month || currentMonth();
    return db.budgets
      .filter((b) => b.userId === uid && b.month === m)
      .map((b) => {
        const cat = db.categories.find((c) => c.id === b.categoryId);
        const spent = db.transactions
          .filter((t) => t.userId === uid && t.type === 'EXPENSE' && t.categoryId === b.categoryId && t.transactionDate.startsWith(m))
          .reduce((s, t) => s + t.amount, 0);
        return {
          id: b.id,
          categoryId: b.categoryId,
          categoryName: cat?.name || 'Khác',
          month: b.month,
          limitAmount: b.limitAmount,
          spent,
          remaining: b.limitAmount - spent,
          percent: b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0,
        };
      })
      .sort((a, b) => b.percent - a.percent || b.limitAmount - a.limitAmount);
  },
  async upsertBudget({ categoryId, month, limitAmount }) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const cid = Number(categoryId);
    const limit = Math.round(Number(limitAmount));
    if (!(Number.isFinite(limit) && limit > 0)) throw fail(400, 'Hạn mức phải lớn hơn 0');
    const cat = db.categories.find((c) => c.id === cid && c.type === 'EXPENSE' && (c.userId === null || c.userId === uid));
    if (!cat) throw fail(400, 'Chỉ đặt ngân sách cho danh mục khoản chi hợp lệ');
    const existing = db.budgets.find((b) => b.userId === uid && b.categoryId === cid && b.month === month);
    if (existing) {
      existing.limitAmount = limit;
      saveDb(db);
      return { id: existing.id, categoryId: cid, month, limitAmount: limit };
    }
    const created = { id: db.nextBudgetId++, userId: uid, categoryId: cid, month, limitAmount: limit };
    db.budgets.push(created);
    saveDb(db);
    return { id: created.id, categoryId: cid, month, limitAmount: limit };
  },
  async deleteBudget(id) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const idx = db.budgets.findIndex((b) => b.id === Number(id) && b.userId === uid);
    if (idx === -1) throw fail(404, 'Không tìm thấy ngân sách');
    db.budgets.splice(idx, 1);
    saveDb(db);
  },
  async copyPrevBudgets(month) {
    await delay();
    const db = loadDb();
    const uid = currentUserId();
    const prev = shiftMonth(month, -1);
    const prevList = db.budgets.filter((b) => b.userId === uid && b.month === prev);
    let copied = 0;
    for (const b of prevList) {
      const exists = db.budgets.some((x) => x.userId === uid && x.categoryId === b.categoryId && x.month === month);
      if (!exists) {
        db.budgets.push({ id: db.nextBudgetId++, userId: uid, categoryId: b.categoryId, month, limitAmount: b.limitAmount });
        copied++;
      }
    }
    saveDb(db);
    return { copied, fromMonth: prev, toMonth: month };
  },
};
