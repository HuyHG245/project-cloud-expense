import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { getErrorMessage } from '../utils/format.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { user, register } = useAuth();
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const validate = () => {
    const e = {};
    const name = form.fullName.trim();
    const mail = form.email.trim();
    if (!name) e.fullName = t('reg_err_name_empty');
    else if (name.length > 100) e.fullName = t('reg_err_name_max');
    if (!EMAIL_RE.test(mail)) e.email = t('reg_err_email');
    if (form.password.length < 6) e.password = t('reg_err_pw');
    if (form.confirm !== form.password) e.confirm = t('reg_err_confirm');
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setServerError('');
    setLoading(true);
    try {
      await register({ fullName: form.fullName.trim(), email: form.email.trim().toLowerCase(), password: form.password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, lang));
      setLoading(false);
    }
  };

  const field = (key, label, type = 'text', autoComplete) => (
    <label className="field">
      {label}
      <input type={type} autoComplete={autoComplete} value={form[key]} onChange={set(key)} />
      {errors[key] && <span className="error-text">{errors[key]}</span>}
    </label>
  );

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>{t('reg_title')}</h1>
        {field('fullName', t('reg_full_name'), 'text', 'name')}
        {field('email', t('reg_email'), 'email', 'email')}
        {field('password', t('reg_password'), 'password', 'new-password')}
        {field('confirm', t('reg_confirm'), 'password', 'new-password')}

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? t('reg_submitting') : t('reg_submit')}
        </button>
        <p className="auth-switch">{t('reg_have_account')} <Link to="/login">{t('reg_login_link')}</Link></p>
      </form>
    </div>
  );
}