const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 }, // price in Naira (₦)
    category: {
      type: String,
      enum: ['Clothing', 'Accessories', 'Foot Wears', 'Supplies'],
      required: true,
    },
    image: { type: String, default: '' }, // image link (we'll add uploads later)
    stock: { type: Number, default: 0, min: 0 },
    madeToOrder: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Product', productSchema);