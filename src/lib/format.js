const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const inr = (n) => `₹${nf.format(Math.round(n))}`;
export const compact = (n) => nf.format(n);

export const FREE_DELIVERY_ABOVE = 499;
export const DELIVERY_FEE = 40;
export const deliveryFor = (subtotal) => (subtotal <= 0 || subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE);

const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export function deliveryWindow(from = 3, to = 5) {
  const add = (d) => new Date(Date.now() + d * 86400000);
  return `${dayFormat.format(add(from))} to ${dayFormat.format(add(to))}`;
}

const dateTime = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const when = (iso) => dateTime.format(new Date(iso));

export const productPath = (p) => `/product/${p.slug}`;
export const shopPath = (params = {}) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) s.set(k, v);
  const q = s.toString();
  return q ? `/shop?${q}` : '/shop';
};
