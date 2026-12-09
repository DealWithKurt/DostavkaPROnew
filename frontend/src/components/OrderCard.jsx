import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock3,
  MapPin,
  Phone,
  StickyNote,
  Truck,
} from 'lucide-react';
import StatusBadge from './StatusBadge';
import ProductImage from './ProductImage';
import { formatDate, formatPrice, pluralize } from '../utils/format';

const STEPS = ['Новый', 'Собран', 'Передан курьеру', 'Доставлен'];

export default function OrderCard({ order, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const cancelled = order.status === 'Отменён';
  const currentIndex = STEPS.indexOf(order.status);

  return (
    <article className={`order-card ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="order-card__head"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <div className="order-card__number">
          <span>Заказ №{order.id}</span>
          <span className="order-card__date">
            <Clock3 size={14} />
            {formatDate(order.createdAt)}
          </span>
        </div>

        <div className="order-card__summary">
          <span className="order-card__items">
            {order.itemsCount}{' '}
            {pluralize(order.itemsCount, 'товар', 'товара', 'товаров')}
          </span>
          <strong>{formatPrice(order.total)}</strong>
          <StatusBadge status={order.status} />
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {!open && (
        <div className="order-card__preview">
          {order.items.slice(0, 4).map((item) => (
            <span key={item.productId} className="order-card__preview-item">
              {item.productName} × {item.quantity}
            </span>
          ))}
          {order.items.length > 4 && <span>и ещё {order.items.length - 4}</span>}
        </div>
      )}

      {open && (
        <div className="order-card__details">
          {cancelled ? (
            <div className="order-cancelled">
              Заказ отменён. Если товар был оплачен, деньги вернутся на исходный способ оплаты.
            </div>
          ) : (
            <div className="order-steps" aria-label="Статус заказа">
              {STEPS.map((step, index) => (
                <div
                  key={step}
                  className={`order-step ${
                    index <= currentIndex ? 'is-done' : ''
                  } ${index === currentIndex ? 'is-current' : ''}`}
                >
                  <span className="order-step__dot" />
                  <span>{step === 'Передан курьеру' ? 'В пути' : step}</span>
                </div>
              ))}
            </div>
          )}

          <div className="order-info-grid">
            <div className="order-info">
              <MapPin size={17} />
              <div>
                <span>Адрес доставки</span>
                <strong>{order.deliveryAddress}</strong>
              </div>
            </div>
            {order.customerPhone && (
              <div className="order-info">
                <Phone size={17} />
                <div>
                  <span>Телефон</span>
                  <strong>{order.customerPhone}</strong>
                </div>
              </div>
            )}
            {order.assignment && (
              <div className="order-info">
                <Truck size={17} />
                <div>
                  <span>Курьер</span>
                  <strong>
                    {order.assignment.courierName}
                    {order.assignment.courierPhone
                      ? ` · ${order.assignment.courierPhone}`
                      : ''}
                  </strong>
                </div>
              </div>
            )}
            {order.comment && (
              <div className="order-info order-info--wide">
                <StickyNote size={17} />
                <div>
                  <span>Комментарий</span>
                  <strong>{order.comment}</strong>
                </div>
              </div>
            )}
          </div>

          <div className="order-items">
            {order.items.map((item) => (
              <div key={item.productId} className="order-item">
                <ProductImage
                  src={item.imageUrl}
                  alt={item.productName}
                  className="order-item__image"
                />
                <div className="order-item__name">
                  <strong>{item.productName}</strong>
                  <span>{item.unit}</span>
                </div>
                <span className="order-item__quantity">
                  {item.quantity} × {formatPrice(item.priceAtOrder)}
                </span>
                <strong className="order-item__total">{formatPrice(item.lineTotal)}</strong>
              </div>
            ))}
          </div>

          <div className="order-card__total">
            <span>Итого</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>
        </div>
      )}
    </article>
  );
}
