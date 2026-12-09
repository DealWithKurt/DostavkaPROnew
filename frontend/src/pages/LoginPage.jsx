import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { validateLogin } from '../utils/validation';

const roleHome = {
  'Сотрудник': '/admin',
  'Курьер': '/courier',
  'Покупатель': '/profile',
};

const DEMO_ACCOUNTS = [
  { label: 'Покупатель', email: 'customer@dostavkapro.ru', password: 'Customer123!' },
  { label: 'Сотрудник', email: 'admin@dostavkapro.ru', password: 'Admin123!' },
  { label: 'Курьер', email: 'courier@dostavkapro.ru', password: 'Courier123!' },
];

export default function LoginPage() {
  const { user, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setApiError('');
  }, [form.email, form.password]);

  if (user) {
    return <Navigate to={from || roleHome[user.role] || '/'} replace />;
  }

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const validation = validateLogin(form);
    setErrors(validation);

    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    setApiError('');

    try {
      const currentUser = await signIn(form.email.trim(), form.password);
      const target =
        from ||
        (currentUser.role === 'Сотрудник'
          ? '/admin'
          : currentUser.role === 'Курьер'
            ? '/courier'
            : '/profile');
      navigate(target, { replace: true });
    } catch (error) {
      setApiError(error.message || 'Не удалось войти');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="С возвращением!"
      subtitle="Войдите, чтобы оформлять заказы и следить за доставкой."
    >
      <form className="auth-form__body" onSubmit={submit} noValidate>
        <Field label="Email" htmlFor="login-email" error={errors.email}>
          <input
            id="login-email"
            className="input"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            placeholder="you@example.com"
          />
        </Field>

        <Field label="Пароль" htmlFor="login-password" error={errors.password}>
          <div className="input-with-eye">
            <input
              id="login-password"
              className="input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              placeholder="Введите пароль"
            />
            <button
              type="button"
              className="icon-button icon-button--sm input-eye"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Скрыть пароль' : 'Показать пароль'}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>

        {apiError && <div className="form-error">{apiError}</div>}

        <button
          type="submit"
          className="button button--primary button--lg button--block"
          disabled={submitting}
        >
          {submitting ? 'Входим…' : (
            <>
              <LogIn size={18} />
              Войти
            </>
          )}
        </button>

        <p className="auth-switch">
          Нет аккаунта?{' '}
          <Link to="/register" state={{ from }}>
            Зарегистрироваться
          </Link>
        </p>

        <div className="demo-accounts">
          <div className="demo-accounts__head">
            <span>Демо-доступ для проверки</span>
            <span className="demo-accounts__hint">нажмите, чтобы подставить</span>
          </div>
          <div className="demo-accounts__grid">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                className="demo-account"
                onClick={() => {
                  setForm({ email: account.email, password: account.password });
                  setErrors({});
                  setApiError('');
                }}
              >
                <strong>{account.label}</strong>
                <span>{account.email}</span>
              </button>
            ))}
          </div>
        </div>
      </form>
    </AuthShell>
  );
}
