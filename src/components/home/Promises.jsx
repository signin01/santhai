import { ReturnIcon, TruckIcon, WalletIcon } from '../icons.jsx';
import { promises } from '../../data/site.js';

const icons = { truck: TruckIcon, wallet: WalletIcon, return: ReturnIcon };

export default function Promises() {
  return (
    <section className="promises" aria-label="Our promises">
      <ul className="wrap promises-row">
        {promises.map((p) => {
          const Icon = icons[p.icon];
          return (
            <li key={p.title}>
              <Icon width="1.9em" height="1.9em" />
              <div>
                <strong>{p.title}</strong>
                <span>{p.text}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
