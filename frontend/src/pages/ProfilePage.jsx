import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ClipboardList,
  LogOut,
  Mail,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  Truck,
  UserRound,
} from 'lucide-react';
import { catalogApi, ordersApi } from '../api';
import OrderCard from '../components/OrderCard';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice, initials } from '../utils/format';

const FILTERS = [
  { id: 'all', label: 'Все заказы' },
  { id: 'active', label: 'В работе' },
  { id: 'delivered', label: 'Доставленные' },
  { id: 'cancelled', label: 'Отменённые' },
];

export default function ProfilePage() {
  const { user, signOut } = useAuth();
  const { addItem } = useCart();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');

  const loadOrders = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await ordersApi.my();
      setOrders(data);
    } catch (loadError) {
      setError(loadError.message || 'Не удалось загрузить заказы');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const stats = useMemo(() => {
    const delivered = orders.filter((order) => order.status === 'Доставлен');
    const active = orders.filter((order) =>
      ['Новый', 'Собран', 'Передан курьеру'].includes(order.status),
    );

    return {
      total: orders.length,
      active: active.length,
      delivered: delivered.length,
      spent: delivered.reduce((sum, order) => sum + Number(order.total), 0),
    };
  }, [orders]);

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return orders.filter((order) =>
        ['Новый', 'Собран', 'Передан курьеру'].includes(order.status),
      );
    }

    if (filter === 'delivered') {
      return orders.filter((order) => order.status === 'Доставлен');
    }

    if (filter === 'cancelled') {
      return orders.filter((order) => order.status === 'Отменён');
    }

    return orders;
  }, [orders, filter]);

  const repeatOrder = async (order) => {
    let added = 0;
    let unavailable = 0;

    for (const item of order.items) {
      try {
        const product = await catalogApi.product(item.productId);
        const result = addItem(product, item.quantity);

        if (result.ok) added += 1;
        else unavailable += 1;
      } catch {
        unavailable += 1;
      }
    }

    if (added > 0) {
      toast(
        unavailable > 0
          ? 'Часть товаров больше недоступна, остальные добавлены в корзину'
          : 'Товары из заказа добавлены в корзину',
        unavailable > 0 ? 'info' : 'success',
      );
      navigate('/cart');
    } else {
      toast('Товары из этого заказа больше недоступны', 'error');
    }
  };

  const logout = () => {
    signOut();
    navigate('/');
  };

  return (
    <div className="profile-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Хлебные крошки">
          <Link to="/">Главная</Link>
          <span>/</span>
          <span>Личный кабинет</span>
        </nav>

        <div className="profile-layout">
          <aside className="profile-sidebar">
            <div className="profile-card">
              <span className="avatar avatar--xl">{initials(user?.fullName)}</span>
              <h2>{user?.fullName}</h2>
              <span className="profile-card__role">{user?.role}</span>

              <div className="profile-card__contacts">
                <span>
                  <Mail size={16} />
                  {user?.email}
                </span>
              </div>

              <div className="profile-card__stats">
                <div>
                  <strong>{stats.total}</strong>
                  <span>заказов</span>
                </div>
                <div>
                  <strong>{stats.active}</strong>
                  <span>в работе</span>
                </div>
              </div>

              <button type="button" className="button button--ghost button--block" onClick={logout}>
                <LogOut size={16} />
                Выйти
              </button>
            </div>

            <div className="profile-nav">
              <button type="button" className="profile-nav__item is-active">
                <ClipboardList size={18} />
                Мои заказы
              </button>
              <Link to="/catalog" className="profile-nav__item">
                <ShoppingBag size={18} />
                Каталог
              </Link>
              <button
                type="button"
                className="profile-nav__item"
                onClick={() => document.getElementById('profile-orders')?.scrollIntoView({ behavior: 'smooth' })}
              >
                <Truck size={18} />
                Отследить заказ
              </button>
            </div>

            <div className="profile-help">
              <PackageCheck size={22} />
              <h3>Нужна помощь?</h3>
              <p>Напишите нам, если возник вопрос по заказу или доставке.</p>
              <a href="mailto:hello@dostavkapro.ru" className="text-link">
                hello@dostavkapro.ru
              </a>
            </div>
          </aside>

          <main className="profile-main" id="profile-orders">
            <div className="profile-head">
              <div>
                <h1 className="page-title">Мои заказы</h1>
                <p className="page-subtitle">
                  История покупок и текущий статус доставки
                </p>
              </div>
              <button
                type="button"
                className="button button--secondary button--sm"
                onClick={loadOrders}
                disabled={loading}
              >
                <RefreshCw size={16} className={loading ? 'spin' : ''} />
                Обновить
              </button>
            </div>

            <div className="profile-stats">
              <div className="profile-stat">
                <span className="profile-stat__icon profile-stat__icon--blue">
                  <ClipboardList size={20} />
                </span>
                <div>
                  <strong>{stats.total}</strong>
                  <span>всего заказов</span>
                </div>
              </div>
              <div className="profile-stat">
                <span className="profile-stat__icon profile-stat__icon--orange">
                  <Truck size={20} />
                </span>
                <div>
                  <strong>{stats.active}</strong>
                  <span>в доставке</span>
                </div>
              </div>
              <div className="profile-stat">
                <span className="profile-stat__icon profile-stat__icon--green">
                  <PackageCheck size={20} />
                </span>
                <div>
                  <strong>{stats.delivered}</strong>
                  <span>доставлено</span>
                </div>
              </div>
              <div className="profile-stat">
                <span className="profile-stat__icon profile-stat__icon--purple">
                  <CalendarDays size={20} />
                </span>
                <div>
                  <strong>{formatPrice(stats.spent)}</strong>
                  <span>потрачено</span>
                </div>
              </div>
            </div>

            <div className="orders-tabs">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`orders-tab ${filter === item.id ? 'is-active' : ''}`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {loading ? (
              <PageLoader label="Загружаем заказы…" />
            ) : error ? (
              <EmptyState
                icon={<ClipboardList size={28} />}
                title="Не удалось загрузить заказы"
                description={error}
                action={
                  <button type="button" className="button button--primary" onClick={loadOrders}>
                    Попробовать снова
                  </button>
                }
              />
            ) : filtered.length === 0 ? (
              <EmptyState
                icon={<UserRound size={30} />}
                title={
                  orders.length === 0
                    ? 'У вас пока нет заказов'
                    : 'В этой категории заказов нет'
                }
                description={
                  orders.length === 0
                    ? 'Выберите продукты в каталоге — корзина и оформление займут пару минут.'
                    : 'Попробуйте выбрать другой фильтр.'
                }
                action={
                  orders.length === 0 ? (
                    <Link to="/catalog" className="button button--primary">
                      Перейти в каталог
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className="button button--secondary"
                      onClick={() => setFilter('all')}
                    >
                      Показать все заказы
                    </button>
                  )
                }
              />
            ) : (
              <div className="orders-list">
                {filtered.map((order) => (
                  <div key={order.id}>
                    <OrderCard order={order} defaultOpen={filtered.length === 1} />
                    {order.status === 'Доставлен' && (
                      <div className="order-card__repeat">
                        <button
                          type="button"
                          className="text-button"
                          onClick={() => repeatOrder(order)}
                        >
                          Повторить заказ
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
