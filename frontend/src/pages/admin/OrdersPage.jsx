import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Eye,
  MapPin,
  MessageSquare,
  PackageCheck,
  Phone,
  Search,
  Truck,
  UserRound,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../../api';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import ProductImage from '../../components/ProductImage';
import { TableSkeleton } from '../../components/Skeleton';
import { useToast } from '../../context/ToastContext';
import { formatDate, formatPrice, ORDER_STATUSES, pluralize } from '../../utils/format';

const TABS = [
  { value: '', label: 'Все заказы' },
  ...ORDER_STATUSES.map((status) => ({
    value: status,
    label:
      status === 'Передан курьеру'
        ? 'В пути'
        : status === 'Собран'
          ? 'Собраны'
          : status === 'Доставлен'
            ? 'Доставлены'
            : status === 'Отменён'
              ? 'Отменены'
              : 'Новые',
  })),
];

export default function OrdersPage() {
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';

  const [data, setData] = useState({ items: [], total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [search, setSearch] = useState(params.get('search') || '');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [couriers, setCouriers] = useState([]);
  const [courierId, setCourierId] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [confirm, setConfirm] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const result = await adminApi.orders({ status, search, page, pageSize: 10 });
        if (!cancelled) setData(result);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || 'Не удалось загрузить заказы');
          setData({ items: [], total: 0, totalPages: 1, page: 1 });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [status, search, page, reloadKey]);

  const refresh = () => setReloadKey((value) => value + 1);

  const openOrder = async (order) => {
    setDetailsLoading(true);
    setCourierId('');
    setCouriers([]);

    try {
      const fresh = await adminApi.order(order.id);
      setSelected(fresh);

      if (fresh.status === 'Собран') {
        const available = await adminApi.availableCouriers();
        setCouriers(available);
      }
    } catch (loadError) {
      toast(loadError.message || 'Не удалось открыть заказ', 'error');
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeOrder = () => {
    setSelected(null);
    setCouriers([]);
    setCourierId('');
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const selectStatus = (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next);
    setPage(1);
  };

  const askStatus = (order, nextStatus) => {
    const isCancel = nextStatus === 'Отменён';
    setConfirm({
      title: isCancel ? 'Отменить заказ?' : 'Перевести заказ в сборку?',
      message: isCancel
        ? `Заказ №${order.id} будет отменён, товары вернутся на склад. Действие нельзя отменить.`
        : `Заказ №${order.id} перейдёт в статус «Собран» и будет готов к назначению курьера.`,
      confirmLabel: isCancel ? 'Отменить заказ' : 'Собрать заказ',
      tone: isCancel ? 'danger' : 'primary',
      nextStatus,
    });
  };

  const applyStatus = async () => {
    if (!confirm || !selected) return;
    setUpdating(true);

    try {
      const updated = await adminApi.setOrderStatus(selected.id, confirm.nextStatus);
      toast(
        confirm.nextStatus === 'Отменён'
          ? `Заказ №${selected.id} отменён`
          : `Заказ №${selected.id} собран`,
      );
      setSelected(updated);

      if (updated.status === 'Собран') {
        const available = await adminApi.availableCouriers();
        setCouriers(available);
      }

      setConfirm(null);
      refresh();
    } catch (statusError) {
      toast(statusError.message || 'Не удалось изменить статус', 'error');
    } finally {
      setUpdating(false);
    }
  };

  const assignCourier = async () => {
    if (!selected || !courierId) return;
    setAssigning(true);

    try {
      const updated = await adminApi.assign(selected.id, Number(courierId));
      toast(`Курьер ${updated.assignment?.courierName} назначен на заказ №${selected.id}`);
      closeOrder();
      refresh();
    } catch (assignError) {
      toast(assignError.message || 'Не удалось назначить курьера', 'error');
    } finally {
      setAssigning(false);
    }
  };

  const canCancel = selected && ['Новый', 'Собран', 'Передан курьеру'].includes(selected.status);

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Заказы</h1>
          <p>Обработка поступлений и контроль доставки</p>
        </div>
        <span className="admin-page-head__counter">
          {data.total} {pluralize(data.total, 'заказ', 'заказа', 'заказов')}
        </span>
      </div>

      <div className="admin-card">
        <div className="status-tabs">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              className={`status-tab ${status === tab.value ? 'is-active' : ''}`}
              onClick={() => selectStatus(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="toolbar">
          <form className="toolbar__search" onSubmit={submitSearch}>
            <Search size={18} />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Номер заказа, покупатель или адрес"
              aria-label="Поиск заказов"
            />
            {searchInput && (
              <button
                type="button"
                className="icon-button icon-button--sm"
                onClick={() => {
                  setSearchInput('');
                  setSearch('');
                  setPage(1);
                }}
                aria-label="Очистить"
              >
                ×
              </button>
            )}
            <button type="submit" className="button button--secondary button--sm">
              Найти
            </button>
          </form>
        </div>

        {error ? (
          <EmptyState
            icon={<AlertTriangle size={26} />}
            title="Ошибка загрузки"
            description={error}
            action={
              <button type="button" className="button button--primary" onClick={refresh}>
                Повторить
              </button>
            }
          />
        ) : loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={28} />}
            title="Заказов нет"
            description={
              status || search
                ? 'По выбранным условиям заказы не найдены.'
                : 'Как только покупатель оформит заказ, он появится здесь.'
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table data-table--orders">
                <thead>
                  <tr>
                    <th>Заказ</th>
                    <th>Покупатель</th>
                    <th>Адрес</th>
                    <th>Сумма</th>
                    <th>Статус</th>
                    <th>Дата</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((order) => (
                    <tr key={order.id}>
                      <td><strong>№{order.id}</strong></td>
                      <td>
                        <div className="table-customer">
                          <strong>{order.customerName}</strong>
                          <span>{order.customerPhone || order.customerEmail}</span>
                        </div>
                      </td>
                      <td className="table-address" title={order.deliveryAddress}>
                        {order.deliveryAddress}
                      </td>
                      <td><strong>{formatPrice(order.total)}</strong></td>
                      <td><StatusBadge status={order.status} /></td>
                      <td className="text-muted">{formatDate(order.createdAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="button button--ghost button--sm"
                          onClick={() => openOrder(order)}
                        >
                          <Eye size={16} />
                          Открыть
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>Всего: {data.total}</span>
              <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
            </div>
          </>
        )}
      </div>

      <Modal
        open={Boolean(selected) || detailsLoading}
        onClose={assigning || updating ? undefined : closeOrder}
        title={selected ? `Заказ №${selected.id}` : 'Загрузка заказа…'}
        subtitle={selected ? formatDate(selected.createdAt) : ''}
        size="lg"
        footer={
          selected ? (
            <>
              <div className="modal-footer__left">
                {selected.status === 'Новый' && (
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => askStatus(selected, 'Собран')}
                  >
                    <PackageCheck size={17} />
                    Собрать заказ
                  </button>
                )}
                {canCancel && (
                  <button
                    type="button"
                    className="button button--danger-ghost"
                    onClick={() => askStatus(selected, 'Отменён')}
                  >
                    <XCircle size={17} />
                    Отменить
                  </button>
                )}
              </div>
              <button type="button" className="button button--ghost" onClick={closeOrder}>
                Закрыть
              </button>
            </>
          ) : null
        }
      >
        {selected && (
          <div className="order-detail">
            <div className="order-detail__top">
              <StatusBadge status={selected.status} />
              <strong>{formatPrice(selected.total)}</strong>
            </div>

            <div className="order-detail__info">
              <div>
                <UserRound size={17} />
                <span>Покупатель</span>
                <strong>{selected.customerName}</strong>
                <small>{selected.customerEmail}</small>
              </div>
              <div>
                <Phone size={17} />
                <span>Телефон</span>
                <strong>{selected.customerPhone || 'Не указан'}</strong>
              </div>
              <div className="order-detail__wide">
                <MapPin size={17} />
                <span>Адрес доставки</span>
                <strong>{selected.deliveryAddress}</strong>
              </div>
              {selected.comment && (
                <div className="order-detail__wide">
                  <MessageSquare size={17} />
                  <span>Комментарий</span>
                  <strong>{selected.comment}</strong>
                </div>
              )}
            </div>

            <div className="order-detail__items">
              <h3>Состав заказа</h3>
              {selected.items.map((item) => (
                <div className="order-detail__item" key={item.productId}>
                  <ProductImage src={item.imageUrl} alt={item.productName} />
                  <div>
                    <strong>{item.productName}</strong>
                    <span>{item.unit}</span>
                  </div>
                  <span>{item.quantity} × {formatPrice(item.priceAtOrder)}</span>
                  <strong>{formatPrice(item.lineTotal)}</strong>
                </div>
              ))}
            </div>

            {selected.assignment && (
              <div className="order-detail__assignment">
                <Truck size={20} />
                <div>
                  <strong>Курьер: {selected.assignment.courierName}</strong>
                  <span>
                    {selected.assignment.status}
                    {selected.assignment.courierPhone
                      ? ` · ${selected.assignment.courierPhone}`
                      : ''}
                  </span>
                </div>
              </div>
            )}

            {selected.status === 'Собран' && (
              <div className="assign-box">
                <div className="assign-box__head">
                  <Truck size={19} />
                  <div>
                    <strong>Назначить курьера</strong>
                    <span>Доступны только свободные курьеры</span>
                  </div>
                </div>

                {couriers.length === 0 ? (
                  <p className="assign-box__empty">
                    Свободных курьеров нет. Завершите текущие доставки или добавьте курьера.
                  </p>
                ) : (
                  <div className="assign-box__row">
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
                    <button
                      type="button"
                      className="button button--primary"
                      onClick={assignCourier}
                      disabled={!courierId || assigning}
                    >
                      {assigning ? 'Назначаем…' : 'Назначить'}
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="order-detail__hint">
              <CheckCircle2 size={16} />
              <span>
                Изменение статуса и назначение курьера проверяются на сервере.
                Отменённый заказ вернёт товары на склад.
              </span>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.title}
        message={confirm?.message}
        confirmLabel={confirm?.confirmLabel}
        tone={confirm?.tone}
        loading={updating}
        onConfirm={applyStatus}
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
