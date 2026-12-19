const aiService = require('../services/aiService');
const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Task = require('../models/Task');

describe('AI Sales Assistant Service & Tenant Isolation Unit Tests', () => {
  const orgId = new mongoose.Types.ObjectId();
  let testLeadId;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/leadpilot_test');
    }

    const lead = await Lead.create({
      organizationId: orgId,
      name: 'Jane Doe',
      companyName: 'Acme Corp',
      email: 'jane@acme.com',
      phone: '555-0199',
      leadStatus: 'new',
      expectedDealValue: 15000,
      priority: 'high'
    });
    testLeadId = lead._id;
  });

  afterAll(async () => {
    await Lead.deleteMany({ organizationId: orgId });
    await Task.deleteMany({ organizationId: orgId });
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });

  test('AI lead scoring returns valid priority score and factors without hallucinating', async () => {
    const result = await aiService.scoreLead(testLeadId, orgId);
    expect(result).toBeDefined();
    expect(typeof result.score).toBe('number');
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(Array.isArray(result.factors)).toBe(true);
    expect(result.priorityLevel).toBeDefined();
  });

  test('Predictive lead scoring engine calculates HOT/WARM/COLD classification and factors', async () => {
    const res = await aiService.getPredictiveScore(testLeadId, orgId);
    expect(res).toBeDefined();
    expect(typeof res.score).toBe('number');
    expect(['HOT', 'WARM', 'COLD']).toContain(res.classification);
    expect(Array.isArray(res.positiveSignals)).toBe(true);
    expect(Array.isArray(res.negativeSignals)).toBe(true);
    expect(Array.isArray(res.missingInformation)).toBe(true);
    expect(typeof res.conversionProbabilityEstimate).toBe('string');
    expect(typeof res.recommendedAction).toBe('string');
  });

  test('AI lead summary returns summary and identified sales opportunities', async () => {
    const result = await aiService.summarizeLead(testLeadId, orgId);
    expect(result).toBeDefined();
    expect(typeof result.summary).toBe('string');
    expect(Array.isArray(result.opportunities)).toBe(true);
  });

  test('AI next best action suggests follow-up action and timing', async () => {
    const result = await aiService.suggestNextAction(testLeadId, orgId);
    expect(result).toBeDefined();
    expect(typeof result.recommendedAction).toBe('string');
    expect(typeof result.timing).toBe('string');
    expect(typeof result.explanation).toBe('string');
  });

  test('AI email assistant generates personalized follow-up draft', async () => {
    const result = await aiService.generateEmailDraft(testLeadId, 'follow_up', 'Discuss Q3 renewal', orgId);
    expect(result).toBeDefined();
    expect(typeof result.subject).toBe('string');
    expect(typeof result.body).toBe('string');
    expect(result.body).toContain('Jane');
  });

  test('AI sales insights summarizes pipeline risks and requires attention leads', async () => {
    const result = await aiService.getSalesInsights(orgId);
    expect(result).toBeDefined();
    expect(typeof result.totalPipelineValue).toBe('number');
    expect(typeof result.requiresAttentionCount).toBe('number');
    expect(typeof result.pipelineRisksSummary).toBe('string');
  });

  test('AI Copilot chat creates conversation and returns intelligent contextual response', async () => {
    const userId = new mongoose.Types.ObjectId();
    const result = await aiService.chatWithCopilot(null, 'Show my highest-priority leads', orgId, userId);
    expect(result).toBeDefined();
    expect(result.conversationId).toBeDefined();
    expect(Array.isArray(result.messages)).toBe(true);
    expect(result.messages.length).toBeGreaterThanOrEqual(2);
    expect(typeof result.reply).toBe('string');
  }, 10000);


  test('Enforces tenant isolation: throws error or returns null when accessing another organization lead', async () => {
    const otherOrgId = new mongoose.Types.ObjectId();
    await expect(aiService.scoreLead(testLeadId, otherOrgId)).rejects.toThrow();
  });
});

