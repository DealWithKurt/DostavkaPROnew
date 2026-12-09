import { useEffect, useState } from 'react';

const FALLBACK = '/images/products/placeholder.svg';

export default function ProductImage({
  src,
  alt,
  className = '',
  eager = false,
}) {
  const [source, setSource] = useState(src || FALLBACK);

  useEffect(() => {
    setSource(src || FALLBACK);
  }, [src]);

  return (
    <img
      className={`product-image ${className}`}
      src={source}
      alt={alt || 'Товар'}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => {
        if (source !== FALLBACK) setSource(FALLBACK);
      }}
    />
  );
}
