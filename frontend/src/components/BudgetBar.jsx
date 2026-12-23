import { useLang } from '../context/LanguageContext.jsx';
import { formatMoney } from '../utils/format.js';

export function getBudgetStatus(budget) {
  if (budget.remaining < 0) return { tone: 'danger', label: 'Vượt hạn mức', key: 'budget_status_danger' };
  if (budget.remaining === 0) return { tone: 'reached', label: 'Đạt hạn mức', key: 'budget_status_reached' };
  if (budget.percent >= 80) return { tone: 'warn', label: 'Sắp chạm mức', key: 'budget_status_warn' };
  return { tone: 'ok', label: 'An toàn', key: 'budget_status_ok' };
}

export function getBudgetTone(budget) {
  return getBudgetStatus(budget).tone;
}

export default function BudgetBar({ budget, actions }) {
  const { lang, t, tCat } = useLang();
  const { tone, key } = getBudgetStatus(budget);
  const displayPct =
    budget.remaining > 0 && budget.percent >= 100
      ? 99
      : budget.remaining < 0 && budget.percent <= 100
        ? 101
        : budget.percent;
  const width = Math.min(100, Math.max(0, displayPct));

  return (
    <div className={`budget-card tone-${tone}`}>
      <div className="budget-head">
        <div>
          <span className="budget-name">{tCat(budget.categoryName)}</span>
          <span className={`pill pill-${tone}`}>
            {t(key)}{' · '}{displayPct}%
          </span>
        </div>
        {actions && <div className="budget-actions">{actions}</div>}
      </div>

      <div className="budget-track" role="progressbar" aria-valuenow={displayPct} aria-valuemin={0} aria-valuemax={100}>
        <div className="budget-fill" style={{ width: `${width}%` }} />
      </div>

      <div className="budget-meta">
        <span>
          {t('budget_spent_prefix')} <strong>{formatMoney(budget.spent, lang)}</strong> / {formatMoney(budget.limitAmount, lang)}
        </span>
        <span className={budget.remaining < 0 ? 'expense' : budget.remaining === 0 ? 'reached-text' : 'muted'}>
          {budget.remaining < 0
            ? t('budget_over_by', { amount: formatMoney(Math.abs(budget.remaining), lang) })
            : t('budget_remaining', { amount: formatMoney(budget.remaining, lang) })}
        </span>
      </div>
    </div>
  );
}