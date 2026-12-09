import { Navigate, Route, Routes } from 'react-router-dom';
import SiteLayout from './components/SiteLayout';
import AdminLayout from './components/AdminLayout';
import CourierLayout from './components/CourierLayout';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';

import HomePage from './pages/HomePage';
import CatalogPage from './pages/CatalogPage';
import ProductPage from './pages/ProductPage';
import CartPage from './pages/CartPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

import DashboardPage from './pages/admin/DashboardPage';
import ProductsPage from './pages/admin/ProductsPage';
import CategoriesPage from './pages/admin/CategoriesPage';
import OrdersPage from './pages/admin/OrdersPage';
import CouriersPage from './pages/admin/CouriersPage';
import AssignmentsPage from './pages/admin/AssignmentsPage';

import CourierDashboardPage from './pages/courier/CourierDashboardPage';
import CourierHistoryPage from './pages/courier/CourierHistoryPage';

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<SiteLayout />}>
          <Route index element={<HomePage />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="product/:id" element={<ProductPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route
            path="profile"
            element={(
              <ProtectedRoute roles={['Покупатель']}>
                <ProfilePage />
              </ProtectedRoute>
            )}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        <Route
          path="admin"
          element={(
            <ProtectedRoute roles={['Сотрудник']}>
              <AdminLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="couriers" element={<CouriersPage />} />
          <Route path="assignments" element={<AssignmentsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>

        <Route
          path="courier"
          element={(
            <ProtectedRoute roles={['Курьер']}>
              <CourierLayout />
            </ProtectedRoute>
          )}
        >
          <Route index element={<CourierDashboardPage />} />
          <Route path="history" element={<CourierHistoryPage />} />
          <Route path="*" element={<Navigate to="/courier" replace />} />
        </Route>
      </Routes>
    </>
  );
}
