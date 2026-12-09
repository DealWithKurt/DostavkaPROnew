import { Link } from 'react-router-dom';
import { Clock3, Mail, MapPin, Phone, Send } from 'lucide-react';
import Logo from './Logo';

const CATEGORY_LINKS = [
  'Молочные продукты',
  'Овощи и фрукты',
  'Мясо и птица',
  'Напитки',
  'Бакалея',
  'Сладости',
];

export default function Footer() {
  return (
    <footer className="footer" id="contacts">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo />
          <p className="footer__tagline">
            Продукты, напитки и всё необходимое — с доставкой на дом.
            Собираем заказ свежим и привозим вовремя.
          </p>
          <div className="footer__socials">
            <a href="https://t.me" aria-label="Telegram" className="social">
              <Send size={18} />
            </a>
            <a href="mailto:hello@dostavkapro.ru" aria-label="Написать письмо" className="social">
              <Mail size={18} />
            </a>
          </div>
        </div>

        <div className="footer__column">
          <h3>Каталог</h3>
          {CATEGORY_LINKS.map((category) => (
            <Link key={category} to="/catalog">
              {category}
            </Link>
          ))}
        </div>

        <div className="footer__column">
          <h3>Покупателям</h3>
          <Link to="/#delivery">Доставка и оплата</Link>
          <Link to="/profile">Мои заказы</Link>
          <Link to="/cart">Корзина</Link>
          <Link to="/login">Вход и регистрация</Link>
        </div>

        <div className="footer__column footer__contacts">
          <h3>Контакты</h3>
          <a href="tel:88005553535" className="footer__contact">
            <Phone size={16} />
            8 800 555-35-35
          </a>
          <a href="mailto:hello@dostavkapro.ru" className="footer__contact">
            <Mail size={16} />
            hello@dostavkapro.ru
          </a>
          <span className="footer__contact">
            <MapPin size={16} />
            Москва, ул. Тверская, 12
          </span>
          <span className="footer__contact">
            <Clock3 size={16} />
            Ежедневно с 08:00 до 23:00
          </span>
        </div>
      </div>

      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} ДоставкаПро. Учебный проект.</span>
        <div className="footer__payments" aria-label="Способы оплаты">
          <span>Мир</span>
          <span>Visa</span>
          <span>Mastercard</span>
          <span>При получении</span>
        </div>
      </div>
    </footer>
  );
}
