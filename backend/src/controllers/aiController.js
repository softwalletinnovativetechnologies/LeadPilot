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
