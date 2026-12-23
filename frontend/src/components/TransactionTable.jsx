import { useLang } from '../context/LanguageContext.jsx';
import { formatDate, formatMoney } from '../utils/format.js';

export default function TransactionTable({ items, onEdit, onDelete }) {
  const { lang, t, tCat } = useLang();

  return (
    <>
      {/* Desktop: bảng dữ liệu */}
      <div className="table-wrap desktop-only">
        <table className="tx-table">
          <thead>
            <tr>
              <th>{t('table_date')}</th>
              <th>{t('table_category')}</th>
              <th>{t('table_note')}</th>
              <th className="num">{t('table_amount')}</th>
              <th aria-label={t('table_actions_aria')} />
            </tr>
          </thead>
          <tbody>
            {items.map((tx) => (
              <tr key={tx.id}>
                <td className="nowrap">{formatDate(tx.transactionDate, lang)}</td>
                <td>
                  <span className={`cat-badge ${tx.type === 'INCOME' ? 'income-badge' : 'expense-badge'}`}>
                    {tCat(tx.categoryName)}
                  </span>
                </td>
                <td className="note">{tx.note || <span className="muted">{t('table_no_note')}</span>}</td>
                <td className={`num amount ${tx.type === 'INCOME' ? 'income' : 'expense'}`}>
                  {tx.type === 'INCOME' ? '+' : '−'}{formatMoney(tx.amount, lang)}
                </td>
                <td className="actions">
                  <button className="btn btn-small" onClick={() => onEdit(tx)}>{t('common_edit')}</button>
                  <button className="btn btn-small btn-danger" onClick={() => onDelete(tx)}>{t('common_delete')}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: danh sách thẻ dễ chạm */}
      <ul className="tx-cards mobile-only">
        {items.map((tx) => (
          <li key={tx.id} className="tx-card">
            <div className="tx-card-top">
              <div>
                <span className={`cat-badge ${tx.type === 'INCOME' ? 'income-badge' : 'expense-badge'}`}>
                  {tCat(tx.categoryName)}
                </span>
                <span className="tx-card-date">{formatDate(tx.transactionDate, lang)}</span>
              </div>
              <span className={`amount ${tx.type === 'INCOME' ? 'income' : 'expense'}`}>
                {tx.type === 'INCOME' ? '+' : '−'}{formatMoney(tx.amount, lang)}
              </span>
            </div>
            <p className="tx-card-note">{tx.note || <span className="muted">{t('table_no_note')}</span>}</p>
            <div className="tx-card-actions">
              <button className="btn btn-small" onClick={() => onEdit(tx)}>{t('common_edit')}</button>
              <button className="btn btn-small btn-danger" onClick={() => onDelete(tx)}>{t('common_delete')}</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}