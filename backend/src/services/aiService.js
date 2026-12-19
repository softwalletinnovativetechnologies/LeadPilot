const axios = require('axios');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const Proposal = require('../models/Proposal');
const CopilotConversation = require('../models/CopilotConversation');


/**
 * AI Service Layer for LeadPilot
 * Supports environment-configured AI provider (OpenAI or Anthropic Claude)
 * Enforces tenant isolation (organizationId scoping) and advisory-only recommendations.
 */

class AIService {
  constructor() {
    this.provider = process.env.AI_PROVIDER || 'openai';
    this.apiKey = process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY || '';
    this.model = process.env.AI_MODEL || (this.provider === 'anthropic' ? 'claude-3-5-sonnet-20241022' : 'gpt-4o-mini');
  }

  isConfigured() {
    return Boolean(this.apiKey && this.apiKey !== 'your_openai_or_anthropic_api_key_here');
  }

  async callLLM(prompt, systemInstruction = 'You are LeadPilot AI Sales Assistant, an expert CRM sales advisor.') {
    if (!this.isConfigured()) {
      throw new Error('AI provider API key is not configured in environment variables.');
    }

    try {
      if (this.provider === 'anthropic') {
        const response = await axios.post('https://api.anthropic.com/v1/messages', {
          model: this.model,
          max_tokens: 1500,
          system: systemInstruction,
          messages: [{ role: 'user', content: prompt }]
        }, {
          headers: {
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json'
          },
          timeout: 25000
        });
        return response.data?.content?.[0]?.text || '';
      } else {
        const response = await axios.post('https://api.openai.com/v1/chat/completions', {
          model: this.model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3,
          response_format: { type: 'json_object' }
        }, {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 25000
        });
        return response.data?.choices?.[0]?.message?.content || '{}';
      }
    } catch (error) {
      console.error('AI Provider Error:', error.response?.data || error.message);
      throw new Error(`AI Provider Failure (${error.response?.status || 'network'}): ${error.message}`);
    }
  }
  /**
   * 1. AI Lead Scoring
   */
  /**
   * Predictive Lead Scoring Engine (Prompt 2 Implementation)
   */
  async getPredictiveScore(leadId, organizationId) {
    const lead = await Lead.findOne({ _id: leadId, organizationId });
    if (!lead) throw new Error('Lead not found or tenant mismatch');

    const tasks = await Task.find({ relatedLead: leadId, organizationId });
    const proposals = await Proposal.find({ leadId, organizationId });

    let profileScore = 0;
    const positiveSignals = [];
    const negativeSignals = [];
    const missingInformation = [];

    if (lead.companyName || lead.company) {
      profileScore += 6;
      positiveSignals.push(`Company specified: ${lead.companyName || lead.company}`);
    } else {
      missingInformation.push('Company name is missing');
    }

    if (lead.industry) {
      profileScore += 5;
      positiveSignals.push(`Industry target identified: ${lead.industry}`);
    } else {
      missingInformation.push('Industry classification missing');
    }

    if (lead.designation) {
      profileScore += 5;
      positiveSignals.push(`Decision-making role identified: ${lead.designation}`);
    } else {
      missingInformation.push('Job title missing');
    }

    if (lead.leadSource || lead.source) {
      profileScore += 4;
      positiveSignals.push(`Acquisition channel: ${lead.leadSource || lead.source}`);
    }

    let engagementScore = 0;
    const completedTasks = tasks.filter(t => t.status === 'completed');
    if (completedTasks.length > 0) {
      engagementScore += Math.min(15, completedTasks.length * 5);
      positiveSignals.push(`${completedTasks.length} completed interaction task(s)`);
    } else {
      engagementScore += 2;
      negativeSignals.push('No completed sales tasks');
    }
    if (lead.notes?.length > 0) {
      engagementScore += 10;
      positiveSignals.push(`${lead.notes.length} CRM note(s) recorded`);
    } else {
      negativeSignals.push('Zero CRM notes recorded');
    }

    let pipelineScore = 0;
    const status = (lead.leadStatus || lead.status || 'new').toLowerCase();
    if (['won', 'converted'].includes(status) || lead.isConverted) {
      pipelineScore = 20;
      positiveSignals.push('Deal successfully won');
    } else if (status === 'proposal') {
      pipelineScore = 18;
      positiveSignals.push('Active proposal stage');
    } else {
      pipelineScore = 10;
      positiveSignals.push(`Pipeline stage: ${status}`);
    }

    let intentScore = 0;
    if (lead.interestedProductService) {
      intentScore += 12;
      positiveSignals.push(`Product interest: ${lead.interestedProductService}`);
    } else {
      missingInformation.push('Product requirement');
    }
    if (proposals.length > 0) {
      intentScore += 13;
      positiveSignals.push(`${proposals.length} proposal(s) created`);
    } else {
      intentScore += 5;
    }

    let responsivenessScore = 0;
    const now = new Date();
    const days = Math.floor((now - new Date(lead.lastContactedDate || lead.createdAt)) / (1000 * 60 * 60 * 24));
    if (days <= 3) {
      responsivenessScore = 10;
      positiveSignals.push(`Recent contact (${days} days ago)`);
    } else {
      responsivenessScore = 4;
      negativeSignals.push(`Inactivity: ${days} days since last contact`);
      missingInformation.push('Recent prospect interaction');
    }

    const predictiveScore = Math.min(100, Math.max(0, profileScore + engagementScore + pipelineScore + intentScore + responsivenessScore));
    let classification = predictiveScore >= 75 ? 'HOT' : predictiveScore >= 50 ? 'WARM' : 'COLD';
    const conversionProbabilityEstimate = `${Math.min(95, Math.max(5, Math.round(predictiveScore * 0.95)))}%`;

    lead.aiScore = predictiveScore;
    await lead.save();

    return {
      leadId: lead._id,
      leadName: lead.name,
      company: lead.companyName || lead.company || 'Not specified',
      score: predictiveScore,
      classification,
      conversionProbabilityEstimate,
      positiveSignals,
      negativeSignals,
      missingInformation,
      recommendedAction: classification === 'HOT' ? 'Follow up on closing steps' : classification === 'WARM' ? 'Arrange product demo' : 'Re-engage prospect',
      scoringMethod: 'Heuristic Multi-Factor Predictive Scoring Model',
      explanation: `Calculated via Profile (${profileScore}/20), Engagement (${engagementScore}/25), Pipeline (${pipelineScore}/20), Intent (${intentScore}/25), Responsiveness (${responsivenessScore}/10).`,
      lastScoredAt: new Date()
    };
  }

  async scoreLead(leadId, organizationId) {
    const lead = await Lead.findOne({ _id: leadId, organizationId });
    if (!lead) throw new Error('Lead not found or tenant mismatch');

    const tasks = await Task.find({ relatedLead: leadId, organizationId });

    if (!this.isConfigured()) {
      return this.fallbackScoreLead(lead, tasks);
    }

    const leadContext = {
      name: lead.name,
      company: lead.companyName || lead.company || 'Not provided',
      email: lead.email || 'Not provided',
      phone: lead.phone || 'Not provided',
      industry: lead.industry || 'Not provided',
      leadSource: lead.leadSource || lead.source || 'website',
      leadStatus: lead.leadStatus || 'new',
      expectedDealValue: lead.expectedDealValue || lead.value || 0,
      probability: lead.probability || 10,
      priority: lead.priority || 'medium',
      notesCount: lead.notes?.length || 0,
      tasksCount: tasks.length,
      completedTasksCount: tasks.filter(t => t.status === 'completed').length,
      lastContactedDate: lead.lastContactedDate || lead.createdAt
    };

    const prompt = `Analyze the following lead data and engagement metrics. Assign a priority score between 0 and 100, and explain the scoring factors. Return strictly valid JSON with keys: "score" (number), "priorityLevel" ("low", "medium", "high", "urgent"), "factors" (array of strings explaining scoring based ONLY on provided data, never invent missing customer info), "missingInfo" (array of strings for missing details).
    Lead Data: ${JSON.stringify(leadContext)}`;

    try {
      const rawText = await this.callLLM(prompt);
      const parsed = JSON.parse(rawText);
      return {
        score: typeof parsed.score === 'number' ? parsed.score : 50,
        priorityLevel: parsed.priorityLevel || lead.priority || 'medium',
        factors: Array.isArray(parsed.factors) ? parsed.factors : ['Based on lead engagement and deal value'],
        missingInfo: Array.isArray(parsed.missingInfo) ? parsed.missingInfo : []
      };
    } catch (err) {
      console.warn('LLM scoring failed, using fallback:', err.message);
      return this.fallbackScoreLead(lead, tasks);
    }
  }

  fallbackScoreLead(lead, tasks) {
    let score = 40;
    const factors = [];
    const missingInfo = [];

    if (lead.expectedDealValue > 10000 || lead.value > 10000) {
      score += 20;
      factors.push('High deal value ($10,000+)');
    } else {
      factors.push('Standard deal value');
    }

    if (lead.email) {
      score += 10;
      factors.push('Valid email address available');
    } else {
      missingInfo.push('Email address is missing');
    }

    if (lead.phone) {
      score += 10;
      factors.push('Phone number available for outreach');
    } else {
      missingInfo.push('Phone number is missing');
    }

    if (lead.companyName || lead.company) {
      score += 10;
      factors.push('Company name provided');
    } else {
      missingInfo.push('Company name is missing');
    }

    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    if (completedTasks > 0) {
      score += (completedTasks * 5);
      factors.push(`${completedTasks} completed interaction task(s)`);
    }

    score = Math.min(Math.max(score, 0), 100);
    let priorityLevel = 'medium';
    if (score >= 75) priorityLevel = 'urgent';
    else if (score >= 60) priorityLevel = 'high';
    else if (score <= 35) priorityLevel = 'low';

    return { score, priorityLevel, factors, missingInfo };
  }

  /**
   * 2. AI Lead Summary
   */
  async summarizeLead(leadId, organizationId) {
    const lead = await Lead.findOne({ _id: leadId, organizationId });
    if (!lead) throw new Error('Lead not found or tenant mismatch');

    const tasks = await Task.find({ relatedLead: leadId, organizationId });
    const proposals = await Proposal.find({ leadId, organizationId });

    if (!this.isConfigured()) {
      return this.fallbackSummarizeLead(lead, tasks, proposals);
    }

    const context = {
      lead: lead.toObject(),
      tasks: tasks.map(t => ({ title: t.title, status: t.status, dueDate: t.dueDate, type: t.taskType })),
      proposals: proposals.map(p => ({ title: p.title, status: p.status, amount: p.finalAmount }))
    };

    const prompt = `Summarize lead details and interaction history, identify potential sales opportunities, and highlight missing information. Return strictly valid JSON with keys: "summary" (string summary of lead and interaction history), "opportunities" (array of strings identifying potential sales opportunities), "missingInformation" (array of strings highlighting missing info without inventing data).
    Data: ${JSON.stringify(context)}`;

    try {
      const rawText = await this.callLLM(prompt);
      const parsed = JSON.parse(rawText);
      return {
        summary: parsed.summary || `Lead ${lead.name} from ${lead.companyName || lead.company || 'Direct'} with status ${lead.leadStatus}.`,
        opportunities: Array.isArray(parsed.opportunities) ? parsed.opportunities : ['Explore product interest and schedule demonstration.'],
        missingInformation: Array.isArray(parsed.missingInformation) ? parsed.missingInformation : []
      };
    } catch (err) {
      return this.fallbackSummarizeLead(lead, tasks, proposals);
    }
  }

  fallbackSummarizeLead(lead, tasks, proposals) {
    const missing = [];
    if (!lead.email) missing.push('Email address');
    if (!lead.phone) missing.push('Phone number');
    if (!lead.industry) missing.push('Industry sector');
    if (!lead.companyName && !lead.company) missing.push('Company name');

    const summary = `Lead account for ${lead.name}${lead.companyName ? ` at ${lead.companyName}` : ''}. Current stage is '${lead.leadStatus}' with expected value $${lead.expectedDealValue || lead.value || 0}. Interaction history includes ${tasks.length} task(s) and ${proposals.length} proposal(s).`;
    const opportunities = [
      lead.interestedProductService ? `Discuss proposal for ${lead.interestedProductService}` : 'Identify primary product or service requirements',
      tasks.length === 0 ? 'Initial contact call needed' : 'Follow up on active discussion items'
    ];

    return { summary, opportunities, missingInformation: missing };
  }

  /**
   * 3. Next Best Action
   */
  async suggestNextAction(leadId, organizationId) {
    const lead = await Lead.findOne({ _id: leadId, organizationId });
    if (!lead) throw new Error('Lead not found or tenant mismatch');

    const tasks = await Task.find({ relatedLead: leadId, organizationId }).sort({ dueDate: -1 });

    if (!this.isConfigured()) {
      return this.fallbackNextAction(lead, tasks);
    }

    const context = {
      leadStatus: lead.leadStatus,
      lastContacted: lead.lastContactedDate || lead.createdAt,
      dealValue: lead.expectedDealValue || lead.value || 0,
      recentTasks: tasks.slice(0, 3).map(t => ({ title: t.title, status: t.status, type: t.taskType }))
    };

    const prompt = `Suggest an appropriate follow-up action, recommend follow-up timing, and explain recommendations based on lead status and history. Return strictly valid JSON with keys: "recommendedAction" (string title of action), "timing" (string e.g. "Tomorrow at 10:00 AM"), "actionType" ("Call", "Email", "Meeting", "Follow-up"), "explanation" (string explaining recommendation).
    Context: ${JSON.stringify(context)}`;

    try {
      const rawText = await this.callLLM(prompt);
      const parsed = JSON.parse(rawText);
      return {
        recommendedAction: parsed.recommendedAction || 'Schedule follow-up phone call',
        timing: parsed.timing || 'Within 24 hours',
        actionType: parsed.actionType || 'Call',
        explanation: parsed.explanation || 'Recommended based on lead engagement velocity and current sales stage.'
      };
    } catch (err) {
      return this.fallbackNextAction(lead, tasks);
    }
  }

  fallbackNextAction(lead, tasks) {
    let recommendedAction = 'Send personalized follow-up email';
    let timing = 'Tomorrow morning (10:00 AM)';
    let actionType = 'Email';
    let explanation = 'Lead is in active pipeline status with no pending tasks. Prompt follow-up keeps engagement high.';

    if (lead.leadStatus === 'new') {
      recommendedAction = 'Make initial discovery call and qualify lead';
      timing = 'Today within 2 hours';
      actionType = 'Call';
      explanation = 'New leads convert at significantly higher rates when contacted within the first few hours.';
    } else if (lead.leadStatus === 'proposal') {
      recommendedAction = 'Follow up on proposal review and address feedback';
      timing = 'In 2 days';
      actionType = 'Meeting';
      explanation = 'Proposal has been sent. A check-in meeting helps clarify pricing or terms.';
    }

    return { recommendedAction, timing, actionType, explanation };
  }

  /**
   * 4. AI Email Assistant
   */
  async generateEmailDraft(leadId, emailType, customContext, organizationId) {
    const lead = await Lead.findOne({ _id: leadId, organizationId });
    if (!lead) throw new Error('Lead not found or tenant mismatch');

    if (!this.isConfigured()) {
      return this.fallbackEmailDraft(lead, emailType, customContext);
    }

    const context = {
      leadName: lead.name,
      company: lead.companyName || lead.company || 'your company',
      industry: lead.industry || '',
      productService: lead.interestedProductService || 'our SaaS solution',
      emailType: emailType || 'follow_up',
      customContext: customContext || ''
    };

    const prompt = `Generate a professional, personalized sales email draft. Type: ${context.emailType}. Lead Name: ${context.leadName}, Company: ${context.company}, Product/Service: ${context.productService}. Additional Context: ${context.customContext}. Never invent unverified customer data. Return strictly valid JSON with keys: "subject" (string), "body" (string with email body).`;

    try {
      const rawText = await this.callLLM(prompt);
      const parsed = JSON.parse(rawText);
      return {
        subject: parsed.subject || `Following up regarding ${context.productService}`,
        body: parsed.body || `Hi ${context.leadName},\n\nI wanted to follow up regarding our recent discussion...`
      };
    } catch (err) {
      return this.fallbackEmailDraft(lead, emailType, customContext);
    }
  }

  fallbackEmailDraft(lead, emailType, customContext) {
    const firstName = lead.name ? lead.name.split(' ')[0] : 'there';
    const company = lead.companyName || lead.company || 'your team';
    const product = lead.interestedProductService || 'LeadPilot Sales Platform';

    if (emailType === 'proposal_intro') {
      return {
        subject: `Proposal: Accelerating ${company}'s Sales Growth with LeadPilot`,
        body: `Hi ${firstName},\n\nIt was a pleasure discussing your sales pipeline goals for ${company}.\n\nAs requested, I have prepared a customized proposal outlining how ${product} can streamline your lead conversion and team collaboration.\n\nPlease review the attached proposal at your convenience. I would love to schedule a brief call this week to walk through any questions.\n\nBest regards,\nSales Team`
      };
    }

    return {
      subject: `Checking in - ${product}`,
      body: `Hi ${firstName},\n\nI hope you're having a productive week at ${company}.\n\nI'm following up on our previous conversation regarding ${product}. ${customContext ? `\n\n${customContext}\n` : ''}\nWould you have 10 minutes this week for a brief sync?\n\nBest regards,\nSales Team`
    };
  }
  /**
   * 6. Copilot Chat & Conversations Management
   */
  async chatWithCopilot(conversationId, message, organizationId, userId) {
    let conversation;
    if (conversationId && mongoose.Types.ObjectId.isValid(conversationId)) {
      conversation = await CopilotConversation.findOne({ _id: conversationId, organizationId, userId });
    }

    if (!conversation) {
      const title = message.length > 30 ? message.substring(0, 30) + '...' : message;
      conversation = await CopilotConversation.create({
        organizationId,
        userId,
        title,
        messages: []
      });
    }

    conversation.messages.push({
      role: 'user',
      content: message,
      timestamp: new Date()
    });

    const leads = await Lead.find({ organizationId }).limit(25).sort({ updatedAt: -1 });
    const tasks = await Task.find({ organizationId, status: { $ne: 'completed' } }).limit(20);
    const proposals = await Proposal.find({ organizationId }).limit(10);

    const crmContextSummary = {
      totalLeads: leads.length,
      highPriorityLeads: leads.filter(l => l.priority === 'high' || l.priority === 'urgent').map(l => ({ name: l.name, company: l.companyName || l.company, status: l.leadStatus, value: l.expectedDealValue || l.value || 0 })),


      unassignedLeads: leads.filter(l => !l.assignedTo).length,
      pendingTasksCount: tasks.length,
      recentProposals: proposals.map(p => ({ title: p.title, status: p.status, amount: p.finalAmount }))
    };

    let aiResponseText = '';
    const systemPrompt = `You are LeadPilot AI Sales Copilot, an expert multi-tenant sales CRM assistant. You have secure access to the organization's authorized CRM data. Provide helpful, concise, actionable sales advice, pipeline analysis, and lead insights. Never expose data across tenants.`;

    if (!this.isConfigured()) {
      aiResponseText = this.fallbackCopilotChat(message, crmContextSummary);
    } else {
      const historyExcerpt = conversation.messages.slice(-6).map(m => `${m.role}: ${m.content}`).join('\n');
      const prompt = `Authorized CRM Context: ${JSON.stringify(crmContextSummary)}\n\nConversation History:\n${historyExcerpt}\n\nUser Question: ${message}\n\nProvide a professional, direct, and actionable sales copilot response.`;
      try {
        const raw = await this.callLLM(prompt, systemPrompt);
        if (this.provider === 'anthropic') {
          aiResponseText = raw;
        } else {
          try {
            const parsed = JSON.parse(raw);
            aiResponseText = parsed.response || parsed.answer || parsed.message || raw;
          } catch (e) {
            aiResponseText = raw;
          }
        }
      } catch (err) {
        aiResponseText = this.fallbackCopilotChat(message, crmContextSummary);
      }
    }

    conversation.messages.push({
      role: 'assistant',
      content: aiResponseText,
      timestamp: new Date()
    });
    conversation.updatedAt = new Date();
    await conversation.save();

    return {
      conversationId: conversation._id,
      title: conversation.title,
      messages: conversation.messages,
      reply: aiResponseText
    };
  }

  fallbackCopilotChat(message, ctx) {
    const msgLower = message.toLowerCase();
    if (msgLower.includes('priority') || msgLower.includes('highest')) {
      const top = ctx.highPriorityLeads.slice(0, 3);
      return `Here are your highest-priority leads currently in your pipeline:\n${top.length > 0 ? top.map(l => `- **${l.name}** (${l.company || 'Direct'}): $${l.value.toLocaleString()} [Status: ${l.status}]`).join('\n') : 'No high priority leads currently flagged.'}\n\nWould you like me to draft a follow-up email or suggest next actions for any of these leads?`;
    }
    if (msgLower.includes('follow') || msgLower.includes('overdue') || msgLower.includes('next')) {
      return `You currently have **${ctx.pendingTasksCount} pending tasks** in your sales queue. Based on recent lead engagement, I recommend prioritizing discovery calls for new inbound leads and checking in on active proposals.`;
    }
    if (msgLower.includes('pipeline') || msgLower.includes('performance') || msgLower.includes('summarize')) {
      return `**Sales Pipeline Summary:**\n- Total Active Leads: ${ctx.totalLeads}\n- High Priority Deals: ${ctx.highPriorityLeads.length}\n- Pending Interaction Tasks: ${ctx.pendingTasksCount}\n- Recent Proposals: ${ctx.recentProposals.length}\n\nYour pipeline velocity is healthy. Focus on closing deals in the proposal stage this week.`;
    }
    return `I am your LeadPilot AI Sales Copilot. I have analyzed your organization's ${ctx.totalLeads} CRM records. How can I assist you with lead qualification, pipeline analysis, or drafting sales emails today?`;
  }


  /**
   * 5. Sales Insights
   */
  async getSalesInsights(organizationId) {
    const leads = await Lead.find({ organizationId });
    const tasks = await Task.find({ organizationId, status: { $nin: ['completed', 'cancelled'] } });
    const now = new Date();

    const requiresAttention = leads.filter(l => {
      const lastContact = l.lastContactedDate || l.createdAt;
      const daysSinceContact = (now - new Date(lastContact)) / (1000 * 60 * 60 * 24);
      return daysSinceContact > 7 && !['won', 'lost'].includes(l.leadStatus);
    }).map(l => ({ id: l._id, name: l.name, company: l.companyName || l.company, status: l.leadStatus, days: Math.floor((now - new Date(l.lastContactedDate || l.createdAt)) / (1000 * 60 * 60 * 24)) }));

    const overdueTasks = tasks.filter(t => t.dueDate && new Date(t.dueDate) < now).map(t => ({
      id: t._id,
      title: t.title,
      dueDate: t.dueDate,
      priority: t.priority
    }));

    const totalPipelineValue = leads.filter(l => !['won', 'lost'].includes(l.leadStatus)).reduce((sum, l) => sum + (l.expectedDealValue || l.value || 0), 0);

    return {
      requiresAttentionCount: requiresAttention.length,
      requiresAttentionLeads: requiresAttention.slice(0, 5),
      overdueTasksCount: overdueTasks.length,
      overdueTasksList: overdueTasks.slice(0, 5),
      totalPipelineValue,
      pipelineRisksSummary: `${requiresAttention.length} lead(s) have not been contacted in over 7 days and require immediate attention. ${overdueTasks.length} task(s) are currently overdue.`
    };
  }
}
module.exports = new AIService();

