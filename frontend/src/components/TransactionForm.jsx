import { useEffect, useState } from 'react';
import { useLang } from '../context/LanguageContext.jsx';
import { today } from '../utils/format.js';

const makeEmpty = () => ({ type: 'EXPENSE', amount: '', categoryId: '', transactionDate: today(), note: '' });

export default function TransactionForm({ initial, categories, onSubmit, onCancel }) {
  const { t, tCat } = useLang();
  const [form, setForm] = useState(() => (initial ? { ...initial } : makeEmpty()));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const visibleCategories = categories.filter((c) => c.type === form.type);

  const validate = () => {
    const e = {};
    const amt = Number(form.amount);
    if (!(Number.isFinite(amt) && amt > 0)) e.amount = t('txf_err_amount');
    if (!form.categoryId) e.categoryId = t('txf_err_cat');
    if (!form.transactionDate) e.transactionDate = t('txf_err_date');
    if (form.note.trim().length > 255) e.note = t('txf_err_note');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    setServerError('');
    try {
      await onSubmit({
        type: form.type,
        amount: Math.round(Number(form.amount)),
        categoryId: Number(form.categoryId),
        transactionDate: form.transactionDate,
        note: form.note.trim(),
      });
    } catch (err) {
      setServerError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onCancel}>
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit} noValidate>
        <h2>{initial ? t('tx_edit_title') : t('tx_add')}</h2>

        <div className="segmented full" role="group" aria-label={t('txf_type_aria')}>
          <button
            type="button"
            className={form.type === 'EXPENSE' ? 'active expense' : ''}
            onClick={() => setForm({ ...form, type: 'EXPENSE', categoryId: '' })}
          >
            {t('common_expense')}
          </button>
          <button
            type="button"
            className={form.type === 'INCOME' ? 'active income' : ''}
            onClick={() => setForm({ ...form, type: 'INCOME', categoryId: '' })}
          >
            {t('common_income')}
          </button>
        </div>

        <label className="field">
          {t('txf_amount')}
          <input
            type="number"
            min="1"
            step="1000"
            inputMode="numeric"
            autoFocus
            value={form.amount}
            onChange={set('amount')}
            placeholder={t('txf_amount_placeholder')}
          />
          {errors.amount && <span className="error-text">{errors.amount}</span>}
        </label>

        <label className="field">
          {t('txf_category')}
          <select value={form.categoryId} onChange={set('categoryId')}>
            <option value="">{t('txf_category_placeholder')}</option>
            {visibleCategories.map((c) => <option key={c.id} value={c.id}>{tCat(c.name)}</option>)}
          </select>
          {errors.categoryId && <span className="error-text">{errors.categoryId}</span>}
        </label>

        <label className="field">
          {t('txf_date')}
          <input type="date" value={form.transactionDate} onChange={set('transactionDate')} />
          {errors.transactionDate && <span className="error-text">{errors.transactionDate}</span>}
        </label>

        <label className="field">
          <span className="label-row">
            <span>{t('txf_note')}</span>
            <span className="muted small-text">{form.note.trim().length}/255</span>
          </span>
          <input type="text" value={form.note} onChange={set('note')} placeholder={t('txf_note_placeholder')} />
          {errors.note && <span className="error-text">{errors.note}</span>}
        </label>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>{t('common_cancel')}</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? t('common_saving') : initial ? t('txf_save_changes') : t('tx_add')}
          </button>
        </div>
      </form>
    </div>
  );
}