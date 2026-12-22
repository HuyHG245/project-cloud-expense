import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { USE_MOCK } from '../api/client.js';
import { MoonIcon, SunIcon } from './Icons.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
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
          Sổ Chi Tiêu
        </NavLink>

        <div className="nav-right">
          {USE_MOCK && (
            <span className="mock-badge" title="Đang dùng dữ liệu giả, chưa nối backend">
              Dữ liệu giả
            </span>
          )}
          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
          >
            {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>
          {user && (
            <>
              <NavLink to="/profile" className="user-chip" title="Hồ sơ cá nhân">
                <span className="avatar-sm">{(user.fullName || user.email || '?').charAt(0).toUpperCase()}</span>
                <span className="user-name">{user.fullName || user.email}</span>
              </NavLink>
              <button className="btn btn-ghost btn-small" onClick={handleLogout}>Đăng xuất</button>
            </>
          )}
        </div>
      </div>

      {user && (
        <nav className="nav-sub" aria-label="Điều hướng chính">
          <div className="nav-links">
            <NavLink to="/dashboard">Tổng quan</NavLink>
            <NavLink to="/transactions">Giao dịch</NavLink>
            <NavLink to="/budgets">Ngân sách</NavLink>
            <NavLink to="/categories">Danh mục</NavLink>
            <NavLink to="/profile">Tài khoản</NavLink>
          </div>
        </nav>
      )}
    </header>
  );
}
