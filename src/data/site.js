// Words and pictures for the home page scenes. The photo numbers match shared/photos.js.
import { shopPath } from '../lib/format.js';

export const campaigns = [
  {
    key: 'sound',
    bg: '#ffb400',
    ink: '#10163f',
    lines: ['Sound,', 'up close.'],
    text: 'Headphones, earbuds and speakers for the commute, the desk and the terrace.',
    cta: 'Shop audio',
    to: shopPath({ department: 'electronics', category: 'Headphones' }),
    photo: '30428608',
    btnBg: '#10163f',
    btnFg: '#ffffff',
  },
  {
    key: 'time',
    bg: '#2747e8',
    ink: '#ffffff',
    lines: ['Time,', 'well kept.'],
    text: 'Watches for the office, the weekend and the wedding.',
    cta: 'Shop watches',
    to: shopPath({ department: 'fashion', category: 'Watches' }),
    photo: '20197656',
    btnBg: '#ffb400',
    btnFg: '#10163f',
  },
  {
    key: 'steps',
    bg: '#d7263d',
    ink: '#ffffff',
    lines: ['Steps', 'worth taking.'],
    text: 'Sneakers and formal shoes made for long days on your feet.',
    cta: 'Shop footwear',
    to: shopPath({ department: 'fashion', category: 'Footwear' }),
    photo: '5526492',
    btnBg: '#ffffff',
    btnFg: '#b81d31',
  },
  {
    key: 'home',
    bg: '#0f7b4f',
    ink: '#ffffff',
    lines: ['A home that', 'feels like yours.'],
    text: 'Lamps, kettles, coffee machines and mugs for every corner of the house.',
    cta: 'Shop home',
    to: shopPath({ department: 'home' }),
    photo: '7439756',
    btnBg: '#ffb400',
    btnFg: '#10163f',
  },
];

export const promises = [
  { icon: 'truck', title: 'Free delivery over ₹499', text: 'Smaller orders pay a flat ₹40.' },
  { icon: 'wallet', title: 'Pay on delivery', text: 'Or choose UPI and card in the demo checkout.' },
  { icon: 'return', title: '7-day easy returns', text: 'Sample policy for this demo store.' },
];
