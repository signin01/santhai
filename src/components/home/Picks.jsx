import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { TLink } from '../Nav.jsx';
import ProductCard from '../ProductCard.jsx';
import { ArrowIcon } from '../icons.jsx';
import { MaskTitle } from '../Reveals.jsx';
import { shopPath } from '../../lib/format.js';
import { Flip, gsap, prefersReduced } from '../../lib/motion.js';

const SHOW = 8;

// Popular products with department chips. Changing the chip reshuffles the grid with an animated move.
export default function Picks({ products, departments }) {
  const [dept, setDept] = useState('all');
  const grid = useRef(null);
  const before = useRef(null);

  const visible = useMemo(() => {
    if (dept !== 'all') return new Set(products.filter((p) => p.department === dept).slice(0, SHOW).map((p) => p.slug));
    // "All" takes turns across departments so the first screen has some variety.
    const lists = departments.map((d) => products.filter((p) => p.department === d.key));
    const mixed = [];
    for (let i = 0; mixed.length < SHOW && i < 8; i++) for (const l of lists) if (l[i] && mixed.length < SHOW) mixed.push(l[i].slug);
    return new Set(mixed);
  }, [dept, products, departments]);

  // Only the cards that can ever be on show are drawn: the first few of each department.
  const cells = useMemo(() => {
    const keep = new Set();
    for (const d of departments) for (const p of products.filter((x) => x.department === d.key).slice(0, SHOW)) keep.add(p.slug);
    return products.filter((p) => keep.has(p.slug));
  }, [products, departments]);

  const choose = (key) => {
    if (key === dept) return;
    if (!prefersReduced()) {
      grid.current.style.minHeight = `${grid.current.offsetHeight}px`;
      before.current = Flip.getState(grid.current.querySelectorAll('.picks-cell'));
    }
    setDept(key);
  };

  useLayoutEffect(() => {
    if (!before.current) return;
    Flip.from(before.current, {
      duration: 0.75,
      ease: 'power3.inOut',
      absolute: true,
      stagger: 0.025,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.88 }, { opacity: 1, scale: 1, duration: 0.6, ease: 'power3.out', delay: 0.25 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.88, duration: 0.35, ease: 'power2.in' }),
      onComplete: () => {
        if (grid.current) grid.current.style.minHeight = '';
      },
    });
    before.current = null;
  }, [dept]);

  // The first eight cards slide up as the section arrives.
  useLayoutEffect(() => {
    if (prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      const cards = gsap.utils.toArray('.picks-cell', grid.current).filter((c) => !c.hidden);
      gsap.from(cards, {
        y: 70,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.07,
        scrollTrigger: { trigger: grid.current, start: 'top 85%', once: true },
      });
    }, grid);
    return () => ctx.revert();
  }, []);

  return (
    <section className="picks wrap" aria-labelledby="picks-title">
      <div className="picks-head">
        <MaskTitle className="h2">
          <span id="picks-title">Popular right now</span>
        </MaskTitle>
        <TLink to={shopPath({ sort: 'popular' })} className="link-arrow">
          Browse everything <ArrowIcon />
        </TLink>
      </div>
      <div className="chips" role="tablist" aria-label="Filter popular products by department">
        <button type="button" role="tab" aria-selected={dept === 'all'} className={dept === 'all' ? 'chip is-on' : 'chip'} onClick={() => choose('all')}>
          All departments
        </button>
        {departments.map((d) => (
          <button key={d.key} type="button" role="tab" aria-selected={dept === d.key} className={dept === d.key ? 'chip is-on' : 'chip'} onClick={() => choose(d.key)}>
            {d.name}
          </button>
        ))}
      </div>
      <div className="grid picks-grid" ref={grid}>
        {cells.map((p) => (
          <div key={p.slug} className="picks-cell" hidden={!visible.has(p.slug)}>
            <ProductCard product={p} reveal={false} />
          </div>
        ))}
      </div>
    </section>
  );
}
