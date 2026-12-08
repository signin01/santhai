import { useLayoutEffect, useRef } from 'react';
import { TLink } from './Nav.jsx';
import { useApi } from '../lib/api.js';
import { shopPath } from '../lib/format.js';
import { gsap, ScrollTrigger, prefersReduced } from '../lib/motion.js';

export default function Footer() {
  const root = useRef(null);
  const { data } = useApi('/departments');
  const departments = data?.departments ?? [];

  // The big wordmark rises letter by letter as the footer scrolls into view.
  useLayoutEffect(() => {
    if (prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.foot-word span', {
        yPercent: 105,
        duration: 1.1,
        ease: 'power4.out',
        stagger: 0.06,
        scrollTrigger: { trigger: '.foot-word', start: 'top 92%', once: true },
      });
    }, root);
    const refresh = setTimeout(() => ScrollTrigger.refresh(), 400);
    return () => {
      clearTimeout(refresh);
      ctx.revert();
    };
  }, []);

  return (
    <footer className="site-footer" ref={root}>
      <div className="foot-top wrap">
        <div className="foot-cols">
          <div>
            <h3>Shop</h3>
            <ul>
              {departments.map((d) => (
                <li key={d.key}>
                  <TLink to={shopPath({ department: d.key })}>{d.name}</TLink>
                </li>
              ))}
              <li>
                <TLink to={shopPath({ deal: '1', sort: 'discount' })}>Today's deals</TLink>
              </li>
            </ul>
          </div>
          <div>
            <h3>Your account</h3>
            <ul>
              <li>
                <TLink to="/login">Sign in</TLink>
              </li>
              <li>
                <TLink to="/orders">Your orders</TLink>
              </li>
              <li>
                <TLink to="/cart">Your cart</TLink>
              </li>
            </ul>
          </div>
          <div>
            <h3>About this store</h3>
            <ul>
              <li>
                <TLink to="/credits">Photo credits</TLink>
              </li>
              <li>
                <a href="https://www.pexels.com" target="_blank" rel="noreferrer">
                  Photos from Pexels
                </a>
              </li>
              <li>
                <a href="https://unsplash.com" target="_blank" rel="noreferrer">
                  Photos from Unsplash
                </a>
              </li>
            </ul>
          </div>
        </div>
        <p className="foot-note">
          Santhai is a demo store built to show what an online marketplace can do. Prices, discounts, ratings and stock are sample data, and no real orders are taken or paid for. Brand names only describe what is shown in each photograph, and the brands have no connection with this store.
          Every photograph is by an independent photographer on Pexels or Unsplash.
        </p>
      </div>
      <div className="foot-word" aria-hidden="true">
        {'Santhai'.split('').map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </div>
    </footer>
  );
}
