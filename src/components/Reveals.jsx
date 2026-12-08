import { useLayoutEffect } from 'react';
import { gsap, ScrollTrigger, prefersReduced } from '../lib/motion.js';

// Cards and headings inside `ref` fade into place as they enter the screen.
//   [data-reveal]  gets a gentle rise, items that arrive together are staggered
//   .mask-in       is a heading line that slides up from behind a mask
export function useReveals(ref, deps = []) {
  useLayoutEffect(() => {
    if (!ref.current || prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray('[data-reveal]').filter((el) => !el.dataset.revealed && !el.closest('[data-no-reveal]'));
      if (items.length) {
        gsap.set(items, { opacity: 0, y: 36 });
        ScrollTrigger.batch(items, {
          start: 'top 94%',
          once: true,
          onEnter: (batch) => {
            batch.forEach((el) => {
              el.dataset.revealed = '1';
            });
            gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, overwrite: true, clearProps: 'transform' });
          },
        });
      }
      gsap.utils.toArray('.mask-in').forEach((el) => {
        gsap.from(el, { yPercent: 110, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
    }, ref);
    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// A heading whose text slides up from behind a mask.
export function MaskTitle({ as: Tag = 'h2', className = '', children }) {
  return (
    <Tag className={`mask ${className}`}>
      <span className="mask-in">{children}</span>
    </Tag>
  );
}
