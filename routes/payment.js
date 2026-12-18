const express = require('express');
const crypto = require('crypto');
const Order = require('../models/Order');
const { initializeTransaction, verifyTransaction } = require('../lib/paystack');

const router = express.Router();

// POST /paystack/initialize — starts payment for an existing Pending order
router.post('/paystack/initialize', async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId);
    if (!order) {
      return res.redirect('/cart');
    }

    // Use the logged-in user's email, order email, or form email
    const email =
      (req.body.email && req.body.email.trim()) ||
      order.email ||
      (res.locals.currentUser && res.locals.currentUser.email);

    if (!email) {
      return res.status(400).send('An email address is required to complete payment.');
    }

    const reference = `6CHI-${order._id}-${Date.now()}`;
    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
    const callbackUrl = `${baseUrl}/paystack/callback`;

    const data = await initializeTransaction({
      email,
      amountNgn: order.total,
      reference,
      callbackUrl,
      metadata: { orderId: order._id.toString() },
    });

    // Save the reference on the order if your schema supports it
    order.paymentReference = reference;
    await order.save().catch(() => {});

    return res.redirect(data.authorization_url);
  } catch (err) {
    console.error('Paystack initialize error:', err.message);
    return res.status(500).send('Could not start payment. Please try again.');
  }
});

// GET /paystack/callback — Paystack redirects customer here after checkout
router.get('/paystack/callback', async (req, res) => {
  try {
    const reference = req.query.reference || req.query.trxref;
    if (!reference) {
      return res.redirect('/cart');
    }

    const txn = await verifyTransaction(reference);
    if (txn.status === 'success') {
      const orderId = txn.metadata && txn.metadata.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, { status: 'Paid' });
      } else {
        await Order.findOneAndUpdate({ paymentReference: reference }, { status: 'Paid' });
      }

      // Clear session cart after confirmed payment
      if (req.session) {
        req.session.cart = [];
      }

      return res.redirect(orderId ? `/orders/${orderId}?paid=1` : '/shop?paid=1');
    }

    return res.redirect('/cart?payment=failed');
  } catch (err) {
    console.error('Paystack callback error:', err.message);
    return res.redirect('/cart?payment=error');
  }
});

// POST /paystack/webhook — server-to-server backup confirmation
router.post('/paystack/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    const signature = req.headers['x-paystack-signature'];
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body));

    const expectedHash = crypto.createHmac('sha512', secret).update(rawBody).digest('hex');
    if (signature !== expectedHash) {
      return res.sendStatus(401);
    }

    const event = Buffer.isBuffer(req.body) ? JSON.parse(rawBody.toString('utf8')) : req.body;
    if (event.event === 'charge.success' && event.data) {
      const orderId = event.data.metadata && event.data.metadata.orderId;
      if (orderId) {
        await Order.findByIdAndUpdate(orderId, { status: 'Paid' });
      }
    }

    return res.sendStatus(200);
  } catch (err) {
    console.error('Paystack webhook error:', err.message);
    return res.sendStatus(500);
  }
});

module.exports = router;