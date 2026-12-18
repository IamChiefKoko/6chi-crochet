const express = require('express');
const Product = require('../models/Product');

const router = express.Router();

function getBaseUrl(req) {
  return process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
}

// robots.txt — tells Google which pages to index and which to skip
router.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.type('text/plain');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Allow: /shop',
      'Allow: /product/',
      'Disallow: /admin',
      'Disallow: /cart',
      'Disallow: /checkout',
      'Disallow: /orders',
      'Disallow: /order/',
      'Disallow: /login',
      'Disallow: /signup',
      'Disallow: /forgot-password',
      'Disallow: /reset-password',
      `Sitemap: ${baseUrl}/sitemap.xml`,
    ].join('\n')
  );
});

// sitemap.xml — lists your homepage, shop, and every product for Google
router.get('/sitemap.xml', async (req, res) => {
  try {
    const baseUrl = getBaseUrl(req);
    const products = await Product.find({}, '_id updatedAt').lean();

    const staticUrls = [
      { loc: `${baseUrl}/`, priority: '1.0', changefreq: 'daily' },
      { loc: `${baseUrl}/shop`, priority: '0.9', changefreq: 'daily' },
    ];

    const productUrls = products.map((p) => ({
      loc: `${baseUrl}/product/${p._id}`,
      lastmod: p.updatedAt ? new Date(p.updatedAt).toISOString().split('T')[0] : null,
      priority: '0.8',
      changefreq: 'weekly',
    }));

    const xmlItems = [...staticUrls, ...productUrls]
      .map((item) => {
        const lastmodTag = item.lastmod ? `\n    <lastmod>${item.lastmod}</lastmod>` : '';
        return `  <url>\n    <loc>${item.loc}</loc>${lastmodTag}\n    <changefreq>${item.changefreq}</changefreq>\n    <priority>${item.priority}</priority>\n  </url>`;
      })
      .join('\n');

    res.type('application/xml');
    res.send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${xmlItems}\n</urlset>`
    );
  } catch (err) {
    console.error('Sitemap error:', err.message);
    res.status(500).send('Unable to generate sitemap');
  }
});

module.exports = router;