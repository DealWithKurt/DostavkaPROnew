import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { adminApi } from '../../api';
import Field from '../../components/Field';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import Pagination from '../../components/Pagination';
import ProductImage from '../../components/ProductImage';
import EmptyState from '../../components/EmptyState';
import { TableSkeleton } from '../../components/Skeleton';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/format';
import { validateProduct } from '../../utils/validation';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  stockQuantity: '',
  categoryId: '',
  imageUrl: '',
  unit: 'шт.',
  isFeatured: false,
};

export default function ProductsPage() {
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1, page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    adminApi
      .categories()
      .then(setCategories)
      .catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const result = await adminApi.products({
          search,
          categoryId,
          isActive: activeFilter === '' ? undefined : activeFilter,
          page,
          pageSize: 10,
          includeInactive: true,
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
  }, [search, categoryId, activeFilter, page, reloadKey]);

  const refresh = () => setReloadKey((value) => value + 1);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id || '',
    });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description,
      price: product.price,
      stockQuantity: product.stockQuantity,
      categoryId: product.categoryId,
      imageUrl: product.imageUrl,
      unit: product.unit,
      isFeatured: product.isFeatured,
    });
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError('');
  };

  const save = async (event) => {
    event.preventDefault();
    const validation = validateProduct(form);
    setErrors(validation);

    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    setFormError('');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      stockQuantity: Number(form.stockQuantity),
      categoryId: Number(form.categoryId),
      imageUrl: form.imageUrl.trim(),
      unit: form.unit.trim() || 'шт.',
      isFeatured: Boolean(form.isFeatured),
    };

    try {
      if (editing) {
        await adminApi.updateProduct(editing.id, payload);
        toast('Товар обновлён');
      } else {
        await adminApi.createProduct(payload);
        toast('Товар добавлен');
      }

      setModalOpen(false);
      refresh();
    } catch (saveError) {
      setFormError(saveError.message || 'Не удалось сохранить товар');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    if (!toggleTarget) return;
    setToggling(true);

    try {
      await adminApi.setProductActive(toggleTarget.id, !toggleTarget.isActive);
      toast(toggleTarget.isActive ? 'Товар снят с продажи' : 'Товар снова в продаже');
      setToggleTarget(null);
      refresh();
    } catch (toggleError) {
      toast(toggleError.message || 'Не удалось изменить статус', 'error');
    } finally {
      setToggling(false);
    }
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Товары</h1>
          <p>Каталог, цены и остатки на складе</p>
        </div>
        <button type="button" className="button button--primary" onClick={openCreate}>
          <Plus size={17} />
          Добавить товар
        </button>
      </div>

      <div className="admin-card">
        <div className="toolbar">
          <form className="toolbar__search" onSubmit={submitSearch}>
            <Search size={18} />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Название товара"
              aria-label="Поиск товаров"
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

          <div className="toolbar__filters">
            <select
              className="select"
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setPage(1);
              }}
              aria-label="Категория"
            >
              <option value="">Все категории</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              className="select"
              value={activeFilter}
              onChange={(event) => {
                setActiveFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Статус товара"
            >
              <option value="">Все статусы</option>
              <option value="true">Активные</option>
              <option value="false">Неактивные</option>
            </select>
          </div>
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
            icon={<Package size={28} />}
            title="Товары не найдены"
            description="Измените фильтры или добавьте новый товар в каталог."
            action={
              <button type="button" className="button button--primary" onClick={openCreate}>
                <Plus size={16} />
                Добавить товар
              </button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table data-table--products">
                <thead>
                  <tr>
                    <th>Товар</th>
                    <th>Категория</th>
                    <th>Цена</th>
                    <th>Остаток</th>
                    <th>Статус</th>
                    <th className="text-right">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((product) => (
                    <tr key={product.id} className={!product.isActive ? 'is-inactive' : ''}>
                      <td>
                        <div className="table-product">
                          <ProductImage
                            src={product.imageUrl}
                            alt={product.name}
                            className="table-product__image"
                          />
                          <div>
                            <strong>
                              {product.name}
                              {product.isFeatured && <Star size={13} className="star" />}
                            </strong>
                            <span>{product.unit}</span>
                          </div>
                        </div>
                      </td>
                      <td>{product.categoryName}</td>
                      <td><strong>{formatPrice(product.price)}</strong></td>
                      <td>
                        <span
                          className={`stock-pill ${
                            product.stockQuantity === 0
                              ? 'stock-pill--empty'
                              : product.stockQuantity <= 5
                                ? 'stock-pill--low'
                                : ''
                          }`}
                        >
                          {product.stockQuantity} шт.
                        </span>
                      </td>
                      <td>
                        <span className={`status status--${product.isActive ? 'done' : 'neutral'}`}>
                          <span className="status__dot" />
                          {product.isActive ? 'В продаже' : 'Скрыт'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="icon-button"
                            onClick={() => openEdit(product)}
                            title="Редактировать"
                            aria-label={`Редактировать «${product.name}»`}
                          >
                            <Pencil size={17} />
                          </button>
                          <button
                            type="button"
                            className={`icon-button ${product.isActive ? 'icon-button--danger' : 'icon-button--success'}`}
                            onClick={() => setToggleTarget(product)}
                            title={product.isActive ? 'Снять с продажи' : 'Вернуть в продажу'}
                            aria-label={product.isActive ? 'Снять с продажи' : 'Вернуть в продажу'}
                          >
                            {product.isActive ? <EyeOff size={17} /> : <Eye size={17} />}
                          </button>
                        </div>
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
        open={modalOpen}
        onClose={saving ? undefined : () => setModalOpen(false)}
        title={editing ? 'Редактирование товара' : 'Новый товар'}
        subtitle={
          editing
            ? 'Изменения сразу появятся в каталоге'
            : 'Заполните карточку — товар появится в каталоге'
        }
        size="lg"
        footer={(
          <>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Отмена
            </button>
            <button
              type="submit"
              form="product-form"
              className="button button--primary"
              disabled={saving}
            >
              {saving ? 'Сохраняем…' : editing ? 'Сохранить' : 'Добавить товар'}
            </button>
          </>
        )}
      >
        <form id="product-form" className="form" onSubmit={save}>
          {formError && <div className="form-error">{formError}</div>}

          <div className="form-grid">
            <Field
              label="Название"
              htmlFor="product-name"
              error={errors.name}
              className="form-grid__wide"
            >
              <input
                id="product-name"
                className="input"
                value={form.name}
                onChange={(event) => update('name', event.target.value)}
                placeholder="Молоко «Домик в деревне» 3,2%"
              />
            </Field>

            <Field label="Категория" htmlFor="product-category" error={errors.categoryId}>
              <select
                id="product-category"
                className="select"
                value={form.categoryId}
                onChange={(event) => update('categoryId', event.target.value)}
              >
                <option value="">Выберите категорию</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Единица измерения" htmlFor="product-unit">
              <input
                id="product-unit"
                className="input"
                value={form.unit}
                onChange={(event) => update('unit', event.target.value)}
                placeholder="1 л, 500 г, упаковка"
              />
            </Field>

            <Field label="Цена, ₽" htmlFor="product-price" error={errors.price}>
              <input
                id="product-price"
                className="input"
                type="number"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={(event) => update('price', event.target.value)}
                placeholder="129.90"
              />
            </Field>

            <Field label="Остаток, шт." htmlFor="product-stock" error={errors.stockQuantity}>
              <input
                id="product-stock"
                className="input"
                type="number"
                min="0"
                step="1"
                value={form.stockQuantity}
                onChange={(event) => update('stockQuantity', event.target.value)}
                placeholder="20"
              />
            </Field>

            <Field
              label="Ссылка на изображение"
              htmlFor="product-image"
              className="form-grid__wide"
              hint="Можно указать /images/products/milk.svg или внешний URL"
            >
              <input
                id="product-image"
                className="input"
                value={form.imageUrl}
                onChange={(event) => update('imageUrl', event.target.value)}
                placeholder="/images/products/milk.svg"
              />
            </Field>

            <Field label="Описание" htmlFor="product-description" className="form-grid__wide">
              <textarea
                id="product-description"
                className="input textarea"
                rows="3"
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="Краткое описание товара"
              />
            </Field>
          </div>

          <div className="product-form__bottom">
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(event) => update('isFeatured', event.target.checked)}
              />
              <span>
                Показывать в подборке «Популярное»
              </span>
            </label>

            <div className="product-form__preview">
              <ProductImage
                src={form.imageUrl || '/images/products/placeholder.svg'}
                alt="Предпросмотр"
              />
              <span>Предпросмотр</span>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? 'Снять товар с продажи?' : 'Вернуть товар в продажу?'}
        message={
          toggleTarget?.isActive
            ? `Товар «${toggleTarget.name}» перестанет отображаться в каталоге. История заказов сохранится.`
            : `Товар «${toggleTarget?.name}» снова появится в каталоге.`
        }
        confirmLabel={toggleTarget?.isActive ? 'Снять с продажи' : 'Вернуть в продажу'}
        tone={toggleTarget?.isActive ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={toggleActive}
        onClose={() => setToggleTarget(null)}
      />
    </div>
  );
}
