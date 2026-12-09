import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="container not-found">
      <span className="not-found__code">404</span>
      <h1>Страница не найдена</h1>
      <p>
        Возможно, страница была удалена или вы перешли по неверной ссылке.
        Давайте вернёмся к продуктам.
      </p>
      <div className="not-found__actions">
        <Link to="/" className="button button--primary">
          <Home size={17} />
          На главную
        </Link>
        <Link to="/catalog" className="button button--secondary">
          <Search size={17} />
          В каталог
        </Link>
      </div>
    </div>
  );
}
