import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { USE_MOCK } from '../api/client.js';
import { MoonIcon, SunIcon } from './Icons.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toggleLang, t } = useLang();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-dot" />
          {t('brand')}
        </NavLink>

        <div className="nav-right">
          {USE_MOCK && (
            <span className="mock-badge" title={t('mock_badge_title')}>
              {t('mock_badge')}
            </span>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={toggleLang}
            title={t('lang_switch_title')}
            aria-label={t('lang_switch_title')}
            style={{ width: 'auto', minWidth: 36, padding: '0 8px', fontSize: '0.75rem', fontWeight: 700 }}
          >
            {t('lang_switch_label')}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('theme_to_light') : t('theme_to_dark')}
            aria-label={theme === 'dark' ? t('theme_to_light') : t('theme_to_dark')}
          >
            {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>
          {user && (
            <>
              <NavLink to="/profile" className="user-chip" title={t('profile_title')}>
                <span className="avatar-sm">{(user.fullName || user.email || '?').charAt(0).toUpperCase()}</span>
                <span className="user-name">{user.fullName || user.email}</span>
              </NavLink>
              <button className="btn btn-ghost btn-small" onClick={handleLogout}>{t('nav_logout')}</button>
            </>
          )}
        </div>
      </div>

      {user && (
        <nav className="nav-sub" aria-label={t('nav_aria')}>
          <div className="nav-links">
            <NavLink to="/dashboard">{t('nav_dashboard')}</NavLink>
            <NavLink to="/transactions">{t('nav_transactions')}</NavLink>
            <NavLink to="/budgets">{t('nav_budgets')}</NavLink>
            <NavLink to="/categories">{t('nav_categories')}</NavLink>
            <NavLink to="/profile">{t('nav_profile')}</NavLink>
          </div>
        </nav>
      )}
    </header>
  );
}