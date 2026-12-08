import { useLayoutEffect, useRef, useState } from 'react';
import { TLink } from '../Nav.jsx';
import { ArrowIcon } from '../icons.jsx';
import { campaigns } from '../../data/site.js';
import { heroSrc } from '../../lib/photos.js';
import { gsap, prefersReduced } from '../../lib/motion.js';

// The opening scene. The screen stays put while you scroll: the colour wipes from one collection to the next,
// the headline lines slide away and the next product swings into place.
export default function Hero() {
  const root = useRef(null);
  const [step, setStep] = useState(0);

  useLayoutEffect(() => {
    const el = root.current;
    const slides = gsap.utils.toArray('.hero-slide', el);
    const bgs = gsap.utils.toArray('.hero-bg', el);
    const n = slides.length;
    if (prefersReduced()) {
      el.dataset.static = '1';
      return undefined;
    }
    delete el.dataset.static;

    const lines = (s) => s.querySelectorAll('.hero-line > span');
    const photo = (s) => s.querySelector('.hero-photo');
    const rise = (s) => s.querySelectorAll('.hero-rise');

    const ctx = gsap.context(() => {
      gsap.set(bgs.slice(1), { clipPath: 'circle(0% at 72% 56%)' });
      gsap.set(slides.slice(1), { autoAlpha: 0 });

      // Opening moment: the first headline and product arrive.
      gsap
        .timeline({ delay: 0.15 })
        .from(lines(slides[0]), { yPercent: 118, duration: 1.15, ease: 'power4.out', stagger: 0.1 }, 0)
        .from(rise(slides[0]), { y: 26, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.1 }, 0.55)
        .from(photo(slides[0]), { y: 110, scale: 0.88, opacity: 0, duration: 1.4, ease: 'power3.out' }, 0.1);

      // Scroll-driven part.
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: el,
          start: 'top top',
          end: () => `+=${Math.round(window.innerHeight * (n - 1) * 1.2)}`,
          pin: '.hero-pin',
          scrub: 0.7,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => setStep(Math.min(n - 1, Math.round(self.progress * (n - 1)))),
        },
      });

      for (let i = 1; i < n; i++) {
        const at = (i - 1) * 1.5;
        const out = slides[i - 1];
        const next = slides[i];
        tl.to(lines(out), { yPercent: -118, duration: 0.5, ease: 'power2.in', stagger: 0.06 }, at + 0.15)
          .to(rise(out), { y: -24, opacity: 0, duration: 0.4, ease: 'power2.in' }, at + 0.1)
          .to(photo(out), { xPercent: -34, yPercent: -6, rotate: -9, scale: 0.8, opacity: 0, duration: 0.8, ease: 'power2.in' }, at + 0.1)
          .to(bgs[i], { clipPath: 'circle(150% at 72% 56%)', duration: 1.05, ease: 'power2.inOut' }, at + 0.35)
          .set(out, { autoAlpha: 0 }, at + 0.95)
          .set(next, { autoAlpha: 1 }, at + 0.5)
          .fromTo(lines(next), { yPercent: 118 }, { yPercent: 0, duration: 0.65, ease: 'power3.out', stagger: 0.08 }, at + 0.8)
          .fromTo(rise(next), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out', stagger: 0.08 }, at + 1.0)
          .fromTo(photo(next), { xPercent: 34, yPercent: 8, rotate: 10, scale: 0.8, opacity: 0 }, { xPercent: 0, yPercent: 0, rotate: 0, scale: 1, opacity: 1, duration: 0.9, ease: 'power3.out' }, at + 0.7);
      }
      tl.to({}, { duration: 0.55 });

      gsap.to('.hero-hint', {
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: el, start: 'top top', end: '+=240', scrub: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section className="hero" ref={root} aria-label="Featured collections">
      <div className="hero-pin">
        {campaigns.map((c) => (
          <div key={c.key} className="hero-bg" style={{ background: c.bg }} />
        ))}
        {campaigns.map((c, i) => {
          const Title = i === 0 ? 'h1' : 'h2';
          return (
            <article key={c.key} className="hero-slide" style={{ color: c.ink, '--bg': c.bg, '--btn-bg': c.btnBg, '--btn-fg': c.btnFg }}>
              <div className="hero-copy">
                <Title className="hero-title display">
                  {c.lines.map((line) => (
                    <span key={line} className="hero-line">
                      <span>{line}</span>
                    </span>
                  ))}
                </Title>
                <p className="hero-text hero-rise">{c.text}</p>
                <TLink to={c.to} className="btn hero-btn hero-rise">
                  {c.cta}
                  <ArrowIcon />
                </TLink>
              </div>
              <div className="hero-photo">
                <img src={heroSrc(c.photo)} alt="" decoding="async" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
              </div>
            </article>
          );
        })}
        <ol className="hero-steps" aria-hidden="true" style={{ color: campaigns[step].ink }}>
          {campaigns.map((c, i) => (
            <li key={c.key} className={i === step ? 'on' : ''} />
          ))}
        </ol>
        <p className="hero-hint" aria-hidden="true" style={{ color: campaigns[step].ink }}>
          Keep scrolling
        </p>
      </div>
    </section>
  );
}
