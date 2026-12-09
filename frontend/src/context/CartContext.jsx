import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'dp_cart_v2';

function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(parsed)
      ? parsed.filter(
          (item) =>
            item &&
            Number.isInteger(item.id) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0,
        )
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback(
    (product, quantity = 1) => {
      const stock = Number(product.stockQuantity ?? 0);

      if (stock <= 0) {
        return { ok: false, message: 'Товара нет в наличии' };
      }

      const existing = items.find((item) => item.id === product.id);
      const nextQuantity = (existing?.quantity || 0) + quantity;

      if (nextQuantity > stock) {
        return {
          ok: false,
          message: `В наличии только ${stock} ${product.unit || 'шт.'}`,
        };
      }

      setItems((current) => {
        const found = current.find((item) => item.id === product.id);

        if (found) {
          return current.map((item) =>
            item.id === product.id
              ? {
                  ...item,
                  ...toCartItem(product),
                  quantity: item.quantity + quantity,
                }
              : item,
          );
        }

        return [...current, { ...toCartItem(product), quantity }];
      });

      return { ok: true };
    },
    [items],
  );

  const updateQuantity = useCallback(
    (id, quantity) => {
      const item = items.find((entry) => entry.id === id);
      if (!item) return { ok: false };

      const next = Math.max(0, Number(quantity) || 0);

      if (next === 0) {
        setItems((current) => current.filter((entry) => entry.id !== id));
        return { ok: true };
      }

      if (next > item.stockQuantity) {
        return {
          ok: false,
          message: `В наличии только ${item.stockQuantity} ${item.unit || 'шт.'}`,
        };
      }

      setItems((current) =>
        current.map((entry) =>
          entry.id === id ? { ...entry, quantity: next } : entry,
        ),
      );

      return { ok: true };
    },
    [items],
  );

  const removeItem = useCallback((id) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const total = useMemo(
    () =>
      items.reduce(
        (sum, item) => sum + Number(item.price) * item.quantity,
        0,
      ),
    [items],
  );

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      total,
      count,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [items, total, count, addItem, updateQuantity, removeItem, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

function toCartItem(product) {
  return {
    id: product.id,
    name: product.name,
    price: Number(product.price),
    imageUrl: product.imageUrl,
    unit: product.unit,
    stockQuantity: Number(product.stockQuantity ?? 0),
  };
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart должен использоваться внутри CartProvider');
  return context;
}
