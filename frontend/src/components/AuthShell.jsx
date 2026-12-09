import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Truck, Wallet } from 'lucide-react';
import Logo from './Logo';

export default function AuthShell({ children, title, subtitle }) {
  return (
    <div className="auth-page">
      <div className="auth-page__visual">
        <div className="auth-page__visual-inner">
          <Link to="/" className="auth-back">
            <ArrowLeft size={17} />
            На главную
          </Link>

          <Logo className="auth-logo" />

          <div className="auth-promo">
            <h2>Продукты, которые приедут сами</h2>
            <p>
              Более 30 свежих товаров, удобная корзина и отслеживание заказа
              от сборки до вашей двери.
            </p>

            <div className="auth-promo__features">
              <div>
                <Truck size={20} />
                <span>Доставка от 25 минут</span>
              </div>
              <div>
                <ShieldCheck size={20} />
                <span>Свежесть и качество</span>
              </div>
              <div>
                <Wallet size={20} />
                <span>Честные цены</span>
              </div>
            </div>
          </div>

          <div className="auth-collage" aria-hidden="true">
            <img src="/images/products/apples.svg" alt="" />
            <img src="/images/products/cheese.svg" alt="" />
            <img src="/images/products/bread.svg" alt="" />
            <div className="auth-collage__note">
              <strong>25 мин</strong>
              <span>средняя доставка</span>
            </div>
          </div>

          <span className="auth-page__copyright">
            © {new Date().getFullYear()} ДоставкаПро
          </span>
        </div>
      </div>

      <div className="auth-page__form">
        <div className="auth-form">
          <div className="auth-form__head">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
