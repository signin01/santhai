import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { gsap, getLenis, prefersReduced, scrollToTop } from '../lib/motion.js';

const NavContext = createContext(null);
export const useNav = () => useContext(NavContext);

const STRIPS = 7;

// Page changes close a set of indigo shutters over the screen, swap the page behind them, then lift them.
export function NavProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const curtain = useRef(null);
  const busy = useRef(false);
  const here = useRef('');
  here.current = location.pathname + location.search;

  const go = useCallback(
    (to, options) => {
      const target = typeof to === 'string' ? to : `${to.pathname ?? ''}${to.search ?? ''}`;
      if (busy.current) return;
      if (target === here.current || prefersReduced() || !curtain.current) {
        navigate(to, options);
        return;
      }
      busy.current = true;
      const strips = curtain.current.children;
      gsap
        .timeline({
          onComplete: () => {
            busy.current = false;
          },
        })
        .set(curtain.current, { display: 'flex' })
        .fromTo(
          strips,
          { scaleY: 0, transformOrigin: '50% 0%' },
          { scaleY: 1, duration: 0.42, ease: 'power3.inOut', stagger: 0.035 },
        )
        .add(() => {
          navigate(to, options);
          getLenis()?.stop();
        })
        .to({}, { duration: 0.12 })
        .add(() => {
          scrollToTop();
          getLenis()?.start();
        })
        .set(strips, { transformOrigin: '50% 100%' })
        .to(strips, { scaleY: 0, duration: 0.5, ease: 'power3.inOut', stagger: 0.035 })
        .set(curtain.current, { display: 'none' });
    },
    [navigate],
  );

  // Back and forward buttons also start at the top of the page.
  useEffect(() => {
    scrollToTop();
  }, [location.pathname]);

  const value = useMemo(() => ({ go }), [go]);
  return (
    <NavContext.Provider value={value}>
      {children}
      <div className="curtain" ref={curtain} aria-hidden="true">
        {Array.from({ length: STRIPS }, (_, i) => (
          <span key={i} />
        ))}
      </div>
    </NavContext.Provider>
  );
}

// A link that plays the page transition.
export function TLink({ to, children, onClick, ...rest }) {
  const { go } = useNav();
  return (
    <a
      href={to}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return;
        e.preventDefault();
        go(to);
      }}
    >
      {children}
    </a>
  );
}
