import { useEffect, useState } from 'react';
import { FolderPlus, Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { adminApi } from '../../api';
import Field from '../../components/Field';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Skeleton';
import { useToast } from '../../context/ToastContext';
import { getCategoryMeta } from '../../utils/categories';

export default function CategoriesPage() {
  const { toast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      setCategories(await adminApi.categories());
    } catch (loadError) {
      setError(loadError.message || 'Не удалось загрузить категории');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setFieldError('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setName(category.name);
    setFieldError('');
    setFormError('');
    setModalOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    const value = name.trim();

    if (value.length < 2) {
      setFieldError('Название должно содержать не менее 2 символов');
      return;
    }

    setSaving(true);
    setFormError('');

    try {
      if (editing) {
        await adminApi.updateCategory(editing.id, value);
        toast('Категория обновлена');
      } else {
        await adminApi.createCategory(value);
        toast('Категория создана');
      }

      setModalOpen(false);
      load();
    } catch (saveError) {
      setFormError(saveError.message || 'Не удалось сохранить категорию');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      await adminApi.deleteCategory(deleteTarget.id);
      toast('Категория удалена');
      setDeleteTarget(null);
      load();
    } catch (deleteError) {
      toast(deleteError.message || 'Не удалось удалить категорию', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Категории</h1>
          <p>Группы товаров в каталоге</p>
        </div>
        <button type="button" className="button button--primary" onClick={openCreate}>
          <Plus size={17} />
          Новая категория
        </button>
      </div>

      {loading ? (
        <PageLoader label="Загружаем категории…" />
      ) : error ? (
        <EmptyState
          icon={<Tag size={28} />}
          title="Не удалось загрузить категории"
          description={error}
          action={
            <button type="button" className="button button--primary" onClick={load}>
              Повторить
            </button>
          }
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<FolderPlus size={30} />}
          title="Категорий пока нет"
          description="Создайте первую категорию, чтобы добавлять в неё товары."
          action={
            <button type="button" className="button button--primary" onClick={openCreate}>
              Создать категорию
            </button>
          }
        />
      ) : (
        <div className="category-admin-grid">
          {categories.map((category) => {
            const meta = getCategoryMeta(category.name);
            return (
              <article className={`category-admin category-admin--${meta.tone}`} key={category.id}>
                <div className="category-admin__head">
                  <span className="category-admin__emoji">{meta.emoji}</span>
                  <div className="category-admin__actions">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => openEdit(category)}
                      title="Редактировать"
                      aria-label={`Редактировать «${category.name}»`}
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      type="button"
                      className="icon-button icon-button--danger"
                      onClick={() => setDeleteTarget(category)}
                      title="Удалить"
                      aria-label={`Удалить «${category.name}»`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>
                <h3>{category.name}</h3>
                <span className="category-admin__count">
                  {category.productsCount}{' '}
                  {category.productsCount === 1 ? 'товар' : 'товаров'}
                </span>
                <div className="category-admin__bar">
                  <span style={{ width: `${Math.min(100, category.productsCount * 8)}%` }} />
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={saving ? undefined : () => setModalOpen(false)}
        title={editing ? 'Редактирование категории' : 'Новая категория'}
        subtitle="Название категории отображается в каталоге и фильтрах."
        size="sm"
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
              form="category-form"
              className="button button--primary"
              disabled={saving}
            >
              {saving ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </>
        )}
      >
        <form id="category-form" className="form" onSubmit={save}>
          {formError && <div className="form-error">{formError}</div>}
          <Field label="Название" htmlFor="category-name" error={fieldError}>
            <input
              id="category-name"
              className="input"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setFieldError('');
                setFormError('');
              }}
              placeholder="Например, «Заморозка»"
              autoFocus
            />
          </Field>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить категорию?"
        message={
          deleteTarget?.productsCount > 0
            ? `В категории «${deleteTarget.name}» есть товары. Удалить её можно только после переноса или удаления товаров.`
            : `Категория «${deleteTarget?.name}» будет удалена без возможности восстановления.`
        }
        confirmLabel="Удалить"
        tone="danger"
        loading={deleting}
        onConfirm={remove}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
