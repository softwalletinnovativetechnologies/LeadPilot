const request = require('supertest');
const { app } = require('../src/server');
const mongoose = require('mongoose');
const Lead = require('../src/models/Lead');
const Organization = require('../src/models/Organization');
const User = require('../src/models/User');
const jwt = require('jsonwebtoken');

describe('Lead Probability Update Test', () => {
  let testOrg, testUser, authToken, testLead;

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

    testUser = await User.findOne({ email: 'admin@leadpilot.com' }) || await User.create({
      name: 'Test Admin',
      email: 'admin@leadpilot.com',
      password: 'password123',
      role: 'ORG_ADMIN',
      organizationId: testOrg._id
    });

    authToken = jwt.sign(
      { id: testUser._id, email: testUser.email, role: testUser.role, organizationId: testOrg._id },
      process.env.JWT_SECRET || 'test_jwt_secret_key_123',
      { expiresIn: '1h' }
    );

    testLead = await Lead.create({
      organizationId: testOrg._id,
      name: 'Forecast Test January',
      companyName: 'Acme Corp',
      expectedDealValue: 3000,
      probability: 10,
      leadStatus: 'proposal',
      createdBy: testUser._id
    });
  });

  test('Update lead probability from 10% to 50% and persist', async () => {
    const res = await request(app)
      .put(`/api/v1/leads/${testLead._id}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({ probability: 50 });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.probability).toBe(50);

    // Re-fetch lead to verify persistence
    const getRes = await request(app)
      .get(`/api/v1/leads/${testLead._id}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.success).toBe(true);
    expect(getRes.body.data.probability).toBe(50);
  });
});
