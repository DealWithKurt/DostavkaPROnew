import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  title = 'Подтвердите действие',
  message,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  tone = 'primary',
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      size="sm"
      footer={(
        <>
          <button
            type="button"
            className="button button--ghost"
            onClick={onClose}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`button ${tone === 'danger' ? 'button--danger' : 'button--primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Выполняем…' : confirmLabel}
          </button>
        </>
      )}
    >
      <div className="confirm">
        <span className={`confirm__icon confirm__icon--${tone}`}>
          <AlertTriangle size={22} />
        </span>
        <p className="confirm__text">{message}</p>
      </div>
    </Modal>
  );
}
