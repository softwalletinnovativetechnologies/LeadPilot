const request = require('supertest');
const { app } = require('../src/server');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');

describe('Authentication Login Verification', () => {
  let testOrg;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/leadpilot_test');
    }
    testOrg = await Organization.findOne({ slug: 'leadpilot-default-org' }) || await Organization.create({
      name: 'Test Org',
      slug: 'leadpilot-default-org',
      subscriptionPlan: 'pro',
      isActive: true
    });

    const accounts = [
      { name: 'Super Admin', email: 'superadmin@leadpilot.com', password: 'password123', role: 'SUPER_ADMIN', organizationId: testOrg._id },
      { name: 'Org Admin', email: 'admin@leadpilot.com', password: 'password123', role: 'ORG_ADMIN', organizationId: testOrg._id },
      { name: 'Alice Admin', email: 'alice@org1.com', password: 'password123', role: 'ORG_ADMIN', organizationId: testOrg._id },
      { name: 'Sales Rep', email: 'sales@leadpilot.com', password: 'password123', role: 'SALES_REP', organizationId: testOrg._id }
    ];

    for (const acc of accounts) {
      const exists = await User.findOne({ email: acc.email });
      if (!exists) {
        await User.create(acc);
      }
    }
  });

  const credentials = [
    { email: 'superadmin@leadpilot.com', password: 'password123', expectedRole: 'SUPER_ADMIN' },
    { email: 'admin@leadpilot.com', password: 'password123', expectedRole: 'ORG_ADMIN' },
    { email: 'alice@org1.com', password: 'password123', expectedRole: 'ORG_ADMIN' },
    { email: 'sales@leadpilot.com', password: 'password123', expectedRole: 'SALES_REP' }
  ];

  test.each(credentials)('Successful login for $email with role $expectedRole', async ({ email, password, expectedRole }) => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.role).toBe(expectedRole);
  });

  test('Reject invalid credentials with 401', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'superadmin@leadpilot.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Invalid credentials');
  });

  test('Reject missing email or password with 400', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'superadmin@leadpilot.com' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});


