import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import { getErrorMessage } from '../utils/format.js';

export default function Categories() {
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
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    const name = newName.trim();
    if (!name) return setError('Nhập tên danh mục.');
    setCreating(true);
    try {
      await api.createCategory({ name, type: newType });
      setNewName('');
      showToast('Đã thêm danh mục mới.');
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  };

  const handleRename = async (cat) => {
    const name = editingName.trim();
    if (!name) return setError('Tên danh mục không được để trống.');
    try {
      await api.updateCategory(cat.id, { name });
      setEditingId(null);
      showToast('Đã đổi tên danh mục.');
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Xóa danh mục "${cat.name}"?`)) return;
    setError('');
    try {
      await api.deleteCategory(cat.id);
      showToast('Đã xóa danh mục.');
      loadData();
    } catch (err) {
      setError(getErrorMessage(err));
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
                  <button type="button" className="btn btn-primary btn-small" onClick={() => handleRename(cat)}>Lưu</button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(null)}>Hủy</button>
                </div>
              ) : (
                <>
                  <div className="cat-info">
                    <span className="cat-title">{cat.name}</span>
                    <span className={`pill ${cat.isDefault ? 'pill-neutral' : 'pill-primary'}`}>
                      {cat.isDefault ? 'Mặc định' : 'Tùy chỉnh'}
                    </span>
                    <span className="muted small-text">{cat.txCount ?? 0} giao dịch</span>
                  </div>
                  {!cat.isDefault && (
                    <div className="cat-actions">
                      <button
                        type="button"
                        className="btn btn-small"
                        onClick={() => { setEditingId(cat.id); setEditingName(cat.name); }}
                      >
                        Đổi tên
                      </button>
                      <button
                        type="button"
                        className="btn btn-small btn-danger"
                        onClick={() => handleDelete(cat)}
                      >
                        Xóa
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
          <h1>Danh mục thu chi</h1>
          <p className="muted">Danh mục mặc định luôn giữ cố định; bạn có thể tạo thêm và quản lý danh mục riêng.</p>
        </div>
      </div>

      <form className="card inline-form" onSubmit={handleCreate}>
        <label className="field">
          Loại danh mục
          <select value={newType} onChange={(e) => setNewType(e.target.value)}>
            <option value="EXPENSE">Khoản chi</option>
            <option value="INCOME">Khoản thu</option>
          </select>
        </label>
        <label className="field">
          Tên danh mục mới
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ví dụ: Cà phê, Tiền điện, Freelance..."
            maxLength={50}
          />
        </label>
        <div className="inline-form-actions">
          <button type="submit" className="btn btn-primary" disabled={creating}>
            {creating ? 'Đang thêm...' : 'Thêm danh mục'}
          </button>
        </div>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p className="state">Đang tải danh mục...</p>
      ) : (
        <div className="dashboard-grid">
          {renderGroup('EXPENSE', 'Danh mục khoản chi')}
          {renderGroup('INCOME', 'Danh mục khoản thu')}
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}
