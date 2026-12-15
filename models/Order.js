const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        price: Number,
        quantity: Number,
      },
    ],
    total: { type: Number, required: true },
    customer: {
      name: String,
      phone: String,
      address: String,
      city: String,
      state: String,
    },
    note: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Pending', 'Paid', 'Processing', 'Shipped', 'Delivered', 'Cancelled'],
      default: 'Pending',
    },
  },
  { timestamps: true }
);

// Short order number, like A1B2C3
orderSchema.virtual('shortId').get(function () {
  return this._id.toString().slice(-6).toUpperCase();
});

module.exports = mongoose.model('Order', orderSchema);