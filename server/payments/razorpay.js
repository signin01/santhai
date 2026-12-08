// Optional: the real Razorpay checkout window, in TEST mode.
// Santhai is a demo store, so only test keys (they start with rzp_test_) are ever used. Live keys are ignored.
// Get free test keys at dashboard.razorpay.com (switch to Test Mode, then Account & Settings > API keys).
import { HttpError } from '../errors.js';
import { signatureFor, signaturesMatch } from './signature.js';

export function keysFromEnv(env = process.env, warn = console.warn) {
  const keyId = (env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId && !keySecret) return null;
  if (!/^rzp_test_[A-Za-z0-9]{6,}$/.test(keyId) || keySecret.length < 8) {
    warn('Razorpay keys were found but ignored: Santhai is a demo store and only accepts TEST keys (rzp_test_...). Using the built-in test gateway instead.');
    return null;
  }
  return { keyId, keySecret };
}

const UNREACHABLE = 'The payment service is not reachable right now. Please try again, or choose Pay on delivery.';

export function createRazorpayGateway({ keyId, keySecret, fetchImpl = fetch, baseUrl = 'https://api.razorpay.com/v1' }) {
  const auth = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;

  return {
    provider: 'razorpay',

    // Asks Razorpay to open a payment for this amount. The shopper then pays inside Razorpay's own window.
    async createSession({ amount, receipt }) {
      let res;
      try {
        res = await fetchImpl(`${baseUrl}/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth },
          body: JSON.stringify({ amount: Math.round(amount * 100), currency: 'INR', receipt }),
          signal: AbortSignal.timeout(10000),
        });
      } catch (err) {
        console.error('Razorpay could not be reached:', err.message);
        throw new HttpError(502, UNREACHABLE);
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !/^order_[A-Za-z0-9]+$/.test(data?.id ?? '')) {
        console.error(`Razorpay did not create the payment (HTTP ${res.status}): ${data?.error?.description ?? 'no reason given'}`);
        throw new HttpError(502, UNREACHABLE);
      }
      return { provider: 'razorpay', providerOrderId: data.id, keyId };
    },

    verify(order, { paymentId, signature }) {
      if (!/^pay_[A-Za-z0-9]{8,30}$/.test(paymentId)) return false;
      return signaturesMatch(signatureFor(keySecret, order.payment.providerOrderId, paymentId), signature);
    },
  };
}
