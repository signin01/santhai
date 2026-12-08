import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { TLink, useNav } from '../components/Nav.jsx';
import Photo from '../components/Photo.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Rail from '../components/Rail.jsx';
import { useReveals, MaskTitle } from '../components/Reveals.jsx';
import { Price, RatingPill, StarIcon, Stars } from '../components/bits.jsx';
import { MinusIcon, PlusIcon, ReturnIcon, TruckIcon } from '../components/icons.jsx';
import { api, useApi } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useCart } from '../lib/cart.jsx';
import { flyToCart } from '../lib/fly.js';
import { DELIVERY_FEE, FREE_DELIVERY_ABOVE, compact, deliveryFor, deliveryWindow, inr, shopPath, when } from '../lib/format.js';
import { gsap, prefersReduced, refreshSoon } from '../lib/motion.js';
import { isScene } from '../lib/photos.js';
import { usePageTitle } from '../lib/title.js';

/* ---------- Photos: thumbnails and a hover zoom ---------- */
function Gallery({ product, boxRef }) {
  const photos = product.photos?.length ? product.photos : [product.photo];
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const stage = useRef(null);

  useEffect(() => {
    setI(0);
    setZoom(false);
  }, [product.slug]);

  const picked = useRef(false);
  useEffect(() => {
    if (!picked.current) {
      picked.current = true;
      return;
    }
    const img = stage.current?.querySelector('img');
    if (img && !prefersReduced()) gsap.fromTo(img, { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out' });
  }, [i]);

  const track = (e) => {
    const r = stage.current.getBoundingClientRect();
    stage.current.style.setProperty('--ox', `${((e.clientX - r.left) / r.width) * 100}%`);
    stage.current.style.setProperty('--oy', `${((e.clientY - r.top) / r.height) * 100}%`);
  };

  return (
    <div className="gallery" ref={boxRef}>
      {photos.length > 1 && (
        <div className="thumbs" role="tablist" aria-label="Product photos">
          {photos.map((id, k) => (
            <button key={id} type="button" role="tab" aria-selected={k === i} aria-label={`Photo ${k + 1} of ${photos.length}`} className={k === i ? 'is-on' : ''} onClick={() => setI(k)}>
              <Photo id={id} alt="" size={640} sizes="76px" />
            </button>
          ))}
        </div>
      )}
      <div
        ref={stage}
        className={`stage${zoom ? ' is-zoomed' : ''}`}
        onPointerEnter={(e) => e.pointerType === 'mouse' && setZoom(true)}
        onPointerMove={track}
        onPointerLeave={() => setZoom(false)}
        onClick={(e) => {
          if (e.nativeEvent.pointerType && e.nativeEvent.pointerType !== 'mouse') {
            track(e);
            setZoom((z) => !z);
          }
        }}
      >
        <Photo key={photos[i]} id={photos[i]} alt={product.name} size={1200} sizes="(min-width: 900px) 46vw, 100vw" eager />
        {product.discountPct >= 10 && <span className="tag">{product.discountPct}% off</span>}
        <span className="zoom-hint" aria-hidden="true">
          {zoom ? '' : 'Hover to zoom'}
        </span>
      </div>
    </div>
  );
}

/* ---------- Price, delivery and buttons ---------- */
function Buy({ product, galleryRef, actionsRef }) {
  const cart = useCart();
  const { go } = useNav();
  const [qty, setQty] = useState(1);
  const soldOut = product.stock <= 0;
  const max = Math.max(1, Math.min(10, product.stock));
  useEffect(() => setQty(1), [product.slug]);

  const delivery = deliveryFor(product.price * qty);
  const add = () => {
    cart.add(product, qty);
    flyToCart(galleryRef.current?.querySelector('.stage img'));
  };
  const buyNow = () => {
    cart.add(product, qty);
    go('/checkout');
  };

  return (
    <div className="buy">
      <TLink to={shopPath({ department: product.department, brand: product.brand })} className="buy-brand">
        {product.brand}
      </TLink>
      <h1 className="buy-title">{product.name}</h1>
      <a className="buy-rating" href="#reviews">
        <RatingPill value={product.rating} />
        <span>{compact(product.ratingCount)} ratings</span>
      </a>
      <Price product={product} large />
      <p className="buy-note">Sample list price shown as the MRP. Prices include tax.</p>
      <p className="buy-lede">{product.description.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.')}</p>

      <ul className="buy-facts">
        <li>
          <TruckIcon />
          <div>
            <strong>{delivery === 0 ? 'Free delivery' : `${inr(DELIVERY_FEE)} delivery`}</strong>
            <span>
              Arrives {deliveryWindow()}
              {delivery > 0 && ` · free above ${inr(FREE_DELIVERY_ABOVE)}`}
            </span>
          </div>
        </li>
        <li>
          <ReturnIcon />
          <div>
            <strong>7-day returns</strong>
            <span>Sample policy for this demo store</span>
          </div>
        </li>
      </ul>

      <p className={`stock${soldOut ? ' is-out' : product.stock < 10 ? ' is-low' : ''}`}>
        {soldOut ? 'Sold out' : product.stock < 10 ? `Only ${product.stock} left in stock` : 'In stock'}
      </p>

      {!soldOut && (
        <div className="buy-actions" ref={actionsRef}>
          <div className="stepper stepper-lg" aria-label="Quantity">
            <button type="button" aria-label="Fewer" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1}>
              <MinusIcon />
            </button>
            <span aria-live="polite">{qty}</span>
            <button type="button" aria-label="More" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max}>
              <PlusIcon />
            </button>
          </div>
          <button type="button" className="btn btn-primary btn-lg" onClick={add}>
            Add to cart
          </button>
          <button type="button" className="btn btn-red btn-lg" onClick={buyNow}>
            Buy now
          </button>
        </div>
      )}
      {soldOut && (
        <TLink to={shopPath({ department: product.department, category: product.category })} className="btn btn-dark">
          See similar products
        </TLink>
      )}
    </div>
  );
}

/* ---------- Pinned scene: the photo grows and the highlights arrive one by one ---------- */
function Showcase({ product, accent }) {
  const root = useRef(null);

  useLayoutEffect(() => {
    if (prefersReduced() || !root.current) return undefined;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px)', () => {
      const points = gsap.utils.toArray('.sc-point', root.current);
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=230%', scrub: 0.7, pin: true, anticipatePin: 1 },
      });
      tl.fromTo('.sc-photo', { scale: 0.55, rotate: -9, yPercent: 10 }, { scale: 1, rotate: 0, yPercent: 0, duration: 1.1, ease: 'power2.out' }, 0)
        .fromTo('.sc-word', { xPercent: 14 }, { xPercent: -14, duration: 4.4 }, 0)
        .to('.sc-photo', { rotate: 5, scale: 1.05, duration: 2.6 }, 1.6);
      points.forEach((p, i) => {
        const from = i % 2 ? 70 : -70;
        tl.fromTo(p, { opacity: 0, x: from }, { opacity: 1, x: 0, duration: 0.55, ease: 'power2.out' }, 0.9 + i * 0.85);
        tl.fromTo(p.querySelector('.sc-bar'), { scaleX: 0 }, { scaleX: 1, duration: 0.5, ease: 'power2.out' }, 1.05 + i * 0.85);
      });
      return () => {};
    });
    mm.add('(max-width: 899px)', () => {
      gsap.from('.sc-photo', {
        scale: 0.8,
        rotate: -5,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.sc-photo', start: 'top 85%', once: true },
      });
      gsap.utils.toArray('.sc-point', root.current).forEach((p) => {
        gsap.from(p, { y: 30, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: p, start: 'top 90%', once: true } });
      });
    });
    return () => mm.revert();
  }, [product.slug]);

  return (
    <section className="showcase" ref={root} style={{ '--accent': accent }} aria-label={`Why people pick the ${product.name}`}>
      <div className="sc-pin">
        <p className="sc-word" aria-hidden="true">
          {product.brand}
        </p>
        <div className={`sc-photo${isScene(product.photo) ? ' is-scene' : ''}`}>
          <Photo id={product.photo} alt="" size={1200} sizes="(min-width: 900px) 40vw, 90vw" />
        </div>
        <ul className="sc-points">
          {product.highlights.map((h, i) => (
            <li key={h} className={`sc-point sc-point-${i}`}>
              <span className="sc-bar" aria-hidden="true" />
              <p>{h}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Ratings and reviews ---------- */
function StarPicker({ value, onChange }) {
  return (
    <div className="star-pick" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} className={n <= value ? 'is-on' : ''} onClick={() => onChange(n)}>
          <StarIcon />
        </button>
      ))}
    </div>
  );
}

function ReviewForm({ product, onPosted }) {
  const { user } = useAuth();
  const location = useLocation();
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  if (!user) {
    return (
      <div className="review-form review-signin">
        <h3>Share what you think</h3>
        <p className="muted">Sign in to rate this product and write a review.</p>
        <TLink to={`/login?next=${encodeURIComponent(location.pathname)}`} className="btn btn-dark">
          Sign in to review
        </TLink>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setMessage({ error: true, text: 'Pick a star rating first.' });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const d = await api(`/products/${product.slug}/reviews`, { method: 'POST', body: { rating, title, body } });
      onPosted(d.reviews);
      setMessage({ text: 'Thank you. Your review is posted.' });
      setRating(0);
      setTitle('');
      setBody('');
    } catch (err) {
      setMessage({ error: true, text: err.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="review-form" onSubmit={submit} noValidate>
      <h3>Write a review</h3>
      <div className="field">
        <span className="label">Your rating</span>
        <StarPicker value={rating} onChange={setRating} />
      </div>
      <div className="field">
        <label htmlFor="rv-title">Headline (optional)</label>
        <input id="rv-title" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="The short version" />
      </div>
      <div className="field">
        <label htmlFor="rv-body">Your review (optional)</label>
        <textarea id="rv-body" value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} placeholder="What did you like or not like?" />
      </div>
      {message && (
        <p className={`notice${message.error ? ' notice-error' : ''}`} role="status">
          {message.text}
        </p>
      )}
      <button type="submit" className="btn btn-dark" disabled={busy}>
        {busy ? 'Posting…' : 'Post review'}
      </button>
    </form>
  );
}

function Reviews({ product, reviews, setReviews }) {
  const dist = product.ratingDist ?? [0, 0, 0, 0, 0];
  const sum = dist.reduce((a, b) => a + b, 0) || 1;

  useLayoutEffect(() => {
    if (prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.bar-fill', {
        scaleX: 0,
        duration: 1.1,
        ease: 'power3.out',
        stagger: 0.09,
        scrollTrigger: { trigger: '.rating-card', start: 'top 80%', once: true },
      });
      gsap.from('.rating-big', { yPercent: 40, opacity: 0, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.rating-card', start: 'top 82%', once: true } });
    });
    return () => ctx.revert();
  }, [product.slug]);

  return (
    <section className="reviews wrap" id="reviews" aria-labelledby="reviews-title">
      <MaskTitle className="h2">
        <span id="reviews-title">Ratings and reviews</span>
      </MaskTitle>
      <div className="reviews-grid">
        <div className="rating-card">
          <p className="rating-big">{product.rating.toFixed(1)}</p>
          <Stars value={product.rating} size="1.5rem" />
          <p className="muted">{compact(product.ratingCount)} ratings</p>
          <ul className="bars">
            {dist.map((n, i) => (
              <li key={i}>
                <span>{5 - i} star</span>
                <div className="bar-track" role="img" aria-label={`${Math.round((n / sum) * 100)} percent gave ${5 - i} stars`}>
                  <span className="bar-fill" style={{ width: `${(n / sum) * 100}%` }} />
                </div>
                <small>{Math.round((n / sum) * 100)}%</small>
              </li>
            ))}
          </ul>
          <p className="fine">Star counts for the sample products are made up for this demo. Reviews you write below are saved.</p>
        </div>

        <div className="review-side">
          <ReviewForm product={product} onPosted={setReviews} />
          <div className="review-list" aria-live="polite">
            {reviews === null && <p className="muted">Loading reviews…</p>}
            {reviews?.length === 0 && <p className="muted">No written reviews yet. Be the first to write one.</p>}
            {reviews?.map((r) => (
              <article key={r.id} className="review">
                <Stars value={r.rating} size="1rem" />
                {r.title && <h3>{r.title}</h3>}
                {r.body && <p>{r.body}</p>}
                <small className="muted">
                  {r.userName}, {when(r.createdAt)}
                </small>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- The page ---------- */
export default function Product() {
  const { slug } = useParams();
  const root = useRef(null);
  const galleryRef = useRef(null);
  const actionsRef = useRef(null);
  const cart = useCart();
  const [state, setState] = useState({ product: null, related: [], error: null });
  const [reviews, setReviews] = useState(null);
  const [bar, setBar] = useState(false);
  const departments = useApi('/departments').data?.departments ?? [];

  const load = useCallback(() => {
    const ac = new AbortController();
    api(`/products/${slug}`, { signal: ac.signal })
      .then((d) => setState({ product: d.product, related: d.related, error: null }))
      .catch((error) => error.name !== 'AbortError' && setState({ product: null, related: [], error }));
    return ac;
  }, [slug]);

  useEffect(() => {
    setState({ product: null, related: [], error: null });
    setReviews(null);
    const ac = load();
    const rc = new AbortController();
    api(`/products/${slug}/reviews`, { signal: rc.signal })
      .then((d) => setReviews(d.reviews))
      .catch(() => setReviews([]));
    return () => {
      ac.abort();
      rc.abort();
    };
  }, [slug, load]);

  const { product, related, error } = state;
  usePageTitle(product?.name ?? (error ? 'Product not found' : 'Loading'));
  const accent = departments.find((d) => d.key === product?.department)?.accent ?? '#2747E8';

  // Entrance: the photo opens like a shutter, then the details follow.
  useLayoutEffect(() => {
    if (!product || prefersReduced() || !root.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo('.stage', { clipPath: 'inset(100% 0% 0% 0% round 26px)' }, { clipPath: 'inset(0% 0% 0% 0% round 26px)', duration: 1.1, ease: 'power4.inOut', clearProps: 'clipPath' });
      gsap.from('.stage img', { scale: 1.3, duration: 1.5, ease: 'power3.out', clearProps: 'transform' });
      gsap.from('.buy > *', { y: 28, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.055, delay: 0.25, clearProps: 'transform,opacity' });
      gsap.from('.crumbs li', { x: -16, opacity: 0, duration: 0.6, stagger: 0.06, ease: 'power2.out' });
    }, root);
    refreshSoon(500);
    const later = setTimeout(() => refreshSoon(0), 1800);
    return () => {
      clearTimeout(later);
      ctx.revert();
    };
  }, [product?.slug]);

  useReveals(root, [product?.slug, related.length]);

  // A bar with the price and "Add to cart" slides up on phones once the main buttons scroll away.
  useEffect(() => {
    const el = actionsRef.current;
    if (!el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setBar(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [product?.slug]);

  const onPosted = (list) => {
    setReviews(list);
    api(`/products/${slug}`).then((d) => setState((s) => ({ ...s, product: d.product })));
  };

  if (error) {
    return (
      <div className="page wrap">
        <div className="empty">
          <h2>We could not find that product</h2>
          <p>{error.message}</p>
          <TLink to="/shop" className="btn btn-dark">
            Back to the shop
          </TLink>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page wrap pdp-loading" aria-busy="true">
        <div className="skeleton pdp-skel-photo" />
        <div className="pdp-skel-lines">
          <div className="skeleton" />
          <div className="skeleton" />
          <div className="skeleton" />
        </div>
      </div>
    );
  }

  const soldOut = product.stock <= 0;
  const addFromBar = () => {
    cart.add(product, 1);
    flyToCart(galleryRef.current?.querySelector('.stage img'));
  };

  return (
    <div className="pdp" ref={root}>
      <div className="page wrap pdp-top">
        <ol className="crumbs crumbs-dark" aria-label="Where you are">
          <li>
            <TLink to="/">Home</TLink>
          </li>
          <li>
            <TLink to={shopPath({ department: product.department })}>{product.departmentName}</TLink>
          </li>
          <li>
            <TLink to={shopPath({ department: product.department, category: product.category })}>{product.category}</TLink>
          </li>
        </ol>
        <div className="pdp-grid">
          <Gallery product={product} boxRef={galleryRef} />
          <Buy product={product} galleryRef={galleryRef} actionsRef={actionsRef} />
        </div>
      </div>

      {product.highlights?.length > 0 && <Showcase product={product} accent={accent} />}

      <section className="details wrap" aria-label="Product details">
        <div className="details-text">
          <MaskTitle className="h2">
            <span>About this product</span>
          </MaskTitle>
          <p>{product.description}</p>
          <ul className="ticks">
            {product.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
        <div className="details-specs" data-reveal>
          <h3>Details</h3>
          <dl>
            {product.specs.map((s) => (
              <div key={s.k}>
                <dt>{s.k}</dt>
                <dd>{s.v}</dd>
              </div>
            ))}
          </dl>
          <p className="fine">Prices, discounts, ratings and stock are sample figures for this demo. The name comes from the photograph, so the photo may show a slightly different model from the one named.</p>
        </div>
      </section>

      <Reviews product={product} reviews={reviews} setReviews={onPosted} />

      {related.length > 0 && (
        <section className="related" aria-labelledby="related-title">
          <div className="wrap related-head">
            <MaskTitle className="h2">
              <span id="related-title">More like this</span>
            </MaskTitle>
          </div>
          <Rail label="similar products">
            {related.map((p) => (
              <ProductCard key={p.slug} product={p} reveal={false} sizes="280px" />
            ))}
          </Rail>
        </section>
      )}

      {!soldOut && (
        <div className={`buybar${bar ? ' is-on' : ''}`} aria-hidden={!bar}>
          <div>
            <strong>{inr(product.price)}</strong>
            <span>{product.name}</span>
          </div>
          <button type="button" className="btn btn-primary" onClick={addFromBar} tabIndex={bar ? 0 : -1}>
            Add to cart
          </button>
        </div>
      )}
    </div>
  );
}
