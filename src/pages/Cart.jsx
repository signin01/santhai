import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TLink, useNav } from '../components/Nav.jsx';
import Photo from '../components/Photo.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Rail from '../components/Rail.jsx';
import { FreeDeliveryBar } from '../components/CartDrawer.jsx';
import { useReveals, MaskTitle } from '../components/Reveals.jsx';
import { CartIcon, MinusIcon, PlusIcon, TrashIcon } from '../components/icons.jsx';
import { api, qs } from '../lib/api.js';
import { useCart } from '../lib/cart.jsx';
import { DELIVERY_FEE, deliveryFor, inr, productPath } from '../lib/format.js';
import { gsap, prefersReduced, refreshSoon } from '../lib/motion.js';
import { usePageTitle } from '../lib/title.js';

export default function Cart() {
  usePageTitle('Your cart');
  const cart = useCart();
  const { go } = useNav();
  const root = useRef(null);
  const [notice, setNotice] = useState(null);
  const [popular, setPopular] = useState([]);

  // Prices and stock may have changed since the items were added.
  useEffect(() => {
    if (!cart.lines.length) return undefined;
    const ac = new AbortController();
    api(`/products/by-slugs${qs({ slugs: cart.lines.map((l) => l.slug) })}`, { signal: ac.signal })
      .then((d) => {
        const alive = new Map(d.items.filter((p) => p.stock > 0).map((p) => [p.slug, p]));
        const gone = cart.lines.filter((l) => !alive.has(l.slug));
        const cut = cart.lines.filter((l) => alive.has(l.slug) && l.qty > Math.min(10, alive.get(l.slug).stock));
        const messages = [];
        if (gone.length) messages.push(`${gone.map((l) => l.name).join(', ')} ${gone.length === 1 ? 'is' : 'are'} sold out and was removed.`);
        if (cut.length) messages.push(`We lowered the quantity of ${cut.map((l) => l.name).join(', ')} to what is in stock.`);
        if (messages.length) setNotice(messages.join(' '));
        cart.sync(d.items);
      })
      .catch(() => {});
    return () => ac.abort();
    // Only on arrival: later edits are made by the shopper.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    api('/products?sort=popular&limit=10', { signal: ac.signal })
      .then((d) => setPopular(d.items))
      .catch(() => {});
    return () => ac.abort();
  }, []);

  useLayoutEffect(() => {
    if (prefersReduced() || !root.current) return undefined;
    const ctx = gsap.context(() => {
      if (root.current.querySelector('.cart-line')) {
        gsap.from('.cart-line', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.1, clearProps: 'transform,opacity' });
      }
      if (root.current.querySelector('.cart-summary')) {
        gsap.from('.cart-summary', { x: 40, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.2, clearProps: 'transform,opacity' });
      }
    }, root);
    refreshSoon(400);
    return () => ctx.revert();
  }, [cart.lines.length === 0]);

  useReveals(root, [popular.length]);

  const removeLine = (slug, el) => {
    if (prefersReduced() || !el) {
      cart.remove(slug);
      return;
    }
    gsap.to(el, {
      height: 0,
      opacity: 0,
      paddingBlock: 0,
      marginBlock: 0,
      duration: 0.45,
      ease: 'power3.inOut',
      onComplete: () => cart.remove(slug),
    });
  };

  const delivery = deliveryFor(cart.subtotal);
  const empty = cart.lines.length === 0;

  return (
    <div className="page wrap cart-page" ref={root}>
      <MaskTitle as="h1" className="page-title display">
        <span>{empty ? 'Your cart is empty' : `Your cart`}</span>
      </MaskTitle>

      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}

      {empty ? (
        <div className="empty empty-cart">
          <CartIcon width={56} height={56} />
          <h2>Nothing here yet</h2>
          <p>Add a few things you like and they will wait here until you are ready.</p>
          <TLink to="/shop" className="btn btn-primary btn-lg">
            Start shopping
          </TLink>
        </div>
      ) : (
        <div className="cart-grid">
          <ul className="cart-lines">
            {cart.lines.map((l) => (
              <li key={l.slug} className="cart-line">
                <TLink to={productPath(l)} className="cart-photo">
                  <Photo id={l.photo} alt="" size={640} sizes="140px" />
                </TLink>
                <div className="cart-info">
                  <p className="card-brand">{l.brand}</p>
                  <TLink to={productPath(l)} className="cart-name">
                    {l.name}
                  </TLink>
                  <p className="cart-each">
                    {inr(l.price)}
                    {l.mrp > l.price && <s>{inr(l.mrp)}</s>}
                  </p>
                  <div className="cart-controls">
                    <div className="stepper" aria-label={`Quantity for ${l.name}`}>
                      <button type="button" aria-label="Fewer" onClick={() => cart.setQty(l.slug, l.qty - 1)}>
                        <MinusIcon />
                      </button>
                      <span aria-live="polite">{l.qty}</span>
                      <button type="button" aria-label="More" onClick={() => cart.setQty(l.slug, l.qty + 1)} disabled={l.qty >= Math.min(10, l.stock ?? 10)}>
                        <PlusIcon />
                      </button>
                    </div>
                    <button type="button" className="text-btn" onClick={(e) => removeLine(l.slug, e.currentTarget.closest('.cart-line'))}>
                      <TrashIcon width={18} height={18} /> Remove
                    </button>
                  </div>
                </div>
                <p className="cart-total">{inr(l.price * l.qty)}</p>
              </li>
            ))}
          </ul>

          <aside className="cart-summary" aria-label="Order summary">
            <FreeDeliveryBar subtotal={cart.subtotal} />
            <dl className="sums">
              <div>
                <dt>
                  Subtotal ({cart.count} {cart.count === 1 ? 'item' : 'items'})
                </dt>
                <dd>{inr(cart.subtotal + cart.savings)}</dd>
              </div>
              {cart.savings > 0 && (
                <div className="sums-save">
                  <dt>You save</dt>
                  <dd>− {inr(cart.savings)}</dd>
                </div>
              )}
              <div>
                <dt>Delivery</dt>
                <dd>{delivery === 0 ? 'Free' : inr(DELIVERY_FEE)}</dd>
              </div>
              <div className="sums-total">
                <dt>Total</dt>
                <dd>{inr(cart.subtotal + delivery)}</dd>
              </div>
            </dl>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => go('/checkout')}>
              Go to checkout
            </button>
            <p className="fine">This is a demo store. No payment is taken and nothing is shipped.</p>
          </aside>
        </div>
      )}

      {popular.length > 0 && (
        <section className="cart-more" aria-labelledby="more-title">
          <MaskTitle className="h2">
            <span id="more-title">{empty ? 'Popular right now' : 'You might also like'}</span>
          </MaskTitle>
          <Rail label="popular products">
            {popular
              .filter((p) => !cart.lines.some((l) => l.slug === p.slug))
              .map((p) => (
                <ProductCard key={p.slug} product={p} reveal={false} sizes="280px" />
              ))}
          </Rail>
        </section>
      )}
    </div>
  );
}
