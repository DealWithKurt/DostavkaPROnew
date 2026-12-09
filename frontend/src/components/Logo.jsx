import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';

export default function Logo({ className = '', compact = false }) {
  return (
    <Link to="/" className={`logo ${className}`} aria-label="ДоставкаПро — на главную">
      <span className="logo__mark">
        <ShoppingBag size={22} strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="logo__text">
          Доставка<span>Про</span>
        </span>
      )}
    </Link>
  );
}
