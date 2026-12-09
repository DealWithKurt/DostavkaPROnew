import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LogOut,
  MapPin,
  Menu,
  Package,
  ShoppingCart,
  UserRound,
  X,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useAddress } from '../context/AddressContext';
import { initials } from '../utils/format';

const NAV_ITEMS = [
  { to: '/', label: 'Главная', end: true },
  { to: '/catalog', label: 'Каталог' },
  { to: '/#delivery', label: 'Доставка' },
  { to: '/#contacts', label: 'Контакты' },
];

const roleHome = {
  'Сотрудник': '/admin',
  'Курьер': '/courier',
  'Покупатель': '/profile',
};

export default function Header() {
  const { user, signOut } = useAuth();
  const { count } = useCart();
  const { address, openAddressModal } = useAddress();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleClick = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const logout = () => {
    signOut();
    setMobileOpen(false);
    setUserMenuOpen(false);
    navigate('/');
  };

  const accountLink = user ? roleHome[user.role] || '/' : '/login';
  const isShopper = !user || user.role === 'Покупатель';

  return (
    <header className="header">
      <div className="topbar">
        <div className="container topbar__inner">
          <span>Свежие продукты и доставка от 25 минут</span>
          <div className="topbar__links">
            <Link to="/#delivery">Условия доставки</Link>
            <a href="tel:88005553535">8 800 555-35-35</a>
          </div>
        </div>
      </div>

      <div className="header__inner container">
        <button
          type="button"
          className="icon-button header__burger"
          onClick={() => setMobileOpen(true)}
          aria-label="Открыть меню"
        >
          <Menu size={22} />
        </button>

        <Logo />

        <nav className="header__nav" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `header__link ${isActive && !item.to.includes('#') ? 'is-active' : ''}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="header__actions">
          <button
            type="button"
            className="address-button"
            onClick={openAddressModal}
            title={address || 'Выбрать адрес доставки'}
          >
            <MapPin size={18} />
            <span className="address-button__text">
              {address || 'Адрес доставки'}
            </span>
            <ChevronDown size={15} />
          </button>

          {isShopper && (
            <Link to="/cart" className="cart-button" aria-label="Корзина">
              <ShoppingCart size={20} />
              <span className="cart-button__label">Корзина</span>
              {count > 0 && <span className="cart-button__badge">{count}</span>}
            </Link>
          )}

          {user ? (
            <div className="user-menu" ref={userMenuRef}>
              <button
                type="button"
                className="user-button"
                onClick={() => setUserMenuOpen((value) => !value)}
                aria-expanded={userMenuOpen}
              >
                <span className="avatar">{initials(user.fullName)}</span>
                <span className="user-button__name">{user.fullName.split(' ')[0]}</span>
                <ChevronDown size={15} />
              </button>

              {userMenuOpen && (
                <div className="user-dropdown">
                  <div className="user-dropdown__head">
                    <span className="avatar avatar--lg">{initials(user.fullName)}</span>
                    <div>
                      <strong>{user.fullName}</strong>
                      <span>{user.role}</span>
                    </div>
                  </div>
                  <Link to={accountLink} className="user-dropdown__item">
                    {user.role === 'Покупатель' ? (
                      <UserRound size={17} />
                    ) : (
                      <Package size={17} />
                    )}
                    {user.role === 'Покупатель' ? 'Личный кабинет' : 'Рабочая панель'}
                  </Link>
                  <button
                    type="button"
                    className="user-dropdown__item user-dropdown__item--danger"
                    onClick={logout}
                  >
                    <LogOut size={17} />
                    Выйти
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="button button--primary button--sm">
              Войти
            </Link>
          )}
        </div>
      </div>

      {mobileOpen &&
        createPortal(
          <div className="mobile-menu" role="dialog" aria-modal="true">
          <div className="mobile-menu__head">
            <Logo />
            <button
              type="button"
              className="icon-button"
              onClick={() => setMobileOpen(false)}
              aria-label="Закрыть меню"
            >
              <X size={22} />
            </button>
          </div>

          <button
            type="button"
            className="mobile-menu__address"
            onClick={() => {
              setMobileOpen(false);
              openAddressModal();
            }}
          >
            <MapPin size={18} />
            <span>{address || 'Выбрать адрес доставки'}</span>
          </button>

          <nav className="mobile-menu__nav">
            {NAV_ITEMS.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}>
                {item.label}
              </NavLink>
            ))}
            {isShopper && (
              <Link to="/cart" className="mobile-menu__cart">
                <ShoppingCart size={18} />
                Корзина
                {count > 0 && <span className="cart-button__badge">{count}</span>}
              </Link>
            )}
          </nav>

          <div className="mobile-menu__footer">
            {user ? (
              <>
                <Link to={accountLink} className="button button--primary button--block">
                  {user.role === 'Покупатель' ? 'Личный кабинет' : 'Рабочая панель'}
                </Link>
                <button
                  type="button"
                  className="button button--ghost button--block"
                  onClick={logout}
                >
                  Выйти
                </button>
              </>
            ) : (
              <Link to="/login" className="button button--primary button--block">
                Войти или зарегистрироваться
              </Link>
            )}
          </div>
        </div>,
          document.body,
        )}
    </header>
  );
}
