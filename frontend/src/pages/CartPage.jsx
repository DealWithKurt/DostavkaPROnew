import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import ProductImage from '../components/ProductImage';
import QuantityControl from '../components/QuantityControl';
import Field from '../components/Field';
import EmptyState from '../components/EmptyState';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useAddress } from '../context/AddressContext';
import { useToast } from '../context/ToastContext';
import { ordersApi } from '../api';
import { formatPrice, pluralize } from '../utils/format';
import { validateCheckout } from '../utils/validation';

export default function CartPage() {
  const { items, total, count, updateQuantity, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const { address, openAddressModal } = useAddress();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    address: address || '',
    phone: '',
    comment: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState(null);
  const [apiError, setApiError] = useState('');

  useEffect(() => {
    if (address) setForm((current) => ({ ...current, address }));
  }, [address]);

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setApiError('');
  };

  const changeQuantity = (item, next) => {
    const result = updateQuantity(item.id, next);
    if (!result.ok && result.message) toast(result.message, 'error');
  };

  const submit = async (event) => {
    event.preventDefault();

    if (!user) {
      navigate('/login', { state: { from: '/cart' } });
      return;
    }

    if (user.role !== 'Покупатель') {
      toast('Оформление заказов доступно только покупателям', 'error');
      return;
    }

    const validation = validateCheckout(form);
    setErrors(validation);

    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    setApiError('');

    try {
      const created = await ordersApi.create({
        deliveryAddress: form.address.trim(),
        phone: form.phone.trim() || null,
        comment: form.comment.trim() || null,
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      });

      setOrder(created);
      clearCart();
      toast(`Заказ №${created.id} оформлен`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      setApiError(error.message || 'Не удалось оформить заказ');
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    return (
      <div className="container cart-success">
        <div className="cart-success__icon">
          <CheckCircle2 size={38} />
        </div>
        <h1>Заказ оформлен!</h1>
        <p>
          Заказ №{order.id} на сумму {formatPrice(order.total)} принят.
          Сотрудник соберёт его, а курьер привезёт по адресу:
        </p>
        <strong className="cart-success__address">{order.deliveryAddress}</strong>
        <div className="cart-success__actions">
          <Link to="/profile" className="button button--primary">
            Мои заказы
          </Link>
          <Link to="/catalog" className="button button--secondary">
            Продолжить покупки
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container cart-empty">
        <EmptyState
          icon={<ShoppingBag size={36} />}
          title="Корзина пока пуста"
          description="Добавьте продукты из каталога — мы сохраним их в корзине, даже если вы закроете страницу."
          action={
            <Link to="/catalog" className="button button--primary">
              Перейти в каталог <ArrowRight size={17} />
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Хлебные крошки">
          <Link to="/">Главная</Link>
          <ArrowRight size={14} />
          <span>Корзина</span>
        </nav>

        <div className="cart-head">
          <h1 className="page-title">Корзина</h1>
          <span className="cart-head__count">
            {count} {pluralize(count, 'товар', 'товара', 'товаров')}
          </span>
        </div>

        <div className="cart-layout">
          <div className="cart-items">
            {items.map((item) => (
              <article className="cart-item" key={item.id}>
                <Link to={`/product/${item.id}`} className="cart-item__image">
                  <ProductImage src={item.imageUrl} alt={item.name} />
                </Link>

                <div className="cart-item__info">
                  <Link to={`/product/${item.id}`} className="cart-item__name">
                    {item.name}
                  </Link>
                  <span className="cart-item__unit">{item.unit}</span>
                  <span className="cart-item__price">{formatPrice(item.price)}</span>
                </div>

                <div className="cart-item__controls">
                  <QuantityControl
                    value={item.quantity}
                    onChange={(next) => changeQuantity(item, next)}
                    max={item.stockQuantity}
                    size="sm"
                  />
                  <button
                    type="button"
                    className="icon-button icon-button--danger"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Удалить «${item.name}»`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>

                <strong className="cart-item__total">
                  {formatPrice(item.price * item.quantity)}
                </strong>
              </article>
            ))}

            <div className="cart-items__footer">
              <button type="button" className="text-button text-button--danger" onClick={clearCart}>
                <Trash2 size={15} />
                Очистить корзину
              </button>
              <Link to="/catalog" className="text-button">
                Продолжить покупки <ArrowRight size={15} />
              </Link>
            </div>
          </div>

          <aside className="checkout">
            <div className="checkout__card">
              <h2>Оформление заказа</h2>

              {!user && (
                <div className="checkout__auth-note">
                  <span>Войдите, чтобы оформить заказ и отслеживать его статус.</span>
                  <Link to="/login" state={{ from: '/cart' }} className="text-link">
                    Войти или зарегистрироваться
                  </Link>
                </div>
              )}

              <form onSubmit={submit} className="checkout__form">
                <Field label="Адрес доставки" htmlFor="checkout-address" error={errors.address}>
                  <div className="input-with-button">
                    <input
                      id="checkout-address"
                      className="input"
                      value={form.address}
                      onChange={(event) => updateField('address', event.target.value)}
                      placeholder="Город, улица, дом, квартира"
                    />
                    <button type="button" className="button button--secondary button--sm" onClick={openAddressModal}>
                      <MapPin size={15} />
                      Выбрать
                    </button>
                  </div>
                </Field>

                <Field
                  label="Телефон"
                  htmlFor="checkout-phone"
                  error={errors.phone}
                  hint="Курьер позвонит перед доставкой"
                >
                  <input
                    id="checkout-phone"
                    className="input"
                    type="tel"
                    value={form.phone}
                    onChange={(event) => updateField('phone', event.target.value)}
                    placeholder="+7 (999) 123-45-67"
                  />
                </Field>

                <Field label="Комментарий" htmlFor="checkout-comment" hint="Необязательно">
                  <textarea
                    id="checkout-comment"
                    className="input textarea"
                    rows="2"
                    value={form.comment}
                    onChange={(event) => updateField('comment', event.target.value)}
                    placeholder="Код домофона, пожелания курьеру"
                  />
                </Field>

                {apiError && <div className="form-error">{apiError}</div>}

                <div className="checkout__summary">
                  <div>
                    <span>
                      {count} {pluralize(count, 'товар', 'товара', 'товаров')}
                    </span>
                    <strong>{formatPrice(total)}</strong>
                  </div>
                  <div>
                    <span>Доставка</span>
                    <strong className="text-success">Бесплатно</strong>
                  </div>
                  <div className="checkout__total">
                    <span>Итого</span>
                    <strong>{formatPrice(total)}</strong>
                  </div>
                </div>

                <button
                  type="submit"
                  className="button button--primary button--lg button--block"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Оформляем заказ…'
                    : user
                      ? 'Оформить заказ'
                      : 'Войти и оформить'}
                  {!submitting && <ArrowRight size={18} />}
                </button>

                <div className="checkout__trust">
                  <ShieldCheck size={16} />
                  <span>Безопасное оформление. Цена фиксируется в момент заказа.</span>
                </div>
              </form>
            </div>

            <div className="checkout__hint">
              <PackageCheck size={19} />
              <p>
                Сотрудник соберёт заказ и передаст его курьеру. Статус заказа
                можно отслеживать в личном кабинете.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
