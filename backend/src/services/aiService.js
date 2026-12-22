const axios = require('axios');
const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Task = require('../models/Task');
const Proposal = require('../models/Proposal');
const CopilotConversation = require('../models/CopilotConversation');
const User = require('../models/User');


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

    const orgObjectId = organizationId && mongoose.Types.ObjectId.isValid(organizationId)
      ? new mongoose.Types.ObjectId(organizationId)
      : organizationId;

    const leads = await Lead.find({ organizationId: orgObjectId }).limit(25).sort({ updatedAt: -1 });
    const tasks = await Task.find({ organizationId: orgObjectId, status: { $ne: 'completed' } }).limit(20);
    const proposals = await Proposal.find({ organizationId: orgObjectId }).limit(10);

    const crmContextSummary = {
      totalLeads: leads.length,
      highPriorityLeads: leads.filter(l => l.priority === 'high' || l.priority === 'urgent').map(l => ({ name: l.name, company: l.companyName || l.company, status: l.leadStatus, value: l.expectedDealValue || l.value || 0 })),
      unassignedLeads: leads.filter(l => !l.assignedTo).length,
      pendingTasksCount: tasks.length,
      recentProposals: proposals.map(p => ({ title: p.title, status: p.status, amount: p.finalAmount }))
    };

    let aiResponseText = '';
    const msgLower = message.toLowerCase();
    const historyExcerptForRouting = conversation?.messages || [];
    const lastAssistantMsgForRouting = [...historyExcerptForRouting].reverse().find(m => m.role === 'assistant')?.content?.toLowerCase() || '';
    const isUnassignedQuery = msgLower.includes('unassigned') || lastAssistantMsgForRouting.includes('proposed assignment') || lastAssistantMsgForRouting.includes('would you like to confirm');
    if (isUnassignedQuery) {
      const intentRes = await this.handleUnassignedLeadIntents(msgLower, orgObjectId, userId, conversation);
      if (intentRes) {
        aiResponseText = intentRes;
      }
    }

    if (!aiResponseText) {
      const systemPrompt = `You are LeadPilot AI Sales Copilot, an expert multi-tenant sales CRM assistant. You have secure access to the organization's authorized CRM data. Provide helpful, concise, actionable sales advice, pipeline analysis, lead insights, and platform guidance. Never expose data across tenants.
      When asked about LeadPilot: LeadPilot is an AI-powered sales and lead management CRM platform that helps businesses manage leads, track deals, automate workflows, forecast revenue, and analyze sales performance.
      When asked about features: Lead Management, AI Sales Assistant, Sales Pipeline, Revenue Forecasting, Workflow Automation, Analytics and Reporting, and Team Management.
      When asked about AI lead scoring: LeadPilot AI evaluates leads using profile completeness, task engagement, deal size, product intent, and contact recency, scoring them from 0 to 100 into HOT, WARM, or COLD classifications.
      When asked about revenue forecasting: Uses weighted probability revenue analytics, monthly/quarterly projections, and scenario analyses (Best, Expected, Worst).
      When asked about sales pipeline: Uses a visual Kanban board with drag-and-drop deal management across stages (New, Contacted, Proposal, Negotiation, Closed Won/Lost) and expected deal value tracking.
      When asked about creating a new lead: Explain navigating to the Leads section from the sidebar, clicking the New Lead or Add Lead button, entering lead details (Name, Company, Email, Phone, Deal Value), and saving.
      When asked about assigning a lead: Explain opening a lead, selecting the assignment option, choosing an available sales representative, and saving.
      When asked about lead temperature (HOT, WARM, COLD): Explain HOT (75-100), WARM (50-74), and COLD (<50) using LeadPilot predictive scoring thresholds.
      When asked about sales conversion rate: Explain practical strategies including follow-ups, lead prioritization, pipeline tracking, and sales analytics.
      When asked about CRM performance: Retrieve actual organization-specific CRM information and summarize it accurately, clearly identifying unavailable metrics.`;

      if (!this.isConfigured()) {
        aiResponseText = this.fallbackCopilotChat(message, crmContextSummary, conversation);
      } else {
        const historyExcerpt = conversation.messages.slice(-8).map(m => `${m.role}: ${m.content}`).join('\n');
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
          aiResponseText = this.fallbackCopilotChat(message, crmContextSummary, conversation);
        }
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

  fallbackCopilotChat(message, ctx, conversation) {
    const msgLower = message.toLowerCase();
    const history = conversation?.messages || [];
    const lastAssistantMsg = [...history].reverse().find(m => m.role === 'assistant')?.content?.toLowerCase() || '';

    // Handle follow-up questions
    if (msgLower.includes('tell me more') || msgLower.includes('more about') || msgLower.includes('elaborate')) {
      if (lastAssistantMsg.includes('leadpilot') || lastAssistantMsg.includes('crm platform')) {
        return `LeadPilot is specifically engineered for modern B2B sales teams. Beyond core CRM functionality, it integrates real-time AI sales coaching, automated follow-up drafts, multi-tenant security, and predictive revenue analytics to accelerate your sales cycle by up to 35%.`;
      }
      if (lastAssistantMsg.includes('features') || lastAssistantMsg.includes('lead management')) {
        return `Here is more on our core features:\n1. **Lead Management**: Capture leads from web forms or imports, with duplicate detection and automated assignment.\n2. **AI Sales Assistant**: Generates predictive scores, email drafts, and next-best actions.\n3. **Sales Pipeline Kanban**: Drag-and-drop deals across stages with weighted probabilities.\n4. **Revenue Forecast & Analytics**: Real-time projections and historical accuracy tracking.`;
      }
      if (lastAssistantMsg.includes('scoring') || lastAssistantMsg.includes('hot')) {
        return `AI Lead Scoring operates continuously in the background. When a lead updates their company name, logs a task, or replies to an email, the heuristic and LLM scoring engines re-evaluate factors and categorize leads into HOT (75+), WARM (50-74), or COLD (<50), updating conversion probability estimates instantly.`;
      }
      if (lastAssistantMsg.includes('pipeline') || lastAssistantMsg.includes('kanban')) {
        return `The Sales Pipeline Kanban view enables your team to filter deals by owner, stage, or expected value. Dragging a deal to 'Proposal' or 'Closed Won' automatically updates revenue forecasts and logs timestamps for sales velocity reports.`;
      }
      if (lastAssistantMsg.includes('forecasting') || lastAssistantMsg.includes('revenue')) {
        return `Revenue Forecasting calculates expected revenue by multiplying each active deal's expected value by its stage probability (e.g. Proposal = 50%, Negotiation = 80%). You can compare Best Case, Expected, and Worst Case scenarios across monthly and quarterly filters.`;
      }
    }

    if (msgLower.includes('give me an example') || msgLower.includes('example') || msgLower.includes('instance')) {
      if (lastAssistantMsg.includes('scoring') || lastAssistantMsg.includes('hot')) {
        return `**Example of AI Lead Scoring:**\nConsider Acme Corp lead (Value: $25,000, Status: Proposal, 2 completed calls, decision-maker title). LeadPilot calculates: Profile (18/20), Engagement (20/25), Pipeline (18/20), Intent (20/25), Responsiveness (9/10) = Total Score **85/100 (HOT)** with an 81% conversion probability estimate. Recommended action: 'Follow up on closing steps'.`;
      }
      if (lastAssistantMsg.includes('forecasting') || msgLower.includes('forecast')) {
        return `**Example of Revenue Forecasting:**\nIf you have 4 deals in Negotiation worth $50,000 each with an 80% win probability, LeadPilot's forecast engine projects $160,000 in weighted expected revenue for the quarter, tracked against your quarterly quota.`;
      }
      if (lastAssistantMsg.includes('pipeline') || lastAssistantMsg.includes('kanban')) {
        return `**Example of Pipeline Management:**\nMoving a lead from 'Contacted' to 'Proposal' stage instantly triggers a prompt to generate an AI proposal email draft and creates a follow-up reminder task for 48 hours later.`;
      }
      return `**Example Usage:** You can ask me: *"Show my highest priority leads"*, *"Explain how AI lead scoring works"*, or *"How can I manage my sales pipeline?"*`;
    }

    if (msgLower.includes('what is leadpilot') || msgLower.includes('about leadpilot') || msgLower.includes('how does it help')) {
      return `LeadPilot is an AI-powered sales and lead management CRM platform that helps businesses manage leads, track deals, automate workflows, forecast revenue, and analyze sales performance.`;
    }

    if (msgLower.includes('feature') || msgLower.includes('capabilities') || msgLower.includes('what can this crm do')) {
      return `LeadPilot offers comprehensive CRM features:\n- **Lead Management**: Capture, filter, assign, and track leads.\n- **AI Sales Assistant**: Predictive scoring, summaries, and email drafting.\n- **Sales Pipeline**: Visual Kanban board with stage tracking.\n- **Revenue Forecasting**: Weighted probability revenue analytics and scenario planning.\n- **Workflow Automation**: Automated triggers and actions.\n- **Analytics and Reporting**: Win rates, sales trends, and rep performance.\n- **Team Management**: Role-based access control and member collaboration.`;
    }

    if (msgLower.includes('hello') || msgLower.includes('hi ') || msgLower === 'hi' || msgLower.includes('what can you do') || msgLower.includes('help me')) {
      return `Hello! I am your LeadPilot AI Assistant. I can help you manage leads, analyze your sales pipeline, explain AI lead scoring and revenue forecasting, draft sales emails, and navigate CRM features. I have analyzed your organization's ${ctx.totalLeads} CRM records. How can I assist you today?`;
    }

    if ((msgLower.includes('create') || msgLower.includes('add')) && msgLower.includes('lead')) {
      return `To create a new lead in LeadPilot:\n1. Click on **Leads** in the left sidebar navigation.\n2. Click the **New Lead** or **Add Lead** button at the top right of the leads view.\n3. Fill in the required lead details (such as Name, Company Name, Email, Phone, Expected Deal Value, and Lead Status).\n4. Click **Create Lead** to save it directly to your organization's CRM pipeline.`;
    }
    if (msgLower.includes('scoring') || msgLower.includes('score')) {
      return `LeadPilot AI lead scoring evaluates and prioritizes leads using profile completeness, task engagement, pipeline stage, product intent, and contact recency. It calculates a 0-100 score classifying leads into **HOT**, **WARM**, or **COLD** to focus your team on the highest-value opportunities.`;
    }

    if (msgLower.includes('forecast') || msgLower.includes('revenue')) {
      return `Revenue Forecasting uses weighted probability analytics, monthly/quarterly projections, and scenario analyses (Best, Expected, Worst) to predict future sales revenue accurately based on active pipeline deals.`;
    }

    if (msgLower.includes('pipeline') || msgLower.includes('deal') || msgLower.includes('kanban')) {
      return `Sales Pipeline management uses a visual Kanban board where you can drag and drop deals across stages (New, Contacted, Proposal, Negotiation, Closed Won/Lost) and track expected deal values in real time.`;
    }

    if (msgLower.includes('assign') || msgLower.includes('assignment') || (msgLower.includes('lead') && msgLower.includes('sales representative'))) {
      return `To assign a lead to a sales representative in LeadPilot:\n1. Open the specific lead from the **Leads** list in the sidebar.\n2. Locate the **Assigned To** field or assignment option in the lead details view.\n3. Choose an available sales representative from your team member dropdown.\n4. Click **Save** or **Update Lead** to confirm the assignment.`;
    }

    if (msgLower.includes('hot') || msgLower.includes('warm') || msgLower.includes('cold') || msgLower.includes('temperature') || msgLower.includes('difference between hot')) {
      return `LeadPilot categorizes leads into three temperature classifications using a multi-factor predictive scoring model (0-100):\n- **HOT (75-100)**: High engagement, complete profile, active deal stage, and strong product intent. Ready for closing steps.\n- **WARM (50-74)**: Moderate engagement, ongoing discussions or proposals. Requires product demos or follow-up nurturing.\n- **COLD (<50)**: Early stage, low engagement, or missing information. Requires re-engagement campaigns and profile enrichment.`;
    }

    if (msgLower.includes('conversion') || msgLower.includes('improve my sales conversion') || msgLower.includes('sales conversion rate')) {
      return `To improve your sales conversion rate in LeadPilot, utilize these core CRM strategies:\n1. **Lead Prioritization**: Focus your sales team daily on **HOT** leads and high-value accounts.\n2. **Timely Follow-ups**: Schedule automated tasks and reminders so no lead goes uncontacted for more than 7 days.\n3. **Pipeline Tracking**: Monitor Kanban deal stages closely, moving deals proactively from Proposal to Negotiation and Closed Won.\n4. **Sales Analytics**: Review win rates, conversion funnels, and sales rep performance reports in the Analytics module to identify bottlenecks and optimize closing strategies.`;
    }

    if (msgLower.includes('crm performance') || msgLower.includes('summarize my organization') || msgLower.includes('organization\'s current crm')) {
      const pipelineVal = ctx.highPriorityLeads.reduce((sum, l) => sum + (l.value || 0), 0);
      return `**Organization CRM Performance Summary:**\n- **Total Active Leads**: ${ctx.totalLeads}\n- **High Priority Leads**: ${ctx.highPriorityLeads.length}\n- **Unassigned Leads**: ${ctx.unassignedLeads}\n- **Pending Interaction Tasks**: ${ctx.pendingTasksCount}\n- **Recent Proposals**: ${ctx.recentProposals.length}\n- **Active Pipeline Value (High Priority)**: $${pipelineVal.toLocaleString()}\n\n*Note: External web traffic metrics and third-party financial figures are not tracked in your CRM and are currently unavailable.*`;
    }

    if (msgLower.includes('how many leads') || msgLower.includes('leads currently available') || msgLower.includes('lead count')) {
      return `Your organization currently has **${ctx.totalLeads} CRM lead(s)** available in LeadPilot, including ${ctx.highPriorityLeads.length} high-priority leads and ${ctx.unassignedLeads} unassigned lead(s).`;
    }

    if (msgLower.includes('prioritize') || msgLower.includes('which leads should my sales team')) {
      const top = ctx.highPriorityLeads.slice(0, 3);
      return `Based on your organization's CRM data, here are the leads your sales team should prioritize today:\n${top.length > 0 ? top.map(l => `- **${l.name}** (${l.company || 'Direct'}): $${(l.value || 0).toLocaleString()} [Status: ${l.status}]`).join('\n') : 'No high-priority leads currently flagged. Focus on qualifying new inbound leads.'}\n\nWould you like me to suggest next actions or draft follow-up emails for these leads?`;
    }

    if (msgLower.includes('sales performance') || msgLower.includes('actual crm data') || msgLower.includes('analyze') || msgLower.includes('performance summary')) {
      return `**Sales Performance Analysis (Actual CRM Data):**\n- Total Active Leads: ${ctx.totalLeads}\n- High Priority Deals: ${ctx.highPriorityLeads.length}\n- Pending Interaction Tasks: ${ctx.pendingTasksCount}\n- Recent Proposals: ${ctx.recentProposals.length}\n\nYour organization has recorded ${ctx.totalLeads} CRM records. Based on current deal velocity and pending tasks, focus on moving proposals to negotiation and closing active high-priority accounts.`;
    }

    if (msgLower.includes('follow') || msgLower.includes('overdue') || msgLower.includes('task')) {
      return `You currently have **${ctx.pendingTasksCount} pending tasks** in your sales queue. Based on recent lead engagement, I recommend prioritizing discovery calls for new inbound leads and checking in on active proposals.`;
    }

    return `I am your LeadPilot AI Sales Copilot. I have analyzed your organization's ${ctx.totalLeads} CRM records. I can help you understand LeadPilot features, explain AI lead scoring and revenue forecasting, manage your sales pipeline, or answer any sales questions you have today!`;
  }


  async handleUnassignedLeadIntents(msgLower, orgObjectId, userId, conversation) {
    const unassignedLeads = await Lead.find({
      organizationId: orgObjectId,
      $or: [
        { assignedTo: { $exists: false } },
        { assignedTo: null },
        { assignedSalesRepresentative: { $exists: false } },
        { assignedSalesRepresentative: null }
      ]
    }).sort({ createdAt: -1 });

    const salesReps = await User.find({
      organizationId: orgObjectId,
      isActive: true
    }).select('name email role');

    const history = conversation?.messages || [];
    const lastAssistantMsg = [...history].reverse().find(m => m.role === 'assistant')?.content?.toLowerCase() || '';

    const isCancelling = msgLower.includes('no') || msgLower.includes('cancel') || msgLower.includes('don\'t') || msgLower.includes('stop');
    if (isCancelling && (lastAssistantMsg.includes('would you like to confirm') || lastAssistantMsg.includes('proposed assignment'))) {
      return "Assignment cancelled. Let me know if you need any other assistance with your leads or sales pipeline!";
    }

    const isConfirming = msgLower === 'yes' || msgLower === 'confirm' || msgLower.includes('yes,') || msgLower.includes('proceed') || msgLower.includes('sure');
    if (isConfirming && (lastAssistantMsg.includes('would you like to confirm') || lastAssistantMsg.includes('proposed assignment'))) {
      if (unassignedLeads.length === 0) return "No unassigned leads found to assign.";
      const lead = unassignedLeads[0];
      let rep = salesReps[0];
      for (const r of salesReps) {
        if (lastAssistantMsg.includes(r.name.toLowerCase())) { rep = r; break; }
      }
      if (!rep) return "No active sales representatives found in your organization.";

      try {
        lead.assignedTo = rep._id;
        lead.assignedSalesRepresentative = rep._id;
        if (!lead.activityHistory) lead.activityHistory = [];
        lead.activityHistory.push({ action: 'Assigned', details: `Assigned to ${rep.name} via AI Copilot chatbot confirmation`, performedBy: userId, timestamp: new Date() });
        await lead.save();
        return `**Assignment Successful!**\nLead **${lead.name}** (${lead.companyName || lead.company || 'Direct'}) has been successfully assigned to sales representative **${rep.name}** (${rep.email}).`;
      } catch (err) {
        return `**Assignment Failed:** Unable to update lead assignment (${err.message}).`;
      }
    }
    if (msgLower.includes('detail') || msgLower.includes('show') || msgLower.includes('what are') || msgLower.includes('who is')) {
      if (unassignedLeads.length === 0) return "You currently have no unassigned leads in your organization.";
      const lead = unassignedLeads[0];
      const score = lead.aiScore || 50;
      const temperature = score >= 75 ? 'HOT' : score >= 50 ? 'WARM' : 'COLD';
      return `**Unassigned Lead Details:**\n- **Name**: ${lead.name}\n- **Company**: ${lead.companyName || lead.company || 'Not specified'}\n- **Email**: ${lead.email || 'Not provided'}\n- **Phone**: ${lead.phone || 'Not provided'}\n- **Source**: ${lead.leadSource || lead.source || 'website'}\n- **Score**: ${score}/100\n- **Temperature**: ${temperature}\n- **Pipeline Stage**: ${lead.leadStatus || lead.status || 'new'}\n${unassignedLeads.length > 1 ? `\n*(Note: You have ${unassignedLeads.length} total unassigned leads. Showing the most recent one).*` : ''}`;
    }

    if (msgLower.includes('what should i do next') || msgLower.includes('next step') || msgLower.includes('convert') || msgLower.includes('next')) {
      if (unassignedLeads.length === 0) return "You currently have no unassigned leads in your organization, so conversion recommendations are unavailable.";
      const lead = unassignedLeads[0];
      const tasks = await Task.find({ relatedLead: lead._id, organizationId: orgObjectId });
      const score = lead.aiScore || 50;
      const temperature = score >= 75 ? 'HOT' : score >= 50 ? 'WARM' : 'COLD';
      const stage = lead.leadStatus || lead.status || 'new';

      let rec = "Schedule an initial discovery call or send a personalized introduction email.";
      let timing = "Today within 24 hours";
      if (temperature === 'HOT') {
        rec = "Contact the lead immediately to arrange a product demonstration and discuss pricing proposals.";
        timing = "Immediately (Today)";
      } else if (temperature === 'WARM') {
        rec = "Send follow-up materials regarding interested product services and check availability for a brief call.";
        timing = "Within 48 hours";
      }

      return `**Conversion Recommendations for Unassigned Lead (${lead.name} - ${lead.companyName || lead.company || 'Direct'}):**\n- **Lead Status & Temperature**: Stage: **${stage}** | Temperature: **${temperature}** (${score}/100)\n- **Interaction History**: ${tasks.length} task(s) logged.\n- **Recommended Next Steps**: ${rec}\n- **Suggested Timing**: ${timing}\n\n*Note: No automated task or follow-up was created. Would you like to assign this lead to a sales representative?*`;
    }

    if (msgLower.includes('assign') || msgLower.includes('assignment') || msgLower.includes('representative')) {
      if (unassignedLeads.length === 0) return "You currently have no unassigned leads available in your organization to assign.";
      if (salesReps.length === 0) return "No active sales representatives found in your organization.";

      const lead = unassignedLeads[0];
      let selectedRep = null;
      for (const rep of salesReps) {
        if (msgLower.includes(rep.name.toLowerCase())) { selectedRep = rep; break; }
      }

      if (selectedRep) {
        return `**Proposed Assignment:**\n- **Lead**: ${lead.name} (${lead.companyName || lead.company || 'Direct'})\n- **Sales Representative**: ${selectedRep.name} (${selectedRep.email})\n\nWould you like to confirm this assignment? (Reply 'Yes' or 'Confirm' to proceed).`;
      }

      const defaultRep = salesReps[0];
      return `**Proposed Assignment:**\n- **Lead**: ${lead.name} (${lead.companyName || lead.company || 'Direct'})\n- **Sales Representative**: ${defaultRep.name} (${defaultRep.email}) *(Default available rep)*\n\nHere are your available sales representatives:\n${salesReps.map(r => `- **${r.name}** (${r.email})`).join('\n')}\n\nWould you like to confirm assigning this lead to **${defaultRep.name}**? (Reply 'Yes' to confirm or specify another representative name).`;
    }

    return null;
  }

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

