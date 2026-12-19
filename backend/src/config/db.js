const mongoose = require('mongoose');
const User = require('../models/User');
const Organization = require('../models/Organization');

const seedDefaultUsers = async () => {
  try {
    if (mongoose.connection.readyState !== 1) return;
    
    // Skip seeding default production users if running in test environment with custom test db
    if (process.env.NODE_ENV === 'test' || mongoose.connection.name.includes('test')) {
      return;
    }
    
    let org = await Organization.findOne({ slug: 'leadpilot-default-org' });
    if (!org) {
      org = await Organization.create({
        name: 'LeadPilot Enterprise',
        slug: 'leadpilot-default-org',
        subscriptionPlan: 'pro',
        isActive: true
      });
    }

    const defaultAccounts = [
      { name: 'Super Admin', email: 'superadmin@leadpilot.com', password: 'password123', role: 'SUPER_ADMIN', organizationId: org._id },
      { name: 'Org Admin', email: 'admin@leadpilot.com', password: 'password123', role: 'ORG_ADMIN', organizationId: org._id },
      { name: 'Alice Admin', email: 'alice@org1.com', password: 'password123', role: 'ORG_ADMIN', organizationId: org._id },
      { name: 'Sales Rep', email: 'sales@leadpilot.com', password: 'password123', role: 'SALES_REP', organizationId: org._id }
    ];

    for (const acc of defaultAccounts) {
      let existing = await User.findOne({ email: acc.email }).select('+password');
      if (!existing) {
        await User.create(acc);
        console.log(`Seeded default user: ${acc.email} (${acc.role}) in DB: ${mongoose.connection.name}`);
      } else {
        // Ensure password is correctly set / updated if hash was mismatched or missing
        // Check if password matches password123, if not update password so default login always works
        const isMatch = await existing.matchPassword('password123').catch(() => false);
        if (!isMatch) {
          existing.password = 'password123';
          existing.role = acc.role;
          existing.organizationId = org._id;
          await existing.save();
          console.log(`Updated/re-seeded default user: ${acc.email} (${acc.role}) in DB: ${mongoose.connection.name}`);
        }
      }
    }
  } catch (err) {
    console.error('Error seeding default users:', err.message);
  }
};

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/leadpilot');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    await seedDefaultUsers();
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
