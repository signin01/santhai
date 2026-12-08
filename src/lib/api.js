import { useEffect, useState } from 'react';

const TOKEN_KEY = 'santhai.token';
export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};
export const setToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage can be switched off in private windows */
  }
};

export class ApiError extends Error {
  constructor(message, status, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach the shop server. Make sure "npm run dev" is still running.', 0);
  }
  const data = await res.json().catch(() => ({}));
  // Our own server always sends a sentence. Anything else (a hosting error, for example) gets the plain message.
  if (!res.ok) throw new ApiError((typeof data.error === 'string' && data.error) || 'Something went wrong. Please try again.', res.status, data.fields);
  return data;
}

// Builds "?a=1&b=2" and leaves out empty values.
export function qs(params) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '' || v === false) continue;
    p.set(k, v === true ? '1' : Array.isArray(v) ? v.join(',') : v);
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}

// Loads a URL and keeps the last answer, so going back to a page shows it instantly while it refreshes.
const memory = new Map();
export function useApi(path) {
  const [state, setState] = useState(() => ({ data: memory.get(path) ?? null, error: null, loading: !memory.has(path) }));
  useEffect(() => {
    if (!path) return undefined;
    const ac = new AbortController();
    setState({ data: memory.get(path) ?? null, error: null, loading: !memory.has(path) });
    api(path, { signal: ac.signal })
      .then((data) => {
        memory.set(path, data);
        setState({ data, error: null, loading: false });
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ data: memory.get(path) ?? null, error, loading: false });
      });
    return () => ac.abort();
  }, [path]);
  return state;
}
