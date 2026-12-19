const Workflow = require('../src/models/Workflow');
const WorkflowExecution = require('../src/models/WorkflowExecution');
const Lead = require('../src/models/Lead');
const Task = require('../src/models/Task');
const User = require('../src/models/User');
const { app } = require('../src/server');
const request = require('supertest');
const mongoose = require('mongoose');

describe('Visual Workflow Automation Builder API & Engine', () => {
  let orgId, orgAdminId, token, leadId, workflowId;

  beforeAll(async () => {
    orgId = new mongoose.Types.ObjectId();
    orgAdminId = new mongoose.Types.ObjectId();

    await User.create({
      _id: orgAdminId,
      name: 'Workflow Admin',
      email: `wfadmin_${Date.now()}@test.com`,
      password: 'password123',
      organizationId: orgId,
      role: 'ORG_ADMIN',
      isActive: true
    });

    const jwt = require('jsonwebtoken');
    token = jwt.sign({ id: orgAdminId }, process.env.JWT_SECRET || 'supersecretjwtkeyleadpilot123456');

    const lead = await Lead.create({
      organizationId: orgId,
      name: 'Workflow Test Lead',
      email: 'wftest@lead.com',
      leadSource: 'website',
      leadStatus: 'new',
      priority: 'medium',
      expectedDealValue: 20000,
      aiScore: 80,
      createdBy: orgAdminId
    });
    leadId = lead._id;
  });

  afterAll(async () => {
    await Workflow.deleteMany({ organizationId: orgId });
    await WorkflowExecution.deleteMany({ organizationId: orgId });
    await Lead.deleteMany({ organizationId: orgId });
    await User.deleteMany({ _id: orgAdminId });
  });

  it('should create a new workflow graph with trigger and action nodes', async () => {
    const res = await request(app)
      .post('/api/v1/workflows')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Website Lead Auto-Assign Workflow',
        description: 'Automatically assigns website leads to sales reps',
        triggerType: 'LEAD_CREATED',
        nodes: [
          { id: 'node_1', type: 'trigger', data: { category: 'trigger', triggerType: 'LEAD_CREATED', label: 'Lead Created' } },
          { id: 'node_2', type: 'action', data: { category: 'action', actionType: 'assign_lead', label: 'Assign Lead', config: { userId: 'auto_round_robin' } } },
          { id: 'node_3', type: 'action', data: { category: 'action', actionType: 'create_task', label: 'Create Follow-up Task', config: { taskTitle: 'Initial Outreach Call', dueDays: 1 } } }
        ],
        edges: [
          { id: 'e1-2', source: 'node_1', target: 'node_2' },
          { id: 'e2-3', source: 'node_2', target: 'node_3' }
        ],
        status: 'DRAFT'
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Website Lead Auto-Assign Workflow');
    workflowId = res.body.data._id;
  });

  it('should retrieve all organization workflows', async () => {
    const res = await request(app)
      .get('/api/v1/workflows')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
  });

  it('should activate workflow after successful validation', async () => {
    const res = await request(app)
      .post(`/api/v1/workflows/${workflowId}/activate`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ACTIVE');
  });

  it('should test workflow execution manually with a lead', async () => {
    const res = await request(app)
      .post(`/api/v1/workflows/${workflowId}/test`)
      .set('Authorization', `Bearer ${token}`)
      .send({ leadId });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.execution).toBeDefined();
    expect(res.body.execution.status).toBe('COMPLETED');
  });

  it('should retrieve workflow execution history and details', async () => {
    const res = await request(app)
      .get(`/api/v1/workflows/${workflowId}/executions`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);

    const executionId = res.body.data[0]._id;
    const detailRes = await request(app)
      .get(`/api/v1/workflows/executions/${executionId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(detailRes.status).toBe(200);
    expect(detailRes.body.success).toBe(true);
    expect(detailRes.body.data.executionLogs).toBeDefined();
  });

  it('should deactivate workflow successfully', async () => {
    const res = await request(app)
      .post(`/api/v1/workflows/${workflowId}/deactivate`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('PAUSED');
  });

  it('should delete workflow and associated execution records', async () => {
    const res = await request(app)
      .delete(`/api/v1/workflows/${workflowId}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const checkRes = await request(app)
      .get(`/api/v1/workflows/${workflowId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(checkRes.status).toBe(404);
  });
});

