const express = require('express');
const Product = require('../models/Product');
const router = express.Router();

const categories = ['Clothing', 'Accessories', 'Foot Wears', 'Supplies'];

router.get('/shop', async (req, res) => {
  try {
    const { category } = req.query;
    const filter = categories.includes(category) ? { category } : {};
    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.render('shop', { products, categories, activeCategory: category || 'All' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Something went wrong.');
  }
});

router.get('/product/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).send('Product not found');
    res.render('product', { product });
  } catch (err) {
    res.status(404).send('Product not found');
  }
});

module.exports = router;