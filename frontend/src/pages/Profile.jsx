import { useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { formatDateTime, getErrorMessage } from '../utils/format.js';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { lang, t } = useLang();
  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [loading, setLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [nameError, setNameError] = useState('');
  const [pwError, setPwError] = useState('');
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2500);
  };
  useEffect(() => () => clearTimeout(toastTimer.current), []);

  useEffect(() => {
    api.getProfile()
      .then((p) => {
        setProfile(p);
        setFullName(p.fullName);
      })
      .catch((err) => setNameError(getErrorMessage(err, lang)))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveName = async (e) => {
    e.preventDefault();
    setNameError('');
    const name = fullName.trim();
    if (!name || name.length > 100) return setNameError(t('prof_err_name'));
    setSavingName(true);
    try {
      const updated = await api.updateProfile({ fullName: name });
      updateUser(updated);
      setProfile((prev) => (prev ? { ...prev, fullName: updated.fullName } : prev));
      showToast(t('prof_toast_name'));
    } catch (err) {
      setNameError(getErrorMessage(err, lang));
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!pw.currentPassword) return setPwError(t('prof_err_cur_pw'));
    if (pw.newPassword.length < 6) return setPwError(t('prof_err_new_pw'));
    if (pw.confirm !== pw.newPassword) return setPwError(t('prof_err_confirm_pw'));
    setSavingPw(true);
    try {
      await api.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      showToast(t('prof_toast_pw'));
    } catch (err) {
      setPwError(getErrorMessage(err, lang));
    } finally {
      setSavingPw(false);
    }
  };

  const displayName = profile?.fullName || user?.fullName || user?.email || '?';

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>{t('prof_title')}</h1>
          <p className="muted">{t('prof_subtitle')}</p>
        </div>
      </div>

      {loading ? (
        <p className="state">{t('prof_loading')}</p>
      ) : (
        <>
          <div className="card profile-hero">
            <div className="avatar-lg">{displayName.charAt(0).toUpperCase()}</div>
            <div className="profile-meta">
              <h2>{displayName}</h2>
              <p className="muted">{profile?.email || user?.email}</p>
              {profile?.createdAt && (
                <p className="muted small-text">{t('prof_joined', { date: formatDateTime(profile.createdAt, lang) })}</p>
              )}
            </div>
            {profile?.stats && (
              <div className="profile-stats">
                <div><strong>{profile.stats.transactionCount}</strong><span>{t('prof_stat_tx')}</span></div>
                <div><strong>{profile.stats.customCategoryCount}</strong><span>{t('prof_stat_custom_cat')}</span></div>
                <div><strong>{profile.stats.budgetCount}</strong><span>{t('prof_stat_budgets')}</span></div>
              </div>
            )}
          </div>

          <div className="dashboard-grid">
            <form className="card stack-form" onSubmit={handleSaveName}>
              <h2>{t('prof_personal_info')}</h2>
              <label className="field">
                {t('prof_email')}
                <input type="email" value={profile?.email || user?.email || ''} disabled />
              </label>
              <label className="field">
                {t('prof_full_name')}
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} />
              </label>
              {nameError && <div className="alert alert-error">{nameError}</div>}
              <button type="submit" className="btn btn-primary" disabled={savingName}>
                {savingName ? t('common_saving') : t('prof_save_name')}
              </button>
            </form>

            <form className="card stack-form" onSubmit={handleSavePassword}>
              <h2>{t('prof_change_pw')}</h2>
              {profile?.isDemo && (
                <div className="alert alert-warn">
                  {t('prof_demo_warn')}
                </div>
              )}
              <label className="field">
                {t('prof_cur_pw')}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={pw.currentPassword}
                  onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                  disabled={profile?.isDemo}
                />
              </label>
              <label className="field">
                {t('prof_new_pw')}
                <input
                  type="password"
                  autoComplete="new-password"
                  value={pw.newPassword}
                  onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                  disabled={profile?.isDemo}
                />
              </label>
              <label className="field">
                {t('prof_confirm_pw')}
                <input
                  type="password"
                  autoComplete="new-password"
                  value={pw.confirm}
                  onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                  disabled={profile?.isDemo}
                />
              </label>
              {pwError && <div className="alert alert-error">{pwError}</div>}
              <button type="submit" className="btn btn-primary" disabled={savingPw || profile?.isDemo}>
                {savingPw ? t('prof_updating_pw') : t('prof_update_pw')}
              </button>
            </form>
          </div>
        </>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}