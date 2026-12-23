import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import FilterBar from '../components/FilterBar.jsx';
import TransactionTable from '../components/TransactionTable.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, PlusIcon } from '../components/Icons.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { downloadBlob, formatMoney, getErrorMessage, today } from '../utils/format.js';

const emptyFilters = { type: '', categoryId: '', from: '', to: '', q: '', sort: 'date_desc' };

export default function Transactions() {
  const { lang, t, tCat } = useLang();
  const [data, setData] = useState({ items: [], total: 0, page: 1, limit: 10, totalPages: 1, totalIncome: 0, totalExpense: 0 });
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(emptyFilters);
  const [debouncedQ, setDebouncedQ] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [editing, setEditing] = useState(undefined); // undefined: đóng, null: thêm mới, object: sửa
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2500);
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // Debounce từ khóa tìm kiếm 300ms để giảm gọi API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(filters.q);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [filters.q]);

  const activeQuery = {
    type: filters.type,
    categoryId: filters.categoryId,
    from: filters.from,
    to: filters.to,
    sort: filters.sort,
    q: debouncedQ.trim(),
  };

  const loadData = useCallback(async () => {
    if (filters.from && filters.to && filters.from > filters.to) {
      setLoading(false);
      setError('');
      setData((prev) => ({ ...prev, items: [], total: 0, page: 1, totalPages: 1, totalIncome: 0, totalExpense: 0 }));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.getTransactions({ ...activeQuery, page, limit });
      setData(res);
      if (res.page > res.totalPages && res.totalPages >= 1) {
        setPage(res.totalPages);
      }
    } catch (err) {
      setError(getErrorMessage(err, lang));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.type, filters.categoryId, filters.from, filters.to, filters.sort, debouncedQ, page, limit]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    api.getCategories().then(setCategories).catch((err) => setError(getErrorMessage(err, lang)));
  }, []);

  const handleFilterChange = (next) => {
    if (next.q === filters.q) setPage(1);
    setFilters(next);
  };

  const handleReset = () => {
    setFilters(emptyFilters);
    setDebouncedQ('');
    setPage(1);
  };

  const handleSubmit = async (payload) => {
    try {
      if (editing) {
        await api.updateTransaction(editing.id, payload);
        showToast(t('tx_toast_updated'));
      } else {
        await api.createTransaction(payload);
        showToast(t('tx_toast_added'));
      }
      setEditing(undefined);
      loadData();
    } catch (err) {
      throw new Error(getErrorMessage(err, lang));
    }
  };

  const handleDelete = async (tx) => {
    if (!window.confirm(t('tx_confirm_delete', { name: tx.note || tCat(tx.categoryName) }))) return;
    try {
      await api.deleteTransaction(tx.id);
      showToast(t('tx_toast_deleted'));
      if (data.items.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        loadData();
      }
    } catch (err) {
      setError(getErrorMessage(err, lang));
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError('');
    try {
      const blob = await api.exportTransactionsCsv(activeQuery);
      downloadBlob(blob, `${t('tx_csv_prefix')}${today()}.csv`);
      showToast(t('tx_toast_exported'));
    } catch (err) {
      setError(getErrorMessage(err, lang));
    } finally {
      setExporting(false);
    }
  };

  const invalidDateRange = Boolean(filters.from && filters.to && filters.from > filters.to);
  const hasFilter = Boolean(filters.type || filters.categoryId || filters.from || filters.to || filters.q.trim());
  const startIdx = data.total === 0 ? 0 : (data.page - 1) * data.limit + 1;
  const endIdx = Math.min(data.total, data.page * data.limit);

  return (
    <section className="has-fab">
      <div className="page-head">
        <div>
          <h1>{t('tx_title')}</h1>
          <p className="muted">
            {t(data.total === 1 ? 'dash_tx_one' : 'dash_tx_many', { count: data.total })}
            {hasFilter ? t('tx_filtered_suffix') : ''}:{' '}
            {t('tx_summary_income')} <strong className="income">{formatMoney(data.totalIncome, lang)}</strong>,{' '}
            {t('tx_summary_expense')} <strong className="expense">{formatMoney(data.totalExpense, lang)}</strong>
          </p>
        </div>
        <div className="head-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleExportCsv}
            disabled={exporting || data.total === 0}
          >
            <DownloadIcon size={16} />
            {exporting ? t('tx_exporting') : t('tx_export_csv')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>
            <PlusIcon size={16} />
            {t('tx_add')}
          </button>
        </div>
      </div>

      <FilterBar filters={filters} categories={categories} onChange={handleFilterChange} onReset={handleReset} />

      {(invalidDateRange || error) && (
        <div className="alert alert-error">
          {invalidDateRange
            ? (lang === 'en' ? 'Start date cannot be later than end date.' : 'Từ ngày không được lớn hơn Đến ngày.')
            : error}
        </div>
      )}

      {loading ? (
        <p className="state">{t('tx_loading')}</p>
      ) : data.items.length === 0 ? (
        <div className="state empty">
          {hasFilter ? (
            <>
              <p>{t('tx_empty_filtered')}</p>
              <button className="btn btn-ghost" onClick={handleReset}>{t('tx_reset_filters')}</button>
            </>
          ) : (
            <>
              <p>{t('tx_empty')}</p>
              <button className="btn btn-primary" onClick={() => setEditing(null)}>{t('tx_add')}</button>
            </>
          )}
        </div>
      ) : (
        <>
          <TransactionTable items={data.items} onEdit={setEditing} onDelete={handleDelete} />

          <div className="pagination">
            <div className="pagination-info muted">
              {t('tx_showing_prefix')} <strong>{startIdx}–{endIdx}</strong> / {data.total} {t('tx_showing_unit')}
              <select
                className="limit-select"
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                aria-label={t('tx_per_page_aria')}
              >
                <option value={10}>{t('tx_per_page', { n: 10 })}</option>
                <option value={20}>{t('tx_per_page', { n: 20 })}</option>
                <option value={50}>{t('tx_per_page', { n: 50 })}</option>
              </select>
            </div>

            <div className="pagination-controls">
              <button
                type="button"
                className="btn btn-ghost btn-small"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeftIcon size={16} />{t('tx_prev')}
              </button>
              <span className="page-indicator">{t('tx_page_indicator', { page: data.page, totalPages: data.totalPages })}</span>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                {t('tx_next')}<ChevronRightIcon size={16} />
              </button>
            </div>
          </div>
        </>
      )}

      {/* Nút + nổi trên điện thoại */}
      <button
        type="button"
        className="fab mobile-only"
        onClick={() => setEditing(null)}
        aria-label={t('tx_add')}
      >
        <PlusIcon size={24} />
      </button>

      {editing !== undefined && (
        <TransactionForm
          initial={editing}
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={() => setEditing(undefined)}
        />
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}