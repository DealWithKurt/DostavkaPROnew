import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bike,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Route,
  Tags,
  X,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

const NAV = [
  { to: '/admin', label: 'Обзор', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Товары', icon: Package },
  { to: '/admin/categories', label: 'Категории', icon: Tags },
  { to: '/admin/orders', label: 'Заказы', icon: ClipboardList },
  { to: '/admin/couriers', label: 'Курьеры', icon: Bike },
  { to: '/admin/assignments', label: 'Доставки', icon: Route },
];

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [sidebarOpen]);

  const logout = () => {
    signOut();
    navigate('/');
  };

  const todayRaw = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
  }).format(new Date());
  const today = todayRaw.charAt(0).toUpperCase() + todayRaw.slice(1);

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
        <div className="admin-sidebar__brand">
          <Logo />
          <button
            type="button"
            className="icon-button admin-sidebar__close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Закрыть меню"
          >
            <X size={20} />
          </button>
        </div>

        <span className="admin-sidebar__caption">Панель сотрудника</span>

        <nav className="admin-nav">
          {NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `admin-nav__item ${isActive ? 'is-active' : ''}`
                }
              >
                <Icon size={19} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="admin-sidebar__bottom">
          <Link to="/" className="admin-nav__item">
            <ExternalLink size={18} />
            На сайт
          </Link>
          <div className="admin-user">
            <span className="avatar">{initials(user?.fullName)}</span>
            <div>
              <strong>{user?.fullName}</strong>
              <span>{user?.email}</span>
            </div>
          </div>
          <button type="button" className="admin-nav__item admin-nav__item--danger" onClick={logout}>
            <LogOut size={18} />
            Выйти
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="admin-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-label="Закрыть меню"
        />
      )}

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="icon-button admin-topbar__burger"
            onClick={() => setSidebarOpen(true)}
            aria-label="Открыть меню"
          >
            <Menu size={21} />
          </button>
          <div>
            <span className="admin-topbar__caption">ДоставкаПро</span>
            <strong className="admin-topbar__date">{today}</strong>
          </div>
          <div className="admin-topbar__right">
            <span className="admin-topbar__status">
              <span className="pulse" />
              Система работает
            </span>
            <span className="avatar">{initials(user?.fullName)}</span>
          </div>
        </header>

        <div className="admin-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
