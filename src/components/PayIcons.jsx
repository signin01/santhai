import { WalletIcon } from './icons.jsx';

const base = { width: '1.4em', height: '1.4em', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const PhoneIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="7" y="2.5" width="10" height="19" rx="2.4" />
    <path d="M10.5 18.5h3" />
    <path d="M9.6 9.6l1.8 1.8 3-3.4" />
  </svg>
);
export const CardIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="2.5" y="5" width="19" height="14" rx="2.4" />
    <path d="M2.5 10h19M6 15h4" />
  </svg>
);
export const BankIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M3 9.5 12 4l9 5.5M5 10v7M9.7 10v7M14.3 10v7M19 10v7M3.5 19.5h17" />
  </svg>
);
export const CashIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="2.5" y="6.5" width="19" height="11" rx="2" />
    <circle cx="12" cy="12" r="2.6" />
    <path d="M6 9.5v.1M18 14.5v.1" />
  </svg>
);
export const LockIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="5" y="10.5" width="14" height="10" rx="2.2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </svg>
);
export const ShieldIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 3 4.5 6v5.6c0 4.4 3 8 7.5 9.4 4.5-1.4 7.5-5 7.5-9.4V6z" />
    <path d="M8.8 12.2l2.2 2.2 4.2-4.6" />
  </svg>
);

const ICONS = { upi: PhoneIcon, card: CardIcon, netbanking: BankIcon, wallet: WalletIcon, cod: CashIcon };
export function MethodIcon({ name, ...rest }) {
  const Icon = ICONS[name] ?? CardIcon;
  return <Icon {...rest} />;
}
