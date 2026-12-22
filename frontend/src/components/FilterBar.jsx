import { SearchIcon } from './Icons.jsx';

export default function FilterBar({ filters, categories, onChange, onReset }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const visibleCategories = categories.filter((c) => !filters.type || c.type === filters.type);

  return (
    <div className="filter-bar">
      <div className="filter-row">
        <div className="segmented" role="group" aria-label="Lọc theo loại">
          {[['', 'Tất cả'], ['EXPENSE', 'Khoản chi'], ['INCOME', 'Khoản thu']].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={filters.type === value ? 'active' : ''}
              onClick={() => onChange({ ...filters, type: value, categoryId: '' })}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="search-box">
          <SearchIcon size={16} />
          <input
            type="search"
            value={filters.q}
            onChange={set('q')}
            placeholder="Tìm ghi chú hoặc danh mục..."
            aria-label="Tìm kiếm giao dịch"
          />
        </label>
      </div>

      <div className="filter-row">
        <label className="field-inline">
          Danh mục
          <select value={filters.categoryId} onChange={set('categoryId')}>
            <option value="">Tất cả</option>
            {visibleCategories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>

        <label className="field-inline">
          Từ ngày
          <input type="date" value={filters.from} onChange={set('from')} />
        </label>

        <label className="field-inline">
          Đến ngày
          <input type="date" value={filters.to} onChange={set('to')} />
        </label>

        <label className="field-inline">
          Sắp xếp
          <select value={filters.sort} onChange={set('sort')}>
            <option value="date_desc">Mới nhất</option>
            <option value="date_asc">Cũ nhất</option>
            <option value="amount_desc">Tiền giảm dần</option>
            <option value="amount_asc">Tiền tăng dần</option>
          </select>
        </label>

        <button type="button" className="btn btn-ghost btn-small" onClick={onReset}>Xóa bộ lọc</button>
      </div>
    </div>
  );
}
