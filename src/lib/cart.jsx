import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const KEY = 'santhai.cart.v1';
const MAX_EACH = 10;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

const snapshot = (p, qty) => ({
  slug: p.slug,
  name: p.name,
  brand: p.brand,
  price: p.price,
  mrp: p.mrp,
  photo: p.photo,
  stock: p.stock,
  qty,
});

export function CartProvider({ children }) {
  const [lines, setLines] = useState(load);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines]);

  const value = useMemo(() => {
    const limitFor = (line) => Math.max(1, Math.min(MAX_EACH, line.stock ?? MAX_EACH));
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      subtotal: lines.reduce((n, l) => n + l.price * l.qty, 0),
      savings: lines.reduce((n, l) => n + Math.max(0, (l.mrp ?? l.price) - l.price) * l.qty, 0),
      open,
      setOpen,
      bump,
      add(product, qty = 1) {
        if (product.stock <= 0) return;
        setLines((current) => {
          const i = current.findIndex((l) => l.slug === product.slug);
          if (i === -1) return [...current, snapshot(product, Math.min(qty, limitFor(product)))];
          const next = [...current];
          next[i] = { ...next[i], ...snapshot(product, 0), qty: Math.min(limitFor(product), next[i].qty + qty) };
          return next;
        });
        setBump((b) => b + 1);
      },
      setQty(slug, qty) {
        setLines((current) =>
          current.flatMap((l) => {
            if (l.slug !== slug) return [l];
            if (qty <= 0) return [];
            return [{ ...l, qty: Math.min(limitFor(l), qty) }];
          }),
        );
      },
      remove(slug) {
        setLines((current) => current.filter((l) => l.slug !== slug));
      },
      clear() {
        setLines([]);
      },
      // Brings prices and stock in line with the shop. Items the shop no longer sells are dropped.
      sync(items) {
        const bySlug = new Map(items.map((p) => [p.slug, p]));
        setLines((current) => {
          const next = current
            .filter((l) => bySlug.has(l.slug) && bySlug.get(l.slug).stock > 0)
            .map((l) => {
              const p = bySlug.get(l.slug);
              return { ...l, ...snapshot(p, 0), qty: Math.min(l.qty, limitFor(p)) };
            });
          const same = next.length === current.length && next.every((l, i) => JSON.stringify(l) === JSON.stringify(current[i]));
          return same ? current : next;
        });
      },
    };
  }, [lines, open, bump]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
