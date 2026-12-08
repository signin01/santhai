import { compact, inr } from '../lib/format.js';

export function StarIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true">
      <path d="M10 1.8l2.4 5.2 5.7.6-4.2 3.9 1.2 5.6L10 14.2 4.9 17.1l1.2-5.6L1.9 7.6l5.7-.6z" fill="currentColor" />
    </svg>
  );
}

// The green rating badge, like "4.3 ★".
export function RatingPill({ value }) {
  return (
    <span className="rating-pill" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      {value.toFixed(1)}
      <StarIcon />
    </span>
  );
}

// Five stars, filled to the exact rating.
export function Stars({ value, size = '1.1rem' }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="stars" style={{ fontSize: size }} role="img" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      <span className="stars-base">{'★★★★★'}</span>
      <span className="stars-fill" style={{ width: `${pct}%` }}>
        {'★★★★★'}
      </span>
    </span>
  );
}

export function Price({ product, large = false }) {
  const off = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;
  return (
    <p className={`price${large ? ' price-lg' : ''}`}>
      <strong>{inr(product.price)}</strong>
      {off > 0 && (
        <>
          <s>{inr(product.mrp)}</s>
          <span className="price-off">{off}% off</span>
        </>
      )}
    </p>
  );
}

export const Count = ({ n }) => <span className="muted">({compact(n)})</span>;
