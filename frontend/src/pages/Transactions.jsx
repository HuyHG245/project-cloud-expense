import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import FilterBar from '../components/FilterBar.jsx';
import TransactionTable from '../components/TransactionTable.jsx';
import TransactionForm from '../components/TransactionForm.jsx';
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, PlusIcon } from '../components/Icons.jsx';
import { downloadBlob, formatMoney, getErrorMessage, today } from '../utils/format.js';

const emptyFilters = { type: '', categoryId: '', from: '', to: '', q: '', sort: 'date_desc' };

export default function Transactions() {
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
    const t = setTimeout(() => {
      setDebouncedQ(filters.q);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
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
    setLoading(true);
    setError('');
    try {
      const res = await api.getTransactions({ ...activeQuery, page, limit });
      setData(res);
      if (res.page > res.totalPages && res.totalPages >= 1) {
        setPage(res.totalPages);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.type, filters.categoryId, filters.from, filters.to, filters.sort, debouncedQ, page, limit]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    api.getCategories().then(setCategories).catch((err) => setError(getErrorMessage(err)));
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
        showToast('Đã lưu thay đổi.');
      } else {
        await api.createTransaction(payload);
        showToast('Đã thêm giao dịch.');
      }
      setEditing(undefined);
      loadData();
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const handleDelete = async (tx) => {
    if (!window.confirm(`Xóa giao dịch "${tx.note || tx.categoryName}"? Thao tác này không hoàn tác được.`)) return;
    try {
      await api.deleteTransaction(tx.id);
      showToast('Đã xóa giao dịch.');
      if (data.items.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        loadData();
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    setError('');
    try {
      const blob = await api.exportTransactionsCsv(activeQuery);
      downloadBlob(blob, `so-chi-tieu-${today()}.csv`);
      showToast('Đã xuất file CSV.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const hasFilter = Boolean(filters.type || filters.categoryId || filters.from || filters.to || filters.q.trim());
  const startIdx = data.total === 0 ? 0 : (data.page - 1) * data.limit + 1;
  const endIdx = Math.min(data.total, data.page * data.limit);

  return (
    <section className="has-fab">
      <div className="page-head">
        <div>
          <h1>Giao dịch</h1>
          <p className="muted">
            {data.total} giao dịch{hasFilter ? ' khớp bộ lọc' : ''}:{' '}
            thu <strong className="income">{formatMoney(data.totalIncome)}</strong>,{' '}
            chi <strong className="expense">{formatMoney(data.totalExpense)}</strong>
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
            {exporting ? 'Đang xuất...' : 'Xuất CSV'}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setEditing(null)}>
            <PlusIcon size={16} />
            Thêm giao dịch
          </button>
        </div>
      </div>

      <FilterBar filters={filters} categories={categories} onChange={handleFilterChange} onReset={handleReset} />

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="state">Đang tải giao dịch...</p>
      ) : data.items.length === 0 ? (
        <div className="state empty">
          {hasFilter ? (
            <>
              <p>Không có giao dịch nào khớp bộ lọc.</p>
              <button className="btn btn-ghost" onClick={handleReset}>Xóa bộ lọc</button>
            </>
          ) : (
            <>
              <p>Chưa có giao dịch nào. Thêm khoản chi đầu tiên để bắt đầu theo dõi.</p>
              <button className="btn btn-primary" onClick={() => setEditing(null)}>Thêm giao dịch</button>
            </>
          )}
        </div>
      ) : (
        <>
          <TransactionTable items={data.items} onEdit={setEditing} onDelete={handleDelete} />

          <div className="pagination">
            <div className="pagination-info muted">
              Hiển thị <strong>{startIdx}–{endIdx}</strong> / {data.total} giao dịch
              <select
                className="limit-select"
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                aria-label="Số dòng mỗi trang"
              >
                <option value={10}>10 / trang</option>
                <option value={20}>20 / trang</option>
                <option value={50}>50 / trang</option>
              </select>
            </div>

            <div className="pagination-controls">
              <button
                type="button"
                className="btn btn-ghost btn-small"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeftIcon size={16} />Trước
              </button>
              <span className="page-indicator">Trang {data.page} / {data.totalPages}</span>
              <button
                type="button"
                className="btn btn-ghost btn-small"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
              >
                Sau<ChevronRightIcon size={16} />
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
        aria-label="Thêm giao dịch"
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
