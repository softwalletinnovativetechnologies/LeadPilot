const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../src/server');
const User = require('../src/models/User');
const Organization = require('../src/models/Organization');
const Task = require('../src/models/Task');
const Notification = require('../src/models/Notification');
const Lead = require('../src/models/Lead');

let org1, org2, user1, user2, token1, token2, lead1;
let createdTaskId;

beforeAll(async () => {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/leadpilot_test';
  if (mongoose.connection.readyState === 0) {
    await mongoose.connect(mongoUri);
  }

  await Organization.deleteMany({});
  await User.deleteMany({});
  await Task.deleteMany({});
  await Notification.deleteMany({});
  await Lead.deleteMany({});

  org1 = await Organization.create({ name: 'Test Org 1', slug: 'test-org-1' });
  user1 = await User.create({
    name: 'Alice Admin',
    email: 'alice@org1.com',
    password: 'password123',
    organizationId: org1._id,
    role: 'ORG_ADMIN'
  });

  org2 = await Organization.create({ name: 'Test Org 2', slug: 'test-org-2' });
  user2 = await User.create({
    name: 'Bob Admin',
    email: 'bob@org2.com',
    password: 'password123',
    organizationId: org2._id,
    role: 'ORG_ADMIN'
  });

  const res1 = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'alice@org1.com', password: 'password123' });
  token1 = res1.body.accessToken || res1.body.token;

  const res2 = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: 'bob@org2.com', password: 'password123' });
  token2 = res2.body.accessToken || res2.body.token;

  lead1 = await Lead.create({
    organizationId: org1._id,
    name: 'Acme Corp Lead',
    email: 'lead@acme.com',
    createdBy: user1._id
  });

  const sampleTask = await Task.create({
    organizationId: org1._id,
    title: 'Call Acme Corp CEO',
    description: 'Discuss enterprise proposal pricing.',
    taskType: 'Call',
    relatedLead: lead1._id,
    assignedTo: user1._id,
    createdBy: user1._id,
    priority: 'high',
    dueDate: new Date(Date.now() + 86400000),
    reminderDate: new Date(Date.now() + 43200000)
  });
  createdTaskId = sampleTask._id.toString();
}, 20000);

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Task & Follow-up Module API', () => {

  it('should retrieve tasks for organization with filter views (upcoming/overdue)', async () => {
    const res = await request(app)
      .get('/api/v1/tasks?view=upcoming')
      .set('Authorization', `Bearer ${token1}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(res.body.count).toBeGreaterThanOrEqual(1);
  });

  it('should add a call or meeting note to task and update lead interaction history', async () => {
    expect(createdTaskId).toBeDefined();
    const res = await request(app)
      .post(`/api/v1/tasks/${createdTaskId}/notes`)
      .set('Authorization', `Bearer ${token1}`)
      .send({
        content: 'Spoke with CEO. Very interested in annual plan.',
        noteType: 'call_note'
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(res.body.data.notes.length).toBeGreaterThanOrEqual(1);

    const updatedLead = await Lead.findById(lead1._id);
    expect(updatedLead.notes.length).toBeGreaterThanOrEqual(1);
    expect(updatedLead.activityHistory.some(h => h.action === 'CALL_LOGGED')).toEqual(true);
  });

  it('should reschedule a task and reset reminders', async () => {
    const newDueDate = new Date(Date.now() + 172800000).toISOString();

    const res = await request(app)
      .patch(`/api/v1/tasks/${createdTaskId}/reschedule`)
      .set('Authorization', `Bearer ${token1}`)
      .send({ dueDate: newDueDate });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(res.body.data.reminderSent).toEqual(false);
  }, 15000);

  it('should mark task complete', async () => {
    const res = await request(app)
      .patch(`/api/v1/tasks/${createdTaskId}/complete`)
      .set('Authorization', `Bearer ${token1}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(res.body.data.status).toEqual('completed');
    expect(res.body.data.completionDate).toBeDefined();
  });

  it('should enforce tenant isolation (User 2 cannot access Org 1 task)', async () => {
    const res = await request(app)
      .get(`/api/v1/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${token2}`);

    expect(res.statusCode).toEqual(404);
  });

  it('should fetch notifications and support notification center actions', async () => {
    const res = await request(app)
      .get('/api/v1/tasks/notifications')
      .set('Authorization', `Bearer ${token1}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toEqual(true);
    expect(Array.isArray(res.body.data)).toEqual(true);

    const markAllRes = await request(app)
      .patch('/api/v1/tasks/notifications/read-all')
      .set('Authorization', `Bearer ${token1}`);

    expect(markAllRes.statusCode).toEqual(200);
  });
});
