import { useEffect, useState } from 'react';
import { AlertTriangle, Bike, Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import { adminApi } from '../../api';
import Field from '../../components/Field';
import Modal from '../../components/Modal';
import ConfirmDialog from '../../components/ConfirmDialog';
import EmptyState from '../../components/EmptyState';
import { PageLoader } from '../../components/Skeleton';
import { useToast } from '../../context/ToastContext';
import { initials } from '../../utils/format';
import { validateCourier } from '../../utils/validation';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  isActive: true,
};

export default function CouriersPage() {
  const { toast } = useToast();
  const [couriers, setCouriers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const list = await adminApi.couriers();
        if (!cancelled) setCouriers(list);
      } catch (loadError) {
        if (!cancelled) setError(loadError.message || 'Не удалось загрузить курьеров');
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

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (courier) => {
    setEditing(courier);
    setForm({
      fullName: courier.fullName,
      email: courier.email,
      phone: courier.phone || '',
      password: '',
      isActive: courier.isActive,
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
    const validation = validateCourier({ ...form, id: editing?.id });
    setErrors(validation);

    if (Object.keys(validation).length > 0) return;

    setSaving(true);
    setFormError('');

    const payload = {
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || null,
      password: form.password || null,
      isActive: form.isActive,
    };

    try {
      if (editing) {
        await adminApi.updateCourier(editing.id, payload);
        toast('Данные курьера обновлены');
      } else {
        await adminApi.createCourier(payload);
        toast('Курьер добавлен');
      }

      setModalOpen(false);
      refresh();
    } catch (saveError) {
      setFormError(saveError.message || 'Не удалось сохранить курьера');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);

    try {
      await adminApi.deleteCourier(deleteTarget.id);
      toast('Курьер удалён или деактивирован');
      setDeleteTarget(null);
      refresh();
    } catch (deleteError) {
      toast(deleteError.message || 'Не удалось удалить курьера', 'error');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const statusOf = (courier) => {
    if (!courier.isActive) return { label: 'Неактивен', tone: 'neutral' };
    if (courier.hasActiveDelivery) return { label: 'В доставке', tone: 'delivery' };
    return { label: 'Свободен', tone: 'done' };
  };

  return (
    <div className="admin-page">
      <div className="admin-page-head">
        <div>
          <h1>Курьеры</h1>
          <p>Список сотрудников доставки и контроль занятости</p>
        </div>
        <button type="button" className="button button--primary" onClick={openCreate}>
          <Plus size={17} />
          Добавить курьера
        </button>
      </div>

      <div className="info-banner">
        <Bike size={20} />
        <div>
          <strong>Один курьер — одна активная доставка</strong>
          <span>
            После подтверждения доставки курьер автоматически становится доступен
            для нового назначения.
          </span>
        </div>
      </div>

      {loading ? (
        <PageLoader label="Загружаем курьеров…" />
      ) : error ? (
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
      ) : couriers.length === 0 ? (
        <EmptyState
          icon={<UserRound size={30} />}
          title="Курьеров пока нет"
          description="Добавьте сотрудника доставки, чтобы назначать на него заказы."
          action={
            <button type="button" className="button button--primary" onClick={openCreate}>
              Добавить курьера
            </button>
          }
        />
      ) : (
        <div className="courier-grid">
          {couriers.map((courier) => {
            const status = statusOf(courier);
            return (
              <article className={`courier-card ${!courier.isActive ? 'is-inactive' : ''}`} key={courier.id}>
                <div className="courier-card__top">
                  <span className="avatar avatar--lg">{initials(courier.fullName)}</span>
                  <div className="courier-card__identity">
                    <strong>{courier.fullName}</strong>
                    <span>{courier.email}</span>
                  </div>
                  <span className={`status status--${status.tone}`}>
                    <span className="status__dot" />
                    {status.label}
                  </span>
                </div>

                <div className="courier-card__details">
                  <div>
                    <span>Телефон</span>
                    <strong>{courier.phone || 'Не указан'}</strong>
                  </div>
                  <div>
                    <span>Выполнено доставок</span>
                    <strong>{courier.completedDeliveries}</strong>
                  </div>
                  <div>
                    <span>Активный заказ</span>
                    <strong>{courier.activeOrderId ? `№${courier.activeOrderId}` : '—'}</strong>
                  </div>
                </div>

                <div className="courier-card__actions">
                  <button
                    type="button"
                    className="button button--secondary button--sm"
                    onClick={() => openEdit(courier)}
                  >
                    <Pencil size={15} />
                    Редактировать
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button--danger"
                    onClick={() => setDeleteTarget(courier)}
                    disabled={courier.hasActiveDelivery}
                    title={
                      courier.hasActiveDelivery
                        ? 'Нельзя удалить курьера с активной доставкой'
                        : 'Удалить или деактивировать'
                    }
                    aria-label={`Удалить курьера ${courier.fullName}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={saving ? undefined : () => setModalOpen(false)}
        title={editing ? 'Редактирование курьера' : 'Новый курьер'}
        subtitle="Курьер входит в систему по email и паролю."
        size="md"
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
              form="courier-form"
              className="button button--primary"
              disabled={saving}
            >
              {saving ? 'Сохраняем…' : editing ? 'Сохранить' : 'Добавить курьера'}
            </button>
          </>
        )}
      >
        <form id="courier-form" className="form" onSubmit={save}>
          {formError && <div className="form-error">{formError}</div>}

          <div className="form-grid">
            <Field label="Имя и фамилия" htmlFor="courier-name" error={errors.fullName} className="form-grid__wide">
              <input
                id="courier-name"
                className="input"
                value={form.fullName}
                onChange={(event) => update('fullName', event.target.value)}
                placeholder="Дмитрий Волков"
              />
            </Field>

            <Field label="Email" htmlFor="courier-email" error={errors.email}>
              <input
                id="courier-email"
                className="input"
                type="email"
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
                placeholder="courier@example.com"
              />
            </Field>

            <Field label="Телефон" htmlFor="courier-phone" error={errors.phone}>
              <input
                id="courier-phone"
                className="input"
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
                placeholder="+7 (999) 123-45-67"
              />
            </Field>

            <Field
              label={editing ? 'Новый пароль' : 'Пароль'}
              htmlFor="courier-password"
              error={errors.password}
              hint={editing ? 'Оставьте пустым, чтобы не менять' : 'Не менее 6 символов'}
              className="form-grid__wide"
            >
              <input
                id="courier-password"
                className="input"
                type="password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder={editing ? 'Без изменений' : 'Пароль для входа'}
              />
            </Field>
          </div>

          {editing && (
            <label className="checkbox">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) => update('isActive', event.target.checked)}
              />
              <span>Учётная запись активна</span>
            </label>
          )}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Удалить курьера?"
        message={`Курьер «${deleteTarget?.fullName}» будет удалён. Если у него есть история доставок, учётная запись будет деактивирована, а история сохранится.`}
        confirmLabel="Удалить"
        tone="danger"
        loading={deleting}
        onConfirm={remove}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
