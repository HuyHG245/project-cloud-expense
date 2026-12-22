import { useEffect, useRef, useState } from 'react';
import api from '../api/index.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDateTime, getErrorMessage } from '../utils/format.js';

export default function Profile() {
  const { user, updateUser } = useAuth();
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
      .catch((err) => setNameError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveName = async (e) => {
    e.preventDefault();
    setNameError('');
    const name = fullName.trim();
    if (!name || name.length > 100) return setNameError('Họ tên không hợp lệ (1–100 ký tự).');
    setSavingName(true);
    try {
      const updated = await api.updateProfile({ fullName: name });
      updateUser(updated);
      setProfile((prev) => (prev ? { ...prev, fullName: updated.fullName } : prev));
      showToast('Đã cập nhật họ tên.');
    } catch (err) {
      setNameError(getErrorMessage(err));
    } finally {
      setSavingName(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPwError('');
    if (!pw.currentPassword) return setPwError('Nhập mật khẩu hiện tại.');
    if (pw.newPassword.length < 6) return setPwError('Mật khẩu mới tối thiểu 6 ký tự.');
    if (pw.confirm !== pw.newPassword) return setPwError('Mật khẩu nhập lại không khớp.');
    setSavingPw(true);
    try {
      await api.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      showToast('Đổi mật khẩu thành công.');
    } catch (err) {
      setPwError(getErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  const displayName = profile?.fullName || user?.fullName || user?.email || '?';

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Tài khoản của tôi</h1>
          <p className="muted">Quản lý thông tin hiển thị và bảo mật mật khẩu.</p>
        </div>
      </div>

      {loading ? (
        <p className="state">Đang tải thông tin...</p>
      ) : (
        <>
          <div className="card profile-hero">
            <div className="avatar-lg">{displayName.charAt(0).toUpperCase()}</div>
            <div className="profile-meta">
              <h2>{displayName}</h2>
              <p className="muted">{profile?.email || user?.email}</p>
              {profile?.createdAt && (
                <p className="muted small-text">Tham gia ngày {formatDateTime(profile.createdAt)}</p>
              )}
            </div>
            {profile?.stats && (
              <div className="profile-stats">
                <div><strong>{profile.stats.transactionCount}</strong><span>Giao dịch</span></div>
                <div><strong>{profile.stats.customCategoryCount}</strong><span>Danh mục riêng</span></div>
                <div><strong>{profile.stats.budgetCount}</strong><span>Ngân sách</span></div>
              </div>
            )}
          </div>

          <div className="dashboard-grid">
            <form className="card stack-form" onSubmit={handleSaveName}>
              <h2>Thông tin cá nhân</h2>
              <label className="field">
                Email
                <input type="email" value={profile?.email || user?.email || ''} disabled />
              </label>
              <label className="field">
                Họ tên hiển thị
                <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} />
              </label>
              {nameError && <div className="alert alert-error">{nameError}</div>}
              <button type="submit" className="btn btn-primary" disabled={savingName}>
                {savingName ? 'Đang lưu...' : 'Lưu họ tên'}
              </button>
            </form>

            <form className="card stack-form" onSubmit={handleSavePassword}>
              <h2>Đổi mật khẩu</h2>
              {profile?.isDemo && (
                <div className="alert alert-warn">
                  Tài khoản demo dùng chung không cho phép đổi mật khẩu. Hãy đăng ký tài khoản riêng để thử tính năng này.
                </div>
              )}
              <label className="field">
                Mật khẩu hiện tại
                <input
                  type="password"
                  autoComplete="current-password"
                  value={pw.currentPassword}
                  onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
                  disabled={profile?.isDemo}
                />
              </label>
              <label className="field">
                Mật khẩu mới
                <input
                  type="password"
                  autoComplete="new-password"
                  value={pw.newPassword}
                  onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
                  disabled={profile?.isDemo}
                />
              </label>
              <label className="field">
                Nhập lại mật khẩu mới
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
                {savingPw ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </form>
          </div>
        </>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}
