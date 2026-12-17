const mongoose = require('mongoose');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const Subscription = require('../src/models/Subscription');
const SubscriptionPlan = require('../src/models/SubscriptionPlan');
const AuditLog = require('../src/models/AuditLog');
const { app } = require('../src/server');
const request = require('supertest');

describe('LeadPilot Platform Super Admin Dashboard API', () => {
  let superAdminToken, orgAdminToken, superAdminUser, orgAdminUser, testOrg, testPlan;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/leadpilot_test_superadmin');
    }
    await User.deleteMany({});
    await Organization.deleteMany({});
    await Subscription.deleteMany({});
    await SubscriptionPlan.deleteMany({});
    await AuditLog.deleteMany({});

    testOrg = await Organization.create({
      name: 'Softwallet Test Org',
      slug: 'softwallet-test',
      subscriptionPlan: 'STARTER',
      isActive: true
    });

    testPlan = await SubscriptionPlan.create({
      name: 'STARTER',
      displayName: 'Starter Plan',
      price: 999,
      interval: 'monthly',
      features: ['Basic CRM'],
      limits: { maxUsers: 5, maxLeads: 500, storageLimitMB: 1024 },
      isActive: true
    });

    await Subscription.create({
      organizationId: testOrg._id,
      planId: testPlan._id,
      status: 'active',
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    });

    superAdminUser = await User.create({
      name: 'Super Admin',
      email: 'superadmin@leadpilot.com',
      password: 'password123',
      organizationId: testOrg._id,
      role: 'SUPER_ADMIN',
      isActive: true
    });

    orgAdminUser = await User.create({
      name: 'Org Admin',
      email: 'orgadmin@leadpilot.com',
      password: 'password123',
      organizationId: testOrg._id,
      role: 'ORG_ADMIN',
      isActive: true
    });

    const resSuper = await request(app).post('/api/v1/auth/login').send({ email: 'superadmin@leadpilot.com', password: 'password123' });
    superAdminToken = resSuper.body.accessToken;

    const resOrg = await request(app).post('/api/v1/auth/login').send({ email: 'orgadmin@leadpilot.com', password: 'password123' });
    orgAdminToken = resOrg.body.accessToken;
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test('1. Role isolation: Normal Org Admin cannot access Super Admin endpoints', async () => {
    const res = await request(app)
      .get('/api/v1/super-admin/overview')
      .set('Authorization', `Bearer ${orgAdminToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('2. Super Admin can access platform overview statistics', async () => {
    const res = await request(app)
      .get('/api/v1/super-admin/overview')
      .set('Authorization', `Bearer ${superAdminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('totalOrganizations');
    expect(res.body.data).toHaveProperty('totalUsers');
    expect(res.body.data).toHaveProperty('monthlyRecurringRevenue');
  });

  test('3. Organization management: listing, status activation/suspension', async () => {
    const listRes = await request(app)
      .get('/api/v1/super-admin/organizations')
      .set('Authorization', `Bearer ${superAdminToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBeGreaterThan(0);

    const orgId = listRes.body.data[0]._id;

    // Suspend organization
    const suspendRes = await request(app)
      .put(`/api/v1/super-admin/organizations/${orgId}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: false });

    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.isActive).toBe(false);

    // Activate organization
    const activateRes = await request(app)
      .put(`/api/v1/super-admin/organizations/${orgId}/status`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ isActive: true });

    expect(activateRes.status).toBe(200);
    expect(activateRes.body.data.isActive).toBe(true);
  });

  test('4. Subscription controls: create/edit plans, update limits and status', async () => {
    const planRes = await request(app)
      .post('/api/v1/super-admin/plans')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        name: 'GROWTH',
        displayName: 'Growth Enterprise Plan',
        price: 2999,
        interval: 'monthly',
        features: ['Advanced CRM', 'Automation'],
        limits: { maxUsers: 20, maxLeads: 5000, storageLimitMB: 5000 }
      });

    expect(planRes.status).toBe(201);
    expect(planRes.body.success).toBe(true);
    const planId = planRes.body.data._id;

    const updatePlanRes = await request(app)
      .put(`/api/v1/super-admin/plans/${planId}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ price: 3499 });

    expect(updatePlanRes.status).toBe(200);
    expect(updatePlanRes.body.data.price).toBe(3499);
  });

  test('5. Administrative audit logs are recorded for sensitive actions', async () => {
    const logsRes = await request(app)
      .get('/api/v1/super-admin/audit-logs')
      .set('Authorization', `Bearer ${superAdminToken}`);

    expect(logsRes.status).toBe(200);
    expect(logsRes.body.success).toBe(true);
    expect(logsRes.body.data.length).toBeGreaterThan(0);
    expect(logsRes.body.data[0]).toHaveProperty('action');
    expect(logsRes.body.data[0]).toHaveProperty('adminEmail', 'superadmin@leadpilot.com');
  });
});
