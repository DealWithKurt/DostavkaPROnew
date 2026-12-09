import { Loader2 } from 'lucide-react';

export function PageLoader({ label = 'Загружаем данные…', full = false }) {
  return (
    <div className={`page-loader ${full ? 'page-loader--full' : ''}`}>
      <Loader2 className="spin" size={28} />
      <span>{label}</span>
    </div>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card product-card--skeleton" aria-hidden="true">
      <div className="skeleton skeleton--image" />
      <div className="product-card__body">
        <div className="skeleton skeleton--line skeleton--short" />
        <div className="skeleton skeleton--line" />
        <div className="skeleton skeleton--line skeleton--medium" />
        <div className="skeleton skeleton--price" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <div className="table-skeleton" aria-hidden="true">
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <div className="table-skeleton__row" key={rowIndex}>
          {Array.from({ length: columns }).map((_, columnIndex) => (
            <div className="skeleton skeleton--line" key={columnIndex} />
          ))}
        </div>
      ))}
    </div>
  );
}
