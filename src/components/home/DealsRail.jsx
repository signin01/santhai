import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TLink } from '../Nav.jsx';
import ProductCard from '../ProductCard.jsx';
import { ArrowIcon, ArrowLeftIcon } from '../icons.jsx';
import { MaskTitle } from '../Reveals.jsx';
import { shopPath } from '../../lib/format.js';
import { gsap, prefersReduced } from '../../lib/motion.js';

const pad = (n) => String(n).padStart(2, '0');
function untilMidnight() {
  const now = new Date();
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const s = Math.max(0, Math.floor((end - now) / 1000));
  return { h: pad(Math.floor(s / 3600)), m: pad(Math.floor((s % 3600) / 60)), s: pad(s % 60) };
}

export default function DealsRail({ items }) {
  const rail = useRef(null);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });
  const [left, setLeft] = useState(untilMidnight);

  useEffect(() => {
    const t = setInterval(() => setLeft(untilMidnight()), 1000);
    return () => clearInterval(t);
  }, []);

  useLayoutEffect(() => {
    if (prefersReduced() || !rail.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.deals-rail .card', {
        x: 140,
        opacity: 0,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.07,
        clearProps: 'transform',
        scrollTrigger: { trigger: rail.current, start: 'top 88%', once: true },
      });
    }, rail);
    return () => ctx.revert();
  }, [items.length]);

  const nudge = (dir) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: 'smooth' });

  // Drag with a mouse to move the rail. Touch screens scroll it natively.
  const onDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const r = rail.current;
    drag.current = { down: true, x: e.clientX, left: r.scrollLeft, moved: false };
    r.style.scrollSnapType = 'none';
    r.classList.add('is-dragging');
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d.down) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    rail.current.scrollLeft = d.left - dx;
  };
  const onUp = () => {
    if (!drag.current.down) return;
    drag.current.down = false;
    rail.current.style.scrollSnapType = '';
    rail.current.classList.remove('is-dragging');
  };

  return (
    <section className="deals" aria-labelledby="deals-title">
      <div className="wrap deals-head">
        <MaskTitle className="h2">
          <span id="deals-title">Deals of the day</span>
        </MaskTitle>
        <div className="deals-meta">
          <p className="countdown" role="timer" aria-label={`Deals end in ${left.h} hours ${left.m} minutes`}>
            <span>Ends in</span>
            <b>{left.h}</b>:<b>{left.m}</b>:<b>{left.s}</b>
          </p>
          <TLink to={shopPath({ deal: '1', sort: 'discount' })} className="link-arrow">
            See all deals <ArrowIcon />
          </TLink>
        </div>
      </div>
      <div className="deals-stage">
        <div
          className="deals-rail"
          ref={rail}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          onClickCapture={(e) => {
            if (drag.current.moved) {
              e.preventDefault();
              e.stopPropagation();
              drag.current.moved = false;
            }
          }}
        >
          {items.map((p) => (
            <ProductCard key={p.slug} product={p} reveal={false} sizes="280px" />
          ))}
        </div>
        <button type="button" className="rail-btn rail-prev" aria-label="Previous deals" onClick={() => nudge(-1)}>
          <ArrowLeftIcon />
        </button>
        <button type="button" className="rail-btn rail-next" aria-label="More deals" onClick={() => nudge(1)}>
          <ArrowIcon />
        </button>
      </div>
    </section>
  );
}
