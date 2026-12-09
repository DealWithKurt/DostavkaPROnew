import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus, ShoppingCart } from 'lucide-react';
import ProductImage from './ProductImage';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../utils/format';

export default function ProductCard({ product }) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const { user } = useAuth();
  const [added, setAdded] = useState(false);

  const canBuy = !user || user.role === 'Покупатель';
  const outOfStock = Number(product.stockQuantity) <= 0;
  const lowStock = product.stockQuantity > 0 && product.stockQuantity <= 5;

  const handleAdd = () => {
    if (!canBuy || outOfStock) return;

    const result = addItem(product, 1);

    if (!result.ok) {
      toast(result.message, 'error');
      return;
    }

    setAdded(true);
    window.setTimeout(() => setAdded(false), 1100);
    toast(`«${product.name}» в корзине`);
  };

  return (
    <article className={`product-card ${product.isFeatured ? 'product-card--featured' : ''}`}>
      <Link
        to={`/product/${product.id}`}
        className="product-card__media"
        aria-label={`Открыть товар «${product.name}»`}
      >
        <ProductImage src={product.imageUrl} alt={product.name} />
        <div className="product-card__badges">
          {product.isFeatured && <span className="badge badge--accent">Хит</span>}
          {lowStock && <span className="badge badge--warning">Осталось мало</span>}
          {outOfStock && <span className="badge badge--muted">Нет в наличии</span>}
        </div>
      </Link>

      <div className="product-card__body">
        <span className="product-card__category">{product.categoryName}</span>
        <Link to={`/product/${product.id}`} className="product-card__name">
          {product.name}
        </Link>
        <span className="product-card__unit">{product.unit}</span>

        <div className="product-card__footer">
          <div className="product-card__price">
            <strong>{formatPrice(product.price)}</strong>
            {!outOfStock && (
              <span className={lowStock ? 'stock stock--low' : 'stock'}>
                {lowStock ? `Осталось ${product.stockQuantity}` : 'В наличии'}
              </span>
            )}
          </div>

          <button
            type="button"
            className={`add-button ${added ? 'is-added' : ''}`}
            onClick={handleAdd}
            disabled={!canBuy || outOfStock}
            title={
              !canBuy
                ? 'Добавление в корзину доступно покупателям'
                : outOfStock
                  ? 'Товар закончился'
                  : 'Добавить в корзину'
            }
            aria-label={`Добавить «${product.name}» в корзину`}
          >
            {added ? <Check size={19} /> : outOfStock ? <ShoppingCart size={18} /> : <Plus size={20} />}
          </button>
        </div>
      </div>
    </article>
  );
}
