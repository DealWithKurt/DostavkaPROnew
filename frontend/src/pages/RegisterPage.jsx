import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import AuthShell from '../components/AuthShell';
import Field from '../components/Field';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateRegister } from '../utils/validation';

export default function RegisterPage() {
  const { user, signUp } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (user) {
    return <Navigate to="/profile" replace />;
  }

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setApiError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    const validation = validateRegister(form);
    setErrors(validation);

    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    setApiError('');

    try {
      await signUp(form.fullName.trim(), form.email.trim(), form.password);
      toast('Добро пожаловать в ДоставкаПро!');
      navigate(from || '/profile', { replace: true });
    } catch (error) {
      setApiError(error.message || 'Не удалось зарегистрироваться');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Создайте аккаунт"
      subtitle="Регистрация покупателя занимает меньше минуты."
    >
      <form className="auth-form__body" onSubmit={submit} noValidate>
        <Field label="Имя и фамилия" htmlFor="register-name" error={errors.fullName}>
          <input
            id="register-name"
            className="input"
            autoComplete="name"
            value={form.fullName}
            onChange={(event) => update('fullName', event.target.value)}
            placeholder="Анна Смирнова"
          />
        </Field>

        <Field label="Email" htmlFor="register-email" error={errors.email}>
          <input
            id="register-email"
            className="input"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(event) => update('email', event.target.value)}
            placeholder="you@example.com"
          />
        </Field>

        <div className="field-row">
          <Field label="Пароль" htmlFor="register-password" error={errors.password}>
            <div className="input-with-eye">
              <input
                id="register-password"
                className="input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={(event) => update('password', event.target.value)}
                placeholder="Не менее 6 символов"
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

          <Field
            label="Повторите пароль"
            htmlFor="register-confirm"
            error={errors.confirmPassword}
          >
            <input
              id="register-confirm"
              className="input"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(event) => update('confirmPassword', event.target.value)}
              placeholder="Ещё раз"
            />
          </Field>
        </div>

        {apiError && <div className="form-error">{apiError}</div>}

        <button
          type="submit"
          className="button button--primary button--lg button--block"
          disabled={submitting}
        >
          {submitting ? 'Создаём аккаунт…' : (
            <>
              <UserPlus size={18} />
              Зарегистрироваться
            </>
          )}
        </button>

        <p className="auth-switch">
          Уже есть аккаунт?{' '}
          <Link to="/login" state={{ from }}>
            Войти
          </Link>
        </p>

        <p className="auth-legal">
          Регистрируясь, вы соглашаетесь с правилами сервиса и обработкой
          персональных данных. Аккаунт создаётся с ролью «Покупатель».
        </p>
      </form>
    </AuthShell>
  );
}
