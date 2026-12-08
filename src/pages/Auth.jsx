import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TLink, useNav } from '../components/Nav.jsx';
import Photo from '../components/Photo.jsx';
import { Logo } from '../components/icons.jsx';
import { useAuth } from '../lib/auth.jsx';
import { gsap, prefersReduced } from '../lib/motion.js';
import { usePageTitle } from '../lib/title.js';

// Only allow a "next" address inside this site.
const safeNext = (value) => (value && value.startsWith('/') && !value.startsWith('//') ? value : '/');

function AuthShell({ mode }) {
  const isLogin = mode === 'login';
  usePageTitle(isLogin ? 'Sign in' : 'Create your account');
  const { user, login, register } = useAuth();
  const { go } = useNav();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const why = params.get('why');
  const root = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState({});
  const [problem, setProblem] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) go(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  useLayoutEffect(() => {
    if (prefersReduced() || !root.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.from('.auth-card > *', { y: 26, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.07, delay: 0.1, clearProps: 'transform,opacity' });
      gsap.from('.auth-photo', { clipPath: 'inset(0 0 100% 0 round 28px)', duration: 1.2, ease: 'power4.inOut', clearProps: 'clipPath' });
    }, root);
    return () => ctx.revert();
  }, [mode]);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setProblem(null);
    setErrors({});
    setBusy(true);
    try {
      if (isLogin) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      setErrors(err.fields ?? {});
      setProblem(err.message);
      setBusy(false);
    }
  };

  const other = `${isLogin ? '/register' : '/login'}${next !== '/' ? `?next=${encodeURIComponent(next)}` : ''}`;
  const lead =
    why === 'checkout'
      ? 'Sign in to place your order. Your cart is saved.'
      : why === 'expired'
        ? 'Your session ended. Please sign in again to continue.'
        : isLogin
          ? 'Sign in to see your orders and check out faster.'
          : 'It takes a few seconds and lets you order and review products.';

  return (
    <div className="page wrap auth" ref={root}>
      <div className="auth-grid">
        <div className="auth-photo" aria-hidden="true">
          <Photo id="7439756" size={1200} sizes="46vw" alt="" eager />
          <p className="auth-quote">The whole market, one scroll away.</p>
        </div>
        <div className="auth-card">
          <Logo size={44} />
          <h1>{isLogin ? 'Welcome back' : 'Create your account'}</h1>
          <p className="muted">{lead}</p>
          <form onSubmit={submit} noValidate>
            {problem && (
              <p className="notice notice-error" role="alert">
                {problem}
              </p>
            )}
            {!isLogin && (
              <div className={`field${errors.name ? ' has-error' : ''}`}>
                <label htmlFor="au-name">Your name</label>
                <input id="au-name" autoComplete="name" value={form.name} onChange={set('name')} aria-invalid={!!errors.name} />
                {errors.name && <span className="field-error">{errors.name}</span>}
              </div>
            )}
            <div className={`field${errors.email ? ' has-error' : ''}`}>
              <label htmlFor="au-email">Email</label>
              <input id="au-email" type="email" autoComplete="email" value={form.email} onChange={set('email')} aria-invalid={!!errors.email} />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
            <div className={`field${errors.password ? ' has-error' : ''}`}>
              <label htmlFor="au-pass">Password</label>
              <div className="pass-wrap">
                <input id="au-pass" type={show ? 'text' : 'password'} autoComplete={isLogin ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} aria-invalid={!!errors.password} />
                <button type="button" className="text-btn" onClick={() => setShow((s) => !s)} aria-pressed={show}>
                  {show ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.password ? <span className="field-error">{errors.password}</span> : !isLogin && <span className="fine">Use at least 8 characters.</span>}
            </div>
            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={busy}>
              {busy ? 'One moment…' : isLogin ? 'Sign in' : 'Create account'}
            </button>
          </form>
          <p className="auth-switch">
            {isLogin ? 'New to Santhai?' : 'Already have an account?'} <TLink to={other}>{isLogin ? 'Create an account' : 'Sign in'}</TLink>
          </p>
        </div>
      </div>
    </div>
  );
}

export const Login = () => <AuthShell mode="login" />;
export const Register = () => <AuthShell mode="register" />;
