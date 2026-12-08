// Picks the payment gateway: Razorpay (test mode) when test keys are in .env, otherwise the built-in test gateway.
import crypto from 'node:crypto';
import { createDemoGateway } from './demo.js';
import { createRazorpayGateway } from './razorpay.js';

export function createGateway({ razorpay, jwtSecret }, { fetchImpl } = {}) {
  if (razorpay) return createRazorpayGateway({ ...razorpay, fetchImpl });
  // The test gateway signs with a key made from the login secret, so there is nothing new to set up.
  const secret = crypto.createHmac('sha256', jwtSecret).update('santhai-pay-test-gateway').digest('hex');
  return createDemoGateway({ secret });
}
