import { formatMoney } from '../utils/format.js';

export function getBudgetStatus(budget) {
  if (budget.remaining < 0) return { tone: 'danger', label: 'Vượt hạn mức' };
  if (budget.remaining === 0) return { tone: 'reached', label: 'Đạt hạn mức' };
  if (budget.percent >= 80) return { tone: 'warn', label: 'Sắp chạm mức' };
  return { tone: 'ok', label: 'An toàn' };
}

export function getBudgetTone(budget) {
  return getBudgetStatus(budget).tone;
}

export default function BudgetBar({ budget, actions }) {
  const { tone, label } = getBudgetStatus(budget);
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
          <span className="budget-name">{budget.categoryName}</span>
          <span className={`pill pill-${tone}`}>
            {label}{' · '}{displayPct}%
          </span>
        </div>
        {actions && <div className="budget-actions">{actions}</div>}
      </div>

      <div className="budget-track" role="progressbar" aria-valuenow={displayPct} aria-valuemin={0} aria-valuemax={100}>
        <div className="budget-fill" style={{ width: `${width}%` }} />
      </div>

      <div className="budget-meta">
        <span>
          Đã chi <strong>{formatMoney(budget.spent)}</strong> / {formatMoney(budget.limitAmount)}
        </span>
        <span className={budget.remaining < 0 ? 'expense' : budget.remaining === 0 ? 'reached-text' : 'muted'}>
          {budget.remaining < 0
            ? `Vượt ${formatMoney(Math.abs(budget.remaining))}`
            : `Còn ${formatMoney(budget.remaining)}`}
        </span>
      </div>
    </div>
  );
}