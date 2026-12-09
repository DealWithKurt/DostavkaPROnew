import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronRight,
  Clock3,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { catalogApi } from '../api';
import ProductImage from '../components/ProductImage';
import QuantityControl from '../components/QuantityControl';
import ProductCard from '../components/ProductCard';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/Skeleton';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/format';

export default function ProductPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { toast } = useToast();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    setQuantity(1);

    catalogApi
      .product(id)
      .then((data) => {
        if (cancelled) return;
        setProduct(data);
        setLoading(false);

        catalogApi
          .products({
            categoryId: data.categoryId,
            pageSize: 5,
            sort: 'popular',
          })
          .then((result) => {
            if (!cancelled) {
              setSimilar(
                result.items.filter((item) => item.id !== Number(id)).slice(0, 4),
              );
            }
          })
          .catch(() => {
            if (!cancelled) setSimilar([]);
          });
      })
      .catch((loadError) => {
        if (!cancelled) {
          setError(loadError.message || 'Товар не найден');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="container">
        <PageLoader label="Загружаем товар…" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container">
        <EmptyState
          icon={<PackageCheck size={30} />}
          title="Товар недоступен"
          description={error || 'Возможно, он был снят с продажи.'}
          action={
            <Link to="/catalog" className="button button--primary">
              Вернуться в каталог
            </Link>
          }
        />
      </div>
    );
  }

  const canBuy = !user || user.role === 'Покупатель';
  const outOfStock = product.stockQuantity <= 0;

  const addToCart = () => {
    const result = addItem(product, quantity);

    if (!result.ok) {
      toast(result.message, 'error');
      return;
    }

    toast(`«${product.name}» в корзине`);
  };

  const buyNow = () => {
    const result = addItem(product, quantity);

    if (!result.ok) {
      toast(result.message, 'error');
      return;
    }

    navigate('/cart');
  };

  return (
    <div className="product-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Хлебные крошки">
          <Link to="/">Главная</Link>
          <ChevronRight size={14} />
          <Link to="/catalog">Каталог</Link>
          <ChevronRight size={14} />
          <Link to={`/catalog?categoryId=${product.categoryId}`}>
            {product.categoryName}
          </Link>
          <ChevronRight size={14} />
          <span>{product.name}</span>
        </nav>

        <button type="button" className="back-link" onClick={() => navigate(-1)}>
          <ArrowLeft size={17} />
          Назад
        </button>

        <div className="product-detail">
          <div className="product-detail__media">
            <ProductImage src={product.imageUrl} alt={product.name} eager />
            <div className="product-detail__badges">
              {product.isFeatured && <span className="badge badge--accent">Хит продаж</span>}
              {outOfStock ? (
                <span className="badge badge--muted">Нет в наличии</span>
              ) : (
                <span className="badge badge--success">В наличии</span>
              )}
            </div>
          </div>

          <div className="product-detail__info">
            <span className="product-detail__category">{product.categoryName}</span>
            <h1 className="product-detail__title">{product.name}</h1>
            <p className="product-detail__description">{product.description}</p>

            <div className="product-detail__meta">
              <span>Фасовка: <strong>{product.unit}</strong></span>
              <span>
                На складе:{' '}
                <strong className={product.stockQuantity <= 5 ? 'text-warning' : ''}>
                  {outOfStock ? 'нет' : `${product.stockQuantity} шт.`}
                </strong>
              </span>
            </div>

            <div className="product-detail__buy">
              <div className="product-detail__price">
                <span>Цена</span>
                <strong>{formatPrice(product.price)}</strong>
              </div>

              <div className="product-detail__controls">
                <QuantityControl
                  value={quantity}
                  onChange={setQuantity}
                  max={Math.max(1, product.stockQuantity)}
                  disabled={outOfStock || !canBuy}
                />
                <button
                  type="button"
                  className="button button--primary button--lg"
                  onClick={addToCart}
                  disabled={outOfStock || !canBuy}
                >
                  <ShoppingCart size={19} />
                  {outOfStock
                    ? 'Нет в наличии'
                    : canBuy
                      ? 'Добавить в корзину'
                      : 'Доступно покупателям'}
                </button>
              </div>

              {canBuy && !outOfStock && (
                <button
                  type="button"
                  className="button button--secondary button--lg button--block"
                  onClick={buyNow}
                >
                  Купить сейчас
                </button>
              )}
            </div>

            <div className="product-detail__features">
              <div>
                <Truck size={19} />
                <span>Доставка сегодня</span>
              </div>
              <div>
                <Clock3 size={19} />
                <span>Привезём за 25–40 минут</span>
              </div>
              <div>
                <ShieldCheck size={19} />
                <span>Свежесть гарантирована</span>
              </div>
              <div>
                <PackageCheck size={19} />
                <span>Бережная упаковка</span>
              </div>
            </div>
          </div>
        </div>

        {similar.length > 0 && (
          <section className="section section--compact">
            <div className="section__head">
              <div>
                <span className="section__eyebrow">Из этой категории</span>
                <h2 className="section__title">Похожие товары</h2>
              </div>
            </div>
            <div className="product-grid product-grid--four">
              {similar.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
