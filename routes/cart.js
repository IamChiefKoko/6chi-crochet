const express = require('express');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { requireLogin } = require('../middleware/auth');
const router = express.Router();

// Every /cart page needs a logged-in user
router.use('/cart', requireLogin);

// The most a customer can order of one product
function maxQty(product) {
  return product.madeToOrder ? 99 : product.stock;
}

// Show the cart
router.get('/cart', async (req, res) => {
  const cart = await Cart.findOne({ user: res.locals.currentUser._id }).populate('items.product');
  const lines = (cart ? cart.items : [])
    .filter((i) => i.product) // skip products the admin deleted
    .map((i) => ({
      product: i.product,
      quantity: i.quantity,
      lineTotal: i.product.price * i.quantity,
      max: maxQty(i.product),
    }));
  const total = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  res.render('cart', { lines, total });
});

// Add to cart
router.post('/cart/add', async (req, res) => {
  try {
    const product = await Product.findById(req.body.productId);
    if (!product) return res.redirect('/shop');

    const max = maxQty(product);
    if (max < 1) return res.redirect('/product/' + product._id);

    const qty = Math.max(1, Number(req.body.quantity) || 1);
    let cart = await Cart.findOne({ user: res.locals.currentUser._id });
    if (!cart) cart = new Cart({ user: res.locals.currentUser._id, items: [] });

    const existing = cart.items.find((i) => i.product.toString() === product._id.toString());
    if (existing) {
      existing.quantity = Math.min(existing.quantity + qty, max);
    } else {
      cart.items.push({ product: product._id, quantity: Math.min(qty, max) });
    }
    await cart.save();
    res.redirect('/cart');
  } catch (err) {
    console.error(err);
    res.redirect('/shop');
  }
});

// Change quantity
router.post('/cart/update', async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: res.locals.currentUser._id });
    const product = await Product.findById(req.body.productId);
    if (cart && product) {
      const qty = Number(req.body.quantity) || 0;
      const item = cart.items.find((i) => i.product.toString() === product._id.toString());
      if (item) {
        if (qty < 1) {
          cart.items = cart.items.filter((i) => i !== item);
        } else {
          item.quantity = Math.min(qty, Math.max(1, maxQty(product)));
        }
        await cart.save();
      }
    }
  } catch (err) {
    console.error(err);
  }
  res.redirect('/cart');
});

// Remove an item
router.post('/cart/remove', async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: res.locals.currentUser._id });
    if (cart) {
      cart.items = cart.items.filter((i) => i.product.toString() !== req.body.productId);
      await cart.save();
    }
  } catch (err) {
    console.error(err);
  }
  res.redirect('/cart');
});

module.exports = router;