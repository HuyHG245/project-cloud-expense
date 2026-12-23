import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import BudgetBar from '../components/BudgetBar.jsx';
import { ChevronLeftIcon, ChevronRightIcon, CopyIcon } from '../components/Icons.jsx';
import { currentMonth, formatMoney, formatMonthFull, getErrorMessage, shiftMonth } from '../utils/format.js';

export default function Budgets() {
  const [month, setMonth] = useState(currentMonth());
  const [budgets, setBudgets] = useState([]);
  const [expenseCats, setExpenseCats] = useState([]);
  const [form, setForm] = useState({ categoryId: '', limitAmount: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2500);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [b, cats] = await Promise.all([api.getBudgets(month), api.getCategories()]);
      setBudgets(b);
      setExpenseCats(cats.filter((c) => c.type === 'EXPENSE'));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.categoryId) return setError('Chọn một danh mục khoản chi.');
    if (!(Number.isFinite(Number(form.limitAmount)) && Number(form.limitAmount) > 0)) {
      return setError('Nhập hạn mức lớn hơn 0.');
    }
    setSaving(true);
    try {
      await api.upsertBudget({
        categoryId: Number(form.categoryId),
        month,
        limitAmount: Math.round(Number(form.limitAmount)),
      });
      setForm({ categoryId: '', limitAmount: '' });
      showToast('Đã lưu ngân sách.');
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (b) => {
    setForm({ categoryId: String(b.categoryId), limitAmount: String(b.limitAmount) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (b) => {
    if (!window.confirm(`Xóa hạn mức cho "${b.categoryName}" trong ${formatMonthFull(month)}?`)) return;
    try {
      await api.deleteBudget(b.id);
      showToast('Đã xóa ngân sách.');
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleCopyPrev = async () => {
    setCopying(true);
    setError('');
    try {
      const res = await api.copyPrevBudgets(month);
      if (res.copied > 0) {
        showToast(`Đã sao chép ${res.copied} hạn mức từ ${formatMonthFull(res.fromMonth)}.`);
        loadData();
      } else {
        showToast('Không có hạn mức mới nào để sao chép từ tháng trước.');
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCopying(false);
    }
  };

  const totalLimit = budgets.reduce((s, b) => s + b.limitAmount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const rawTotalPct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const totalPct =
    totalSpent < totalLimit && rawTotalPct >= 100
      ? 99
      : totalSpent > totalLimit && rawTotalPct <= 100
        ? 101
        : rawTotalPct;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Ngân sách tháng</h1>
          <p className="muted">Cảnh báo khi chi tiêu đạt 80% (vàng), chạm 100% (xanh dương) và vượt 100% (đỏ).</p>
        </div>
        <div className="month-stepper">
          <button type="button" className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Tháng trước">
            <ChevronLeftIcon size={18} />
          </button>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Chọn tháng" />
          <button type="button" className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Tháng sau">
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      <form className="card inline-form" onSubmit={handleSave} noValidate>
        <label className="field">
          Danh mục chi
          <select value={form.categoryId} onChange={(e) => { setForm({ ...form, categoryId: e.target.value }); setError(''); }}>
            <option value="">Chọn danh mục</option>
            {expenseCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="field">
          Hạn mức (VNĐ)
          <input
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={form.limitAmount}
            onChange={(e) => { setForm({ ...form, limitAmount: e.target.value }); setError(''); }}
            placeholder="Ví dụ: 1500000"
          />
        </label>
        <div className="inline-form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu hạn mức'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleCopyPrev} disabled={copying}>
            <CopyIcon size={15} />
            {copying ? 'Đang chép...' : 'Chép tháng trước'}
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && budgets.length > 0 && (
        <div className="summary-strip">
          <span>Tổng hạn mức: <strong>{formatMoney(totalLimit)}</strong></span>
          <span>Đã chi (trong nhóm đặt): <strong className="expense">{formatMoney(totalSpent)}</strong></span>
          <span>Mức dùng: <strong className={totalPct >= 100 ? 'expense' : totalPct >= 80 ? 'warn-text' : 'income'}>{totalPct}%</strong></span>
        </div>
      )}

      {loading ? (
        <p className="state">Đang tải ngân sách...</p>
      ) : budgets.length === 0 ? (
        <div className="state empty">
          <p>Chưa có hạn mức nào cho {formatMonthFull(month)}.</p>
          <p className="muted small-text">Chọn danh mục ở biểu mẫu trên hoặc bấm "Chép tháng trước".</p>
        </div>
      ) : (
        <div className="budget-grid">
          {budgets.map((b) => (
            <BudgetBar
              key={b.id}
              budget={b}
              actions={
                <>
                  <button type="button" className="btn btn-small" onClick={() => handleEdit(b)}>Sửa</button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(b)}>Xóa</button>
                </>
              }
            />
          ))}
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}
