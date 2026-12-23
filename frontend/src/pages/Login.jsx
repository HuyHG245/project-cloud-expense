import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { getErrorMessage } from '../utils/format.js';

export default function Login() {
  const { user, login } = useAuth();
  const { lang, t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const doLogin = async (email, password) => {
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, lang));
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) return setError(t('login_err_empty'));
    doLogin(form.email.trim(), form.password);
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>{t('login_title')}</h1>
        <p className="muted">{t('login_subtitle')}</p>

        <label className="field">
          {t('login_email')}
          <input
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="you@example.com"
          />
        </label>
        <label className="field">
          {t('login_password')}
          <input
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>

        {error && <div className="alert alert-error">{error}</div>}

        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? t('login_submitting') : t('login_submit')}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          disabled={loading}
          onClick={() => doLogin('demo@example.com', 'demo123')}
        >
          {t('login_demo_btn')}
        </button>

        <p className="auth-switch">{t('login_no_account')} <Link to="/register">{t('login_register_link')}</Link></p>
      </form>
    </div>
  );
}