import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

const NAV = [
  { to: '/courier', label: 'Мои доставки', end: true },
  { to: '/courier/history', label: 'История' },
];

export default function CourierLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const logout = () => {
    signOut();
    navigate('/');
  };

  return (
    <div className="courier-shell">
      <header className="courier-header">
        <div className="container courier-header__inner">
          <div className="courier-header__left">
            <Logo />
            <span className="courier-header__badge">Курьер</span>
          </div>

          <nav className="courier-nav">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => (isActive ? 'is-active' : '')}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="courier-header__right">
            <span className="avatar">{initials(user?.fullName)}</span>
            <div className="courier-header__user">
              <strong>{user?.fullName}</strong>
              <span>{user?.email}</span>
            </div>
            <button
              type="button"
              className="icon-button courier-header__logout"
              onClick={logout}
              aria-label="Выйти"
            >
              <LogOut size={18} />
            </button>
            <button
              type="button"
              className="icon-button courier-header__burger"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label="Меню"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="courier-mobile-nav">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ))}
            <button type="button" onClick={logout}>
              Выйти
            </button>
          </div>
        )}
      </header>

      <main className="courier-main">
        <Outlet />
      </main>
    </div>
  );
}
