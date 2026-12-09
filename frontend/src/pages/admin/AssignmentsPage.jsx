import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bike,
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  Route,
  Truck,
} from 'lucide-react';
import { adminApi } from '../../api';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import { PageLoader } from '../../components/Skeleton';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, pluralize } from '../../utils/format';

export default function AssignmentsPage() {
  const { toast } = useToast();
  const [ready, setReady] = useState([]);
  const [active, setActive] = useState([]);
  const [history, setHistory] = useState([]);
  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState(null);
  const [courierId, setCourierId] = useState('');
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [readyData, activeData, assignments, available] = await Promise.all([
          adminApi.orders({ status: 'Собран', pageSize: 50 }),
          adminApi.orders({ status: 'Передан курьеру', pageSize: 50 }),
          adminApi.assignments(),
          adminApi.availableCouriers(),
        ]);

        if (!cancelled) {
          setReady(readyData.items);
          setActive(activeData.items);
          setHistory(
            assignments.filter(
              (order) => order.assignment && order.assignment.status !== 'Назначен',
            ),
          );
          setCouriers(available);
        }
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

  const refresh = () => setReloadKey((value) => value + 1);

  const openAssign = (order) => {
    setSelected(order);
    setCourierId('');
  };

  const assign = async () => {
    if (!selected || !courierId) return;
    setAssigning(true);

    try {
      const updated = await adminApi.assign(selected.id, Number(courierId));
      toast(
        `Курьер ${updated.assignment?.courierName || ''} назначен на заказ №${selected.id}`.trim(),
      );
      setSelected(null);
      refresh();
    } catch (assignError) {
      toast(assignError.message || 'Не удалось назначить курьера', 'error');
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return (
      <div className="admin-page">
        <PageLoader label="Загружаем доставки…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="admin-page">
        <EmptyState
          icon={<AlertTriangle size={28} />}
          title="Не удалось загрузить доставки"
          description={error}
          action={
            <button type="button" className="button button--primary" onClick={refresh}>
              Повторить
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Доставки</h1>
          <p>Назначение курьеров и контроль активных заказов</p>
        </div>
        <div className="admin-page-head__actions">
          <span className="counter-chip">
            <PackageCheck size={16} />
            {ready.length} к назначению
          </span>
          <span className="counter-chip counter-chip--accent">
            <Truck size={16} />
            {active.length} в пути
          </span>
        </div>
      </div>

      <div className="info-banner">
        <Bike size={20} />
        <div>
          <strong>Свободных курьеров: {couriers.length}</strong>
          <span>
            На один заказ можно назначить только одного курьера. Курьер,
            выполняющий доставку, недоступен для новых назначений.
          </span>
        </div>
        <Link to="/admin/couriers" className="button button--secondary button--sm">
          Управлять курьерами
        </Link>
      </div>

      <section className="admin-card">
        <div className="admin-card__head">
          <div>
            <h2>Готовы к назначению</h2>
            <span>Собранные заказы без курьера</span>
          </div>
          <span className="badge badge--accent">{ready.length}</span>
        </div>

        {ready.length === 0 ? (
          <EmptyState
            compact
            icon={<PackageCheck size={24} />}
            title="Собранных заказов нет"
            description="Сначала переведите новый заказ в статус «Собран» в разделе «Заказы»."
            action={
              <Link to="/admin/orders?status=Новый" className="button button--secondary button--sm">
                Перейти к новым заказам
              </Link>
            }
          />
        ) : (
          <div className="assignment-ready-grid">
            {ready.map((order) => (
              <article className="assignment-ready" key={order.id}>
                <div className="assignment-ready__head">
                  <strong>Заказ №{order.id}</strong>
                  <span>{formatDate(order.createdAt)}</span>
                </div>
                <div className="assignment-ready__customer">
                  <span>{order.customerName}</span>
                  <strong>{formatPrice(order.total)}</strong>
                </div>
                <div className="assignment-ready__address">
                  <MapPin size={15} />
                  {order.deliveryAddress}
                </div>
                <div className="assignment-ready__items">
                  {order.itemsCount} {pluralize(order.itemsCount, 'товар', 'товара', 'товаров')}
                </div>
                <button
                  type="button"
                  className="button button--primary button--block"
                  onClick={() => openAssign(order)}
                  disabled={couriers.length === 0}
                >
                  <Bike size={16} />
                  {couriers.length === 0 ? 'Нет свободных курьеров' : 'Назначить курьера'}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-card__head">
          <div>
            <h2>Активные доставки</h2>
            <span>Заказы, которые уже у курьера</span>
          </div>
          <span className="badge badge--accent">{active.length}</span>
        </div>

        {active.length === 0 ? (
          <EmptyState
            compact
            icon={<Truck size={24} />}
            title="Активных доставок нет"
            description="Назначьте курьера на собранный заказ — доставка появится здесь."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Заказ</th>
                  <th>Курьер</th>
                  <th>Адрес</th>
                  <th>Сумма</th>
                  <th>Назначено</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {active.map((order) => (
                  <tr key={order.id}>
                    <td><strong>№{order.id}</strong></td>
                    <td>{order.assignment?.courierName || '—'}</td>
                    <td className="table-address">{order.deliveryAddress}</td>
                    <td><strong>{formatPrice(order.total)}</strong></td>
                    <td className="text-muted">
                      {formatDate(order.assignment?.assignedAt)}
                    </td>
                    <td><StatusBadge status={order.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-card__head">
          <div>
            <h2>История доставок</h2>
            <span>Завершённые и отменённые назначения</span>
          </div>
          <Route size={19} className="text-muted" />
        </div>

        {history.length === 0 ? (
          <EmptyState
            compact
            icon={<Clock3 size={24} />}
            title="История пока пуста"
            description="После завершения первой доставки она появится здесь."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Заказ</th>
                  <th>Курьер</th>
                  <th>Сумма</th>
                  <th>Назначено</th>
                  <th>Завершено</th>
                  <th>Статус</th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 20).map((order) => (
                  <tr key={order.id}>
                    <td><strong>№{order.id}</strong></td>
                    <td>{order.assignment?.courierName}</td>
                    <td>{formatPrice(order.total)}</td>
                    <td className="text-muted">{formatDate(order.assignment?.assignedAt)}</td>
                    <td className="text-muted">{formatDate(order.assignment?.completedAt)}</td>
                    <td>
                      <StatusBadge status={order.assignment?.status} kind="assignment" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={Boolean(selected)}
        onClose={assigning ? undefined : () => setSelected(null)}
        title={selected ? `Назначение на заказ №${selected.id}` : ''}
        subtitle={selected ? `${selected.customerName} · ${selected.deliveryAddress}` : ''}
        size="sm"
        footer={(
          <>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setSelected(null)}
              disabled={assigning}
            >
              Отмена
            </button>
            <button
              type="button"
              className="button button--primary"
              onClick={assign}
              disabled={!courierId || assigning}
            >
              {assigning ? 'Назначаем…' : 'Назначить курьера'}
            </button>
          </>
        )}
      >
        {selected && (
          <div className="assign-modal">
            <div className="assign-modal__summary">
              <div>
                <span>Сумма заказа</span>
                <strong>{formatPrice(selected.total)}</strong>
              </div>
              <div>
                <span>Позиций</span>
                <strong>{selected.itemsCount}</strong>
              </div>
            </div>

            <div className="assign-modal__address">
              <MapPin size={16} />
              {selected.deliveryAddress}
            </div>

            <label className="field">
              <span className="field__label">Свободный курьер</span>
              <select
                className="select"
                value={courierId}
                onChange={(event) => setCourierId(event.target.value)}
              >
                <option value="">Выберите курьера</option>
                {couriers.map((courier) => (
                  <option key={courier.id} value={courier.id}>
                    {courier.fullName}
                    {courier.phone ? ` · ${courier.phone}` : ''}
                  </option>
                ))}
              </select>
            </label>

            <div className="assign-modal__note">
              <CheckCircle2 size={16} />
              После назначения заказ получит статус «Передан курьеру», а курьер
              станет недоступен для других заказов.
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
