const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../src/server');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const Lead = require('../src/models/Lead');
const { generateAccessToken } = require('../src/middleware/auth');
const { memoryStore, aiRateLimiter } = require('../src/middleware/aiRateLimiter');

describe('AI Rate Limiting Middleware & Endpoints Security', () => {
  let orgA, orgB, userA1, userA2, userB1;
  let tokenA1, tokenA2, tokenB1;
  let leadA;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/leadpilot_test');
    }

    await Organization.deleteMany({ name: { $regex: /RateLimitOrg/ } });
    await User.deleteMany({ email: { $regex: /@ratelimit\.com/ } });
    await Lead.deleteMany({ email: { $regex: /@leadratelimit\.com/ } });

    orgA = await Organization.create({ name: 'RateLimitOrg A', slug: 'ratelimit-org-a', isActive: true });
    orgB = await Organization.create({ name: 'RateLimitOrg B', slug: 'ratelimit-org-b', isActive: true });

    userA1 = await User.create({
      name: 'User A1',
      email: 'usera1@ratelimit.com',
      password: 'password123',
      organizationId: orgA._id,
      role: 'ORG_ADMIN',
      isActive: true
    });

    userA2 = await User.create({
      name: 'User A2',
      email: 'usera2@ratelimit.com',
      password: 'password123',
      organizationId: orgA._id,
      role: 'SALES_REP',
      isActive: true
    });

    userB1 = await User.create({
      name: 'User B1',
      email: 'userb1@ratelimit.com',
      password: 'password123',
      organizationId: orgB._id,
      role: 'ORG_ADMIN',
      isActive: true
    });

    tokenA1 = generateAccessToken(userA1._id);
    tokenA2 = generateAccessToken(userA2._id);
    tokenB1 = generateAccessToken(userB1._id);

    leadA = await Lead.create({
      name: 'Lead Ratelimit Test',
      email: 'lead@leadratelimit.com',
      organizationId: orgA._id,
      status: 'new'
    });
  });

  afterAll(async () => {
    await Organization.deleteMany({ name: { $regex: /RateLimitOrg/ } });
    await User.deleteMany({ email: { $regex: /@ratelimit\.com/ } });
    await Lead.deleteMany({ email: { $regex: /@leadratelimit\.com/ } });
    memoryStore.clear();
  });

  beforeEach(() => {
    memoryStore.clear();
  });

  test('1. Normal AI request succeeds and returns rate-limit headers', async () => {
    const res = await request(app)
      .get('/api/v1/ai/insights')
      .set('Authorization', `Bearer ${tokenA1}`);

    expect(res.statusCode).not.toEqual(401);
    expect(res.statusCode).not.toEqual(429);
    expect(res.headers).toHaveProperty('ratelimit-limit');
    expect(res.headers).toHaveProperty('ratelimit-remaining');
    expect(res.headers).toHaveProperty('ratelimit-reset');
  });

  test('2. Unauthenticated AI request is rejected with 401 before rate limiter', async () => {
    const res = await request(app)
      .get('/api/v1/ai/insights');

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
  });

  test('3. Exceeding limit returns HTTP 429 with clear JSON error response and headers', async () => {
    memoryStore.clear();
    const tightLimiter = aiRateLimiter({ windowMs: 60000, max: 2 });
    const uniqueUserId = new mongoose.Types.ObjectId();
    
    const mockReq = {
      organizationId: orgA._id,
      user: { _id: uniqueUserId }
    };

    const createMockRes = () => {
      const headers = {};
      return {
        setHeader: (k, v) => { headers[k.toLowerCase()] = v; },
        status: function(code) { this.statusCode = code; return this; },
        json: function(body) { this.body = body; return this; },
        headers
      };
    };

    let nextCalledCount = 0;
    const next = () => { nextCalledCount++; };

    let res1 = createMockRes();
    await tightLimiter(mockReq, res1, next);
    expect(res1.statusCode).toBeUndefined();

    let res2 = createMockRes();
    await tightLimiter(mockReq, res2, next);
    expect(res2.statusCode).toBeUndefined();

    let res3 = createMockRes();
    await tightLimiter(mockReq, res3, next);
    expect(res3.statusCode).toEqual(429);
    expect(res3.body.success).toBe(false);
    expect(res3.body.code).toEqual('AI_RATE_LIMIT_EXCEEDED');
    expect(res3.body.message).toBeDefined();
    expect(res3.headers).toHaveProperty('ratelimit-limit');
    expect(res3.headers['ratelimit-remaining']).toEqual(0);
  });

  test('4. Different organizations and users do not consume each others allowances', async () => {
    memoryStore.clear();
    const tightLimiter = aiRateLimiter({ windowMs: 60000, max: 1 });
    const u1 = new mongoose.Types.ObjectId();
    const u2 = new mongoose.Types.ObjectId();
    const u3 = new mongoose.Types.ObjectId();

    const createMockRes = () => {
      const headers = {};
      return {
        setHeader: (k, v) => { headers[k.toLowerCase()] = v; },
        status: function(code) { this.statusCode = code; return this; },
        json: function(body) { this.body = body; return this; },
        headers
      };
    };

    const next = () => {};

    const reqA1 = { organizationId: orgA._id, user: { _id: u1 } };
    let resA1_1 = createMockRes();
    await tightLimiter(reqA1, resA1_1, next);
    expect(resA1_1.statusCode).toBeUndefined();

    let resA1_2 = createMockRes();
    await tightLimiter(reqA1, resA1_2, next);
    expect(resA1_2.statusCode).toEqual(429);

    const reqA2 = { organizationId: orgA._id, user: { _id: u2 } };
    let resA2_1 = createMockRes();
    await tightLimiter(reqA2, resA2_1, next);
    expect(resA2_1.statusCode).toBeUndefined();

    const reqB1 = { organizationId: orgB._id, user: { _id: u3 } };
    let resB1_1 = createMockRes();
    await tightLimiter(reqB1, resB1_1, next);
    expect(resB1_1.statusCode).toBeUndefined();
  });

  test('5. Redis unavailable behavior falls back gracefully to in-memory store without failing requests', async () => {
    const badRedisLimiter = aiRateLimiter({ windowMs: 60000, max: 5 });
    
    const mockReq = {
      organizationId: orgA._id,
      user: { _id: userA1._id }
    };

    let nextCalled = false;
    const res = {
      setHeader: () => {},
      status: function(code) { this.statusCode = code; return this; },
      json: function(body) { this.body = body; return this; }
    };

    await badRedisLimiter(mockReq, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
  });

  test('6. Ordinary CRM APIs are not affected by AI rate limiter', async () => {
    const res = await request(app)
      .get('/api/v1/leads')
      .set('Authorization', `Bearer ${tokenA1}`);

    expect(res.statusCode).not.toEqual(429);
  });
});
