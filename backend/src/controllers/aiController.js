const Lead = require('../models/Lead');

exports.getLeadPredictiveScore = async (req, res, next) => {
  try {
    const { leadId } = req.params;
    const organizationId = req.organizationId;
    const result = await aiService.getPredictiveScore(leadId, organizationId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.recalculateLeadScore = async (req, res, next) => {
  try {
    const { leadId } = req.params;
    const organizationId = req.organizationId;
    const result = await aiService.getPredictiveScore(leadId, organizationId);
    res.status(200).json({ success: true, message: 'Lead score recalculated successfully', data: result });
  } catch (error) {
    next(error);
  }
};

exports.getScoredLeads = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const { category, sort = '-aiScore', page = 1, limit = 20 } = req.query;

    const query = { organizationId };
    const leads = await Lead.find(query)
      .sort(sort)
      .skip((parseInt(page, 10) - 1) * parseInt(limit, 10))
      .limit(parseInt(limit, 10));

    const scoredLeads = leads.map(l => {
      const score = l.aiScore || 0;
      let classification = 'COLD';
      if (score >= 75) classification = 'HOT';
      else if (score >= 50) classification = 'WARM';
      return {
        _id: l._id,
        name: l.name,
        companyName: l.companyName || l.company,
        email: l.email,
        leadStatus: l.leadStatus || l.status,
        expectedDealValue: l.expectedDealValue || l.value || 0,
        score,
        classification
      };
    });

    let filtered = scoredLeads;
    if (category) {
      filtered = scoredLeads.filter(l => l.classification === category.toUpperCase());
    }

    const total = await Lead.countDocuments(query);
    res.status(200).json({
      success: true,
      count: filtered.length,
      total,
      page: parseInt(page, 10),
      data: filtered
    });
  } catch (error) {
    next(error);
  }
};

exports.getOrganizationScoringInsights = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const leads = await Lead.find({ organizationId });

    let hotCount = 0;
    let warmCount = 0;
    let coldCount = 0;
    let totalScoreSum = 0;
    const highPotentialLeads = [];

    leads.forEach(l => {
      const score = l.aiScore || 0;
      totalScoreSum += score;
      if (score >= 75) {
        hotCount++;
        highPotentialLeads.push({ id: l._id, name: l.name, company: l.companyName || l.company, score, value: l.expectedDealValue || l.value || 0 });
      } else if (score >= 50) {
        warmCount++;
      } else {
        coldCount++;
      }
    });

    const averageLeadScore = leads.length > 0 ? Math.round(totalScoreSum / leads.length) : 0;
    highPotentialLeads.sort((a, b) => b.score - a.score);

    res.status(200).json({
      success: true,
      data: {
        totalLeadsScored: leads.length,
        averageLeadScore,
        scoreDistribution: {
          HOT: hotCount,
          WARM: warmCount,
          COLD: coldCount
        },
        highPotentialLeadsSummary: highPotentialLeads.slice(0, 5)
      }
    });
  } catch (error) {
    next(error);
  }
};


const aiService = require('../services/aiService');

/**
 * AI Controller for LeadPilot Sales Assistant
 * Enforces organizationId scoping and tenant isolation.
 */

exports.scoreLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId;
    const result = await aiService.scoreLead(id, organizationId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.summarizeLead = async (req, res, next) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId;
    const result = await aiService.summarizeLead(id, organizationId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.suggestNextAction = async (req, res, next) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId;
    const result = await aiService.suggestNextAction(id, organizationId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.generateEmailDraft = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { emailType, customContext } = req.body;
    const organizationId = req.organizationId;
    const result = await aiService.generateEmailDraft(id, emailType, customContext, organizationId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.getSalesInsights = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const result = await aiService.getSalesInsights(organizationId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
const CopilotConversation = require('../models/CopilotConversation');

exports.copilotChat = async (req, res, next) => {
  try {
    const { conversationId, message } = req.body;
    const organizationId = req.organizationId;
    const userId = req.user._id;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }

    const result = await aiService.chatWithCopilot(conversationId, message, organizationId, userId);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

exports.getConversations = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const userId = req.user._id;
    const conversations = await CopilotConversation.find({ organizationId, userId })
      .select('title createdAt updatedAt')
      .sort({ updatedAt: -1 })
      .limit(50);
    res.status(200).json({ success: true, count: conversations.length, data: conversations });
  } catch (error) {
    next(error);
  }
};

exports.getConversationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId;
    const userId = req.user._id;

    const conversation = await CopilotConversation.findOne({ _id: id, organizationId, userId });
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found or tenant mismatch' });
    }
    res.status(200).json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

exports.deleteConversation = async (req, res, next) => {
  try {
    const { id } = req.params;
    const organizationId = req.organizationId;
    const userId = req.user._id;

    const conversation = await CopilotConversation.findOneAndDelete({ _id: id, organizationId, userId });
    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found or unauthorized' });
    }
    res.status(200).json({ success: true, message: 'Conversation deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.createConversation = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const userId = req.user._id;
    const { title } = req.body;

    const conversation = await CopilotConversation.create({
      organizationId,
      userId,
      title: title || 'New Copilot Conversation',
      messages: []
    });
    res.status(201).json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

