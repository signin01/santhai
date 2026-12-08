import { gsap, prefersReduced } from './motion.js';

// A copy of the product photo flies up to the cart button.
export function flyToCart(source) {
  const target = document.querySelector('[data-cart-target]');
  if (!source || !target || prefersReduced()) return;
  const a = source.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const clone = source.cloneNode(true);
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    margin: '0',
    zIndex: '9999',
    pointerEvents: 'none',
    objectFit: 'contain',
    background: '#fff',
    borderRadius: '14px',
    boxShadow: '0 14px 34px rgba(16,22,63,.28)',
    mixBlendMode: 'normal',
  });
  document.body.appendChild(clone);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  gsap
    .timeline({ onComplete: () => clone.remove() })
    .to(clone, { x: dx, duration: 0.8, ease: 'power2.in' }, 0)
    .to(clone, { y: dy, duration: 0.8, ease: 'back.in(1.4)' }, 0)
    .to(clone, { scale: 0.1, opacity: 0.4, duration: 0.8, ease: 'power2.in' }, 0);
}
