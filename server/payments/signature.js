// Payment gateways prove a payment is real by signing "order id | payment id" with a secret that only the shop
// and the gateway know. The shop checks that signature before it believes a payment.
import crypto from 'node:crypto';

export const signatureFor = (secret, providerOrderId, paymentId) =>
  crypto.createHmac('sha256', secret).update(`${providerOrderId}|${paymentId}`).digest('hex');

// Compares two signatures without leaking, through timing, how many characters were right.
export function signaturesMatch(expected, given) {
  const a = Buffer.from(String(expected));
  const b = Buffer.from(String(given));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
