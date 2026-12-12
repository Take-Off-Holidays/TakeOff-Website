import { Buffer } from 'node:buffer';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { env } from 'node:process';
import { isPaymentEmail } from '../src/paymentEmail.js';

export default function handler(req, res) {
  return handlePayment(req, res, env);
}

export async function handlePayment(req, res, paymentEnv) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Use POST for payment requests.' });
  }

  const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: secret } = paymentEnv;
  if (!key || !secret) {
    return res.status(503).json({ error: 'Online payments are currently unavailable.' });
  }

  async function razorpay(path, body) {
    const response = await fetch(`https://api.razorpay.com/v1/${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`,
        'Content-Type': 'application/json',
      },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Razorpay request failed');
    return response.json();
  }

  try {
    const { action, amount, orderId, payerName, payerEmail, paymentId, signature } = req.body ?? {};
    if (action === 'order') {
      if (!Number.isSafeInteger(amount) || amount < 100) {
        return res.status(400).json({ error: 'Enter an amount of at least ₹1.' });
      }
      const name = typeof payerName === 'string' ? payerName.trim().replace(/\s+/g, ' ') : '';
      if (payerName !== undefined && (!name || name.length > 100)) {
        return res.status(400).json({ error: 'Enter a name of up to 100 characters.' });
      }
      const email = typeof payerEmail === 'string' ? payerEmail.trim() : '';
      if (payerEmail !== undefined && !isPaymentEmail(email)) {
        return res.status(400).json({ error: 'Enter a valid email address.' });
      }
      const notes = { source: 'takeoff-pay-now' };
      if (name) notes.payer_name = name;
      if (email) notes.payer_email = email;
      const order = await razorpay('orders', { amount, currency: 'INR', receipt: `to_${randomUUID()}`, notes });
      return res.json({ key, orderId: order.id, amount: order.amount, currency: order.currency });
    }

    if (action !== 'verify' ||
        typeof orderId !== 'string' || !/^order_[a-z0-9]+$/i.test(orderId) ||
        typeof paymentId !== 'string' || !/^pay_[a-z0-9]+$/i.test(paymentId) ||
        typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) {
      return res.status(400).json({ error: 'Invalid payment details.' });
    }

    const [order, payment] = await Promise.all([
      razorpay(`orders/${orderId}`),
      razorpay(`payments/${paymentId}`),
    ]);
    const expected = createHmac('sha256', secret).update(`${order.id}|${paymentId}`).digest();
    if (!timingSafeEqual(expected, Buffer.from(signature, 'hex')) ||
        order.notes?.source !== 'takeoff-pay-now' || payment.order_id !== order.id ||
        payment.amount !== order.amount || payment.currency !== 'INR') {
      return res.status(400).json({ error: 'Payment verification failed.' });
    }
    if (payment.status !== 'captured' || order.status !== 'paid' || payment.amount_refunded > 0) {
      return res.status(409).json({ error: 'Razorpay has not confirmed this payment. Try checking again shortly.' });
    }

    return res.json({
      orderId: order.id, paymentId: payment.id, amount: payment.amount, date: payment.created_at,
      payerName: order.notes.payer_name,
      payerEmail: order.notes.payer_email,
    });
  } catch {
    return res.status(502).json({ error: 'Razorpay is currently unavailable. Please try again.' });
  }
}
