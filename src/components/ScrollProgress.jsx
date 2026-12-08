import { useLayoutEffect, useRef } from 'react';
import { gsap, prefersReduced } from '../lib/motion.js';

// A thin bar across the top that fills as you read down the page.
export default function ScrollProgress() {
  const bar = useRef(null);
  useLayoutEffect(() => {
    if (prefersReduced()) return undefined;
    const ctx = gsap.context(() => {
      gsap.to(bar.current, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: { trigger: document.documentElement, start: 'top top', end: 'bottom bottom', scrub: 0.2, invalidateOnRefresh: true },
      });
    });
    return () => ctx.revert();
  }, []);
  return <div className="progress" ref={bar} aria-hidden="true" />;
}
