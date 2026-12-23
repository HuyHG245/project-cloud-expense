import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/index.js';
import BudgetBar from '../components/BudgetBar.jsx';
import { DonutChart, TrendBarChart } from '../components/Charts.jsx';
import { ChevronLeftIcon, ChevronRightIcon, TrendingDownIcon, TrendingUpIcon, WalletIcon } from '../components/Icons.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { currentMonth, formatMoney, formatMonthFull, getErrorMessage, shiftMonth } from '../utils/format.js';

export default function Dashboard() {
  const { lang, t } = useLang();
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
      .then(([s, tr, b]) => {
        if (!active) return;
        setStats(s);
        setTrend(tr);
        setBudgets(b);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, lang));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [month]);

  const savingRate = stats && stats.income > 0
    ? Math.round(((stats.income - stats.expense) / stats.income) * 100)
    : null;

  const txCount = stats?.txCount ?? 0;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{t('dash_title')}</h1>
          <p className="muted">
            {formatMonthFull(month, lang)}
            {stats ? ` · ${t(txCount === 1 ? 'dash_tx_one' : 'dash_tx_many', { count: txCount })}` : ''}
          </p>
        </div>
        <div className="month-stepper">
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMonth(shiftMonth(month, -1))}
            aria-label={t('common_prev_month')}
          >
            <ChevronLeftIcon size={18} />
          </button>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} aria-label={t('common_pick_month')} />
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMonth(shiftMonth(month, 1))}
            aria-label={t('common_next_month')}
          >
            <ChevronRightIcon size={18} />
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="state">{t('dash_loading')}</p>}

      {!loading && stats && (
        <>
          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">{t('dash_total_income')}</span>
                <span className="kpi-icon income-bg-soft"><TrendingUpIcon size={18} /></span>
              </div>
              <div className="kpi-value income">{formatMoney(stats.income, lang)}</div>
              <span className="kpi-sub">{t('dash_income_sub')}</span>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span className="kpi-label">{t('dash_total_expense')}</span>
                <span className="kpi-icon expense-bg-soft"><TrendingDownIcon size={18} /></span>
              </div>
              <div className="kpi-value expense">{formatMoney(stats.expense, lang)}</div>
              <span className="kpi-sub">{t('dash_expense_sub')}</span>
            </div>

            <div className="kpi-card kpi-card-highlight">
              <div className="kpi-top">
                <span className="kpi-label">{t('dash_balance')}</span>
                <span className="kpi-icon primary-bg-soft"><WalletIcon size={18} /></span>
              </div>
              <div className={`kpi-value ${stats.balance < 0 ? 'expense' : ''}`}>
                {formatMoney(stats.balance, lang)}
              </div>
              <span className="kpi-sub">
                {savingRate === null
                  ? t('dash_no_income_rate')
                  : savingRate >= 0
                    ? t('dash_saving_rate', { rate: savingRate })
                    : t('dash_overspend_rate', { rate: Math.abs(savingRate) })}
              </span>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <div className="card-head">
                <h2>{t('dash_breakdown')}</h2>
                <Link to="/transactions" className="text-link">{t('dash_view_tx')}</Link>
              </div>
              {stats.byCategory.length === 0 ? (
                <p className="state">{t('dash_no_expense')}</p>
              ) : (
                <DonutChart data={stats.byCategory} total={stats.expense} />
              )}
            </div>

            <div className="card">
              <div className="card-head">
                <h2>{t('dash_trend_title')}</h2>
              </div>
              <TrendBarChart data={trend} activeMonth={month} onSelectMonth={setMonth} />
            </div>
          </div>

          <div className="card">
            <div className="card-head">
              <h2>{t('dash_budget_progress', { month: formatMonthFull(month, lang) })}</h2>
              <Link to="/budgets" className="text-link">{t('dash_manage_budgets')}</Link>
            </div>
            {budgets.length === 0 ? (
              <div className="empty-inline">
                <p className="muted">{t('dash_no_budget')}</p>
                <Link to="/budgets" className="btn btn-ghost btn-small">{t('dash_set_budget_now')}</Link>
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