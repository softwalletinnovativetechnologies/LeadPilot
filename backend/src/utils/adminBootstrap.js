const mongoose = require('mongoose');
const User = require('../models/User');
const Organization = require('../models/Organization');
require('dotenv').config();

const adminBootstrap = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/leadpilot';
    await mongoose.connect(mongoURI);
    console.log(`Connected to MongoDB: ${mongoose.connection.host} (${mongoose.connection.name})`);

    let orgSlug = process.env.ADMIN_ORG_SLUG || 'leadpilot-default-org';
    let orgName = process.env.ADMIN_ORG_NAME || 'LeadPilot Enterprise';

    let org = await Organization.findOne({ slug: orgSlug });
    if (!org) {
      org = await Organization.findOne({});
    }
    if (!org) {
      org = await Organization.create({
        name: orgName,
        slug: orgSlug,
        subscriptionPlan: 'enterprise',
        isActive: true
      });
      console.log(`Created organization: ${org.name} (${org._id})`);
    } else {
      console.log(`Using existing organization: ${org.name} (${org._id})`);
    }

    const superEmail = process.env.SUPER_ADMIN_EMAIL || 'superadmin@leadpilot.com';
    const superPass = process.env.SUPER_ADMIN_PASSWORD || 'password123';
    const orgAdminEmail = process.env.ORG_ADMIN_EMAIL || 'admin@leadpilot.com';
    const orgAdminPass = process.env.ORG_ADMIN_PASSWORD || 'password123';

    // Bootstrap or Repair Super Admin
    let superAdmin = await User.findOne({ email: superEmail }).select('+password');
    if (!superAdmin) {
      superAdmin = await User.create({
        name: 'Super Admin',
        email: superEmail,
        password: superPass,
        role: 'SUPER_ADMIN',
        organizationId: org._id,
        isActive: true
      });
      console.log(`Created Super Admin account: ${superEmail}`);
    } else {
      superAdmin.password = superPass;
      superAdmin.role = 'SUPER_ADMIN';
      superAdmin.organizationId = org._id;
      superAdmin.isActive = true;
      await superAdmin.save();
      console.log(`Repaired Super Admin account: ${superEmail}`);
    }

    // Bootstrap or Repair Org Admin
    let orgAdmin = await User.findOne({ email: orgAdminEmail }).select('+password');
    if (!orgAdmin) {
      orgAdmin = await User.create({
        name: 'Organization Admin',
        email: orgAdminEmail,
        password: orgAdminPass,
        role: 'ORG_ADMIN',
        organizationId: org._id,
        isActive: true
      });
      console.log(`Created Organization Admin account: ${orgAdminEmail}`);
    } else {
      orgAdmin.password = orgAdminPass;
      orgAdmin.role = 'ORG_ADMIN';
      orgAdmin.organizationId = org._id;
      orgAdmin.isActive = true;
      await orgAdmin.save();
      console.log(`Repaired Organization Admin account: ${orgAdminEmail}`);
    }

    console.log('Admin bootstrap and password verification completed successfully.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Admin bootstrap error:', error);
    process.exit(1);
  }
};

adminBootstrap();
