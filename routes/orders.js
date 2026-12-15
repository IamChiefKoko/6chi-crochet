const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Order = require('../models/Order');
const { requireLogin } = require('../middleware/auth');
const router = express.Router();

router.use(['/checkout', '/orders', '/order'], requireLogin);

async function getCartLines(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product');
  const lines = (cart ? cart.items : [])
    .filter((i) => i.product)
    .map((i) => ({
      product: i.product,
      quantity: i.quantity,
      lineTotal: i.product.price * i.quantity,
    }));
  const total = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  return { cart, lines, total };
}

// Checkout page
router.get('/checkout', async (req, res) => {
  const { lines, total } = await getCartLines(res.locals.currentUser._id);
  if (lines.length === 0) return res.redirect('/cart');
  res.render('checkout', { lines, total, form: {}, error: null });
});

// Place the order
router.post('/checkout', async (req, res) => {
  const reserved = [];
  try {
    const { cart, lines, total } = await getCartLines(res.locals.currentUser._id);
    if (lines.length === 0) return res.redirect('/cart');

    const form = {
      name: (req.body.name || '').trim(),
      phone: (req.body.phone || '').trim(),
      address: (req.body.address || '').trim(),
      city: (req.body.city || '').trim(),
      state: (req.body.state || '').trim(),
      note: (req.body.note || '').trim(),
    };
    if (!form.name || !form.phone || !form.address || !form.city || !form.state) {
      return res.render('checkout', { lines, total, form, error: 'Please fill in all the delivery details.' });
    }

    // Take the stock (made-to-order items have no stock to take)
    for (const l of lines) {
      if (l.product.madeToOrder) continue;
      const result = await Product.updateOne(
        { _id: l.product._id, stock: { $gte: l.quantity } },
        { $inc: { stock: -l.quantity } }
      );
      if (result.modifiedCount === 0) {
        for (const r of reserved) {
          await Product.updateOne({ _id: r.product._id }, { $inc: { stock: r.quantity } });
        }
        return res.render('checkout', {
          lines,
          total,
          form,
          error: '"' + l.product.name + '" does not have enough stock any more. Please update your cart.',
        });
      }
      reserved.push(l);
    }

    const order = await Order.create({
      user: res.locals.currentUser._id,
      items: lines.map((l) => ({
        product: l.product._id,
        name: l.product.name,
        price: l.product.price,
        quantity: l.quantity,
      })),
      total,
      customer: { name: form.name, phone: form.phone, address: form.address, city: form.city, state: form.state },
      note: form.note,
    });

    cart.items = [];
    await cart.save();
    res.redirect('/order/' + order._id);
  } catch (err) {
    console.error(err);
    // Give back any stock we took
    for (const r of reserved) {
      await Product.updateOne({ _id: r.product._id }, { $inc: { stock: r.quantity } });
    }
    res.status(500).send('Something went wrong placing your order. Please try again.');
  }
});

// One order (confirmation page)
router.get('/order/:id', async (req, res) => {
  const order = await Order.findById(req.params.id).catch(() => null);
  const user = res.locals.currentUser;
  if (!order || (order.user.toString() !== user._id.toString() && user.role !== 'admin')) {
    return res.status(404).send('Order not found');
  }

  const itemLines = order.items
    .map((i) => i.quantity + ' x ' + i.name + ' (₦' + (i.price * i.quantity).toLocaleString() + ')')
    .join('\n');
  const text =
    'Hello 6Chi Crochet, I just placed order #' + order.shortId + '.\n\n' +
    itemLines + '\n\n' +
    'Total: ₦' + order.total.toLocaleString() + ' (shipping to be confirmed)\n\n' +
    'Delivery to: ' + order.customer.name + ', ' + order.customer.phone + ', ' +
    order.customer.address + ', ' + order.customer.city + ', ' + order.customer.state;
  const waLink = 'https://wa.me/' + (process.env.WHATSAPP_NUMBER || '') + '?text=' + encodeURIComponent(text);

  res.render('order', { order, waLink });
});

// My orders
router.get('/orders', async (req, res) => {
  const orders = await Order.find({ user: res.locals.currentUser._id }).sort({ createdAt: -1 });
  res.render('orders', { orders });
});

module.exports = router;