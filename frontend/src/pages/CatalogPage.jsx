import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  PackageSearch,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { catalogApi } from '../api';
import ProductCard from '../components/ProductCard';
import Pagination from '../components/Pagination';
import EmptyState from '../components/EmptyState';
import { ProductCardSkeleton } from '../components/Skeleton';
import { getCategoryMeta } from '../utils/categories';
import { formatNumber } from '../utils/format';

const SORT_OPTIONS = [
  { value: 'popular', label: 'Сначала популярные' },
  { value: 'price_asc', label: 'Сначала дешевле' },
  { value: 'price_desc', label: 'Сначала дороже' },
  { value: 'name_asc', label: 'По названию' },
  { value: 'new', label: 'Сначала новые' },
];

const PRICE_RANGES = [
  { label: 'до 100 ₽', min: '', max: '100' },
  { label: '100–300 ₽', min: '100', max: '300' },
  { label: '300–600 ₽', min: '300', max: '600' },
  { label: 'от 600 ₽', min: '600', max: '' },
];

export default function CatalogPage() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const search = params.get('search') || '';
  const categoryId = params.get('categoryId') || '';
  const sort = params.get('sort') || 'popular';
  const page = Number(params.get('page') || 1);
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';

  const [searchInput, setSearchInput] = useState(search);
  const [priceMin, setPriceMin] = useState(minPrice);
  const [priceMax, setPriceMax] = useState(maxPrice);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    setPriceMin(minPrice);
    setPriceMax(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    let cancelled = false;

    catalogApi
      .categories()
      .then((list) => {
        if (!cancelled) setCategories(list);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const result = await catalogApi.products({
          search,
          categoryId,
          sort,
          page,
          pageSize: 12,
          minPrice,
          maxPrice,
        });

        if (!cancelled) setData(result);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || 'Не удалось загрузить товары');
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
  }, [search, categoryId, sort, page, minPrice, maxPrice]);

  const activeCategory = useMemo(
    () => categories.find((category) => String(category.id) === categoryId),
    [categories, categoryId],
  );

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(params);

    Object.entries(updates).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') next.delete(key);
      else next.set(key, value);
    });

    if (resetPage) next.delete('page');
    setParams(next);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    updateParams({ search: searchInput.trim() });
  };

  const applyPrice = (event) => {
    event?.preventDefault();
    const min = priceMin === '' ? '' : Number(priceMin);
    const max = priceMax === '' ? '' : Number(priceMax);

    if (min !== '' && max !== '' && min > max) {
      setPriceMin(max);
      setPriceMax(min);
      updateParams({ minPrice: max, maxPrice: min });
      return;
    }

    updateParams({ minPrice: priceMin, maxPrice: priceMax });
    setFiltersOpen(false);
  };

  const resetFilters = () => {
    setSearchInput('');
    setPriceMin('');
    setPriceMax('');
    setParams(new URLSearchParams());
    setFiltersOpen(false);
  };

  const hasFilters = Boolean(search || categoryId || minPrice || maxPrice || sort !== 'popular');

  const filters = (
    <aside className={`catalog-filters ${filtersOpen ? 'is-open' : ''}`}>
      <div className="catalog-filters__head">
        <h2>Фильтры</h2>
        <button
          type="button"
          className="icon-button catalog-filters__close"
          onClick={() => setFiltersOpen(false)}
          aria-label="Закрыть фильтры"
        >
          <X size={20} />
        </button>
      </div>

      <div className="filter-block">
        <h3>Категории</h3>
        <div className="filter-categories">
          <button
            type="button"
            className={`filter-category ${!categoryId ? 'is-active' : ''}`}
            onClick={() => updateParams({ categoryId: '' })}
          >
            <span className="filter-category__emoji">🛒</span>
            <span>Все товары</span>
            <span className="filter-category__count">{formatNumber(data.total)}</span>
          </button>

          {categories.map((category) => {
            const meta = getCategoryMeta(category.name);
            return (
              <button
                key={category.id}
                type="button"
                className={`filter-category ${
                  String(category.id) === categoryId ? 'is-active' : ''
                }`}
                onClick={() => updateParams({ categoryId: category.id })}
              >
                <span className="filter-category__emoji">{meta.emoji}</span>
                <span>{category.name}</span>
                <span className="filter-category__count">{category.productsCount}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="filter-block">
        <h3>Стоимость</h3>
        <form className="price-form" onSubmit={applyPrice}>
          <label className="price-input">
            <span>от</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={priceMin}
              onChange={(event) => setPriceMin(event.target.value)}
              placeholder="0"
            />
          </label>
          <span className="price-form__dash">—</span>
          <label className="price-input">
            <span>до</span>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={priceMax}
              onChange={(event) => setPriceMax(event.target.value)}
              placeholder="∞"
            />
          </label>
          <button type="submit" className="button button--secondary button--sm">
            Применить
          </button>
        </form>

        <div className="price-ranges">
          {PRICE_RANGES.map((range) => (
            <button
              key={range.label}
              type="button"
              className={`price-range ${
                minPrice === range.min && maxPrice === range.max ? 'is-active' : ''
              }`}
              onClick={() => {
                setPriceMin(range.min);
                setPriceMax(range.max);
                updateParams({ minPrice: range.min, maxPrice: range.max });
                setFiltersOpen(false);
              }}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <button type="button" className="button button--ghost button--block" onClick={resetFilters}>
        <RotateCcw size={16} />
        Сбросить фильтры
      </button>
    </aside>
  );

  return (
    <div className="catalog-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Хлебные крошки">
          <Link to="/">Главная</Link>
          <ChevronRight size={14} />
          <span>Каталог</span>
          {activeCategory && (
            <>
              <ChevronRight size={14} />
              <span>{activeCategory.name}</span>
            </>
          )}
        </nav>

        <div className="catalog-head">
          <div>
            <h1 className="page-title">
              {activeCategory ? activeCategory.name : 'Каталог продуктов'}
            </h1>
            <p className="page-subtitle">
              Свежие продукты, напитки и товары для дома с доставкой на дом
            </p>
          </div>

          <form className="catalog-search" onSubmit={submitSearch}>
            <Search size={19} />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Поиск по каталогу"
              aria-label="Поиск по каталогу"
            />
            {searchInput && (
              <button
                type="button"
                className="icon-button icon-button--sm"
                onClick={() => {
                  setSearchInput('');
                  updateParams({ search: '' });
                }}
                aria-label="Очистить поиск"
              >
                <X size={16} />
              </button>
            )}
            <button type="submit" className="button button--primary button--sm">
              Найти
            </button>
          </form>
        </div>

        <div className="catalog-layout">
          <div className="catalog-layout__sidebar">{filters}</div>

          <div className="catalog-layout__main">
            <div className="catalog-toolbar">
              <div className="catalog-toolbar__left">
                <button
                  type="button"
                  className="button button--secondary button--sm catalog-toolbar__filters"
                  onClick={() => setFiltersOpen(true)}
                >
                  <SlidersHorizontal size={16} />
                  Фильтры
                </button>
                <span className="catalog-count">
                  {loading ? 'Загружаем…' : `${formatNumber(data.total)} товаров`}
                </span>
              </div>

              <label className="sort-select">
                <span>Сортировка:</span>
                <select
                  value={sort}
                  onChange={(event) => updateParams({ sort: event.target.value })}
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {hasFilters && (
              <div className="active-filters">
                {search && (
                  <button type="button" onClick={() => updateParams({ search: '' })}>
                    «{search}» <X size={13} />
                  </button>
                )}
                {activeCategory && (
                  <button type="button" onClick={() => updateParams({ categoryId: '' })}>
                    {activeCategory.name} <X size={13} />
                  </button>
                )}
                {(minPrice || maxPrice) && (
                  <button
                    type="button"
                    onClick={() => updateParams({ minPrice: '', maxPrice: '' })}
                  >
                    {minPrice ? `от ${minPrice} ₽` : ''} {maxPrice ? `до ${maxPrice} ₽` : ''}
                    <X size={13} />
                  </button>
                )}
                <button type="button" className="active-filters__reset" onClick={resetFilters}>
                  Сбросить всё
                </button>
              </div>
            )}

            {error ? (
              <EmptyState
                icon={<PackageSearch size={30} />}
                title="Не удалось загрузить каталог"
                description={error}
                action={
                  <button
                    type="button"
                    className="button button--primary"
                    onClick={() => window.location.reload()}
                  >
                    Попробовать снова
                  </button>
                }
              />
            ) : loading ? (
              <div className="product-grid">
                {Array.from({ length: 9 }).map((_, index) => (
                  <ProductCardSkeleton key={index} />
                ))}
              </div>
            ) : data.items.length === 0 ? (
              <EmptyState
                icon={<PackageSearch size={30} />}
                title="Ничего не нашлось"
                description="Попробуйте изменить запрос или сбросить фильтры — возможно, нужный товар просто ждёт вас в другой категории."
                action={
                  <button type="button" className="button button--primary" onClick={resetFilters}>
                    Сбросить фильтры
                  </button>
                }
              />
            ) : (
              <>
                <div className="product-grid">
                  {data.items.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  onChange={(nextPage) => updateParams({ page: nextPage }, false)}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {filtersOpen && (
        <button
          type="button"
          className="filters-overlay"
          onClick={() => setFiltersOpen(false)}
          aria-label="Закрыть фильтры"
        />
      )}
    </div>
  );
}
