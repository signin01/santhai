import { useEffect, useLayoutEffect, useRef } from 'react';
import { TLink, useNav } from './Nav.jsx';
import Photo from './Photo.jsx';
import { CartIcon, CloseIcon, MinusIcon, PlusIcon, TrashIcon } from './icons.jsx';
import { api, qs } from '../lib/api.js';
import { useCart } from '../lib/cart.jsx';
import { DELIVERY_FEE, FREE_DELIVERY_ABOVE, deliveryFor, inr } from '../lib/format.js';
import { gsap, lockScroll, prefersReduced } from '../lib/motion.js';

// The "free delivery" progress bar is used in the drawer and on the cart page.
export function FreeDeliveryBar({ subtotal }) {
  const bar = useRef(null);
  const pct = Math.min(100, (subtotal / FREE_DELIVERY_ABOVE) * 100);
  useLayoutEffect(() => {
    if (!bar.current) return;
    gsap.to(bar.current, { scaleX: pct / 100, duration: prefersReduced() ? 0 : 0.7, ease: 'power3.out' });
  }, [pct]);
  const left = FREE_DELIVERY_ABOVE - subtotal;
  return (
    <div className="freebar">
      <p>{subtotal >= FREE_DELIVERY_ABOVE ? 'Your order gets free delivery.' : `Add ${inr(left)} more for free delivery.`}</p>
      <div className="freebar-track">
        <span ref={bar} />
      </div>
    </div>
  );
}

export default function CartDrawer() {
  const cart = useCart();
  const { go } = useNav();
  const closeBtn = useRef(null);

  // Refresh prices and stock whenever the drawer opens.
  useEffect(() => {
    if (!cart.open || !cart.lines.length) return;
    api(`/products/by-slugs${qs({ slugs: cart.lines.map((l) => l.slug) })}`)
      .then((d) => cart.sync(d.items))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.open]);

  useEffect(() => {
    lockScroll(cart.open);
    if (cart.open) setTimeout(() => closeBtn.current?.focus(), 60);
    const onKey = (e) => e.key === 'Escape' && cart.setOpen(false);
    if (cart.open) window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      lockScroll(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.open]);

  const delivery = deliveryFor(cart.subtotal);
  const checkout = () => {
    cart.setOpen(false);
    go('/checkout');
  };

  return (
    <div className={`drawer${cart.open ? ' is-open' : ''}`} aria-hidden={!cart.open}>
      <div className="drawer-scrim" onClick={() => cart.setOpen(false)} />
      <aside className="drawer-panel" role="dialog" aria-label="Your cart" aria-modal="true">
        <div className="drawer-head">
          <h2>Your cart {cart.count > 0 && <span className="muted">({cart.count})</span>}</h2>
          <button type="button" className="icon-btn" aria-label="Close cart" onClick={() => cart.setOpen(false)} ref={closeBtn}>
            <CloseIcon />
          </button>
        </div>

        {cart.lines.length === 0 ? (
          <div className="drawer-empty">
            <CartIcon width={44} height={44} />
            <p>Your cart is empty.</p>
            <TLink to="/shop" className="btn btn-primary" onClick={() => cart.setOpen(false)}>
              Start shopping
            </TLink>
          </div>
        ) : (
          <>
            <FreeDeliveryBar subtotal={cart.subtotal} />
            <ul className="drawer-list" data-lenis-prevent>
              {cart.lines.map((l) => (
                <li key={l.slug} className="line">
                  <TLink to={`/product/${l.slug}`} className="line-photo" onClick={() => cart.setOpen(false)}>
                    <Photo id={l.photo} alt="" sizes="88px" />
                  </TLink>
                  <div className="line-info">
                    <TLink to={`/product/${l.slug}`} className="line-name" onClick={() => cart.setOpen(false)}>
                      {l.name}
                    </TLink>
                    <p className="line-price">{inr(l.price)}</p>
                    <div className="stepper" aria-label={`Quantity for ${l.name}`}>
                      <button type="button" aria-label="Fewer" onClick={() => cart.setQty(l.slug, l.qty - 1)}>
                        <MinusIcon />
                      </button>
                      <span aria-live="polite">{l.qty}</span>
                      <button type="button" aria-label="More" onClick={() => cart.setQty(l.slug, l.qty + 1)} disabled={l.qty >= Math.min(10, l.stock ?? 10)}>
                        <PlusIcon />
                      </button>
                    </div>
                  </div>
                  <button type="button" className="icon-btn line-remove" aria-label={`Remove ${l.name}`} onClick={() => cart.remove(l.slug)}>
                    <TrashIcon />
                  </button>
                </li>
              ))}
            </ul>
            <div className="drawer-foot">
              <dl className="sums">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{inr(cart.subtotal)}</dd>
                </div>
                <div>
                  <dt>Delivery</dt>
                  <dd>{delivery === 0 ? 'Free' : inr(DELIVERY_FEE)}</dd>
                </div>
                <div className="sums-total">
                  <dt>Total</dt>
                  <dd>{inr(cart.subtotal + delivery)}</dd>
                </div>
              </dl>
              <button type="button" className="btn btn-primary btn-block" onClick={checkout}>
                Checkout
              </button>
              <TLink to="/cart" className="btn btn-ghost btn-block" onClick={() => cart.setOpen(false)}>
                View full cart
              </TLink>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
