import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TLink } from '../components/Nav.jsx';
import Photo from '../components/Photo.jsx';
import ProductCard from '../components/ProductCard.jsx';
import { CloseIcon, FilterIcon } from '../components/icons.jsx';
import { api, qs, useApi } from '../lib/api.js';
import { inr } from '../lib/format.js';
import { Flip, gsap, lockScroll, prefersReduced, refreshSoon, scrollToElement } from '../lib/motion.js';
import { usePageTitle } from '../lib/title.js';

const SORTS = [
  ['relevance', 'Relevance'],
  ['popular', 'Popularity'],
  ['rating', 'Customer rating'],
  ['discount', 'Biggest discount'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['newest', 'Newest first'],
];

const PRICE_BANDS = [
  { label: 'Under ₹500', min: '', max: '500' },
  { label: '₹500 to ₹1,000', min: '500', max: '1000' },
  { label: '₹1,000 to ₹5,000', min: '1000', max: '5000' },
  { label: '₹5,000 to ₹20,000', min: '5000', max: '20000' },
  { label: 'Over ₹20,000', min: '20000', max: '' },
];

// Text that stays readable on each department colour.
const DARK_ON = new Set(['#FFB400']);

function pageNumbers(page, pages) {
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const list = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const out = [];
  list.forEach((n, i) => {
    if (i && n - list[i - 1] > 1) out.push('gap');
    out.push(n);
  });
  return out;
}

function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="More pages of products">
      <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      {pageNumbers(page, pages).map((n, i) =>
        n === 'gap' ? (
          <span key={`gap-${i}`} className="pager-gap" aria-hidden="true">
            …
          </span>
        ) : (
          <button key={n} type="button" className={n === page ? 'is-on' : ''} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => onPage(n)}>
            {n}
          </button>
        ),
      )}
      <button type="button" disabled={page === pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  );
}

function PriceForm({ min, max, onApply }) {
  const [lo, setLo] = useState(min);
  const [hi, setHi] = useState(max);
  useEffect(() => {
    setLo(min);
    setHi(max);
  }, [min, max]);
  return (
    <form
      className="price-form"
      onSubmit={(e) => {
        e.preventDefault();
        onApply(lo, hi);
      }}
    >
      <label>
        From
        <input type="number" inputMode="numeric" min="0" placeholder="₹ 0" value={lo} onChange={(e) => setLo(e.target.value)} />
      </label>
      <label>
        To
        <input type="number" inputMode="numeric" min="0" placeholder="₹ any" value={hi} onChange={(e) => setHi(e.target.value)} />
      </label>
      <button type="submit" className="btn btn-dark">
        Go
      </button>
    </form>
  );
}

function FilterPanel({ f, facets, departments, update, open, onClose, total, onClear, hasFilters }) {
  const bandOn = PRICE_BANDS.findIndex((b) => b.min === f.min && b.max === f.max);
  const brands = facets?.brands ?? [];
  const categories = facets?.categories ?? [];
  return (
    <>
      <div className={`filters-scrim${open ? ' is-open' : ''}`} onClick={onClose} />
      <aside className={`filters${open ? ' is-open' : ''}`} aria-label="Filters" data-lenis-prevent>
        <div className="filters-head">
          <h2>Filters</h2>
          <button type="button" className="icon-btn" aria-label="Close filters" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>
        <div className="filters-body">
          {!f.department && departments.length > 0 && (
            <fieldset className="fgroup">
              <legend>Department</legend>
              <div className="opts">
                {departments.map((d) => (
                  <label key={d.key} className="opt">
                    <input type="radio" name="department" checked={false} onChange={() => update({ department: d.key, category: '' })} />
                    <span>{d.name}</span>
                    <small>{d.count}</small>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {categories.length > 1 && (
            <fieldset className="fgroup">
              <legend>Category</legend>
              <div className="opts">
                <label className="opt">
                  <input type="radio" name="category" checked={!f.category} onChange={() => update({ category: '' })} />
                  <span>All</span>
                </label>
                {categories.map((c) => (
                  <label key={c.name} className="opt">
                    <input type="radio" name="category" checked={f.category === c.name} onChange={() => update({ category: c.name })} />
                    <span>{c.name}</span>
                    <small>{c.count}</small>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {brands.length > 1 && (
            <fieldset className="fgroup">
              <legend>Brand</legend>
              <div className="opts">
                {brands.map((b) => (
                  <label key={b.name} className="opt">
                    <input
                      type="checkbox"
                      checked={f.brands.includes(b.name)}
                      onChange={() => update({ brand: (f.brands.includes(b.name) ? f.brands.filter((x) => x !== b.name) : [...f.brands, b.name]).join(',') })}
                    />
                    <span>{b.name}</span>
                    <small>{b.count}</small>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <fieldset className="fgroup">
            <legend>Price</legend>
            <div className="opts">
              {PRICE_BANDS.map((b, i) => (
                <label key={b.label} className="opt">
                  <input type="radio" name="price" checked={bandOn === i} onChange={() => update({ min: b.min, max: b.max })} />
                  <span>{b.label}</span>
                </label>
              ))}
            </div>
            <PriceForm min={f.min} max={f.max} onApply={(min, max) => update({ min, max })} />
          </fieldset>

          <fieldset className="fgroup">
            <legend>Customer rating</legend>
            <div className="opts">
              {[4, 3].map((r) => (
                <label key={r} className="opt">
                  <input type="radio" name="rating" checked={f.rating === String(r)} onChange={() => update({ rating: r })} />
                  <span>{r} stars and up</span>
                </label>
              ))}
              <label className="opt">
                <input type="radio" name="rating" checked={!f.rating} onChange={() => update({ rating: '' })} />
                <span>Any rating</span>
              </label>
            </div>
          </fieldset>

          <fieldset className="fgroup">
            <legend>Show only</legend>
            <div className="opts">
              <label className="opt">
                <input type="checkbox" checked={f.deal} onChange={(e) => update({ deal: e.target.checked })} />
                <span>Deals (40% off or more)</span>
              </label>
              <label className="opt">
                <input type="checkbox" checked={f.inStock} onChange={(e) => update({ inStock: e.target.checked })} />
                <span>In stock</span>
              </label>
            </div>
          </fieldset>
        </div>
        <div className="filters-foot">
          <button type="button" className="btn btn-ghost" onClick={onClear} disabled={!hasFilters}>
            Clear all
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Show {total ?? ''} {total === 1 ? 'product' : 'products'}
          </button>
        </div>
      </aside>
    </>
  );
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const root = useRef(null);
  const grid = useRef(null);
  const flipState = useRef(null);
  const [sheet, setSheet] = useState(false);

  const f = useMemo(() => {
    const get = (k) => params.get(k) ?? '';
    return {
      q: get('q'),
      department: get('department'),
      category: get('category'),
      brands: get('brand') ? get('brand').split(',').filter(Boolean) : [],
      min: get('min'),
      max: get('max'),
      rating: get('rating'),
      deal: get('deal') === '1',
      inStock: get('inStock') === '1',
      sort: get('sort'),
      page: Math.max(1, Number(get('page')) || 1),
    };
  }, [params]);

  const departments = useApi('/departments').data?.departments ?? [];
  const dept = departments.find((d) => d.key === f.department);

  const query = qs({
    q: f.q,
    department: f.department,
    category: f.category,
    brand: f.brands,
    min: f.min,
    max: f.max,
    rating: f.rating,
    deal: f.deal,
    inStock: f.inStock,
    sort: f.sort,
    page: f.page > 1 ? f.page : '',
    limit: 24,
  });

  // The old results stay on screen (slightly faded) while new ones load.
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const ac = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    api(`/products${query}`, { signal: ac.signal })
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((s) => ({ ...s, loading: false, error }));
      });
    return () => ac.abort();
  }, [query, attempt]);
  const { data, loading, error } = state;

  const update = useCallback(
    (changes) => {
      const next = new URLSearchParams(params);
      for (const [k, v] of Object.entries(changes)) {
        if (v === '' || v == null || v === false) next.delete(k);
        else next.set(k, v === true ? '1' : String(v));
      }
      if (!('page' in changes)) next.delete('page');
      if (!prefersReduced() && grid.current && !('page' in changes)) flipState.current = Flip.getState(grid.current.querySelectorAll('.card'));
      setParams(next);
    },
    [params, setParams],
  );

  const clearAll = () => {
    const next = new URLSearchParams();
    if (f.q) next.set('q', f.q);
    if (f.department) next.set('department', f.department);
    flipState.current = null;
    setParams(next);
  };

  // When new results arrive, cards that stay glide to their new place and new ones fade in. A new page rises in.
  useLayoutEffect(() => {
    if (!data || !grid.current) return;
    const cards = grid.current.querySelectorAll('.card');
    if (prefersReduced() || !cards.length) {
      flipState.current = null;
      return;
    }
    if (flipState.current) {
      Flip.from(flipState.current, {
        duration: 0.65,
        ease: 'power3.inOut',
        stagger: 0.012,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out', delay: 0.18 }),
      });
      flipState.current = null;
    } else {
      gsap.fromTo(cards, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out', stagger: 0.04, clearProps: 'transform,opacity' });
    }
    refreshSoon(300);
  }, [data]);

  // The coloured band: the big word drifts slower than the page and the photo slides down as it leaves.
  useLayoutEffect(() => {
    if (prefersReduced() || !root.current) return undefined;
    const ctx = gsap.context(() => {
      const st = { trigger: '.shop-band', start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.shop-title', { yPercent: -14, ease: 'none', scrollTrigger: st });
      if (root.current.querySelector('.shop-band-photo')) gsap.to('.shop-band-photo', { yPercent: 16, scale: 1.08, ease: 'none', scrollTrigger: st });
      gsap.from('.shop-title .mask-in', { yPercent: 110, duration: 1, ease: 'power4.out', delay: 0.05 });
      gsap.from('.shop-sub, .band-chips, .crumbs', { y: 22, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.08, delay: 0.25 });
    }, root);
    return () => ctx.revert();
  }, [f.department]);

  useEffect(() => {
    lockScroll(sheet);
    if (!sheet) return undefined;
    const onKey = (e) => e.key === 'Escape' && setSheet(false);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      lockScroll(false);
    };
  }, [sheet]);

  const title = f.q ? `Results for “${f.q}”` : f.category || dept?.name || (f.deal ? "Today's deals" : 'Everything');
  usePageTitle(title);

  const band = f.deal && !dept ? '#D7263D' : dept?.accent ?? '#10163F';
  const on = DARK_ON.has(band.toUpperCase()) ? '#10163F' : '#FFFFFF';
  const sub = f.q
    ? 'Matching names, brands and categories.'
    : f.category
      ? dept?.name ?? ''
      : dept?.tagline ?? (f.deal ? 'Prices cut by 40% or more. New deals every day.' : 'Mobiles, electronics, fashion and home, in one place.');

  const chips = [];
  if (f.q) chips.push({ key: 'q', label: `Search: “${f.q}”`, clear: { q: '' } });
  if (f.department) chips.push({ key: 'd', label: dept?.name ?? f.department, clear: { department: '', category: '' } });
  if (f.category) chips.push({ key: 'c', label: f.category, clear: { category: '' } });
  f.brands.forEach((b) => chips.push({ key: `b-${b}`, label: b, clear: { brand: f.brands.filter((x) => x !== b).join(',') } }));
  if (f.min || f.max) {
    const label = f.min && f.max ? `${inr(f.min)} to ${inr(f.max)}` : f.max ? `Under ${inr(f.max)}` : `Over ${inr(f.min)}`;
    chips.push({ key: 'p', label, clear: { min: '', max: '' } });
  }
  if (f.rating) chips.push({ key: 'r', label: `${f.rating} stars and up`, clear: { rating: '' } });
  if (f.deal) chips.push({ key: 'deal', label: 'Deals only', clear: { deal: false } });
  if (f.inStock) chips.push({ key: 'stock', label: 'In stock only', clear: { inStock: false } });
  const hasFilters = chips.length > (f.q ? 1 : 0) + (f.department ? 1 : 0);

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const from = (f.page - 1) * 24 + 1;
  const goPage = (n) => {
    update({ page: n > 1 ? n : '' });
    scrollToElement(root.current?.querySelector('.shop-layout'), -20);
  };

  return (
    <div className="shop" ref={root}>
      <section className={`shop-band${dept ? ' has-photo' : ''}`} style={{ '--band': band, '--on': on }}>
        <div className="shop-band-in wrap">
          <ol className="crumbs" aria-label="Where you are">
            <li>
              <TLink to="/">Home</TLink>
            </li>
            <li>
              <TLink to="/shop">Shop</TLink>
            </li>
            {dept && (
              <li>
                <button type="button" onClick={() => update({ category: '' })}>
                  {dept.name}
                </button>
              </li>
            )}
            {f.category && <li aria-current="page">{f.category}</li>}
          </ol>
          <h1 className="shop-title display mask">
            <span className="mask-in">{title}</span>
          </h1>
          {sub && <p className="shop-sub">{sub}</p>}
          {dept && (
            <div className="band-chips" aria-label={`Categories in ${dept.name}`}>
              <button type="button" className={`band-chip${f.category ? '' : ' is-on'}`} onClick={() => update({ category: '' })}>
                All
              </button>
              {dept.categories.map((c) => (
                <button key={c.name} type="button" className={`band-chip${f.category === c.name ? ' is-on' : ''}`} onClick={() => update({ category: c.name })}>
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
        {dept && (
          <div className="shop-band-photo" aria-hidden="true">
            <Photo id={dept.cover} size={1200} sizes="46vw" eager alt="" />
          </div>
        )}
      </section>

      <div className="shop-layout wrap">
        <FilterPanel
          f={f}
          facets={data?.facets}
          departments={departments}
          update={update}
          open={sheet}
          onClose={() => setSheet(false)}
          total={data?.total}
          onClear={clearAll}
          hasFilters={hasFilters}
        />

        <section className="shop-main" aria-label="Products">
          <div className="shop-bar">
            <p className="shop-count" aria-live="polite">
              {data ? `${total} ${total === 1 ? 'product' : 'products'}` : 'Loading products'}
              {data && total > 24 && (
                <span>
                  Showing {from} to {Math.min(total, from + items.length - 1)}
                </span>
              )}
            </p>
            <div className="shop-tools">
              <button type="button" className="btn btn-ghost filter-btn" onClick={() => setSheet(true)}>
                <FilterIcon /> Filters
              </button>
              <label className="sort">
                <span>Sort by</span>
                <select value={f.sort || 'relevance'} onChange={(e) => update({ sort: e.target.value === 'relevance' ? '' : e.target.value })}>
                  {SORTS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="active" aria-label="Filters in use">
              {chips.map((c) => (
                <button key={c.key} type="button" className="active-chip" aria-label={`Remove ${c.label}`} onClick={() => update(c.clear)}>
                  {c.label} <CloseIcon />
                </button>
              ))}
              {hasFilters && (
                <button type="button" className="active-clear" onClick={clearAll}>
                  Clear all
                </button>
              )}
            </div>
          )}

          {error && !data && (
            <div className="empty">
              <h2>We could not load the products</h2>
              <p>{error.message}</p>
              <button type="button" className="btn btn-dark" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
            </div>
          )}

          {!data && !error && (
            <div className="grid" aria-hidden="true">
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className="skeleton card-skel" />
              ))}
            </div>
          )}

          {data && items.length === 0 && (
            <div className="empty">
              <h2>Nothing matches yet</h2>
              <p>Try removing a filter or searching for something broader, like “headphones” or “watch”.</p>
              <button type="button" className="btn btn-dark" onClick={clearAll}>
                Clear filters
              </button>
            </div>
          )}

          {data && items.length > 0 && (
            <div className={`results${loading ? ' is-loading' : ''}`}>
              <div className="grid" ref={grid}>
                {items.map((p) => (
                  <ProductCard key={p.slug} product={p} reveal={false} sizes="(min-width: 1100px) 22vw, (min-width: 560px) 33vw, 50vw" />
                ))}
              </div>
              <Pager page={data.page} pages={data.pages} onPage={goPage} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
