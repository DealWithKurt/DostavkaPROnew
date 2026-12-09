const rawBaseUrl = import.meta.env.VITE_API_URL || '';
const API_BASE = rawBaseUrl.replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export const getToken = () => localStorage.getItem('dp_token');

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const token = getToken();
  const headers = { Accept: 'application/json' };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Не удалось связаться с сервером. Проверьте подключение к сети.',
      0,
    );
  }

  let data = null;

  if (response.status !== 204) {
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = null;
      }
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event('dp:unauthorized'));
    }

    const message =
      data?.message ||
      (response.status === 403
        ? 'Недостаточно прав для выполнения операции.'
        : 'Не удалось выполнить запрос. Попробуйте ещё раз.');

    throw new ApiError(message, response.status, data);
  }

  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  put: (path, body) => request(path, { method: 'PUT', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  delete: (path) => request(path, { method: 'DELETE' }),
};

export function toQuery(params = {}) {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, value);
    }
  });

  const result = search.toString();
  return result ? `?${result}` : '';
}
