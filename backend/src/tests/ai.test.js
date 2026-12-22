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

  test('AI Copilot chatbot handles specific required questions with relevant distinct answers and conversation context', async () => {
    const userId = new mongoose.Types.ObjectId();

    // 1. Hello
    const r1 = await aiService.chatWithCopilot(null, 'Hello, what can you do for me?', orgId, userId);
    expect(r1.reply.toLowerCase()).toContain('hello');
    expect(r1.reply).toContain('LeadPilot AI Assistant');
    const convId = r1.conversationId;

    // 2. What is LeadPilot
    const r2 = await aiService.chatWithCopilot(convId, 'What is LeadPilot?', orgId, userId);
    expect(r2.reply.toLowerCase()).toContain('leadpilot');
    expect(r2.reply.toLowerCase()).toContain('crm platform');

    // 3. Follow-up "Tell me more"
    const r3 = await aiService.chatWithCopilot(convId, 'Tell me more about that', orgId, userId);
    expect(r3.reply.toLowerCase()).toContain('sales teams');

    // 4. Features
    const r4 = await aiService.chatWithCopilot(null, 'What features are available in this CRM?', orgId, userId);
    expect(r4.reply.toLowerCase()).toContain('lead management');
    expect(r4.reply.toLowerCase()).toContain('revenue forecasting');

    // 5. AI lead scoring
    const r5 = await aiService.chatWithCopilot(null, 'How does AI lead scoring work?', orgId, userId);
    expect(r5.reply.toLowerCase()).toContain('scoring');
    expect(r5.reply.toLowerCase()).toContain('hot');

    // 6. Follow-up "Give me an example"
    const r6 = await aiService.chatWithCopilot(r5.conversationId, 'Give me an example', orgId, userId);
    expect(r6.reply.toLowerCase()).toContain('example');

    // 7. Revenue forecasting
    const r7 = await aiService.chatWithCopilot(null, 'Explain revenue forecasting.', orgId, userId);
    expect(r7.reply.toLowerCase()).toContain('revenue forecasting');

    // 8. Sales pipeline
    const r8 = await aiService.chatWithCopilot(null, 'How can I manage my sales pipeline?', orgId, userId);
    expect(r8.reply.toLowerCase()).toContain('pipeline');
    expect(r8.reply.toLowerCase()).toContain('kanban');

    // Verify distinctness across responses
    expect(r2.reply).not.toEqual(r4.reply);
    expect(r4.reply).not.toEqual(r7.reply);
    expect(r7.reply).not.toEqual(r8.reply);
  }, 15000);


  test('AI Copilot chatbot answers CRM data questions accurately using organization records and handles empty organizations correctly', async () => {
    const userId = new mongoose.Types.ObjectId();

    // 1. How many leads
    const rLeadCount = await aiService.chatWithCopilot(null, 'How many leads are currently available in my organization?', orgId, userId);
    expect(rLeadCount.reply).toContain('1 CRM lead(s)');

    // 2. Prioritize leads
    const rPrioritize = await aiService.chatWithCopilot(null, 'Which leads should my sales team prioritize today?', orgId, userId);
    expect(rPrioritize.reply).toContain('Jane Doe');

    // 3. Sales performance using actual CRM data
    const rPerformance = await aiService.chatWithCopilot(null, 'Can you explain my current sales performance using actual CRM data?', orgId, userId);
    expect(rPerformance.reply).toContain('Sales Performance Analysis');
    expect(rPerformance.reply).toContain('Total Active Leads');

    // 4. Empty organization test case
    const emptyOrgId = new mongoose.Types.ObjectId();
    const rEmpty = await aiService.chatWithCopilot(null, 'How many leads are currently available in my organization?', emptyOrgId, userId);
    expect(rEmpty.reply).toContain('0 CRM lead(s)');

    // 5. Create new lead how-to question
    const rCreateLead = await aiService.chatWithCopilot(null, 'How do I create a new lead in LeadPilot?', orgId, userId);
    expect(rCreateLead.reply.toLowerCase()).toContain('leads');
    expect(rCreateLead.reply.toLowerCase()).toContain('new lead');
    expect(rCreateLead.reply.toLowerCase()).toContain('save');
  }, 15000);
  test('AI Copilot chatbot correctly answers lead assignment, lead temperature, sales conversion, and CRM performance without generic fallback overlap', async () => {
    const userId = new mongoose.Types.ObjectId();

    // 1. Lead assignment
    const rAssign = await aiService.chatWithCopilot(null, 'How can I assign a lead to a sales representative?', orgId, userId);
    expect(rAssign.reply.toLowerCase()).toContain('assign');
    expect(rAssign.reply.toLowerCase()).toContain('sales representative');

    // 2. Lead temperature
    const rTemp = await aiService.chatWithCopilot(null, 'What is the difference between HOT, WARM, and COLD leads?', orgId, userId);
    expect(rTemp.reply.toLowerCase()).toContain('hot');
    expect(rTemp.reply.toLowerCase()).toContain('warm');
    expect(rTemp.reply.toLowerCase()).toContain('cold');

    // 3. Sales conversion rate
    const rConv = await aiService.chatWithCopilot(null, 'How can I improve my sales conversion rate?', orgId, userId);
    expect(rConv.reply.toLowerCase()).toContain('conversion');
    expect(rConv.reply.toLowerCase()).toContain('prioritization');

    // 4. CRM performance
    const rPerf = await aiService.chatWithCopilot(null, "Summarize my organization's current CRM performance.", orgId, userId);
    expect(rPerf.reply).toContain('Organization CRM Performance Summary');
    expect(rPerf.reply).toContain('Total Active Leads');

    // Verify distinctness across all answers
    expect(rAssign.reply).not.toEqual(rTemp.reply);
    expect(rTemp.reply).not.toEqual(rConv.reply);
    expect(rConv.reply).not.toEqual(rPerf.reply);
  }, 15000);

  test('Chatbot correctly handles unassigned lead details, conversion recommendations, and assignment workflow with explicit confirmation', async () => {
    const userId = new mongoose.Types.ObjectId();
    const User = require('../models/User');

    const salesRep = await User.create({
      name: 'Bob Smith',
      email: `bob_${Date.now()}@acme.com`,
      password: 'password123',
      organizationId: orgId,
      role: 'SALES_REP'
    });

    const unassignedLead = await Lead.create({
      organizationId: orgId,
      name: 'Unassigned Prospect',
      companyName: 'Beta Inc',
      email: 'beta@inc.com',
      phone: '555-9999',
      leadStatus: 'new',
      expectedDealValue: 20000,
      priority: 'high'
    });

    const rDetails = await aiService.chatWithCopilot(null, 'Show me the details of my unassigned lead.', orgId, userId);
    expect(rDetails.reply).toContain('Unassigned Prospect');
    expect(rDetails.reply).toContain('Beta Inc');
    expect(rDetails.reply).toContain('555-9999');

    const rNext = await aiService.chatWithCopilot(null, 'What should I do next to convert my unassigned lead?', orgId, userId);
    expect(rNext.reply).toContain('Conversion Recommendations');
    expect(rNext.reply).toContain('No automated task');

    const rAssign = await aiService.chatWithCopilot(null, 'Can you assign my unassigned lead to a sales representative?', orgId, userId);
    expect(rAssign.reply).toContain('Proposed Assignment');
    expect(rAssign.reply).toContain('Bob Smith');
    expect(rAssign.reply).toContain('Would you like to confirm');
    const convId = rAssign.conversationId;

    const rConfirm = await aiService.chatWithCopilot(convId, 'Yes, confirm assignment', orgId, userId);
    expect(rConfirm.reply).toContain('Assignment Successful');
    expect(rConfirm.reply).toContain('Bob Smith');

    const updatedLead = await Lead.findById(unassignedLead._id);
    expect(updatedLead.assignedTo.toString()).toEqual(salesRep._id.toString());

    await User.deleteOne({ _id: salesRep._id });
    await Lead.deleteOne({ _id: unassignedLead._id });
  }, 15000);

  test('Chatbot handles empty unassigned leads and cancellation gracefully', async () => {
    const userId = new mongoose.Types.ObjectId();
    const emptyOrgId = new mongoose.Types.ObjectId();
    const User = require('../models/User');

    const rNoLeads = await aiService.chatWithCopilot(null, 'Show me the details of my unassigned lead.', emptyOrgId, userId);
    expect(rNoLeads.reply).toContain('no unassigned leads');

    const salesRep = await User.create({
      name: 'Alice Rep',
      email: `alice_${Date.now()}@test.com`,
      password: 'password123',
      organizationId: orgId,
      role: 'SALES_REP'
    });
    const lead = await Lead.create({
      organizationId: orgId,
      name: 'Cancel Lead',
      companyName: 'Gamma Corp'
    });

    const rAssign = await aiService.chatWithCopilot(null, 'Can you assign my unassigned lead to Alice Rep?', orgId, userId);
    expect(rAssign.reply).toContain('Proposed Assignment');
    const convId = rAssign.conversationId;

    const rCancel = await aiService.chatWithCopilot(convId, 'No, cancel it', orgId, userId);
    expect(rCancel.reply).toContain('Assignment cancelled');

    await User.deleteOne({ _id: salesRep._id });
    await Lead.deleteOne({ _id: lead._id });
  }, 15000);

  test('Enforces tenant isolation: throws error or returns null when accessing another organization lead', async () => {
    const otherOrgId = new mongoose.Types.ObjectId();
    await expect(aiService.scoreLead(testLeadId, otherOrgId)).rejects.toThrow();
  });
});

