import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Clock3,
  CreditCard,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import { catalogApi } from '../api';
import ProductCard from '../components/ProductCard';
import { ProductCardSkeleton } from '../components/Skeleton';
import EmptyState from '../components/EmptyState';
import { getCategoryMeta, popularSearches } from '../utils/categories';
import { formatNumber } from '../utils/format';

const BENEFITS = [
  {
    icon: <Clock3 size={22} />,
    title: 'Доставка от 25 минут',
    text: 'Собираем заказ сразу после оформления',
  },
  {
    icon: <ShieldCheck size={22} />,
    title: 'Свежесть гарантируем',
    text: 'Проверяем сроки годности каждой позиции',
  },
  {
    icon: <Wallet size={22} />,
    title: 'Честные цены',
    text: 'Стоимость фиксируется в момент заказа',
  },
  {
    icon: <PackageCheck size={22} />,
    title: 'Удобная доставка',
    text: 'Курьер привезёт заказ к вашей двери',
  },
];

const STEPS = [
  {
    number: '01',
    title: 'Выбирайте продукты',
    text: 'Более 30 позиций в восьми категориях: от молочных продуктов до заморозки.',
  },
  {
    number: '02',
    title: 'Собирайте корзину',
    text: 'Добавляйте товары в один клик и меняйте количество перед оформлением.',
  },
  {
    number: '03',
    title: 'Получайте заказ',
    text: 'Сотрудник соберёт заказ, курьер привезёт его по указанному адресу.',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [popular, setPopular] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const [categoryList, productList] = await Promise.all([
          catalogApi.categories(),
          catalogApi.products({ pageSize: 8, sort: 'popular' }),
        ]);

        if (!cancelled) {
          setCategories(categoryList);
          setPopular(productList.items);
          setTotal(productList.total);
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Не удалось загрузить каталог');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const submitSearch = (event) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/catalog?search=${encodeURIComponent(query)}` : '/catalog');
  };

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow">
              <Sparkles size={15} />
              Продукты с доставкой на дом
            </span>
            <h1 className="hero__title">
              Свежие продукты
              <span>к вашей двери</span>
            </h1>
            <p className="hero__text">
              Соберите корзину за пару минут — привезём всё необходимое
              в удобное время. Без очередей и тяжёлых пакетов.
            </p>

            <form className="hero-search" onSubmit={submitSearch}>
              <Search size={20} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Найти молоко, яблоки, кофе…"
                aria-label="Поиск товаров"
              />
              <button type="submit" className="button button--primary">
                Найти
              </button>
            </form>

            <div className="hero__tags">
              <span>Часто ищут:</span>
              {popularSearches.slice(0, 4).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => navigate(`/catalog?search=${encodeURIComponent(term)}`)}
                >
                  {term}
                </button>
              ))}
            </div>

            <div className="hero__stats">
              <div>
                <strong>{loading ? '—' : formatNumber(total)}</strong>
                <span>товаров в каталоге</span>
              </div>
              <div>
                <strong>25 мин</strong>
                <span>средняя доставка</span>
              </div>
              <div>
                <strong>0 ₽</strong>
                <span>доставка по городу</span>
              </div>
            </div>
          </div>

          <div className="hero__visual" aria-hidden="true">
            <div className="hero__blob" />
            <div className="hero-card hero-card--main">
              <img src="/images/products/milk.svg" alt="" />
              <div className="hero-card__caption">
                <span>Свежесть каждое утро</span>
                <strong>Молочные продукты</strong>
              </div>
            </div>
            <div className="hero-card hero-card--small hero-card--apples">
              <img src="/images/products/apples.svg" alt="" />
              <div>
                <span>Яблоки Гала</span>
                <strong>119,90 ₽</strong>
              </div>
            </div>
            <div className="hero-card hero-card--small hero-card--bread">
              <img src="/images/products/bread.svg" alt="" />
              <div>
                <span>Хлеб бородинский</span>
                <strong>69,90 ₽</strong>
              </div>
            </div>
            <div className="hero-badge hero-badge--delivery">
              <Truck size={20} />
              <div>
                <strong>25 минут</strong>
                <span>и заказ у вас</span>
              </div>
            </div>
            <div className="hero-badge hero-badge--rating">
              <BadgeCheck size={20} />
              <div>
                <strong>4,9 из 5</strong>
                <span>оценка покупателей</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="benefits">
        <div className="container benefits__grid">
          {BENEFITS.map((benefit) => (
            <div className="benefit" key={benefit.title}>
              <span className="benefit__icon">{benefit.icon}</span>
              <div>
                <strong>{benefit.title}</strong>
                <span>{benefit.text}</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="section__eyebrow">Навигация по каталогу</span>
              <h2 className="section__title">Популярные категории</h2>
            </div>
            <Link to="/catalog" className="section__link">
              Весь каталог <ArrowRight size={17} />
            </Link>
          </div>

          <div className="category-grid">
            {(loading ? Array.from({ length: 8 }) : categories).map((category, index) => {
              if (loading) {
                return <div className="category-card category-card--skeleton" key={index} />;
              }

              const meta = getCategoryMeta(category.name);

              return (
                <Link
                  key={category.id}
                  to={`/catalog?categoryId=${category.id}`}
                  className={`category-card category-card--${meta.tone}`}
                >
                  <span className="category-card__emoji">{meta.emoji}</span>
                  <div>
                    <strong>{category.name}</strong>
                    <span>
                      {category.productsCount}{' '}
                      {category.productsCount === 1 ? 'товар' : 'товаров'}
                    </span>
                  </div>
                  <ArrowRight className="category-card__arrow" size={18} />
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section--tinted">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="section__eyebrow">Выбор покупателей</span>
              <h2 className="section__title">Популярные товары</h2>
            </div>
            <Link to="/catalog?sort=popular" className="section__link">
              Смотреть все <ArrowRight size={17} />
            </Link>
          </div>

          {error ? (
            <EmptyState
              icon={<PackageCheck size={28} />}
              title="Каталог временно недоступен"
              description={error}
              action={
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => window.location.reload()}
                >
                  Обновить страницу
                </button>
              }
            />
          ) : (
            <div className="product-grid">
              {loading
                ? Array.from({ length: 8 }).map((_, index) => (
                    <ProductCardSkeleton key={index} />
                  ))
                : popular.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="promo-banner">
            <div className="promo-banner__content">
              <span className="eyebrow eyebrow--light">
                <MapPin size={15} />
                Доставляем по Москве
              </span>
              <h2>Всё для ужина — в одной корзине</h2>
              <p>
                Свежие овощи, мясо, паста и любимый кофе. Соберите готовый
                набор продуктов без похода по магазинам.
              </p>
              <Link to="/catalog" className="button button--light">
                Перейти в каталог <ArrowRight size={17} />
              </Link>
            </div>
            <div className="promo-banner__visual">
              <img src="/images/products/tomatoes.svg" alt="" />
              <img src="/images/products/chicken-breast.svg" alt="" />
              <img src="/images/products/spaghetti.svg" alt="" />
              <img src="/images/products/coffee.svg" alt="" />
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tinted">
        <div className="container">
          <div className="section__head section__head--center">
            <div>
              <span className="section__eyebrow">Как это работает</span>
              <h2 className="section__title">От корзины до вашей двери</h2>
            </div>
          </div>

          <div className="steps">
            {STEPS.map((step) => (
              <div className="step-card" key={step.number}>
                <span className="step-card__number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="delivery">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="section__eyebrow">Доставка и оплата</span>
              <h2 className="section__title">Удобно для вас</h2>
            </div>
          </div>

          <div className="info-cards">
            <div className="info-card">
              <span className="info-card__icon"><Truck size={24} /></span>
              <h3>Быстрая доставка</h3>
              <p>
                Привозим заказы ежедневно с 08:00 до 23:00. Среднее время
                доставки — 25–40 минут в пределах города.
              </p>
            </div>
            <div className="info-card">
              <span className="info-card__icon"><CreditCard size={24} /></span>
              <h3>Оплата при получении</h3>
              <p>
                Оплачивайте картой или наличными курьеру. Стоимость товаров
                фиксируется в момент оформления заказа.
              </p>
            </div>
            <div className="info-card">
              <span className="info-card__icon"><MapPin size={24} /></span>
              <h3>Доставка по адресу</h3>
              <p>
                Укажите адрес в шапке сайта — он подставится при оформлении.
                Курьер свяжется с вами перед прибытием.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
