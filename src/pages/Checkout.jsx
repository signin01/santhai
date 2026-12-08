import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { TLink, useNav } from '../components/Nav.jsx';
import Photo from '../components/Photo.jsx';
import PaymentSheet from '../components/PaymentSheet.jsx';
import { MethodIcon, ShieldIcon } from '../components/PayIcons.jsx';
import { MaskTitle } from '../components/Reveals.jsx';
import { CheckIcon } from '../components/icons.jsx';
import { api, qs } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useCart } from '../lib/cart.jsx';
import { DELIVERY_FEE, deliveryFor, deliveryWindow, inr } from '../lib/format.js';
import { gsap, prefersReduced, scrollToElement } from '../lib/motion.js';
import { METHODS, payWithRazorpay } from '../lib/payments.js';
import { STATES } from '../lib/states.js';
import { usePageTitle } from '../lib/title.js';
import '../styles/pay.css';

const RULES = {
  name: (v) => v.trim().length >= 2 || 'Enter the name for delivery.',
  phone: (v) => /^[6-9]\d{9}$/.test(v.trim()) || 'Enter a 10-digit mobile number.',
  line1: (v) => v.trim().length >= 3 || 'Enter the house number and street.',
  city: (v) => v.trim().length >= 2 || 'Enter the city.',
  state: (v) => v.trim().length >= 2 || 'Choose the state.',
  pincode: (v) => /^\d{6}$/.test(v.trim()) || 'Enter a 6-digit pincode.',
};

const CANCELLED = 'Payment cancelled. Your items are still in your cart.';

function Field({ id, label, error, children }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}

// One numbered step of the checkout. The open step shows its form, finished steps fold up into one line.
function Step({ n, title, open, done, summary, onChange, children }) {
  return (
    <section className={`co-step${open ? ' is-open' : ''}${done && !open ? ' is-done' : ''}`} aria-labelledby={`co-step-${n}`}>
      <header className="co-step-head">
        <span className="co-num" aria-hidden="true">
          {done && !open ? <CheckIcon width={18} height={18} strokeWidth={2.6} /> : n}
        </span>
        <div className="co-step-title">
          <h2 id={`co-step-${n}`}>{title}</h2>
          {done && !open && <p className="co-step-sum">{summary}</p>}
        </div>
        {done && !open && (
          <button type="button" className="text-btn" onClick={onChange} aria-label={`Change: ${title}`}>
            Change
          </button>
        )}
      </header>
      {open && <div className="co-step-body">{children}</div>}
    </section>
  );
}

export default function Checkout() {
  usePageTitle('Checkout');
  const { user, ready } = useAuth();
  const cart = useCart();
  const { go } = useNav();
  const root = useRef(null);
  const shownStep = useRef(1);
  const [form, setForm] = useState({ name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' });
  const [step, setStep] = useState(1);
  const [reached, setReached] = useState(1);
  const [method, setMethod] = useState('upi');
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [placed, setPlaced] = useState(false);

  useEffect(() => {
    if (user && !form.name) setForm((f) => ({ ...f, name: user.name }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // A repeat customer finds the address from the last order already filled in.
  useEffect(() => {
    if (!user) return undefined;
    const ac = new AbortController();
    api('/orders', { signal: ac.signal })
      .then((d) => {
        const last = d.orders[0]?.address;
        if (last) setForm((f) => (f.line1 || f.phone ? f : { ...f, ...last }));
      })
      .catch(() => {});
    return () => ac.abort();
  }, [user]);

  // Refresh prices and stock so the summary matches the shop.
  useEffect(() => {
    if (!cart.lines.length) return undefined;
    const ac = new AbortController();
    api(`/products/by-slugs${qs({ slugs: cart.lines.map((l) => l.slug) })}`, { signal: ac.signal })
      .then((d) => cart.sync(d.items))
      .catch(() => {});
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (prefersReduced() || !root.current) return undefined;
    const ctx = gsap.context(() => {
      if (root.current.querySelector('.co-step')) {
        gsap.from('.co-step', { y: 40, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.1, delay: 0.1, clearProps: 'transform,opacity' });
      }
      if (root.current.querySelector('.co-summary')) {
        gsap.from('.co-summary', { x: 40, opacity: 0, duration: 0.9, ease: 'power3.out', delay: 0.25, clearProps: 'transform,opacity' });
      }
    }, root);
    return () => ctx.revert();
  }, [ready, !!user, cart.lines.length === 0]);

  // When the shopper moves to another step, bring it into view.
  useEffect(() => {
    if (shownStep.current === step) return undefined;
    shownStep.current = step;
    // A moment later, so the page has settled into its new layout first.
    const t = setTimeout(() => scrollToElement(root.current?.querySelector('.co-step.is-open'), -110), 80);
    return () => clearTimeout(t);
  }, [step]);

  if (!ready) return <div className="page wrap" aria-busy="true" />;
  if (!user) return <Navigate to="/login?next=/checkout&why=checkout" replace />;
  // The order has gone through and the page is on its way to the confirmation.
  if (placed) return <div className="page wrap" aria-busy="true" />;

  if (cart.lines.length === 0) {
    return (
      <div className="page wrap">
        <div className="empty empty-cart">
          <h2>Your cart is empty</h2>
          <p>Add something first, then come back to check out.</p>
          <TLink to="/shop" className="btn btn-primary btn-lg">
            Start shopping
          </TLink>
        </div>
      </div>
    );
  }

  const set = (key) => (e) => {
    const value = key === 'phone' || key === 'pincode' ? e.target.value.replace(/\D/g, '') : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };
  const check = (key) => {
    const r = RULES[key]?.(form[key]);
    setErrors((x) => ({ ...x, [key]: r === true ? undefined : r }));
  };
  const openStep = (n) => {
    if (n <= reached) setStep(n);
  };

  const delivery = deliveryFor(cart.subtotal);
  const total = cart.subtotal + delivery;

  const deliverHere = (e) => {
    e.preventDefault();
    setProblem(null);
    const found = {};
    for (const key of Object.keys(RULES)) {
      const r = RULES[key](form[key]);
      if (r !== true) found[key] = r;
    }
    setErrors(found);
    if (Object.keys(found).length) {
      root.current?.querySelector('.has-error input, .has-error select')?.focus();
      return;
    }
    setReached((r) => Math.max(r, 2));
    setStep(2);
  };
  const toPayment = () => {
    setReached(3);
    setStep(3);
  };

  const orderPlaced = (order) => {
    setPlaced(true);
    cart.clear();
    go(`/orders/${order.id}/done`);
  };

  const failed = (err) => {
    if (err.status === 401) {
      go('/login?next=/checkout&why=expired');
      return;
    }
    if (err.fields && Object.keys(err.fields).length) {
      const mapped = {};
      for (const [k, v] of Object.entries(err.fields)) mapped[k.replace(/^address\./, '')] = v;
      setErrors(mapped);
      setStep(1);
    }
    setProblem(err.message);
    setBusy(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Razorpay's own window (only when test keys are in .env). The shop still checks the signature itself.
  const payInRazorpay = async (d) => {
    try {
      const result = await payWithRazorpay({ session: d.payment, order: d.order, method, user, address: form });
      const done = await api(`/orders/${d.order.id}/payment/verify`, { method: 'POST', body: result });
      orderPlaced(done.order);
    } catch (err) {
      await api(`/orders/${d.order.id}/payment/cancel`, { method: 'POST' }).catch(() => {});
      setProblem(err.cancelled ? CANCELLED : err.message);
      setBusy(false);
    }
  };

  const pay = async () => {
    setProblem(null);
    setBusy(true);
    try {
      const d = await api('/orders', {
        method: 'POST',
        body: {
          items: cart.lines.map((l) => ({ slug: l.slug, qty: l.qty })),
          address: { ...form },
          paymentMethod: method,
        },
      });
      if (!d.payment) {
        orderPlaced(d.order); // pay on delivery
      } else if (d.payment.provider === 'razorpay') {
        await payInRazorpay(d);
      } else {
        setSheet({ order: d.order, method });
      }
    } catch (err) {
      failed(err);
    }
  };

  const addressLine = `${form.line1}${form.line2 ? `, ${form.line2}` : ''}, ${form.city}, ${form.state} ${form.pincode}`;

  return (
    <div className="page wrap checkout" ref={root}>
      <MaskTitle as="h1" className="page-title display">
        <span>Checkout</span>
      </MaskTitle>

      <div className="co-grid">
        <div className="co-steps">
          {problem && (
            <p className="notice notice-error" role="alert">
              {problem} {!problem.startsWith('Payment cancelled') && <TLink to="/cart">Review your cart</TLink>}
            </p>
          )}

          <Step
            n={1}
            title="Delivery address"
            open={step === 1}
            done={reached > 1}
            summary={
              <>
                <strong>{form.name}</strong> · {form.phone}
                <br />
                {addressLine}
              </>
            }
            onChange={() => openStep(1)}
          >
            <form onSubmit={deliverHere} noValidate>
              <div className="co-fields">
                <Field id="co-name" label="Full name" error={errors.name}>
                  <input id="co-name" autoComplete="name" value={form.name} onChange={set('name')} onBlur={() => check('name')} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'co-name-error' : undefined} />
                </Field>
                <Field id="co-phone" label="Mobile number" error={errors.phone}>
                  <input id="co-phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="10 digits" value={form.phone} onChange={set('phone')} onBlur={() => check('phone')} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'co-phone-error' : undefined} />
                </Field>
                <div className="span-2">
                  <Field id="co-line1" label="House number and street" error={errors.line1}>
                    <input id="co-line1" autoComplete="address-line1" value={form.line1} onChange={set('line1')} onBlur={() => check('line1')} aria-invalid={!!errors.line1} aria-describedby={errors.line1 ? 'co-line1-error' : undefined} />
                  </Field>
                </div>
                <div className="span-2">
                  <Field id="co-line2" label="Area or landmark (optional)" error={errors.line2}>
                    <input id="co-line2" autoComplete="address-line2" value={form.line2} onChange={set('line2')} />
                  </Field>
                </div>
                <Field id="co-city" label="City" error={errors.city}>
                  <input id="co-city" autoComplete="address-level2" value={form.city} onChange={set('city')} onBlur={() => check('city')} aria-invalid={!!errors.city} aria-describedby={errors.city ? 'co-city-error' : undefined} />
                </Field>
                <Field id="co-pin" label="Pincode" error={errors.pincode}>
                  <input id="co-pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="6 digits" value={form.pincode} onChange={set('pincode')} onBlur={() => check('pincode')} aria-invalid={!!errors.pincode} aria-describedby={errors.pincode ? 'co-pin-error' : undefined} />
                </Field>
                <div className="span-2">
                  <Field id="co-state" label="State" error={errors.state}>
                    <select id="co-state" autoComplete="address-level1" value={form.state} onChange={set('state')} onBlur={() => check('state')} aria-invalid={!!errors.state} aria-describedby={errors.state ? 'co-state-error' : undefined}>
                      <option value="">Choose your state</option>
                      {STATES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>
              <div className="co-actions">
                <button type="submit" className="btn btn-primary btn-lg">
                  Deliver here
                </button>
              </div>
            </form>
          </Step>

          <Step
            n={2}
            title="Order summary"
            open={step === 2}
            done={reached > 2}
            summary={`${cart.count} ${cart.count === 1 ? 'item' : 'items'} · Arrives ${deliveryWindow()}`}
            onChange={() => openStep(2)}
          >
            <ul className="co-items">
              {cart.lines.map((l) => (
                <li key={l.slug}>
                  <span className="co-thumb">
                    <Photo id={l.photo} alt="" size={640} sizes="64px" />
                    <b>{l.qty}</b>
                  </span>
                  <span className="co-name">{l.name}</span>
                  <span className="co-price">{inr(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>
            <p className="co-eta">Arrives {deliveryWindow()}</p>
            <div className="co-actions">
              <button type="button" className="btn btn-primary btn-lg" onClick={toPayment}>
                Continue to payment
              </button>
              <TLink to="/cart" className="text-btn">
                Edit your cart
              </TLink>
            </div>
          </Step>

          <Step n={3} title="Payment options" open={step === 3} done={false}>
            <div className="paym-list" role="radiogroup" aria-label="Payment options">
              {METHODS.map((m) => (
                <label key={m.key} className={`paym${method === m.key ? ' is-on' : ''}`}>
                  <input type="radio" name="payment" value={m.key} checked={method === m.key} onChange={() => setMethod(m.key)} />
                  <span className="paym-icon">
                    <MethodIcon name={m.key} />
                  </span>
                  <span className="paym-text">
                    <strong>{m.title}</strong>
                    <small>{m.note}</small>
                  </span>
                </label>
              ))}
            </div>
            <button type="button" className="btn btn-primary btn-lg btn-block" onClick={pay} disabled={busy}>
              {busy ? 'Opening payment…' : method === 'cod' ? 'Place order' : `Pay ${inr(total)}`}
            </button>
            <p className="fine">
              {method === 'cod'
                ? 'This is a demo store. Nothing will be shipped.'
                : 'Test payment: the payment window runs in test mode, so no real money moves and nothing will be shipped.'}
            </p>
          </Step>
        </div>

        <aside className="co-summary" aria-label="Price details">
          <h2>Price details</h2>
          <dl className="sums">
            <div>
              <dt>
                Price ({cart.count} {cart.count === 1 ? 'item' : 'items'})
              </dt>
              <dd>{inr(cart.subtotal + cart.savings)}</dd>
            </div>
            {cart.savings > 0 && (
              <div className="sums-save">
                <dt>Discount</dt>
                <dd>− {inr(cart.savings)}</dd>
              </div>
            )}
            <div className={delivery === 0 ? 'sums-free' : undefined}>
              <dt>Delivery charges</dt>
              <dd>
                {delivery === 0 ? (
                  <>
                    <s className="co-was">{inr(DELIVERY_FEE)}</s> Free
                  </>
                ) : (
                  inr(DELIVERY_FEE)
                )}
              </dd>
            </div>
            <div className="sums-total">
              <dt>Total amount</dt>
              <dd>{inr(total)}</dd>
            </div>
          </dl>
          {cart.savings > 0 && <p className="co-save">You will save {inr(cart.savings)} on this order</p>}
          <p className="co-safe">
            <ShieldIcon />
            <span>Safe and secure checkout. This is a demo store, so no real money is taken.</span>
          </p>
        </aside>
      </div>

      {sheet && (
        <PaymentSheet
          order={sheet.order}
          method={sheet.method}
          address={form}
          onPaid={orderPlaced}
          onClose={(kind) => {
            setSheet(null);
            setBusy(false);
            setProblem(kind === 'cancelled' ? CANCELLED : null);
          }}
        />
      )}
    </div>
  );
}
