const express = require('express');
const Product = require('../models/Product');
const router = express.Router();

const categories = ['Clothing', 'Accessories', 'Foot Wears', 'Supplies'];

router.get('/shop', async (req, res) => {
  try {
    const activeCategory = categories.includes(req.query.category) ? req.query.category : 'All';
    const q = (req.query.q || '').trim();
    const sort = req.query.sort || 'newest';

    const filter = {};
    if (activeCategory !== 'All') {
      filter.category = activeCategory;
    }
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
      ];
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1 };
    if (sort === 'price_desc') sortOption = { price: -1 };

    const products = await Product.find(filter).sort(sortOption);

    res.render('shop', {
      products,
      categories,
      activeCategory,
      q,
      sort,
    });
  } catch (err) {
    console.error('Shop route error:', err.message);
    res.render('shop', {
      products: [],
      categories,
      activeCategory: 'All',
      q: '',
      sort: 'newest',
    });
  }
});

router.get('/product/:id', async (req, res) => {
  const product = await Product.findById(req.params.id).catch(() => null);
  if (!product) return res.status(404).send('Product not found');

  const relatedProducts = await Product.find({
    category: product.category,
    _id: { $ne: product._id },
  })
    .sort({ createdAt: -1 })
    .limit(4);

  const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  const productUrl = `${baseUrl}/product/${product._id}`;
  const productImage =
    product.image || 'https://res.cloudinary.com/youriebv/image/upload/f_auto/q_auto/chidinma.png.png';
  const inStock = product.madeToOrder || product.stock > 0;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description || 'Handcrafted crochet piece by 6CHI Crochet.',
    image: [productImage],
    category: product.category,
    sku: product._id.toString(),
    brand: {
      '@type': 'Brand',
      name: '6CHI Crochet',
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'NGN',
      price: Number(product.price),
      availability: inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  res.render('product', {
    product,
    relatedProducts,
    ogTitle: `${product.name} — ₦${product.price.toLocaleString()} | 6CHI Crochet`,
    ogDescription: product.description || 'Handcrafted crochet piece by 6CHI Crochet.',
    ogImage: productImage,
    ogUrl: productUrl,
    jsonLd,
  });
});

module.exports = router;