export const formatPrice = (value) => {
  const number = Number(value) || 0;
  return `${number.toLocaleString('ru-RU', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} \u20BD`;
};

export const formatNumber = (value) =>
  Number(value || 0).toLocaleString('ru-RU');

export const formatDate = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

export const formatShortDate = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
};

export const formatTime = (value) => {
  if (!value) return '';
  return new Intl.DateTimeFormat('ru-RU', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

export const pluralize = (count, one, few, many) => {
  const abs = Math.abs(count) % 100;
  const last = abs % 10;

  if (abs > 10 && abs < 20) return many;
  if (last > 1 && last < 5) return few;
  if (last === 1) return one;
  return many;
};

export const orderStatusMeta = {
  'Новый': { label: 'Новый', tone: 'new' },
  'Собран': { label: 'Собран', tone: 'collected' },
  'Передан курьеру': { label: 'В пути', tone: 'delivery' },
  'Доставлен': { label: 'Доставлен', tone: 'done' },
  'Отменён': { label: 'Отменён', tone: 'cancelled' },
};

export const assignmentStatusMeta = {
  'Назначен': { label: 'В работе', tone: 'delivery' },
  'Доставлен': { label: 'Доставлен', tone: 'done' },
  'Отменён': { label: 'Отменён', tone: 'cancelled' },
};

export const ORDER_STATUSES = [
  'Новый',
  'Собран',
  'Передан курьеру',
  'Доставлен',
  'Отменён',
];

export const isToday = (value) => {
  if (!value) return false;
  const date = new Date(value);
  const now = new Date();
  return (
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear()
  );
};

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
