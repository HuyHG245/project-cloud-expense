import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/index.js';
import BudgetBar from '../components/BudgetBar.jsx';
import { DonutChart, TrendBarChart } from '../components/Charts.jsx';
import { ChevronLeftIcon, ChevronRightIcon, TrendingDownIcon, TrendingUpIcon, WalletIcon } from '../components/Icons.jsx';
import { currentMonth, formatMoney, formatMonthFull, getErrorMessage, shiftMonth } from '../utils/format.js';

export default function Dashboard() {
  const [month, setMonth] = useState(currentMonth());
  const [stats, setStats] = useState(null);
  const [trend, setTrend] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.getMonthlyStats(month),
      api.getMonthlyTrend(month, 6),
      api.getBudgets(month),
    ])
      .then(([s, t, b]) => {
        if (!active) return;
        setStats(s);
        setTrend(t);
        setBudgets(b);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [month]);

  const savingRate = stats && stats.income > 0
    ? Math.round(((stats.income - stats.expense) / stats.income) * 100)
    : null;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Tổng quan tháng</h1>
          <p className="muted">{formatMonthFull(month)}{stats ? ` · ${stats.txCount ?? 0} giao dịch` : ''}</p>
        </div>
        <div className="month-stepper">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMonth(shiftMonth(month, -1))}
            aria-label="Tháng trước"
          >
            <ChevronLeftIcon size={18} />
          </button>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label="Chọn tháng" />
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMonth(shiftMonth(month, 1))}
            aria-label="Tháng sau"
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="state">Đang tải số liệu...</p>}

      {!loading && stats && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Tổng thu</span>
                <span className="kpi-icon income-bg-soft"><TrendingUpIcon size={18} /></span>
              </div>
              <div className="kpi-value income">{formatMoney(stats.income)}</div>
              <span className="kpi-sub">Thu nhập trong tháng</span>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">Tổng chi</span>
                <span className="kpi-icon expense-bg-soft"><TrendingDownIcon size={18} /></span>
              </div>
              <div className="kpi-value expense">{formatMoney(stats.expense)}</div>
              <span className="kpi-sub">Chi tiêu trong tháng</span>
            </div>

            <div className="kpi-card kpi-card-highlight">
              <div className="kpi-top">
                <span className="kpi-label">Số dư còn lại</span>
                <span className="kpi-icon primary-bg-soft"><WalletIcon size={18} /></span>
              </div>
              <div className={`kpi-value ${stats.balance < 0 ? 'expense' : ''}`}>
                {formatMoney(stats.balance)}
              </div>
              <span className="kpi-sub">
                {savingRate === null
                  ? 'Chưa có thu nhập để tính tỷ lệ tiết kiệm'
                  : savingRate >= 0
                    ? `Tiết kiệm được ${savingRate}% thu nhập`
                    : `Chi vượt ${Math.abs(savingRate)}% thu nhập`}
              </span>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <div className="card-head">
                <h2>Cơ cấu chi tiêu</h2>
                <Link to="/transactions" className="text-link">Xem giao dịch</Link>
              </div>
              {stats.byCategory.length === 0 ? (
                <p className="state">Tháng này chưa có khoản chi nào.</p>
              ) : (
                <DonutChart data={stats.byCategory} total={stats.expense} />
              )}
            </div>

            <div className="card">
              <div className="card-head">
                <h2>Xu hướng thu chi 6 tháng</h2>
              </div>
              <TrendBarChart data={trend} activeMonth={month} onSelectMonth={setMonth} />
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>Tiến độ ngân sách {formatMonthFull(month)}</h2>
              <Link to="/budgets" className="text-link">Quản lý ngân sách</Link>
            </div>
            {budgets.length === 0 ? (
              <div className="empty-inline">
                <p className="muted">Chưa đặt hạn mức chi tiêu cho tháng này.</p>
                <Link to="/budgets" className="btn btn-ghost btn-small">Đặt ngân sách ngay</Link>
              </div>
            ) : (
              <div className="budget-grid">
                {budgets.map((b) => <BudgetBar key={b.id} budget={b} />)}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
