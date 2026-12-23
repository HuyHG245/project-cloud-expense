import { useLang } from '../context/LanguageContext.jsx';
import { SearchIcon } from './Icons.jsx';

export default function FilterBar({ filters, categories, onChange, onReset }) {
  const { t, tCat } = useLang();
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const visibleCategories = categories.filter((c) => !filters.type || c.type === filters.type);

  return (
    <div className="filter-bar">
      <div className="filter-row">
        <div className="segmented" role="group" aria-label={t('filter_type_aria')}>
          {[['', t('common_all')], ['EXPENSE', t('common_expense')], ['INCOME', t('common_income')]].map(([value, label]) => (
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
            placeholder={t('filter_search_placeholder')}
            aria-label={t('filter_search_aria')}
          />
        </label>
      </div>

      <div className="filter-row">
        <label className="field-inline">
          {t('filter_category')}
          <select value={filters.categoryId} onChange={set('categoryId')}>
            <option value="">{t('common_all')}</option>
            {visibleCategories.map((c) => <option key={c.id} value={c.id}>{tCat(c.name)}</option>)}
          </select>
        </label>

        <label className="field-inline">
          {t('filter_from')}
          <input type="date" value={filters.from} onChange={set('from')} />
        </label>

        <label className="field-inline">
          {t('filter_to')}
          <input type="date" value={filters.to} onChange={set('to')} />
        </label>

        <label className="field-inline">
          {t('filter_sort')}
          <select value={filters.sort} onChange={set('sort')}>
            <option value="date_desc">{t('filter_sort_date_desc')}</option>
            <option value="date_asc">{t('filter_sort_date_asc')}</option>
            <option value="amount_desc">{t('filter_sort_amount_desc')}</option>
            <option value="amount_asc">{t('filter_sort_amount_asc')}</option>
          </select>
        </label>

        <button type="button" className="btn btn-ghost btn-small" onClick={onReset}>{t('tx_reset_filters')}</button>
      </div>
    </div>
  );
}