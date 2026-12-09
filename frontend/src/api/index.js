import { api, toQuery } from './client';

export const authApi = {
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),
  register: (fullName, email, password) =>
    api.post('/api/auth/register', { fullName, email, password }),
  me: () => api.get('/api/me'),
};

export const catalogApi = {
  categories: () => api.get('/api/categories'),
  products: (params = {}) => api.get(`/api/products${toQuery(params)}`),
  product: (id) => api.get(`/api/products/${id}`),
};

export const ordersApi = {
  create: (payload) => api.post('/api/orders', payload),
  my: () => api.get('/api/orders/my'),
  get: (id) => api.get(`/api/orders/${id}`),
};

export const adminApi = {
  stats: () => api.get('/api/admin/stats'),

  products: (params = {}) => api.get(`/api/admin/products${toQuery(params)}`),
  product: (id) => api.get(`/api/admin/products/${id}`),
  createProduct: (payload) => api.post('/api/admin/products', payload),
  updateProduct: (id, payload) => api.put(`/api/admin/products/${id}`, payload),
  setProductActive: (id, isActive) =>
    api.patch(`/api/admin/products/${id}/active`, { isActive }),
  deleteProduct: (id) => api.delete(`/api/admin/products/${id}`),

  categories: () => api.get('/api/admin/categories'),
  createCategory: (name) => api.post('/api/admin/categories', { name }),
  updateCategory: (id, name) => api.put(`/api/admin/categories/${id}`, { name }),
  deleteCategory: (id) => api.delete(`/api/admin/categories/${id}`),

  orders: (params = {}) => api.get(`/api/admin/orders${toQuery(params)}`),
  order: (id) => api.get(`/api/admin/orders/${id}`),
  setOrderStatus: (id, status) =>
    api.patch(`/api/admin/orders/${id}/status`, { status }),

  couriers: () => api.get('/api/admin/couriers'),
  availableCouriers: () => api.get('/api/admin/couriers/available'),
  createCourier: (payload) => api.post('/api/admin/couriers', payload),
  updateCourier: (id, payload) => api.put(`/api/admin/couriers/${id}`, payload),
  deleteCourier: (id) => api.delete(`/api/admin/couriers/${id}`),

  assignments: () => api.get('/api/admin/assignments'),
  assign: (orderId, courierId) =>
    api.post('/api/admin/assignments', { orderId, courierId }),
};

export const courierApi = {
  assignments: () => api.get('/api/courier/assignments'),
  complete: (assignmentId) =>
    api.patch(`/api/courier/assignments/${assignmentId}/delivered`),
};
