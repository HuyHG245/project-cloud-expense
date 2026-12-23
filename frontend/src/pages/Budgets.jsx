import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import BudgetBar from '../components/BudgetBar.jsx';
import { ChevronLeftIcon, ChevronRightIcon, CopyIcon } from '../components/Icons.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { currentMonth, formatMoney, formatMonthFull, getErrorMessage, shiftMonth } from '../utils/format.js';

export default function Budgets() {
  const { lang, t, tCat } = useLang();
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
      setError(getErrorMessage(err, lang));
    } finally {
      setLoading(false);
    }
  }, [month]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.categoryId) return setError(t('budgets_err_pick_cat'));
    if (!(Number.isFinite(Number(form.limitAmount)) && Number(form.limitAmount) > 0)) {
      return setError(t('budgets_err_positive'));
    }
    setSaving(true);
    try {
      await api.upsertBudget({
        categoryId: Number(form.categoryId),
        month,
        limitAmount: Math.round(Number(form.limitAmount)),
      });
      setForm({ categoryId: '', limitAmount: '' });
      showToast(t('budgets_toast_saved'));
      loadData();
    } catch (err) {
      setError(getErrorMessage(err, lang));
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (b) => {
    setForm({ categoryId: String(b.categoryId), limitAmount: String(b.limitAmount) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (b) => {
    if (!window.confirm(t('budgets_confirm_delete', { name: tCat(b.categoryName), month: formatMonthFull(month, lang) }))) return;
    try {
      await api.deleteBudget(b.id);
      showToast(t('budgets_toast_deleted'));
      loadData();
    } catch (err) {
      setError(getErrorMessage(err, lang));
    }
  };

  const handleCopyPrev = async () => {
    setCopying(true);
    setError('');
    try {
      const res = await api.copyPrevBudgets(month);
      if (res.copied > 0) {
        const msgKey = res.copied === 1 ? 'budgets_toast_copied_one' : 'budgets_toast_copied_many';
        showToast(t(msgKey, { count: res.copied, month: formatMonthFull(res.fromMonth, lang) }));
        loadData();
      } else {
        showToast(t('budgets_toast_no_copy'));
      }
    } catch (err) {
      setError(getErrorMessage(err, lang));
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
          <h1>{t('budgets_title')}</h1>
          <p className="muted">{t('budgets_subtitle')}</p>
        </div>
        <div className="month-stepper">
          <button type="button" className="icon-btn" onClick={() => setMonth(shiftMonth(month, -1))} aria-label={t('common_prev_month')}>
            <ChevronLeftIcon size={18} />
          </button>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label={t('common_pick_month')} />
          <button type="button" className="icon-btn" onClick={() => setMonth(shiftMonth(month, 1))} aria-label={t('common_next_month')}>
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      <form className="card inline-form" onSubmit={handleSave} noValidate>
        <label className="field">
          {t('budgets_cat_label')}
          <select value={form.categoryId} onChange={(e) => { setForm({ ...form, categoryId: e.target.value }); setError(''); }}>
            <option value="">{t('budgets_cat_placeholder')}</option>
            {expenseCats.map((c) => <option key={c.id} value={c.id}>{tCat(c.name)}</option>)}
          </select>
        </label>
        <label className="field">
          {t('budgets_limit_label')}
          <input
            type="number"
            min="1"
            step="1"
            inputMode="numeric"
            value={form.limitAmount}
            onChange={(e) => { setForm({ ...form, limitAmount: e.target.value }); setError(''); }}
            placeholder={t('budgets_limit_placeholder')}
          />
        </label>
        <div className="inline-form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? t('common_saving') : t('budgets_save_btn')}
          </button>
          <button type="button" className="btn btn-ghost" onClick={handleCopyPrev} disabled={copying}>
            <CopyIcon size={15} />
            {copying ? t('budgets_copying') : t('budgets_copy_prev')}
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {!loading && budgets.length > 0 && (
        <div className="summary-strip">
          <span>{t('budgets_total_limit')} <strong>{formatMoney(totalLimit, lang)}</strong></span>
          <span>{t('budgets_total_spent')} <strong className="expense">{formatMoney(totalSpent, lang)}</strong></span>
          <span>{t('budgets_usage')} <strong className={totalPct >= 100 ? 'expense' : totalPct >= 80 ? 'warn-text' : 'income'}>{totalPct}%</strong></span>
        </div>
      )}

      {loading ? (
        <p className="state">{t('budgets_loading')}</p>
      ) : budgets.length === 0 ? (
        <div className="state empty">
          <p>{t('budgets_empty_title', { month: formatMonthFull(month, lang) })}</p>
          <p className="muted small-text">{t('budgets_empty_hint')}</p>
        </div>
      ) : (
        <div className="budget-grid">
          {budgets.map((b) => (
            <BudgetBar
              key={b.id}
              budget={b}
              actions={
                <>
                  <button type="button" className="btn btn-small" onClick={() => handleEdit(b)}>{t('common_edit')}</button>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => handleDelete(b)}>{t('common_delete')}</button>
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