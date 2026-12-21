const request = require('supertest');
const { app } = require('../src/server');
const mongoose = require('mongoose');
const Lead = require('../src/models/Lead');
const Organization = require('../src/models/Organization');
const User = require('../src/models/User');
const jwt = require('jsonwebtoken');

describe('Lead Expected Closing Date Persistence Test', () => {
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
      name: 'Acme Corp Lead',
      companyName: 'Acme Corp',
      expectedDealValue: 5000,
      probability: 20,
      leadStatus: 'proposal',
      createdBy: testUser._id
    });
  });

  test('Set Acme Corp expectedClosingDate to 2027-02-15, update, reopen, and verify persistence', async () => {
    const targetDate = '2027-02-15T00:00:00.000Z';

    // 1. Update lead with expectedClosingDate
    const updateRes = await request(app)
      .put(`/api/v1/leads/${testLead._id}`)
      .set('Authorization', `Bearer ${authToken}`)
      .send({
        expectedClosingDate: targetDate,
        expectedDealValue: 5000,
        probability: 20
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.success).toBe(true);
    expect(updateRes.body.data.expectedClosingDate).toBeDefined();
    expect(new Date(updateRes.body.data.expectedClosingDate).toISOString().substring(0, 10)).toBe('2027-02-15');

    // 2. Reopen / Fetch lead to verify date remains saved (simulating page refresh / reopen)
    const getRes = await request(app)
      .get(`/api/v1/leads/${testLead._id}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(getRes.status).toBe(200);
    expect(getRes.body.success).toBe(true);
    expect(getRes.body.data.expectedClosingDate).toBeDefined();
    expect(new Date(getRes.body.data.expectedClosingDate).toISOString().substring(0, 10)).toBe('2027-02-15');

    // 3. Confirm other lead fields are unchanged
    expect(getRes.body.data.name).toBe('Acme Corp Lead');
    expect(getRes.body.data.companyName).toBe('Acme Corp');
    expect(getRes.body.data.expectedDealValue).toBe(5000);
    expect(getRes.body.data.probability).toBe(20);
  });
});
