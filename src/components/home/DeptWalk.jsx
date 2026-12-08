import { useLayoutEffect, useMemo, useRef } from 'react';
import { TLink } from '../Nav.jsx';
import Photo from '../Photo.jsx';
import { ArrowIcon } from '../icons.jsx';
import { photoById } from '../../../shared/photos.js';
import { compact, inr, shopPath } from '../../lib/format.js';
import { gsap } from '../../lib/motion.js';

const PLATES = ['plate-a', 'plate-b', 'plate-c'];
const DEPTH = [0.5, 1.15, 0.8];

// A walk through the departments. The page stays still while the departments slide past sideways,
// and the photos in each one drift at their own speed so the scene has depth.
export default function DeptWalk({ departments, products }) {
  const root = useRef(null);

  const panels = useMemo(
    () =>
      departments.map((d) => {
        const mine = products.filter((p) => p.department === d.key);
        const picks = [];
        // Plain-background photos first, then photos with their own setting if a plate is still empty.
        for (const wantScene of [false, true]) {
          for (const p of mine) {
            if (picks.length === 3) break;
            const isScene = photoById[p.photo]?.mode === 'scene';
            if (isScene !== wantScene || picks.some((x) => x.id === p.photo)) continue;
            picks.push({ id: p.photo, name: p.name });
          }
        }
        // A department with no popular products on the page still shows its own cover photo.
        if (!picks.length) picks.push({ id: d.cover, name: d.name });
        return { ...d, picks };
      }),
    [departments, products],
  );

  useLayoutEffect(() => {
    const el = root.current;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      const track = el.querySelector('.walk-track');
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      // With many departments the sideways trip is long. The page scroll that drives it is capped at
      // ten screens, so the walk never feels endless; it just moves a little faster on a long track.
      const span = () => Math.min(distance(), window.innerHeight * 10);
      const move = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${span()}`, pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true },
      });
      gsap.utils.toArray('.walk-panel', el).forEach((panel) => {
        panel.querySelectorAll('[data-depth]').forEach((node) => {
          const d = parseFloat(node.dataset.depth);
          gsap.fromTo(
            node,
            { x: () => d * 170 },
            { x: () => -d * 170, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } },
          );
        });
        const title = panel.querySelector('.walk-title');
        if (title) {
          gsap.fromTo(
            title,
            { x: 140 },
            { x: -40, ease: 'none', scrollTrigger: { trigger: panel, containerAnimation: move, start: 'left right', end: 'center left', scrub: true } },
          );
        }
      });
      gsap.to(el.querySelector('.walk-bar span'), {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: () => `+=${span()}`, scrub: true },
      });
    });
    return () => mm.revert();
  }, [panels.length]);

  return (
    <section className="walk" ref={root} aria-label="Walk through the departments">
      <div className="walk-track">
        <div className="walk-panel walk-intro">
          <h2 className="walk-title display">
            Walk through
            <br />
            the market.
          </h2>
          <p className="walk-lede">Every department, one stall after another. Keep scrolling and the aisles slide by.</p>
        </div>
        {panels.map((d) => (
          <div key={d.key} className="walk-panel" style={{ '--accent': d.accent }}>
            <div className="walk-copy">
              <h3 className="walk-title display">{d.name}</h3>
              <p className="walk-tag">{d.tagline}</p>
              <p className="walk-count">
                {compact(d.count)} products from {inr(d.from)}
                {d.deals > 0 ? `, ${d.deals} on deal` : ''}
              </p>
              <TLink to={shopPath({ department: d.key })} className="btn btn-primary walk-btn">
                Shop {d.name}
                <ArrowIcon />
              </TLink>
            </div>
            <div className="walk-stage">
              {d.picks.map(({ id, name }, i) => (
                <div key={id} className={`walk-plate ${PLATES[i]}`} data-depth={DEPTH[i]}>
                  <Photo id={id} alt={name} size={1200} sizes="(min-width: 900px) 30vw, 70vw" eager />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="walk-bar" aria-hidden="true">
        <span />
      </div>
    </section>
  );
}
