require('dotenv').config();
   const mongoose = require('mongoose');
   const User = require('../models/User');

   async function run() {
     const email = (process.argv[2] || '').toLowerCase();
     const role = (process.argv[3] || 'superadmin').toLowerCase();
     const validRoles = ['customer', 'staff', 'admin', 'superadmin'];

     if (!email || !validRoles.includes(role)) {
       console.log('Usage: node scripts/makeAdmin.js your@email.com [superadmin|staff|customer]');
       process.exit(1);
     }

     await mongoose.connect(process.env.MONGODB_URI);
     const user = await User.findOneAndUpdate({ email }, { role }, { new: true });
     console.log(user ? `Done! ${user.email} is now "${user.role}".` : 'No user found with that email.');
     await mongoose.disconnect();
   }

   run();