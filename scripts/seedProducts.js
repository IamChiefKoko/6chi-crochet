require('dotenv').config();
const mongoose = require('mongoose');
const Product = require('../models/Product');

// All 46 products migrated from the original 6Chi Crochet site
const PRODUCTS = [
  { name: 'Button up shirt', price: 35000, category: 'Clothing', image: 'https://i.imgur.com/9B27yM0.jpg', description: 'Premium, handcrafted Mens Crochet Button Up Shirt using Yeye Wool.', stock: 5, madeToOrder: false },
  { name: 'Bucket Hat N Bag Combo', price: 25000, category: 'Accessories', image: 'https://i.imgur.com/Bgne56S.jpg', description: 'Coordinated set uniquely handcrafted. Features intricate patterns and vibrant colors.', stock: 5, madeToOrder: false },
  { name: 'Unisex baby romper', price: 10000, category: 'Clothing', image: 'https://i.imgur.com/61RgFiq.jpg', description: 'One-piece garments designed for comfort and style.', stock: 5, madeToOrder: false },
  { name: 'Crochet Baby Girl Dress', price: 14500, category: 'Clothing', image: 'https://i.imgur.com/iwuunYR.jpg', description: 'Intricate, breathable open-stitch design.', stock: 5, madeToOrder: false },
  { name: 'Boho Violet Bucket Hat N Bag', price: 25000, category: 'Accessories', image: 'https://i.imgur.com/cdDS1xp.jpg', description: 'Stylish, hand-knit bag and headwear.', stock: 5, madeToOrder: false },
  { name: '6chi Baby Unisex Crochet Outfit', price: 14500, category: 'Clothing', image: 'https://i.imgur.com/RX5uKTu.jpg', description: '3-piece pure cotton baby set.', stock: 5, madeToOrder: false },
  { name: 'Two piece set', price: 40000, category: 'Clothing', image: 'https://i.imgur.com/ndzD79K.jpg', description: 'Comfortable and chic modern crochet top and short.', stock: 5, madeToOrder: false },
  { name: 'Baby chic dress', price: 15000, category: 'Clothing', image: 'https://i.imgur.com/bY9X3Zz.jpg', description: 'Statement apparel for special events.', stock: 5, madeToOrder: false },
  { name: 'Crochet mixed material', price: 35000, category: 'Clothing', image: 'https://i.imgur.com/ac0TKW1.jpg', description: 'Compact, mixed material top and shorts.', stock: 5, madeToOrder: false },
  { name: 'Striped Crochet Elegance Dress', price: 50000, category: 'Clothing', image: 'https://i.imgur.com/sFt1Bro.jpg', description: 'Vibrant yellow and deep purple stripes.', stock: 5, madeToOrder: false },
  { name: 'Tricolor Knit Hat', price: 10000, category: 'Accessories', image: 'https://i.imgur.com/zzICLkO.jpeg', description: 'Inspired by cultural aesthetics, perfect for any occasion.', stock: 5, madeToOrder: false },
  { name: 'Royal Bloom Crochet Backpack', price: 40000, category: 'Accessories', image: 'https://i.imgur.com/0tfMUMp.jpg', description: 'Luxury backpack blending artistry with functionality.', stock: 5, madeToOrder: false },
  { name: 'Majestic Pink Crochet Dress', price: 50000, category: 'Clothing', image: 'https://i.imgur.com/n5MiZYS.jpg', description: 'Radiant pink gown with short sleeves.', stock: 5, madeToOrder: false },
  { name: 'Elegance Crochet Crop Top', price: 7000, category: 'Clothing', image: 'https://i.imgur.com/5c2QulZ.jpg', description: 'Handmade emerald green halter crop top.', stock: 5, madeToOrder: false },
  { name: 'Star Radiance Earrings', price: 2500, category: 'Accessories', image: 'https://i.imgur.com/bZzr7Gg.jpg', description: 'Lightweight maroon petals with golden centers.', stock: 8, madeToOrder: false },
  { name: 'Geometric Crochet Handbag', price: 15000, category: 'Accessories', image: 'https://i.imgur.com/WG2jt6S.jpeg', description: 'Bold red, white, and black geometric squares.', stock: 5, madeToOrder: false },
  { name: 'Turban beret', price: 6500, category: 'Accessories', image: 'https://i.imgur.com/0kJBzLS.jpg', description: 'Quality turbans and sequence berets.', stock: 5, madeToOrder: false },
  { name: 'Celestial White Ensemble', price: 70000, category: 'Clothing', image: 'https://i.imgur.com/KUuOnZm.jpg', description: 'Luxury poncho outfit with fringe detailing.', stock: 3, madeToOrder: false },
  { name: 'Royal Blue Crochet Gown', price: 55000, category: 'Clothing', image: 'https://i.imgur.com/Nh81N1h.jpeg', description: 'Intricate, full-length custom gown.', stock: 3, madeToOrder: false },
  { name: 'Ivory Grace Crochet Set', price: 25000, category: 'Accessories', image: 'https://i.imgur.com/Qo9mHm5.jpg', description: 'White hat with ruffled brim and matching bag.', stock: 5, madeToOrder: false },
  { name: 'Yellow Hat with Black Trim', price: 12000, category: 'Accessories', image: 'https://i.imgur.com/1C2bIWU.jpeg', description: 'Structured design with black wavy edging.', stock: 5, madeToOrder: false },
  { name: 'Artisan Woven Sandals', price: 36000, category: 'Foot Wears', image: 'https://i.imgur.com/qNlIMlH.jpg', description: 'Durable and lightweight handmade footwear.', stock: 5, madeToOrder: false },
  { name: 'Bubu Gown', price: 60000, category: 'Clothing', image: 'https://i.imgur.com/kSa27Lk.jpeg', description: 'Luxury bubu gown handmade with quality yarn for comfort.', stock: 4, madeToOrder: false },
  { name: 'Tricolor Lattice Dress', price: 40000, category: 'Clothing', image: 'https://i.imgur.com/lNvYkd2.jpeg', description: 'Luxury handmade halter dress, bold color-blocked crochet elegance.', stock: 4, madeToOrder: false },
  { name: 'Multicolor Striped Crochet Dress', price: 50000, category: 'Clothing', image: 'https://i.imgur.com/4YcLJPa.jpeg', description: 'Luxury handmade crochet dress, vibrant stripes with fringe elegance.', stock: 4, madeToOrder: false },
  { name: 'Cocoa Grid Crochet Set', price: 15000, category: 'Clothing', image: 'https://i.imgur.com/X8m9sO9.jpeg', description: 'Handmade luxury crochet crop top with matching headpiece elegance.', stock: 5, madeToOrder: false },
  { name: 'Blossom Crochet Dress', price: 15000, category: 'Clothing', image: 'https://i.imgur.com/vI3sMrf.png', description: 'Luxury handmade infant dresses with matching booties and floral headbands.', stock: 5, madeToOrder: false },
  { name: 'Cozy Beige Crochet Slippers', price: 28000, category: 'Foot Wears', image: 'https://i.imgur.com/g0enNPS.jpeg', description: 'Luxury handmade slippers, soft woven comfort for indoor elegance.', stock: 5, madeToOrder: false },
  { name: 'Rustic Brown Crochet Slippers', price: 28000, category: 'Foot Wears', image: 'https://i.imgur.com/whKnrLk.jpeg', description: 'Luxury handmade slippers, woven comfort with durable stitched sole.', stock: 5, madeToOrder: false },
  { name: 'C1 Midnight Beaded Crochet set', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/eIoAmEy.jpeg', description: 'Luxury handmade wave cap and handbag, black crochet with colorful beads.', stock: 5, madeToOrder: false },
  { name: 'C2 Pearl Beaded Crochet Set', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/s1RcMWo.jpeg', description: 'Luxury handmade wave cap and handbag, cream crochet with colorful beads.', stock: 5, madeToOrder: false },
  { name: 'C3 Fern Green Beaded Crochet Set', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/2cuFdpK.jpeg', description: 'Luxury handmade wave cap and handbag, Fern Green crochet with colorful beads.', stock: 5, madeToOrder: false },
  { name: 'T1 Long Wave Cap', price: 6000, category: 'Accessories', image: 'https://i.imgur.com/luBj9hf.jpeg', description: 'Luxury handmade wave cap with colorful beads.', stock: 6, madeToOrder: false },
  { name: 'T2 Long Wave Cap', price: 6000, category: 'Accessories', image: 'https://i.imgur.com/vV2C4un.jpeg', description: 'Luxury handmade wave cap with colorful beads.', stock: 6, madeToOrder: false },
  { name: 'T3 Long Wave Cap', price: 6000, category: 'Accessories', image: 'https://i.imgur.com/9ebcwnd.jpeg', description: 'Luxury handmade wave cap with colorful beads.', stock: 6, madeToOrder: false },
  { name: 'T4 Long Wave Cap', price: 6000, category: 'Accessories', image: 'https://i.imgur.com/jJbqIeP.jpeg', description: 'Luxury handmade wave cap with colorful beads.', stock: 6, madeToOrder: false },
  { name: 'YEYE WOOL EXTRA 100g Acrylic Yarn (6 big balls)', price: 11000, category: 'Supplies', image: 'https://i.imgur.com/fJX5qna.jpeg', description: 'Soft, warm, and available in various textures and colors for knitting, crocheting, or weaving.', stock: 12, madeToOrder: false },
  { name: 'YEYE WOOL EXTRA 100g Acrylic Yarn (A ball)', price: 2000, category: 'Supplies', image: 'https://i.imgur.com/hZbDcnH.jpeg', description: 'Soft, warm, and available in various textures and colors for knitting, crocheting, or weaving.', stock: 25, madeToOrder: false },
  { name: 'YEYE WOOL EXTRA 100g Acrylic Yarn (A Pack)', price: 11000, category: 'Supplies', image: 'https://i.imgur.com/zDf3VIG.jpeg', description: 'Soft, warm, and available in various textures and colors for knitting, crocheting, or weaving.', stock: 12, madeToOrder: false },
  { name: 'Odumodu Styled Igbo Fila', price: 10000, category: 'Accessories', image: 'https://i.imgur.com/WjSUvDo.jpeg', description: 'Luxury crochet skull cap', stock: 5, madeToOrder: false },
  { name: 'Blue Wave Cap and bag', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/uhpA0PJ.jpeg', description: 'Luxury handmade wave cap with bag.', stock: 5, madeToOrder: false },
  { name: 'Black Wave Cap and bag', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/4uG4QA0.jpeg', description: 'Luxury handmade wave cap with bag.', stock: 5, madeToOrder: false },
  { name: 'White Wave Cap and bag', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/jovxKLw.jpeg', description: 'Luxury handmade wave cap with bag.', stock: 5, madeToOrder: false },
  { name: 'Brown Wave Cap and bag', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/Cj6vS8Y.jpeg', description: 'Luxury handmade wave cap with bag.', stock: 5, madeToOrder: false },
  { name: 'Army Green Wave Cap and bag', price: 35000, category: 'Accessories', image: 'https://i.imgur.com/4Q1hXWb.jpeg', description: 'Luxury handmade wave cap with bag.', stock: 5, madeToOrder: false },
  { name: 'Dinner Crochet Gown', price: 50000, category: 'Clothing', image: 'https://i.imgur.com/pAZtths.jpeg', description: 'Intricate, custom gown.', stock: 3, madeToOrder: false },
];

async function seedProducts() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in .env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for product seeding...');

    let inserted = 0;
    let updated = 0;

    for (const item of PRODUCTS) {
      const existing = await Product.findOne({ name: item.name });
      if (existing) {
        await Product.updateOne({ _id: existing._id }, { $set: item });
        updated += 1;
      } else {
        await Product.create(item);
        inserted += 1;
      }
    }

    console.log(`Done! Inserted ${inserted} new products and updated ${updated} existing products.`);
  } catch (err) {
    console.error('Error seeding products:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

seedProducts();