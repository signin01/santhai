import { useRef } from 'react';
import { ArrowIcon, ArrowLeftIcon } from './icons.jsx';

// A row of cards that scrolls sideways: drag with a mouse, swipe on a phone, or use the arrow buttons.
export default function Rail({ label, children }) {
  const rail = useRef(null);
  const drag = useRef({ down: false, x: 0, left: 0, moved: false });

  const nudge = (dir) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: 'smooth' });
  const onDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { down: true, x: e.clientX, left: rail.current.scrollLeft, moved: false };
    rail.current.style.scrollSnapType = 'none';
    rail.current.classList.add('is-dragging');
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
    <div className="deals-stage">
      <div
        className="deals-rail"
        ref={rail}
        role="group"
        aria-label={label}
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
        {children}
      </div>
      <button type="button" className="rail-btn rail-prev" aria-label={`Previous ${label}`} onClick={() => nudge(-1)}>
        <ArrowLeftIcon />
      </button>
      <button type="button" className="rail-btn rail-next" aria-label={`More ${label}`} onClick={() => nudge(1)}>
        <ArrowIcon />
      </button>
    </div>
  );
}
