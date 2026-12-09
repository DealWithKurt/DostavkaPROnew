import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock3,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  RefreshCw,
  StickyNote,
  Truck,
} from 'lucide-react';
import { courierApi } from '../../api';
import StatusBadge from '../../components/StatusBadge';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import ProductImage from '../../components/ProductImage';
import { PageLoader } from '../../components/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, isToday, pluralize } from '../../utils/format';

export default function CourierDashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState({ active: [], history: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [justDelivered, setJustDelivered] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const result = await courierApi.assignments();
        if (!cancelled) setData(result);
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Не удалось загрузить доставки');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const active = data.active[0] || null;
  const completedToday = data.history.filter(
    (order) => order.assignment?.completedAt && isToday(order.assignment.completedAt),
  ).length;

  const complete = async () => {
    if (!active?.assignment) return;
    setCompleting(true);

    try {
      const order = await courierApi.complete(active.assignment.id);
      setJustDelivered(order);
      setConfirmOpen(false);
      toast(`Доставка по заказу №${order.id} подтверждена`);
      setReloadKey((value) => value + 1);
    } catch (completeError) {
      toast(completeError.message || 'Не удалось подтвердить доставку', 'error');
    } finally {
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <PageLoader label="Загружаем ваши доставки…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <EmptyState
          icon={<Truck size={30} />}
          title="Не удалось загрузить доставки"
          description={error}
          action={
            <button
              type="button"
              className="button button--primary"
              onClick={() => setReloadKey((value) => value + 1)}
            >
              <RefreshCw size={16} />
              Повторить
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container courier-dashboard">
      <div className="courier-greeting">
        <div>
          <span className="admin-page-head__eyebrow">Рабочий день</span>
          <h1>Привет, {user?.fullName.split(' ')[0]}!</h1>
          <p>
            {active
              ? 'У вас есть активная доставка. Проверьте адрес и состав заказа.'
              : 'Активных доставок нет. Новые назначения появятся здесь.'}
          </p>
        </div>
        <button
          type="button"
          className="button button--secondary button--sm"
          onClick={() => setReloadKey((value) => value + 1)}
        >
          <RefreshCw size={16} />
          Обновить
        </button>
      </div>

      <div className="courier-stats">
        <div className="courier-stat">
          <span className="courier-stat__icon courier-stat__icon--blue"><Bike size={20} /></span>
          <div>
            <strong>{active ? 1 : 0}</strong>
            <span>активная доставка</span>
          </div>
        </div>
        <div className="courier-stat">
          <span className="courier-stat__icon courier-stat__icon--green"><CheckCircle2 size={20} /></span>
          <div>
            <strong>{completedToday}</strong>
            <span>завершено сегодня</span>
          </div>
        </div>
        <div className="courier-stat">
          <span className="courier-stat__icon courier-stat__icon--orange"><PackageCheck size={20} /></span>
          <div>
            <strong>{data.history.length}</strong>
            <span>всего доставок</span>
          </div>
        </div>
      </div>

      {justDelivered && (
        <div className="courier-success">
          <CheckCircle2 size={22} />
          <div>
            <strong>Доставка по заказу №{justDelivered.id} подтверждена</strong>
            <span>Курьер снова доступен для новых назначений.</span>
          </div>
          <button type="button" className="icon-button" onClick={() => setJustDelivered(null)} aria-label="Закрыть">
            ×
          </button>
        </div>
      )}

      {active ? (
        <div className="delivery-card">
          <div className="delivery-card__head">
            <div>
              <span className="delivery-card__caption">Активная доставка</span>
              <h2>Заказ №{active.id}</h2>
            </div>
            <StatusBadge status={active.status} />
          </div>

          <div className="delivery-card__body">
            <div className="delivery-main">
              <div className="delivery-address">
                <span className="delivery-address__icon"><MapPin size={22} /></span>
                <div>
                  <span>Адрес доставки</span>
                  <strong>{active.deliveryAddress}</strong>
                </div>
                <a
                  href={`https://yandex.ru/maps/?text=${encodeURIComponent(active.deliveryAddress)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="button button--secondary button--sm"
                >
                  <Navigation size={15} />
                  Маршрут
                </a>
              </div>

              <div className="delivery-contact">
                <div>
                  <span>Покупатель</span>
                  <strong>{active.customerName}</strong>
                  {active.comment && (
                    <small>
                      <StickyNote size={14} />
                      {active.comment}
                    </small>
                  )}
                </div>
                {active.customerPhone && (
                  <a href={`tel:${active.customerPhone.replace(/[^+\d]/g, '')}`} className="button button--primary button--sm">
                    <Phone size={15} />
                    Позвонить
                  </a>
                )}
              </div>

              <div className="delivery-timing">
                <Clock3 size={16} />
                Назначено {formatDate(active.assignment?.assignedAt)}
              </div>
            </div>

            <div className="delivery-items">
              <h3>Состав заказа</h3>
              {active.items.map((item) => (
                <div className="delivery-item" key={item.productId}>
                  <ProductImage src={item.imageUrl} alt={item.productName} />
                  <div>
                    <strong>{item.productName}</strong>
                    <span>{item.unit}</span>
                  </div>
                  <span className="delivery-item__qty">{item.quantity} шт.</span>
                  <strong>{formatPrice(item.lineTotal)}</strong>
                </div>
              ))}
              <div className="delivery-items__total">
                <span>
                  {active.itemsCount} {pluralize(active.itemsCount, 'товар', 'товара', 'товаров')}
                </span>
                <strong>{formatPrice(active.total)}</strong>
              </div>
            </div>
          </div>

          <div className="delivery-card__footer">
            <div className="delivery-note">
              <CheckCircle2 size={17} />
              Нажмите кнопку после того, как передадите заказ покупателю.
            </div>
            <button
              type="button"
              className="button button--success button--lg"
              onClick={() => setConfirmOpen(true)}
            >
              <CheckCircle2 size={19} />
              Подтвердить доставку
            </button>
          </div>
        </div>
      ) : (
        <div className="courier-idle">
          <span className="courier-idle__icon"><Bike size={38} /></span>
          <h2>Сейчас нет активных доставок</h2>
          <p>
            Когда сотрудник назначит на вас заказ, он появится здесь вместе
            с адресом и составом. Можно отдохнуть — мы обновим список.
          </p>
          <button
            type="button"
            className="button button--secondary"
            onClick={() => setReloadKey((value) => value + 1)}
          >
            <RefreshCw size={16} />
            Проверить назначения
          </button>
        </div>
      )}

      <div className="courier-tips">
        <div className="courier-tip">
          <MapPin size={18} />
          <div>
            <strong>Проверьте адрес</strong>
            <span>Уточните подъезд и квартиру перед выездом.</span>
          </div>
        </div>
        <div className="courier-tip">
          <Phone size={18} />
          <div>
            <strong>Позвоните покупателю</strong>
            <span>Предупредите о прибытии за пару минут.</span>
          </div>
        </div>
        <Link to="/courier/history" className="courier-tip courier-tip--link">
          <PackageCheck size={18} />
          <div>
            <strong>История доставок</strong>
            <span>Все завершённые заказы</span>
          </div>
          <ArrowRight size={17} />
        </Link>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Подтвердить доставку?"
        message={
          active
            ? `Заказ №${active.id} будет отмечен как доставленный. После этого вы сможете получить новое назначение.`
            : ''
        }
        confirmLabel="Да, доставлено"
        loading={completing}
        onConfirm={complete}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
