import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  ClipboardList,
  DollarSign,
  Package,
  Plus,
  Route,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { adminApi } from '../../api';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';
import { PageLoader } from '../../components/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatPrice } from '../../utils/format';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 6) return 'Доброй ночи';
  if (hour < 12) return 'Доброе утро';
  if (hour < 18) return 'Добрый день';
  return 'Добрый вечер';
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [statsData, productsData] = await Promise.all([
          adminApi.stats(),
          adminApi.products({ pageSize: 50, includeInactive: true }),
        ]);

        if (!cancelled) {
          setStats(statsData);
          setLowStock(
            productsData.items
              .filter((product) => product.isActive && product.stockQuantity <= 5)
              .sort((a, b) => a.stockQuantity - b.stockQuantity)
              .slice(0, 5),
          );
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Не удалось загрузить статистику');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading && !stats) {
    return <PageLoader label="Собираем сводку…" />;
  }

  if (error && !stats) {
    return (
      <div className="admin-error">
        <AlertTriangle size={28} />
        <h2>Не удалось загрузить панель</h2>
        <p>{error}</p>
        <button type="button" className="button button--primary" onClick={() => window.location.reload()}>
          Обновить
        </button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="admin-page-head">
        <div>
          <span className="admin-page-head__eyebrow">{greeting()}, {user?.fullName.split(' ')[0]}!</span>
          <h1>Обзор магазина</h1>
          <p>Ключевые показатели и заказы, которым нужно внимание.</p>
        </div>
        <div className="admin-page-head__actions">
          <Link to="/admin/products" className="button button--secondary button--sm">
            <Plus size={16} />
            Добавить товар
          </Link>
          <Link to="/admin/orders" className="button button--primary button--sm">
            <ClipboardList size={16} />
            Все заказы
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard
          icon={<ShoppingBag size={21} />}
          label="Всего заказов"
          value={stats.ordersTotal}
          hint={`${stats.ordersNew} новых`}
          tone="blue"
          loading={loading}
        />
        <StatCard
          icon={<TrendingUp size={21} />}
          label="В работе"
          value={stats.ordersInProgress}
          hint="сборка и доставка"
          tone="orange"
          loading={loading}
        />
        <StatCard
          icon={<DollarSign size={21} />}
          label="Выручка"
          value={formatPrice(stats.revenue)}
          hint="по доставленным"
          tone="green"
          loading={loading}
        />
        <StatCard
          icon={<Users size={21} />}
          label="Покупатели"
          value={stats.customersCount}
          hint="зарегистрировано"
          tone="purple"
          loading={loading}
        />
      </div>

      <div className="dashboard-grid">
        <section className="admin-card admin-card--wide">
          <div className="admin-card__head">
            <div>
              <h2>Последние заказы</h2>
              <span>Свежие поступления в магазин</span>
            </div>
            <Link to="/admin/orders" className="text-link">
              Все заказы <ArrowRight size={15} />
            </Link>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Заказ</th>
                  <th>Покупатель</th>
                  <th>Сумма</th>
                  <th>Статус</th>
                  <th>Дата</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="is-clickable"
                    onClick={() => navigate('/admin/orders')}
                  >
                    <td><strong>№{order.id}</strong></td>
                    <td>{order.customerName}</td>
                    <td><strong>{formatPrice(order.total)}</strong></td>
                    <td><StatusBadge status={order.status} /></td>
                    <td className="text-muted">{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
                {stats.recentOrders.length === 0 && (
                  <tr>
                    <td colSpan="5" className="table-empty">Заказов пока нет</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Товары</h2>
              <span>Наличие на складе</span>
            </div>
            <Package size={19} className="text-muted" />
          </div>

          <div className="mini-stats">
            <div>
              <strong>{stats.productsActive}</strong>
              <span>активных товаров</span>
            </div>
            <div>
              <strong className={stats.productsLowStock > 0 ? 'text-warning' : ''}>
                {stats.productsLowStock}
              </strong>
              <span>заканчиваются</span>
            </div>
          </div>

          <h3 className="mini-title">Пора пополнить</h3>
          <div className="low-stock-list">
            {lowStock.map((product) => (
              <Link to="/admin/products" key={product.id} className="low-stock-item">
                <img src={product.imageUrl} alt="" />
                <div>
                  <strong>{product.name}</strong>
                  <span>осталось {product.stockQuantity} шт.</span>
                </div>
                <span className="low-stock-item__badge">{product.stockQuantity}</span>
              </Link>
            ))}
            {lowStock.length === 0 && (
              <p className="text-muted small">Все товары в достаточном количестве.</p>
            )}
          </div>
        </section>

        <section className="admin-card">
          <div className="admin-card__head">
            <div>
              <h2>Курьеры</h2>
              <span>Контроль занятости</span>
            </div>
            <Bike size={19} className="text-muted" />
          </div>

          <div className="mini-stats">
            <div>
              <strong>{stats.couriersCount}</strong>
              <span>всего курьеров</span>
            </div>
            <div>
              <strong className={stats.couriersBusy > 0 ? 'text-accent' : ''}>
                {stats.couriersBusy}
              </strong>
              <span>на доставке</span>
            </div>
          </div>

          <Link to="/admin/assignments" className="quick-link">
            <span className="quick-link__icon"><Route size={18} /></span>
            <div>
              <strong>Назначить доставку</strong>
              <span>Собранные заказы ждут курьера</span>
            </div>
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>

      <div className="quick-actions">
        <Link to="/admin/products" className="quick-action">
          <span className="quick-action__icon quick-action__icon--blue"><Package size={20} /></span>
          <strong>Управление товарами</strong>
          <span>Цены, остатки и витрина</span>
        </Link>
        <Link to="/admin/orders" className="quick-action">
          <span className="quick-action__icon quick-action__icon--orange"><ClipboardList size={20} /></span>
          <strong>Обработка заказов</strong>
          <span>Сборка и изменение статусов</span>
        </Link>
        <Link to="/admin/couriers" className="quick-action">
          <span className="quick-action__icon quick-action__icon--green"><Bike size={20} /></span>
          <strong>Курьеры</strong>
          <span>Добавление и занятость</span>
        </Link>
      </div>
    </div>
  );
}
