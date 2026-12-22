import { formatDate, formatMoney } from '../utils/format.js';

export default function TransactionTable({ items, onEdit, onDelete }) {
  return (
    <>
      {/* Desktop: bảng dữ liệu */}
      <div className="table-wrap desktop-only">
        <table className="tx-table">
          <thead>
            <tr>
              <th>Ngày</th>
              <th>Danh mục</th>
              <th>Ghi chú</th>
              <th className="num">Số tiền</th>
              <th aria-label="Thao tác" />
            </tr>
          </thead>
          <tbody>
            {items.map((tx) => (
              <tr key={tx.id}>
                <td className="nowrap">{formatDate(tx.transactionDate)}</td>
                <td>
                  <span className={`cat-badge ${tx.type === 'INCOME' ? 'income-badge' : 'expense-badge'}`}>
                    {tx.categoryName}
                  </span>
                </td>
                <td className="note">{tx.note || <span className="muted">Không có ghi chú</span>}</td>
                <td className={`num amount ${tx.type === 'INCOME' ? 'income' : 'expense'}`}>
                  {tx.type === 'INCOME' ? '+' : '−'}{formatMoney(tx.amount)}
                </td>
                <td className="actions">
                  <button className="btn btn-small" onClick={() => onEdit(tx)}>Sửa</button>
                  <button className="btn btn-small btn-danger" onClick={() => onDelete(tx)}>Xóa</button>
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
                  {tx.categoryName}
                </span>
                <span className="tx-card-date">{formatDate(tx.transactionDate)}</span>
              </div>
              <span className={`amount ${tx.type === 'INCOME' ? 'income' : 'expense'}`}>
                {tx.type === 'INCOME' ? '+' : '−'}{formatMoney(tx.amount)}
              </span>
            </div>
            <p className="tx-card-note">{tx.note || <span className="muted">Không có ghi chú</span>}</p>
            <div className="tx-card-actions">
              <button className="btn btn-small" onClick={() => onEdit(tx)}>Sửa</button>
              <button className="btn btn-small btn-danger" onClick={() => onDelete(tx)}>Xóa</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
