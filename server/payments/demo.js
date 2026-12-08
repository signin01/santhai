// The built-in test gateway, shown to shoppers as "Santhai Pay".
// It follows the same steps as a real gateway: the shop asks it for a payment session, the shopper's browser talks
// to it, and the shop only believes a payment after checking its signature. No money ever moves.
// It simply obeys the result the test window reports, so use it for demos and never with real money.
import crypto from 'node:crypto';
import { signatureFor, signaturesMatch } from './signature.js';

// What the test window can report when a payment does not go through.
export const DECLINES = {
  card_declined: 'Your bank declined this card. Try another card or another way to pay.',
  insufficient_funds: 'This card does not have enough balance for the payment.',
  upi_declined: 'The UPI request was declined in the app.',
  upi_expired: 'The UPI request timed out before it was approved.',
  otp_failed: 'The one-time password was not entered correctly.',
  cancelled: 'The payment was cancelled.',
};

const makeId = (prefix) => `${prefix}_${crypto.randomBytes(7).toString('hex')}`;

export function createDemoGateway({ secret }) {
  return {
    provider: 'demo',

    async createSession() {
      return { provider: 'demo', providerOrderId: makeId('order') };
    },

    // The test window asks for a result here. A real gateway would ask the bank instead.
    authorize({ order, scenario }) {
      if (scenario !== 'success') {
        return { ok: false, code: scenario, message: DECLINES[scenario] ?? 'The payment did not go through.' };
      }
      const paymentId = makeId('pay');
      return { ok: true, paymentId, signature: signatureFor(secret, order.payment.providerOrderId, paymentId) };
    },

    verify(order, { paymentId, signature }) {
      if (!/^pay_[a-f0-9]{14}$/.test(paymentId)) return false;
      return signaturesMatch(signatureFor(secret, order.payment.providerOrderId, paymentId), signature);
    },
  };
}
