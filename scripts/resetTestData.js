require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');

// Clears test orders and test users before going live while keeping products intact
async function resetTestData() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in .env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB for clean-slate reset...');

    const deletedOrders = await Order.deleteMany({});
    const deletedUsers = await User.deleteMany({});

    console.log(`Deleted ${deletedOrders.deletedCount} test orders.`);
    console.log(`Deleted ${deletedUsers.deletedCount} test user accounts.`);
    console.log('Next step: run "node scripts\\seedProducts.js" to restore fresh stock on all 46 products.');
    console.log('Then visit /signup to register your fresh account(s) and clear or checkout any items in /cart.');
  } catch (err) {
    console.error('Error resetting test data:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

resetTestData();