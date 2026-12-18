const express = require('express');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const multer = require('multer');
const { uploadImage } = require('../lib/cloudinary');
const { sendOrderStatusEmail } = require('../lib/mailer');
const { requireOrderManager, requireSuperAdmin } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith('image/')),
});

const router = express.Router();

const categories = ['Clothing', 'Accessories', 'Foot Wears', 'Supplies'];
const statuses = ['Pending', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
const LOW_STOCK = 3; // 3 or fewer counts as "low"

// Staff & Super Admin can manage /admin/orders; only Super Admin can manage everything else under /admin
router.use('/admin', (req, res, next) => {
  if (req.path.startsWith('/orders')) {
    return requireOrderManager(req, res, next);
  }
  return requireSuperAdmin(req, res, next);
});

function readForm(body) {
  return {
    name: body.name,
    description: body.description,
    price: Number(body.price),
    category: body.category,
    image: body.image,
    stock: Number(body.stock) || 0,
    madeToOrder: body.madeToOrder === 'on',
  };
}

// Dashboard: summary + list of all products
router.get('/admin', async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  const totalOrders = await Order.countDocuments();
  const pendingOrders = await Order.countDocuments({ status: 'Pending' });
  const sales = await Order.aggregate([
    { $match: { status: { $in: ['Paid', 'Processing', 'Shipped', 'Delivered'] } } },
    { $group: { _id: null, sum: { $sum: '$total' } } },
  ]);
  const totalSales = sales.length ? sales[0].sum : 0;
  const lowStock = products.filter((p) => !p.madeToOrder && p.stock > 0 && p.stock <= LOW_STOCK).length;
  const outOfStock = products.filter((p) => !p.madeToOrder && p.stock === 0).length;

  res.render('admin/dashboard', {
    products,
    totalOrders,
    pendingOrders,
    totalSales,
    lowStock,
    outOfStock,
    LOW_STOCK,
  });
});

// Add product
router.get('/admin/products/new', (req, res) => {
  res.render('admin/product-form', { product: null, categories, error: null });
});

router.post('/admin/products', upload.single('photo'), async (req, res) => {
  try {
    const data = readForm(req.body);
    if (req.file) data.image = await uploadImage(req.file.buffer);
    await Product.create(data);
    res.redirect('/admin');
  } catch (err) {
    res.render('admin/product-form', { product: req.body, categories, error: err.message });
  }
});

// Edit product
router.get('/admin/products/:id/edit', async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) return res.redirect('/admin');
  res.render('admin/product-form', { product, categories, error: null });
});

router.post('/admin/products/:id', upload.single('photo'), async (req, res) => {
  try {
    const data = readForm(req.body);
    if (req.file) data.image = await uploadImage(req.file.buffer);
    await Product.findByIdAndUpdate(req.params.id, data, { runValidators: true });
    res.redirect('/admin');
  } catch (err) {
    res.render('admin/product-form', {
      product: { ...req.body, id: req.params.id },
      categories,
      error: err.message,
    });
  }
});

// Quick stock update from the dashboard
router.post('/admin/products/:id/stock', async (req, res) => {
  const stock = Math.max(0, Number(req.body.stock) || 0);
  await Product.findByIdAndUpdate(req.params.id, { stock });
  res.redirect('/admin');
});

// Delete product
router.post('/admin/products/:id/delete', async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.redirect('/admin');
});

// Orders (Staff + Super Admin)
router.get('/admin/orders', async (req, res) => {
  const { status } = req.query;
  const filter = statuses.includes(status) ? { status } : {};
  const orders = await Order.find(filter).sort({ createdAt: -1 });
  res.render('admin/orders', { orders, statuses, activeStatus: status || 'All' });
});

router.get('/admin/orders/:id', async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email')
    .catch(() => null);
  if (!order) return res.redirect('/admin/orders');
  res.render('admin/order-detail', { order, statuses });
});

router.post('/admin/orders/:id/status', async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email')
    .catch(() => null);
  const newStatus = req.body.status;
  if (order && statuses.includes(newStatus) && order.status !== 'Cancelled' && order.status !== newStatus) {
    if (newStatus === 'Cancelled') {
      for (const i of order.items) {
        await Product.updateOne({ _id: i.product, madeToOrder: false }, { $inc: { stock: i.quantity } });
      }
    }
    order.status = newStatus;
    await order.save();

    const recipientEmail = (order.user && order.user.email) || order.email;
    const recipientName = (order.customer && order.customer.name) || (order.user && order.user.name);
    if (recipientEmail) {
      await sendOrderStatusEmail({
        to: recipientEmail,
        name: recipientName,
        orderId: order._id,
        shortId: order.shortId || order._id.toString().slice(-6).toUpperCase(),
        status: newStatus,
        total: order.total,
      });
    }
  }
  res.redirect('/admin/orders/' + req.params.id);
});

// Team & Staff role management (Super Admin only)
router.get('/admin/team', async (req, res) => {
  const users = await User.find().select('name email role createdAt').sort({ createdAt: -1 });
  res.render('admin/team', { users, message: null });
});

router.post('/admin/team/:id/role', async (req, res) => {
  const allowedRoles = ['customer', 'staff', 'superadmin'];
  const newRole = req.body.role;
  if (allowedRoles.includes(newRole)) {
    if (req.params.id === res.locals.currentUser._id.toString() && newRole !== 'superadmin') {
      const users = await User.find().select('name email role createdAt').sort({ createdAt: -1 });
      return res.render('admin/team', {
        users,
        message: 'You cannot remove your own Super Admin role.',
      });
    }
    await User.findByIdAndUpdate(req.params.id, { role: newRole });
  }
  res.redirect('/admin/team');
});

module.exports = router;