require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const connectMongo = require('connect-mongo');
const MongoStore = connectMongo.default || connectMongo.MongoStore || connectMongo;
const User = require('./models/User');
const Cart = require('./models/Cart');
const Product = require('./models/Product');

const app = express();

app.set('trust proxy', 1);
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Quick health check route (does not hit MongoDB)
app.get('/health', (req, res) => {
  res.status(200).send('OK');
});

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ mongoUrl: process.env.MONGODB_URI }),
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 * 7 }, // 7 days
  })
);

// Make the logged-in user and cart count available in every page
app.use(async (req, res, next) => {
  res.locals.currentUser = null;
  res.locals.cartCount = 0;
  if (req.session.userId) {
    try {
      res.locals.currentUser = await User.findById(req.session.userId).select('name email role');
      const cart = await Cart.findOne({ user: req.session.userId });
      if (cart) res.locals.cartCount = cart.items.reduce((n, i) => n + i.quantity, 0);
    } catch (e) {}
  }
  next();
});

app.get('/', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 }).limit(8);
    const categories = ['Clothing', 'Accessories', 'Foot Wears', 'Supplies'];
    res.render('home', { products, categories });
  } catch (err) {
    console.error(err);
    res.render('home', { products: [], categories: ['Clothing', 'Accessories', 'Foot Wears', 'Supplies'] });
  }
});

app.use('/', require('./routes/auth'));
app.use('/', require('./routes/seo'));
app.use('/', require('./routes/shop'));
app.use('/', require('./routes/cart'));
app.use('/', require('./routes/orders'));
app.use('/', require('./routes/admin'));
app.use('/', require('./routes/payment'));

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(process.env.PORT || 3000, () => {
      console.log('Server running at http://localhost:' + (process.env.PORT || 3000));
    });
  })
  .catch((err) => console.error('MongoDB connection failed:', err.message));