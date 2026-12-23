import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import { useLang } from '../context/LanguageContext.jsx';
import { getErrorMessage } from '../utils/format.js';

export default function Categories() {
  const { lang, t, tCat } = useLang();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('EXPENSE');
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState('');
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2500);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCategories(await api.getCategories());
    } catch (err) {
      setError(getErrorMessage(err, lang));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    const name = newName.trim();
    if (!name) return setError(t('cat_err_empty'));
    setCreating(true);
    try {
      await api.createCategory({ name, type: newType });
      setNewName('');
      showToast(t('cat_toast_added'));
      loadData();
    } catch (err) {
      setError(getErrorMessage(err, lang));
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (cat) => {
    const name = editingName.trim();
    if (!name) return setError(t('cat_err_rename_empty'));
    try {
      await api.updateCategory(cat.id, { name });
      setEditingId(null);
      showToast(t('cat_toast_renamed'));
      loadData();
    } catch (err) {
      setError(getErrorMessage(err, lang));
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(t('cat_confirm_delete', { name: cat.name }))) return;
    setError('');
    try {
      await api.deleteCategory(cat.id);
      showToast(t('cat_toast_deleted'));
      loadData();
    } catch (err) {
      setError(getErrorMessage(err, lang));
    }
  };

  const renderGroup = (type, title) => {
    const list = categories.filter((c) => c.type === type);
    return (
      <div className="card">
        <div className="card-head">
          <h2>{title} ({list.length})</h2>
        </div>
        <ul className="cat-list">
          {list.map((cat) => (
            <li key={cat.id} className="cat-row">
              {editingId === cat.id ? (
                <div className="cat-edit">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRename(cat);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    autoFocus
                    maxLength={50}
                  />
                  <button type="button" className="btn btn-primary btn-small" onClick={() => handleRename(cat)}>{t('common_save')}</button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(null)}>{t('common_cancel')}</button>
                </div>
              ) : (
                <>
                  <div className="cat-info">
                    <span className="cat-title">{cat.isDefault ? tCat(cat.name) : cat.name}</span>
                    <span className={`pill ${cat.isDefault ? 'pill-neutral' : 'pill-primary'}`}>
                      {cat.isDefault ? t('cat_default') : t('cat_custom')}
                    </span>
                    <span className="muted small-text">
                      {t((cat.txCount ?? 0) === 1 ? 'dash_tx_one' : 'dash_tx_many', { count: cat.txCount ?? 0 })}
                    </span>
                  </div>
                  {!cat.isDefault && (
                    <div className="cat-actions">
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => { setEditingId(cat.id); setEditingName(cat.name); }}
                      >
                        {t('cat_rename')}
                      </button>
                      <button
                        type="button"
                        className="btn btn-small btn-danger"
                        onClick={() => handleDelete(cat)}
                      >
                        {t('common_delete')}
                      </button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  };

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{t('cat_title')}</h1>
          <p className="muted">{t('cat_subtitle')}</p>
        </div>
      </div>

      <form className="card inline-form" onSubmit={handleCreate}>
        <label className="field">
          {t('cat_type_label')}
          <select value={newType} onChange={(e) => setNewType(e.target.value)}>
            <option value="EXPENSE">{t('common_expense')}</option>
            <option value="INCOME">{t('common_income')}</option>
          </select>
        </label>
        <label className="field">
          {t('cat_new_name_label')}
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder={t('cat_new_placeholder')}
            maxLength={50}
          />
        </label>
        <div className="inline-form-actions">
          <button type="submit" className="btn btn-primary" disabled={creating}>
            {creating ? t('cat_adding') : t('cat_add_btn')}
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="state">{t('cat_loading')}</p>
      ) : (
        <div className="dashboard-grid">
          {renderGroup('EXPENSE', t('cat_group_expense'))}
          {renderGroup('INCOME', t('cat_group_income'))}
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}