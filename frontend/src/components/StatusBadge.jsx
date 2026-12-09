import { orderStatusMeta, assignmentStatusMeta } from '../utils/format';

export default function StatusBadge({ status, kind = 'order', className = '' }) {
  const meta =
    (kind === 'assignment' ? assignmentStatusMeta : orderStatusMeta)[status] || {
      label: status || '—',
      tone: 'neutral',
    };

  return (
    <span className={`status status--${meta.tone} ${className}`}>
      <span className="status__dot" />
      {meta.label}
    </span>
  );
}
