import { Minus, Plus } from 'lucide-react';

export default function QuantityControl({
  value,
  onChange,
  max = 99,
  min = 1,
  size = 'md',
  disabled = false,
  label = 'Количество',
}) {
  const decrease = () => {
    if (value > min) onChange(value - 1);
  };

  const increase = () => {
    if (value < max) onChange(value + 1);
  };

  return (
    <div className={`quantity quantity--${size}`} role="group" aria-label={label}>
      <button
        type="button"
        className="quantity__button"
        onClick={decrease}
        disabled={disabled || value <= min}
        aria-label="Уменьшить количество"
      >
        <Minus size={size === 'sm' ? 14 : 16} />
      </button>
      <span className="quantity__value" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="quantity__button"
        onClick={increase}
        disabled={disabled || value >= max}
        aria-label="Увеличить количество"
      >
        <Plus size={size === 'sm' ? 14 : 16} />
      </button>
    </div>
  );
}
