const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../src/server');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const Proposal = require('../src/models/Proposal');
const ProductService = require('../src/models/ProductService');
const Lead = require('../src/models/Lead');

let org1, org2, user1, token1, token2, product1, lead1, proposal1;
let publicToken;

beforeAll(async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/leadpilot_test';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }

  await Organization.deleteMany({});
  await User.deleteMany({});
  await Proposal.deleteMany({});
  await ProductService.deleteMany({});
  await Lead.deleteMany({});

  org1 = await Organization.create({ name: 'Proposal Test Org 1', slug: 'proposal-org-1' });
  user1 = await User.create({
    name: 'Proposal Admin',
    email: 'propadmin@org1.com',
    password: 'password123',
    organizationId: org1._id,
    role: 'ORG_ADMIN'
  });

  const res1 = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'propadmin@org1.com', password: 'password123' });
  token1 = res1.body.accessToken || res1.body.token;

  org2 = await Organization.create({ name: 'Proposal Test Org 2', slug: 'proposal-org-2' });
  const user2 = await User.create({
    name: 'Other Admin',
    email: 'other@org2.com',
    password: 'password123',
    organizationId: org2._id,
    role: 'ORG_ADMIN'
  });
  const res2 = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'other@org2.com', password: 'password123' });
  token2 = res2.body.accessToken || res2.body.token;

  lead1 = await Lead.create({
    organizationId: org1._id,
    name: 'Enterprise Client',
    email: 'client@enterprise.com',
    createdBy: user1._id
  });

  product1 = await ProductService.create({
    organizationId: org1._id,
    name: 'Enterprise License',
    unitPrice: 1000,
    taxRate: 10
  });

  const propRes = await request(app)
    .post('/api/v1/proposals')
    .set('Authorization', `Bearer ${token1}`)
    .send({
      title: 'Enterprise CRM Deployment',
      leadId: lead1._id,
      validityDate: new Date(Date.now() + 864000000).toISOString(),
      items: [
        {
          productId: product1._id,
          name: product1.name,
          unitPrice: 1000,
          quantity: 2,
          discountType: 'percentage',
          discountValue: 10,
          taxRate: 10
        }
      ]
    });

  proposal1 = propRes.body.data;
  publicToken = proposal1.publicToken;
}, 20000);

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Proposal and Quotation Management API', () => {

  it('should calculate subtotal, discount, tax, and final amount correctly', async () => {
    // 2 * 1000 = 2000 gross. 10% discount = 200. Subtotal = 1800. Tax 10% on 1800 = 180. Final = 1980.
    expect(proposal1.subtotal).toEqual(1800);
    expect(proposal1.totalDiscount).toEqual(200);
    expect(proposal1.totalTax).toEqual(180);
    expect(proposal1.finalAmount).toEqual(1980);
  });

  it('should mark proposal as sent and generate PDF', async () => {
    const sendRes = await request(app)
      .post(`/api/v1/proposals/${proposal1._id}/send`)
      .set('Authorization', `Bearer ${token1}`);

    expect(sendRes.statusCode).toEqual(200);
    expect(sendRes.body.data.status).toEqual('Sent');

    const pdfRes = await request(app)
      .get(`/api/v1/proposals/${proposal1._id}/pdf`)
      .set('Authorization', `Bearer ${token1}`);

    expect(pdfRes.statusCode).toEqual(200);
    expect(pdfRes.headers['content-type']).toEqual('application/pdf');
  });

  it('should support secure client-facing proposal link with viewing, accept/reject actions', async () => {
    // Client views proposal via public token
    const viewRes = await request(app)
      .get(`/api/proposals/public/${publicToken}`);

    expect(viewRes.statusCode).toEqual(200);
    expect(viewRes.body.success).toEqual(true);
    expect(viewRes.body.data.status).toEqual('Viewed');
    expect(viewRes.body.data.finalAmount).toEqual(1980);
    // Ensure no internal organization token or sensitive admin fields are exposed
    expect(viewRes.body.data.organizationId).toBeUndefined();

    // Client accepts proposal
    const acceptRes = await request(app)
      .post(`/api/proposals/public/${publicToken}/accept`);

    expect(acceptRes.statusCode).toEqual(200);
    expect(acceptRes.body.success).toEqual(true);
    expect(acceptRes.body.data.status).toEqual('Accepted');
  });

  it('should maintain proposal versions when creating new version', async () => {
    const versionRes = await request(app)
      .post(`/api/v1/proposals/${proposal1._id}/version`)
      .set('Authorization', `Bearer ${token1}`);

    expect(versionRes.statusCode).toEqual(201);
    expect(versionRes.body.data.version).toEqual(2);
    expect(versionRes.body.data.status).toEqual('Draft');
  });

  it('should enforce tenant isolation on proposals', async () => {
    const res = await request(app)
      .get(`/api/v1/proposals/${proposal1._id}`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.statusCode).toEqual(404);
  });
});
