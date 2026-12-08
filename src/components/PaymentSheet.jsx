import { useEffect, useRef, useState } from 'react';
import { BankIcon, LockIcon, PhoneIcon } from './PayIcons.jsx';
import { CheckIcon, CloseIcon, Logo, WalletIcon } from './icons.jsx';
import { api } from '../lib/api.js';
import { inr } from '../lib/format.js';
import { lockScroll } from '../lib/motion.js';
import {
  BANKS,
  MORE_BANKS,
  TEST_CARDS,
  TEST_OTP,
  TEST_UPI_ID,
  WALLETS,
  digits,
  expiryProblem,
  groupCard,
  groupExpiry,
  maskPhone,
} from '../lib/payments.js';

// "Santhai Pay": the built-in TEST payment window. It takes the shopper through the same steps a real gateway does
// (details, then approval), but no money moves and it never accepts a real card number or UPI ID.
// The real work happens on the server: it signs a successful payment and the shop verifies that signature.

const FIRST_STEP = { upi: 'upi-id', card: 'card-form', netbanking: 'bank-pick', wallet: 'wallet-pick' };
const TITLE = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet' };
const UPI_WAIT_SECONDS = 300;
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Field({ id, label, error, hint, children }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <span className="gw-hint">{hint}</span>}
      {error && (
        <span className="field-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export default function PaymentSheet({ order, method, address, onPaid, onClose }) {
  const total = order.total;
  const panel = useRef(null);
  const body = useRef(null);
  const [step, setStep] = useState(FIRST_STEP[method]);
  const [failure, setFailure] = useState(null);
  const [asking, setAsking] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [paid, setPaid] = useState(null);

  // UPI
  const [upi, setUpi] = useState('');
  const [upiError, setUpiError] = useState('');
  const [left, setLeft] = useState(UPI_WAIT_SECONDS);
  // Card
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', name: '' });
  const [cardErrors, setCardErrors] = useState({});
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpTries, setOtpTries] = useState(0);
  const [otpSent, setOtpSent] = useState(false);
  // Net banking and wallets
  const [bank, setBank] = useState('');
  const [wallet, setWallet] = useState('');
  const [pickError, setPickError] = useState('');

  const locked = step === 'working' || step === 'success';

  // The page behind stays still while the window is open.
  useEffect(() => {
    lockScroll(true);
    return () => lockScroll(false);
  }, []);

  // Each step puts the cursor in its first field.
  useEffect(() => {
    const t = setTimeout(() => body.current?.querySelector('[data-autofocus]')?.focus(), 60);
    return () => clearTimeout(t);
  }, [step, failure, asking]);

  // Keep the Tab key inside the window, and let Escape ask whether to cancel.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !locked) {
        setAsking(true);
        return;
      }
      if (e.key !== 'Tab' || !panel.current) return;
      const items = [...panel.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]')].filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked]);

  // UPI requests time out after five minutes.
  useEffect(() => {
    if (step !== 'upi-wait') return undefined;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [step]);
  useEffect(() => {
    if (step === 'upi-wait' && left === 0) finish('upi_expired');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, step]);

  // After a successful payment the window says so for a moment, then the shop carries on.
  useEffect(() => {
    if (step !== 'success') return undefined;
    const t = setTimeout(() => onPaid(paid), 1800);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Reports the result to the test gateway, which signs a good payment, then asks the shop to verify it.
  async function finish(scenario) {
    setStep('working');
    try {
      const auth = await api(`/orders/${order.id}/payment/test-authorize`, { method: 'POST', body: { scenario } });
      const done = await api(`/orders/${order.id}/payment/verify`, { method: 'POST', body: { paymentId: auth.paymentId, signature: auth.signature } });
      setPaid(done.order);
      setStep('success');
    } catch (err) {
      setFailure(err.message);
      setStep('failed');
    }
  }

  async function leave(kind) {
    setLeaving(true);
    await api(`/orders/${order.id}/payment/cancel`, { method: 'POST' }).catch(() => {});
    onClose(kind);
  }

  const retry = () => {
    setFailure(null);
    setOtp('');
    setOtpError('');
    setOtpTries(0);
    setPickError('');
    setStep(FIRST_STEP[method]);
  };

  // ----- UPI -----
  const submitUpi = (e) => {
    e.preventDefault();
    if (upi.trim().toLowerCase() !== TEST_UPI_ID) {
      setUpiError(`This is a test payment window. Use the test UPI ID ${TEST_UPI_ID}.`);
      return;
    }
    setUpiError('');
    setLeft(UPI_WAIT_SECONDS);
    setStep('upi-wait');
  };

  // ----- Card -----
  const setCardField = (key, format) => (e) => {
    setCard((c) => ({ ...c, [key]: format(e.target.value) }));
    setCardErrors((x) => ({ ...x, [key]: undefined }));
  };
  const fillCard = (c) => {
    const year = String((new Date().getFullYear() + 3) % 100).padStart(2, '0');
    setCard({ number: c.number, expiry: `12/${year}`, cvv: '123', name: address.name });
    setCardErrors({});
  };
  const submitCard = (e) => {
    e.preventDefault();
    const found = {};
    const known = TEST_CARDS.find((c) => digits(c.number) === digits(card.number));
    if (!known) found.number = 'This is a test payment window and never takes real card numbers. Pick one of the test cards above.';
    const bad = expiryProblem(card.expiry);
    if (bad) found.expiry = bad;
    if (digits(card.cvv).length !== 3) found.cvv = 'Enter the 3-digit security code.';
    if (card.name.trim().length < 2) found.name = 'Enter the name on the card.';
    setCardErrors(found);
    if (Object.keys(found).length) return;
    if (known.scenario !== 'success') finish(known.scenario);
    else setStep('card-otp');
  };
  const submitOtp = (e) => {
    e.preventDefault();
    if (otp === TEST_OTP) {
      finish('success');
      return;
    }
    const tries = otpTries + 1;
    setOtpTries(tries);
    setOtp('');
    if (tries >= 3) {
      finish('otp_failed');
      return;
    }
    setOtpError(`That password is not correct. ${3 - tries} ${3 - tries === 1 ? 'try' : 'tries'} left.`);
  };

  // ----- Net banking and wallets -----
  const submitBank = (e) => {
    e.preventDefault();
    if (!bank) {
      setPickError('Choose your bank.');
      return;
    }
    setPickError('');
    setStep('bank-page');
  };
  const submitWallet = (e) => {
    e.preventDefault();
    if (!wallet) {
      setPickError('Choose a wallet.');
      return;
    }
    setPickError('');
    setStep('wallet-page');
  };

  return (
    <div className="gw" role="dialog" aria-modal="true" aria-labelledby="gw-title">
      <div className="gw-scrim" />
      <div className="gw-panel" ref={panel}>
        <header className="gw-head">
          <div className="gw-brand">
            <Logo size={30} />
            <div>
              <h2 id="gw-title">Santhai Pay</h2>
              <span className="gw-mode">Test mode</span>
            </div>
          </div>
          {!locked && (
            <button type="button" className="gw-close" aria-label="Close payment window" onClick={() => setAsking(true)}>
              <CloseIcon />
            </button>
          )}
        </header>

        <div className="gw-amount">
          <div>
            <span>Paying Santhai</span>
            <small>
              {TITLE[method]} · Order {order.id.slice(-6).toUpperCase()}
            </small>
          </div>
          <strong>{inr(total)}</strong>
        </div>

        <div className="gw-body" ref={body}>
          {asking ? (
            <div className="gw-step gw-center">
              <h3>Cancel this payment?</h3>
              <p>Your items stay in your cart and nothing is charged.</p>
              <div className="gw-actions">
                <button type="button" className="btn btn-primary btn-block" onClick={() => setAsking(false)} data-autofocus>
                  Keep paying
                </button>
                <button type="button" className="btn btn-ghost btn-block" onClick={() => leave('cancelled')} disabled={leaving}>
                  {leaving ? 'Cancelling…' : 'Cancel payment'}
                </button>
              </div>
            </div>
          ) : step === 'upi-id' ? (
            <form className="gw-step" onSubmit={submitUpi} noValidate>
              <h3>Pay with UPI</h3>
              <Field id="gw-upi" label="UPI ID" error={upiError} hint="Looks like name@bank">
                <input id="gw-upi" value={upi} onChange={(e) => { setUpi(e.target.value); setUpiError(''); }} placeholder="name@bank" autoComplete="off" autoCapitalize="off" spellCheck="false" aria-invalid={!!upiError} aria-describedby={upiError ? 'gw-upi-error' : undefined} data-autofocus />
              </Field>
              <div className="gw-chips">
                <span>Test ID:</span>
                <button type="button" className="gw-chip" onClick={() => { setUpi(TEST_UPI_ID); setUpiError(''); }}>
                  {TEST_UPI_ID}
                </button>
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block">
                Verify and pay {inr(total)}
              </button>
            </form>
          ) : step === 'upi-wait' ? (
            <div className="gw-step gw-center">
              <span className="gw-glyph">
                <PhoneIcon />
              </span>
              <h3>Approve the request in your UPI app</h3>
              <p>
                We sent a request for <strong>{inr(total)}</strong> to <strong>{TEST_UPI_ID}</strong>. Open your UPI app and approve it before the timer ends.
              </p>
              <p className="gw-timer" role="timer" aria-label={`Time left ${clock(left)}`}>
                {clock(left)}
              </p>
              <div className="gw-testbox">
                <p>Test mode: choose what happens on your phone.</p>
                <div className="gw-actions gw-actions-row">
                  <button type="button" className="btn btn-dark" onClick={() => finish('success')} data-autofocus>
                    Approve
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => finish('upi_declined')}>
                    Decline
                  </button>
                </div>
              </div>
            </div>
          ) : step === 'card-form' ? (
            <form className="gw-step" onSubmit={submitCard} noValidate>
              <h3>Pay with a card</h3>
              <div className="gw-chips">
                <span>Test cards:</span>
                {TEST_CARDS.map((c) => (
                  <button key={c.number} type="button" className="gw-chip" onClick={() => fillCard(c)}>
                    {c.label}
                  </button>
                ))}
              </div>
              <Field id="gw-card" label="Card number" error={cardErrors.number}>
                <input id="gw-card" inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012 3456" value={card.number} onChange={setCardField('number', groupCard)} aria-invalid={!!cardErrors.number} aria-describedby={cardErrors.number ? 'gw-card-error' : undefined} data-autofocus />
              </Field>
              <div className="gw-two">
                <Field id="gw-exp" label="Expiry" error={cardErrors.expiry}>
                  <input id="gw-exp" inputMode="numeric" autoComplete="off" placeholder="MM/YY" maxLength={5} value={card.expiry} onChange={setCardField('expiry', groupExpiry)} aria-invalid={!!cardErrors.expiry} aria-describedby={cardErrors.expiry ? 'gw-exp-error' : undefined} />
                </Field>
                <Field id="gw-cvv" label="Security code" error={cardErrors.cvv}>
                  <input id="gw-cvv" inputMode="numeric" type="password" autoComplete="off" placeholder="3 digits" maxLength={3} value={card.cvv} onChange={setCardField('cvv', (v) => digits(v).slice(0, 3))} aria-invalid={!!cardErrors.cvv} aria-describedby={cardErrors.cvv ? 'gw-cvv-error' : undefined} />
                </Field>
              </div>
              <Field id="gw-name" label="Name on card" error={cardErrors.name}>
                <input id="gw-name" autoComplete="off" value={card.name} onChange={setCardField('name', (v) => v)} aria-invalid={!!cardErrors.name} aria-describedby={cardErrors.name ? 'gw-name-error' : undefined} />
              </Field>
              <button type="submit" className="btn btn-primary btn-lg btn-block">
                Pay {inr(total)}
              </button>
            </form>
          ) : step === 'card-otp' ? (
            <form className="gw-step" onSubmit={submitOtp} noValidate>
              <h3>Confirm with your one-time password</h3>
              <p>
                Your bank sent a 6-digit password to <strong>{maskPhone(address.phone)}</strong>. In test mode the password is <strong>{TEST_OTP}</strong>.
              </p>
              <Field id="gw-otp" label="One-time password" error={otpError}>
                <input id="gw-otp" className="gw-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={otp} onChange={(e) => { setOtp(digits(e.target.value).slice(0, 6)); setOtpError(''); }} aria-invalid={!!otpError} aria-describedby={otpError ? 'gw-otp-error' : undefined} data-autofocus />
              </Field>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={otp.length !== 6}>
                Confirm and pay {inr(total)}
              </button>
              <button type="button" className="text-btn gw-resend" onClick={() => setOtpSent(true)}>
                {otpSent ? 'A new password was sent' : 'Send the password again'}
              </button>
            </form>
          ) : step === 'bank-pick' ? (
            <form className="gw-step" onSubmit={submitBank} noValidate>
              <h3>Choose your bank</h3>
              <div className="gw-pick" role="radiogroup" aria-label="Popular banks">
                {BANKS.map((b) => (
                  <label key={b} className={bank === b ? 'is-on' : ''}>
                    <input type="radio" name="bank" value={b} checked={bank === b} onChange={() => { setBank(b); setPickError(''); }} />
                    <BankIcon />
                    <span>{b}</span>
                  </label>
                ))}
              </div>
              <Field id="gw-bank-more" label="Other banks" error={pickError}>
                <select id="gw-bank-more" value={MORE_BANKS.includes(bank) ? bank : ''} onChange={(e) => { setBank(e.target.value); setPickError(''); }}>
                  <option value="">Choose another bank</option>
                  {MORE_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </Field>
              <button type="submit" className="btn btn-primary btn-lg btn-block" data-autofocus>
                Continue to your bank
              </button>
            </form>
          ) : step === 'bank-page' ? (
            <div className="gw-step">
              <h3>{bank}</h3>
              <div className="gw-testbox">
                <p>
                  <strong>Test bank page.</strong> A real bank would ask for your login and a one-time password here. In test mode you only choose the result.
                </p>
              </div>
              <dl className="gw-facts">
                <div>
                  <dt>Pay to</dt>
                  <dd>Santhai</dd>
                </div>
                <div>
                  <dt>Amount</dt>
                  <dd>{inr(total)}</dd>
                </div>
              </dl>
              <div className="gw-actions">
                <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => finish('success')} data-autofocus>
                  Approve payment
                </button>
                <button type="button" className="btn btn-ghost btn-block" onClick={() => finish('cancelled')}>
                  Cancel payment
                </button>
              </div>
            </div>
          ) : step === 'wallet-pick' ? (
            <form className="gw-step" onSubmit={submitWallet} noValidate>
              <h3>Choose a wallet</h3>
              <div className="gw-pick gw-pick-list" role="radiogroup" aria-label="Wallets">
                {WALLETS.map((w) => (
                  <label key={w} className={wallet === w ? 'is-on' : ''}>
                    <input type="radio" name="wallet" value={w} checked={wallet === w} onChange={() => { setWallet(w); setPickError(''); }} />
                    <WalletIcon />
                    <span>{w}</span>
                    <small>Test balance ₹10,000</small>
                  </label>
                ))}
              </div>
              {pickError && (
                <p className="field-error" role="alert">
                  {pickError}
                </p>
              )}
              <button type="submit" className="btn btn-primary btn-lg btn-block" data-autofocus>
                Continue
              </button>
            </form>
          ) : step === 'wallet-page' ? (
            <div className="gw-step">
              <h3>Pay from {wallet}</h3>
              <dl className="gw-facts">
                <div>
                  <dt>Wallet balance</dt>
                  <dd>₹10,000 (test)</dd>
                </div>
                <div>
                  <dt>Amount to pay</dt>
                  <dd>{inr(total)}</dd>
                </div>
              </dl>
              <div className="gw-actions">
                <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => finish('success')} data-autofocus>
                  Pay {inr(total)}
                </button>
                <button type="button" className="btn btn-ghost btn-block" onClick={() => finish('cancelled')}>
                  Cancel payment
                </button>
              </div>
            </div>
          ) : step === 'working' ? (
            <div className="gw-step gw-center" role="status">
              <span className="gw-spinner" aria-hidden="true" />
              <h3>Confirming your payment</h3>
              <p>Please do not close this window.</p>
            </div>
          ) : step === 'success' ? (
            <div className="gw-step gw-center" role="status">
              <span className="gw-tick" aria-hidden="true">
                <CheckIcon width={34} height={34} strokeWidth={2.6} />
              </span>
              <h3>Payment successful</h3>
              <p>
                <strong>{inr(total)}</strong> paid to Santhai.
              </p>
              {paid?.payment?.reference && <p className="gw-ref">Payment ID {paid.payment.reference}</p>}
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => onPaid(paid)} data-autofocus>
                Continue to your order
              </button>
            </div>
          ) : (
            <div className="gw-step gw-center" role="alert">
              <span className="gw-cross" aria-hidden="true">
                <CloseIcon width={30} height={30} strokeWidth={2.6} />
              </span>
              <h3>Payment failed</h3>
              <p>{failure}</p>
              <p className="gw-ref">You have not been charged.</p>
              <div className="gw-actions">
                <button type="button" className="btn btn-primary btn-lg btn-block" onClick={retry} data-autofocus>
                  Try again
                </button>
                <button type="button" className="btn btn-ghost btn-block" onClick={() => leave('other')} disabled={leaving}>
                  {leaving ? 'One moment…' : 'Pay another way'}
                </button>
              </div>
            </div>
          )}
        </div>

        <footer className="gw-foot">
          <LockIcon width="1.1em" height="1.1em" />
          <span>Test mode: no real money moves, and no real card or UPI details are taken.</span>
        </footer>
      </div>
    </div>
  );
}
