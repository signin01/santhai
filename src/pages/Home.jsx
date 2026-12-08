import { useEffect, useRef } from 'react';
import Hero from '../components/home/Hero.jsx';
import Promises from '../components/home/Promises.jsx';
import DealsRail from '../components/home/DealsRail.jsx';
import DeptWalk from '../components/home/DeptWalk.jsx';
import Marquee from '../components/home/Marquee.jsx';
import Picks from '../components/home/Picks.jsx';
import { useReveals } from '../components/Reveals.jsx';
import { useApi } from '../lib/api.js';
import { refreshSoon } from '../lib/motion.js';

export default function Home() {
  const root = useRef(null);
  const departments = useApi('/departments');
  const popular = useApi('/products?sort=popular&limit=150');
  const deals = useApi('/products?deal=1&sort=discount&limit=12');
  const ready = !!(departments.data && popular.data && deals.data);

  useReveals(root, [ready]);
  useEffect(() => {
    if (ready) refreshSoon(250);
  }, [ready]);

  const deps = departments.data?.departments ?? [];
  const failed = departments.error || popular.error;

  return (
    <div className="home" ref={root}>
      <Hero />
      <Promises />
      {failed && (
        <div className="wrap" style={{ paddingBlock: 40 }}>
          <p className="notice notice-error">{(departments.error || popular.error).message}</p>
        </div>
      )}
      {deals.data && <DealsRail items={deals.data.items} />}
      {ready && <DeptWalk departments={deps} products={popular.data.items} />}
      {deps.length > 0 && <Marquee words={deps.map((d) => d.name)} />}
      {ready && <Picks products={popular.data.items} departments={deps} />}
    </div>
  );
}
