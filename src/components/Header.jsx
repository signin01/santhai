import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TLink, useNav } from './Nav.jsx';
import Photo from './Photo.jsx';
import { ArrowIcon, CartIcon, ChevronIcon, CloseIcon, Logo, MenuIcon, SearchIcon, UserIcon } from './icons.jsx';
import { api, useApi } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { useCart } from '../lib/cart.jsx';
import { inr, shopPath } from '../lib/format.js';
import { gsap, lockScroll } from '../lib/motion.js';

export default function Header() {
  const { user, logout } = useAuth();
  const cart = useCart();
  const { go } = useNav();
  const location = useLocation();
  const { data } = useApi('/departments');
  const departments = data?.departments ?? [];

  const [hidden, setHidden] = useState(false);
  const [compact, setCompact] = useState(false);
  const [mega, setMega] = useState(null);
  const [mobile, setMobile] = useState(false);
  const [openDept, setOpenDept] = useState(null);
  const [account, setAccount] = useState(false);
  const [q, setQ] = useState('');
  const [suggest, setSuggest] = useState(null);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const badge = useRef(null);
  const megaTimer = useRef();

  // Hide on the way down, return on the way up, shrink once the page has moved.
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setCompact(y > 90);
      if (y > 260 && y > last + 6) setHidden(true);
      else if (y < last - 6 || y < 260) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Each page starts with menus closed. The search box keeps the current search words.
  useEffect(() => {
    setMega(null);
    setMobile(false);
    setAccount(false);
    setFocused(false);
    const params = new URLSearchParams(location.search);
    setQ(location.pathname === '/shop' ? params.get('q') ?? '' : '');
  }, [location.pathname, location.search]);

  useEffect(() => {
    lockScroll(mobile);
    return () => lockScroll(false);
  }, [mobile]);

  // The cart badge pops when something is added.
  useLayoutEffect(() => {
    if (!cart.bump || !badge.current) return;
    gsap.fromTo(badge.current, { scale: 1.9 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1, 0.45)' });
  }, [cart.bump]);

  // Search suggestions while typing.
  useEffect(() => {
    const text = q.trim();
    if (text.length < 2) {
      setSuggest(null);
      return undefined;
    }
    const ac = new AbortController();
    const t = setTimeout(() => {
      api(`/suggest?q=${encodeURIComponent(text)}`, { signal: ac.signal })
        .then(setSuggest)
        .catch(() => {});
    }, 180);
    return () => {
      clearTimeout(t);
      ac.abort();
    };
  }, [q]);

  const rows = suggest
    ? [
        ...suggest.departments.map((d) => ({ key: `d-${d.key}`, to: shopPath({ department: d.key }), label: d.name, kind: 'department' })),
        ...suggest.products.map((p) => ({ key: p.slug, to: `/product/${p.slug}`, label: p.name, kind: 'product', p })),
      ]
    : [];

  const submit = (e) => {
    e.preventDefault();
    const hit = rows[active];
    setFocused(false);
    if (hit) go(hit.to);
    else if (q.trim()) go(shopPath({ q: q.trim() }));
  };

  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(rows.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(-1, a - 1));
    } else if (e.key === 'Escape') {
      setFocused(false);
      e.currentTarget.blur();
    }
  };

  const showMega = (key) => {
    clearTimeout(megaTimer.current);
    setMega(key);
  };
  const hideMega = () => {
    clearTimeout(megaTimer.current);
    megaTimer.current = setTimeout(() => setMega(null), 140);
  };
  const megaDept = departments.find((d) => d.key === mega);

  const firstName = user?.name?.split(' ')[0];

  return (
    <>
      <header className={`site-header${hidden && !focused && !mega ? ' is-hidden' : ''}${compact ? ' is-compact' : ''}`}>
        <div className="awning" aria-hidden="true" />
        <div className="bar wrap">
          <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setMobile(true)}>
            <MenuIcon />
          </button>
          <TLink to="/" className="brand" aria-label="Santhai home">
            <Logo />
            <span className="brand-name">Santhai</span>
          </TLink>

          <form className="search" role="search" onSubmit={submit}>
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setActive(-1);
              }}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 160)}
              onKeyDown={onKey}
              placeholder="Search for headphones, watches, lamps"
              aria-label="Search products"
              autoComplete="off"
              enterKeyHint="search"
            />
            <button type="submit" aria-label="Search">
              <SearchIcon />
            </button>
            {focused && rows.length > 0 && (
              <div className="suggest" role="listbox">
                {rows.map((r, i) => (
                  <TLink key={r.key} to={r.to} role="option" aria-selected={i === active} className={`suggest-row${i === active ? ' is-active' : ''}`} onMouseEnter={() => setActive(i)}>
                    {r.kind === 'product' ? (
                      <>
                        <span className="suggest-thumb">
                          <Photo id={r.p.photo} alt="" size={640} sizes="48px" />
                        </span>
                        <span className="suggest-text">
                          <span>{r.label}</span>
                          <small>{r.p.category}</small>
                        </span>
                        <b>{inr(r.p.price)}</b>
                      </>
                    ) : (
                      <>
                        <span className="suggest-thumb suggest-dept">
                          <SearchIcon />
                        </span>
                        <span className="suggest-text">
                          <span>{r.label}</span>
                          <small>Department</small>
                        </span>
                        <ArrowIcon />
                      </>
                    )}
                  </TLink>
                ))}
              </div>
            )}
          </form>

          <div className="actions">
            <div className="account" onMouseLeave={() => setAccount(false)}>
              {user ? (
                <button type="button" className="action" onClick={() => setAccount((a) => !a)} aria-expanded={account}>
                  <UserIcon />
                  <span className="action-label">Hi, {firstName}</span>
                  <ChevronIcon className="chev" />
                </button>
              ) : (
                <TLink to="/login" className="action">
                  <UserIcon />
                  <span className="action-label">Sign in</span>
                </TLink>
              )}
              {user && account && (
                <div className="account-menu">
                  <TLink to="/orders">Your orders</TLink>
                  <button type="button" onClick={() => { logout(); setAccount(false); go('/'); }}>
                    Sign out
                  </button>
                </div>
              )}
            </div>
            <button type="button" className="action cart-btn" data-cart-target onClick={() => cart.setOpen(true)} aria-label={`Cart, ${cart.count} items`}>
              <CartIcon />
              <span className="action-label">Cart</span>
              {cart.count > 0 && (
                <span className="badge" ref={badge}>
                  {cart.count}
                </span>
              )}
            </button>
          </div>
        </div>

        <nav className="deptnav" aria-label="Departments" onMouseLeave={hideMega}>
          <div className="wrap deptnav-row">
            {departments.map((d) => (
              <TLink key={d.key} to={shopPath({ department: d.key })} className={`deptlink${mega === d.key ? ' is-on' : ''}`} onMouseEnter={() => showMega(d.key)} onFocus={() => showMega(d.key)}>
                {d.name}
              </TLink>
            ))}
            <TLink to={shopPath({ deal: '1', sort: 'discount' })} className="deptlink deptlink-deals" onMouseEnter={() => setMega(null)}>
              Today's deals
            </TLink>
          </div>
          {megaDept && (
            <div className="mega" onMouseEnter={() => showMega(megaDept.key)} onMouseLeave={hideMega}>
              <div className="wrap mega-grid">
                <div>
                  <h3 className="mega-title">{megaDept.name}</h3>
                  <p className="mega-sub">{megaDept.tagline}</p>
                  <ul className="mega-list">
                    {megaDept.categories.map((c) => (
                      <li key={c.name}>
                        <TLink to={shopPath({ department: megaDept.key, category: c.name })}>
                          {c.name}
                          <small>{c.count}</small>
                        </TLink>
                      </li>
                    ))}
                  </ul>
                  <TLink to={shopPath({ department: megaDept.key })} className="mega-all">
                    Shop all {megaDept.name} <ArrowIcon />
                  </TLink>
                </div>
                <TLink to={shopPath({ department: megaDept.key })} className="mega-photo" style={{ '--accent': megaDept.accent }}>
                  <Photo id={megaDept.cover} alt="" size={640} sizes="360px" />
                  <span>From {inr(megaDept.from)}</span>
                </TLink>
              </div>
            </div>
          )}
        </nav>
      </header>

      <div className={`mobile-menu${mobile ? ' is-open' : ''}`} aria-hidden={!mobile}>
        <button type="button" className="mobile-scrim" aria-label="Close menu" onClick={() => setMobile(false)} tabIndex={mobile ? 0 : -1} />
        <div className="mobile-panel" data-lenis-prevent>
          <div className="mobile-top">
            <strong>{user ? `Hi, ${firstName}` : 'Welcome to Santhai'}</strong>
            <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setMobile(false)}>
              <CloseIcon />
            </button>
          </div>
          <div className="mobile-links">
            {user ? (
              <>
                <TLink to="/orders">Your orders</TLink>
                <button type="button" onClick={() => { logout(); setMobile(false); }}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <TLink to="/login">Sign in</TLink>
                <TLink to="/register">Create account</TLink>
              </>
            )}
          </div>
          <p className="mobile-heading">Departments</p>
          {departments.map((d) => (
            <div key={d.key} className="mobile-dept">
              <button type="button" onClick={() => setOpenDept(openDept === d.key ? null : d.key)} aria-expanded={openDept === d.key}>
                {d.name}
                <ChevronIcon />
              </button>
              {openDept === d.key && (
                <div className="mobile-cats">
                  <TLink to={shopPath({ department: d.key })}>All {d.name}</TLink>
                  {d.categories.map((c) => (
                    <TLink key={c.name} to={shopPath({ department: d.key, category: c.name })}>
                      {c.name}
                    </TLink>
                  ))}
                </div>
              )}
            </div>
          ))}
          <TLink to={shopPath({ deal: '1', sort: 'discount' })} className="mobile-deals">
            Today's deals
          </TLink>
        </div>
      </div>
    </>
  );
}
