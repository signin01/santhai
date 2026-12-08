import { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, prefersReduced } from '../../lib/motion.js';

// A ribbon of department names. It drifts on its own and speeds up in whichever direction you scroll.
export default function Marquee({ words }) {
  const root = useRef(null);

  useLayoutEffect(() => {
    if (prefersReduced() || !root.current) return undefined;
    let dir = 1;
    let boost = 1;
    // More department names make a longer ribbon, so it takes longer to go round and keeps the same speed.
    const tween = gsap.to(root.current.querySelector('.marquee-track'), { xPercent: -50, ease: 'none', duration: Math.max(40, words.length * 10), repeat: -1 });
    const trigger = ScrollTrigger.create({
      trigger: root.current,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        dir = self.direction;
        boost = Math.min(8, 1 + Math.abs(self.getVelocity()) / 260);
      },
    });
    const settle = () => {
      boost += (1 - boost) * 0.06;
      tween.timeScale(dir * boost);
    };
    gsap.ticker.add(settle);
    return () => {
      gsap.ticker.remove(settle);
      trigger.kill();
      tween.kill();
    };
  }, []);

  const items = [...words, ...words, ...words, ...words];
  return (
    <section className="marquee" ref={root} aria-hidden="true">
      <div className="marquee-track">
        {[0, 1].map((copy) => (
          <div className="marquee-set" key={copy}>
            {items.map((w, i) => (
              <span key={`${copy}-${i}`} className={i % 2 ? 'is-outline' : ''}>
                {w}
                <i />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
