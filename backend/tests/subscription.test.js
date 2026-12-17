const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../src/server');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const Subscription = require('../src/models/Subscription');
const SubscriptionPlan = require('../src/models/SubscriptionPlan');
const Lead = require('../src/models/Lead');
const PaymentHistory = require('../src/models/PaymentHistory');

let orgAdmin, superAdmin, tokenAdmin, tokenSuper, org1, starterPlan, growthPlan;

beforeEach(async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/leadpilot_test';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }

  await Organization.deleteMany({});
  await User.deleteMany({});
  await Subscription.deleteMany({});
  await SubscriptionPlan.deleteMany({});
  await Lead.deleteMany({});
  await PaymentHistory.deleteMany({});

  starterPlan = await SubscriptionPlan.create({
    name: 'STARTER',
    displayName: 'Starter Plan',
    price: 999,
    features: ['Basic CRM', 'Basic reports'],
    limits: { maxUsers: 2, maxLeads: 2 },
    isActive: true
  });

  growthPlan = await SubscriptionPlan.create({
    name: 'GROWTH',
    displayName: 'Growth Plan',
    price: 2999,
    features: ['Sales pipeline', 'Proposal management'],
    limits: { maxUsers: 10, maxLeads: 100 },
    isActive: true
  });

  org1 = await Organization.create({ name: 'SaaS Org', slug: 'saas-org', subscriptionPlan: 'starter' });
  
  orgAdmin = await User.create({
    name: 'Org Admin',
    email: 'admin@saasorg.com',
    password: 'password123',
    organizationId: org1._id,
    role: 'ORG_ADMIN'
  });

  superAdmin = await User.create({
    name: 'Super Admin',
    email: 'super@leadpilot.com',
    password: 'password123',
    organizationId: org1._id,
    role: 'SUPER_ADMIN'
  });

  await Subscription.create({
    organizationId: org1._id,
    planId: starterPlan._id,
    status: 'active',
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
  });

  const res1 = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'admin@saasorg.com', password: 'password123' });
  tokenAdmin = res1.body.accessToken || res1.body.token;

  const res2 = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'super@leadpilot.com', password: 'password123' });
  tokenSuper = res2.body.accessToken || res2.body.token;
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('SaaS Subscription and Payment Management API', () => {

  it('should list all available subscription plans', async () => {
    const res = await request(app)
      .get('/api/v1/subscriptions/plans');

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(res.body.count).toBeGreaterThanOrEqual(2);
  });

  it('should retrieve current organization subscription', async () => {
    const res = await request(app)
      .get('/api/v1/subscriptions')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(res.body.data.planId.name).toEqual('STARTER');
  });

  it('should enforce lead limits based on subscription plan', async () => {
    await Lead.create({ organizationId: org1._id, name: 'Lead 1', email: 'l1@test.com', createdBy: orgAdmin._id });
    await Lead.create({ organizationId: org1._id, name: 'Lead 2', email: 'l2@test.com', createdBy: orgAdmin._id });

    const res = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ name: 'Lead 3 Exceeding Limit', email: 'l3@test.com' });

    expect(res.statusCode).toEqual(403);
    expect(res.body.code).toEqual('LEAD_LIMIT_REACHED');
  });

  it('should create Razorpay order for upgrade', async () => {
    const res = await request(app)
      .post('/api/v1/subscriptions/create-order')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ planId: growthPlan._id.toString() });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(res.body.data.orderId).toBeDefined();
  });

  it('should verify payment signature and upgrade subscription successfully', async () => {
    const orderRes = await request(app)
      .post('/api/v1/subscriptions/create-order')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ planId: growthPlan._id.toString() });

    const orderId = orderRes.body.data.orderId;

    const verifyRes = await request(app)
      .post('/api/v1/subscriptions/verify-payment')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        razorpay_order_id: orderId,
        razorpay_payment_id: 'pay_mock123456',
        razorpay_signature: 'mock_valid_signature',
        planId: growthPlan._id.toString()
      });

    expect(verifyRes.statusCode).toEqual(200);
    expect(verifyRes.body.success).toEqual(true);
    expect(verifyRes.body.data.planId.toString()).toEqual(growthPlan._id.toString());
  });

  it('should handle duplicate webhooks idempotently', async () => {
    const webhookPayload = {
      event: 'payment.captured',
      event_id: 'evt_unique_12345',
      payload: {
        payment: {
          entity: {
            id: 'pay_test123',
            notes: {
              organizationId: org1._id.toString(),
              planId: growthPlan._id.toString()
            }
          }
        }
      }
    };

    const res1 = await request(app)
      .post('/api/v1/subscriptions/webhook')
      .send(webhookPayload);

    expect(res1.statusCode).toEqual(200);

    const res2 = await request(app)
      .post('/api/v1/subscriptions/webhook')
      .send(webhookPayload);

    expect(res2.statusCode).toEqual(200);
    expect(res2.body.message).toMatch(/already processed/i);
  });

  it('should allow Super Admin to update plans and manage subscriptions', async () => {
    const updateRes = await request(app)
      .put(`/api/v1/subscriptions/admin/plans/${growthPlan._id}`)
      .set('Authorization', `Bearer ${tokenSuper}`)
      .send({ price: 3499, displayName: 'Growth Plan Updated' });

    expect(updateRes.statusCode).toEqual(200);
    expect(updateRes.body.success).toEqual(true);
    expect(updateRes.body.data.price).toEqual(3499);

    const adminAllRes = await request(app)
      .get('/api/v1/subscriptions/admin/all')
      .set('Authorization', `Bearer ${tokenSuper}`);

    expect(adminAllRes.statusCode).toEqual(200);
    expect(adminAllRes.body.data.subscriptions.length).toBeGreaterThanOrEqual(1);
  });
});
