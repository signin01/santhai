import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { TLink } from '../components/Nav.jsx';
import Photo from '../components/Photo.jsx';
import { MaskTitle } from '../components/Reveals.jsx';
import { CheckIcon } from '../components/icons.jsx';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { deliveryWindow, inr, productPath, when } from '../lib/format.js';
import { gsap, prefersReduced } from '../lib/motion.js';
import { usePageTitle } from '../lib/title.js';
import '../styles/pay.css';

const STEPS = [
  ['placed', 'Order placed'],
  ['packed', 'Packed'],
  ['shipped', 'Shipped'],
  ['out_for_delivery', 'Out for delivery'],
  ['delivered', 'Delivered'],
];
const PAYMENT = { cod: 'Pay on delivery', upi: 'UPI (test)', card: 'Card (test)', netbanking: 'Net banking (test)', wallet: 'Wallet (test)' };
const shortId = (id) => id.slice(-6).toUpperCase();

// Says whether the order is paid for, and shows the payment reference when there is one.
function PayLine({ order }) {
  const p = order.payment;
  if (!p) return null;
  if (p.status === 'cod') {
    return (
      <p className="pay-line">
        <span className="pay-chip is-wait">To pay on delivery</span>
      </p>
    );
  }
  if (p.status !== 'paid') return null;
  return (
    <p className="pay-line">
      <span className="pay-chip">Paid</span>
      {p.reference && <span className="pay-ref">Payment ID {p.reference}</span>}
    </p>
  );
}

function Tracker({ status }) {
  const at = Math.max(0, STEPS.findIndex(([k]) => k === status));
  return (
    <ol className="tracker" aria-label={`Order status: ${STEPS[at][1]}`}>
      <span className="tracker-fill" style={{ width: `${(at / (STEPS.length - 1)) * 80}%` }} aria-hidden="true" />
      {STEPS.map(([key, label], i) => (
        <li key={key} className={i < at ? 'is-done' : i === at ? 'is-now' : ''}>
          <span className="tracker-dot" aria-hidden="true">
            {i <= at && <CheckIcon width={14} height={14} />}
          </span>
          <span className="tracker-label">{label}</span>
        </li>
      ))}
    </ol>
  );
}

function Items({ items }) {
  return (
    <ul className="order-items">
      {items.map((it) => (
        <li key={it.slug}>
          <TLink to={productPath(it)} className="order-thumb">
            <Photo id={it.photo} alt="" size={640} sizes="72px" />
          </TLink>
          <div>
            <TLink to={productPath(it)} className="order-name">
              {it.name}
            </TLink>
            <p className="muted">
              {it.qty} × {inr(it.price)}
            </p>
          </div>
          <strong>{inr(it.price * it.qty)}</strong>
        </li>
      ))}
    </ul>
  );
}

export function Orders() {
  usePageTitle('Your orders');
  const { user, ready } = useAuth();
  const root = useRef(null);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    let stop = false;
    const load = () =>
      api('/orders')
        .then((d) => !stop && setOrders(d.orders))
        .catch((e) => !stop && setError(e));
    load();
    // The demo moves orders along on its own, so look again every little while.
    const t = setInterval(load, 15000);
    return () => {
      stop = true;
      clearInterval(t);
    };
  }, [user]);

  useLayoutEffect(() => {
    if (!orders || prefersReduced() || !root.current) return undefined;
    const ctx = gsap.context(() => {
      if (root.current.querySelector('.order')) {
        gsap.from('.order', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.09, clearProps: 'transform,opacity' });
      }
    }, root);
    return () => ctx.revert();
  }, [orders === null]);

  if (!ready) return <div className="page wrap" aria-busy="true" />;
  if (!user) return <Navigate to="/login?next=/orders" replace />;

  return (
    <div className="page wrap orders" ref={root}>
      <MaskTitle as="h1" className="page-title display">
        <span>Your orders</span>
      </MaskTitle>
      {error && !orders && <p className="notice notice-error">{error.message}</p>}
      {!orders && !error && <div className="skeleton orders-skel" aria-busy="true" />}
      {orders?.length === 0 && (
        <div className="empty">
          <h2>No orders yet</h2>
          <p>When you place an order it will show up here, and you can follow it along.</p>
          <TLink to="/shop" className="btn btn-primary btn-lg">
            Start shopping
          </TLink>
        </div>
      )}
      <div className="order-list">
        {orders?.map((o) => (
          <article key={o.id} className="order">
            <header className="order-head">
              <div>
                <h2>Order {shortId(o.id)}</h2>
                <p className="muted">Placed {when(o.payment?.paidAt ?? o.createdAt)}</p>
                <PayLine order={o} />
              </div>
              <div className="order-total">
                <strong>{inr(o.total)}</strong>
                <span className="muted">{PAYMENT[o.paymentMethod]}</span>
              </div>
            </header>
            <Tracker status={o.status} />
            <Items items={o.items} />
            <details className="order-more">
              <summary>Delivery address and bill</summary>
              <div className="order-more-grid">
                <address>
                  <strong>{o.address.name}</strong>
                  <br />
                  {o.address.line1}
                  {o.address.line2 ? `, ${o.address.line2}` : ''}
                  <br />
                  {o.address.city}, {o.address.state} {o.address.pincode}
                  <br />
                  Mobile {o.address.phone}
                </address>
                <dl className="sums">
                  <div>
                    <dt>Subtotal</dt>
                    <dd>{inr(o.subtotal)}</dd>
                  </div>
                  <div>
                    <dt>Delivery</dt>
                    <dd>{o.delivery === 0 ? 'Free' : inr(o.delivery)}</dd>
                  </div>
                  <div className="sums-total">
                    <dt>Total</dt>
                    <dd>{inr(o.total)}</dd>
                  </div>
                </dl>
              </div>
            </details>
          </article>
        ))}
      </div>
      {orders?.length > 0 && <p className="fine">This is a demo store. Orders move along on their own every few minutes so you can see how tracking looks. Nothing is shipped.</p>}
    </div>
  );
}

const BURST = ['#ffb400', '#d7263d', '#2747e8', '#0f7b4f'];

export function OrderDone() {
  usePageTitle('Order placed');
  const { id } = useParams();
  const { user, ready } = useAuth();
  const root = useRef(null);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    const ac = new AbortController();
    api(`/orders/${id}`, { signal: ac.signal })
      .then((d) => setOrder(d.order))
      .catch((e) => e.name !== 'AbortError' && setError(e));
    return () => ac.abort();
  }, [id, user]);

  // The ring draws itself, the tick follows, then little pieces of colour fly outwards.
  useLayoutEffect(() => {
    if (!order || prefersReduced() || !root.current) return undefined;
    const ctx = gsap.context(() => {
      const ring = root.current.querySelector('.dm-ring');
      const tick = root.current.querySelector('.dm-tick');
      const ringLen = ring.getTotalLength();
      const tickLen = tick.getTotalLength();
      gsap.set(ring, { strokeDasharray: ringLen, strokeDashoffset: ringLen });
      gsap.set(tick, { strokeDasharray: tickLen, strokeDashoffset: tickLen });
      const bits = gsap.utils.toArray('.dm-bit');
      gsap.set(bits, { transformOrigin: '50% 50%', scale: 0, x: 0, y: 0 });
      const tl = gsap.timeline({ delay: 0.15 });
      tl.to(ring, { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' })
        .to(tick, { strokeDashoffset: 0, duration: 0.45, ease: 'power2.out' }, '-=0.1')
        .fromTo('.done-mark', { scale: 0.92 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.5)' }, '-=0.35');
      bits.forEach((b, i) => {
        const angle = (i / bits.length) * Math.PI * 2 + (i % 2 ? 0.12 : -0.08);
        const dist = 80 + (i % 3) * 18;
        tl.to(b, { scale: 1, duration: 0.15 }, 0.95).to(b, { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, rotate: i * 40, duration: 0.9, ease: 'power3.out' }, 0.95).to(b, { opacity: 0, scale: 0.4, duration: 0.45, ease: 'power1.in' }, 1.45);
      });
      gsap.from('.done-copy > *', { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.7, clearProps: 'transform,opacity' });
      gsap.from('.done-card', { y: 50, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 1.0, clearProps: 'transform,opacity' });
    }, root);
    return () => ctx.revert();
  }, [order?.id]);

  if (!ready) return <div className="page wrap" aria-busy="true" />;
  if (!user) return <Navigate to={`/login?next=/orders/${id}/done`} replace />;

  if (error) {
    return (
      <div className="page wrap">
        <div className="empty">
          <h2>We could not find that order</h2>
          <p>{error.message}</p>
          <TLink to="/orders" className="btn btn-dark">
            See your orders
          </TLink>
        </div>
      </div>
    );
  }
  if (!order) return <div className="page wrap" aria-busy="true" />;

  // The shopper reached this page without finishing the payment (closed the window, or the time ran out).
  if (!['paid', 'cod'].includes(order.payment?.status ?? 'paid')) {
    const waiting = order.payment.status === 'pending';
    return (
      <div className="page wrap">
        <div className="pay-stop">
          <h2>{waiting ? 'This payment is not finished' : 'This payment did not go through'}</h2>
          <p>
            {waiting
              ? `Order ${shortId(order.id)} is waiting for its payment. Go back to checkout to pay for it again.`
              : `Order ${shortId(order.id)} was not placed and nothing was charged. Your items are still in your cart.`}
          </p>
          <div className="done-actions">
            <TLink to="/checkout" className="btn btn-primary btn-lg">
              Back to checkout
            </TLink>
            <TLink to="/orders" className="btn btn-ghost btn-lg">
              Your orders
            </TLink>
          </div>
        </div>
      </div>
    );
  }

  const isCod = order.payment?.status === 'cod';

  return (
    <div className="page wrap done" ref={root}>
      <div className="done-top">
        <svg className="done-mark" viewBox="-60 -60 240 240" width="190" height="190" role="img" aria-label="Order placed">
          <g className="dm-burst">
            {Array.from({ length: 16 }, (_, i) => (
              <rect key={i} className="dm-bit" x="56" y="56" width={i % 2 ? 8 : 6} height={i % 2 ? 8 : 14} rx="2" fill={BURST[i % BURST.length]} />
            ))}
          </g>
          <circle className="dm-ring" cx="60" cy="60" r="52" fill="none" stroke="#0f7b4f" strokeWidth="7" strokeLinecap="round" transform="rotate(-90 60 60)" />
          <path className="dm-tick" d="M36 62l16 16 32-34" fill="none" stroke="#0f7b4f" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="done-copy">
          <h1 className="display">Order placed</h1>
          <p className="done-lead">
            Thank you, {order.address.name.split(' ')[0]}. Your order <strong>{shortId(order.id)}</strong> is on its way, and should arrive {deliveryWindow()}.
          </p>
          <PayLine order={order} />
          <div className="done-actions">
            <TLink to="/orders" className="btn btn-dark btn-lg">
              Track your order
            </TLink>
            <TLink to="/shop" className="btn btn-ghost btn-lg">
              Keep shopping
            </TLink>
          </div>
        </div>
      </div>

      <section className="done-card" aria-label="Your order">
        <Tracker status={order.status} />
        <Items items={order.items} />
        <div className="order-more-grid">
          <address>
            <strong>{order.address.name}</strong>
            <br />
            {order.address.line1}
            {order.address.line2 ? `, ${order.address.line2}` : ''}
            <br />
            {order.address.city}, {order.address.state} {order.address.pincode}
            <br />
            Mobile {order.address.phone}
          </address>
          <dl className="sums">
            <div>
              <dt>Subtotal</dt>
              <dd>{inr(order.subtotal)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>{order.delivery === 0 ? 'Free' : inr(order.delivery)}</dd>
            </div>
            <div className="sums-total">
              <dt>Total ({PAYMENT[order.paymentMethod]})</dt>
              <dd>{inr(order.total)}</dd>
            </div>
          </dl>
        </div>
        <p className="fine">
          {isCod ? 'This is a demo store. Nothing will be shipped.' : 'This is a demo store. The payment was a test, so no real money moved and nothing will be shipped.'}
        </p>
      </section>
    </div>
  );
}
