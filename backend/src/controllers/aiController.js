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

