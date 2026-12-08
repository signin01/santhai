// Payment options and the small helpers behind them.

export const METHODS = [
  { key: 'upi', title: 'UPI', note: 'Pay with any UPI app. You approve the request on your phone.' },
  { key: 'card', title: 'Credit or debit card', note: 'Visa, Mastercard and RuPay. You confirm with a one-time password.' },
  { key: 'netbanking', title: 'Net banking', note: 'Pay from your bank account.' },
  { key: 'wallet', title: 'Wallets', note: 'Pay from your wallet balance.' },
  { key: 'cod', title: 'Pay on delivery', note: 'Pay in cash or by UPI when your order arrives.' },
];

// How a payment method is named on the Orders page. Online payments here are always tests.
export const METHOD_LABEL = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', cod: 'Pay on delivery' };

export const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Punjab National Bank'];
export const MORE_BANKS = ['Bank of Baroda', 'Canara Bank', 'Union Bank of India', 'IndusInd Bank', 'Indian Bank', 'IDFC First Bank', 'Yes Bank', 'Federal Bank'];
export const WALLETS = ['Paytm', 'PhonePe', 'MobiKwik', 'Freecharge'];

// The built-in test gateway only accepts these. It never takes a real card number or a real UPI ID.
export const TEST_UPI_ID = 'success@santhai';
export const TEST_OTP = '123456';
export const TEST_CARDS = [
  { label: 'Works', number: '4111 1111 1111 1111', scenario: 'success' },
  { label: 'Declined', number: '4000 0000 0000 0002', scenario: 'card_declined' },
  { label: 'Low balance', number: '4000 0000 0000 9995', scenario: 'insufficient_funds' },
];

export const digits = (v) => String(v).replace(/\D/g, '');
export const groupCard = (v) => digits(v).slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ');
export function groupExpiry(v) {
  const d = digits(v).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}
export function expiryProblem(v, now = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m || +m[1] < 1 || +m[1] > 12) return 'Enter the expiry as MM/YY.';
  const end = new Date(2000 + +m[2], +m[1], 1); // the first moment after the expiry month
  return end > now ? null : 'This card has expired.';
}
export const maskPhone = (phone) => `••••••${String(phone).slice(-4)}`;

// ----- Razorpay (only used when test keys are in .env) -----
let razorpayScript;
export function loadRazorpay() {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve(window.Razorpay);
  razorpayScript ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('The payment window did not load. Please try again.')));
    s.onerror = () => {
      razorpayScript = null;
      reject(new Error('Could not load the payment window. Check your internet connection and try again.'));
    };
    document.head.appendChild(s);
  });
  return razorpayScript;
}

// Opens Razorpay's own window with only the chosen kind of payment. Resolves with the payment and its signature,
// or rejects with { cancelled: true } when the shopper closes the window.
export async function payWithRazorpay({ session, order, method, user, address }) {
  const Razorpay = await loadRazorpay();
  return new Promise((resolve, reject) => {
    const only = { upi: false, card: false, netbanking: false, wallet: false, emi: false, paylater: false, [method]: true };
    const box = new Razorpay({
      key: session.keyId,
      amount: session.amount,
      currency: session.currency,
      order_id: session.providerOrderId,
      name: 'Santhai',
      description: `Order ${order.id.slice(-6).toUpperCase()} (test payment)`,
      prefill: { name: address.name, email: user.email, contact: address.phone },
      method: only,
      theme: { color: '#10163f' },
      handler: (r) => resolve({ paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
      modal: {
        // Give a payment that has just gone through a moment to report itself before treating the close as a cancel.
        ondismiss: () => setTimeout(() => reject(Object.assign(new Error('Payment cancelled.'), { cancelled: true })), 700),
      },
    });
    box.open();
  });
}
