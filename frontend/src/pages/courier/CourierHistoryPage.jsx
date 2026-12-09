import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock3, MapPin, PackageCheck, Truck } from 'lucide-react';
import { courierApi } from '../../api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Skeleton';
import { formatDate, formatPrice, pluralize } from '../../utils/format';

export default function CourierHistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    courierApi
      .assignments()
      .then((result) => {
        if (!cancelled) setHistory(result.history);
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError.message || 'Не удалось загрузить историю');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="container courier-history">
      <div className="courier-greeting">
        <div>
          <Link to="/courier" className="back-link">
            <ArrowLeft size={16} />
            К активной доставке
          </Link>
          <h1>История доставок</h1>
          <p>Завершённые и отменённые назначения</p>
        </div>
        <span className="counter-chip">
          <PackageCheck size={16} />
          {history.length} {pluralize(history.length, 'доставка', 'доставки', 'доставок')}
        </span>
      </div>

      {loading ? (
        <PageLoader label="Загружаем историю…" />
      ) : error ? (
        <EmptyState
          icon={<Truck size={30} />}
          title="Не удалось загрузить историю"
          description={error}
        />
      ) : history.length === 0 ? (
        <EmptyState
          icon={<Clock3 size={32} />}
          title="История пока пуста"
          description="После первой завершённой доставки заказ появится в этом списке."
          action={
            <Link to="/courier" className="button button--primary">
              К активным доставкам
            </Link>
          }
        />
      ) : (
        <div className="history-list">
          {history.map((order) => (
            <article className="history-card" key={order.id}>
              <div className="history-card__head">
                <div>
                  <strong>Заказ №{order.id}</strong>
                  <span>{formatDate(order.assignment?.completedAt || order.assignment?.assignedAt)}</span>
                </div>
                <StatusBadge status={order.assignment?.status} kind="assignment" />
              </div>

              <div className="history-card__address">
                <MapPin size={16} />
                {order.deliveryAddress}
              </div>

              <div className="history-card__items">
                {order.items.map((item) => (
                  <span key={item.productId}>
                    {item.productName} × {item.quantity}
                  </span>
                ))}
              </div>

              <div className="history-card__footer">
                <span>
                  <CheckCircle2 size={15} />
                  {order.itemsCount} {pluralize(order.itemsCount, 'товар', 'товара', 'товаров')}
                </span>
                <strong>{formatPrice(order.total)}</strong>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
