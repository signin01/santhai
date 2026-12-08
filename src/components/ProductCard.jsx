import { useRef } from 'react';
import { TLink } from './Nav.jsx';
import Photo from './Photo.jsx';
import { Count, Price, RatingPill } from './bits.jsx';
import { useCart } from '../lib/cart.jsx';
import { flyToCart } from '../lib/fly.js';
import { productPath } from '../lib/format.js';

export default function ProductCard({ product, reveal = true, sizes }) {
  const cart = useCart();
  const ref = useRef(null);
  const soldOut = product.stock <= 0;

  const add = () => {
    cart.add(product, 1);
    flyToCart(ref.current?.querySelector('img'));
  };

  return (
    <article className="card" ref={ref} data-reveal={reveal ? '' : undefined} data-flip-id={product.slug}>
      <TLink to={productPath(product)} className="card-link" aria-label={`${product.name}, ${product.price} rupees`}>
        <div className="card-media">
          <Photo id={product.photo} alt="" sizes={sizes} />
          {product.discountPct >= 10 && <span className="tag">{product.discountPct}% off</span>}
          {soldOut && <span className="sold-out">Sold out</span>}
        </div>
        <div className="card-body">
          <p className="card-brand">{product.brand}</p>
          <h3 className="card-name">{product.name}</h3>
          <div className="card-meta">
            <RatingPill value={product.rating} />
            <Count n={product.ratingCount} />
          </div>
          <Price product={product} />
          {!soldOut && product.stock < 10 && <p className="low">Only {product.stock} left</p>}
        </div>
      </TLink>
      {!soldOut && (
        <button type="button" className="card-add" onClick={add}>
          Add to cart
        </button>
      )}
    </article>
  );
}
