const express = require('express');
const router = express.Router();
const aiController = require('../../controllers/aiController');
const { protect } = require('../../middleware/auth');
const { checkSubscriptionStatus } = require('../../middleware/saasEnforcement');
const { aiRateLimiter } = require('../../middleware/aiRateLimiter');

router.use(protect);
router.use(checkSubscriptionStatus);
router.use(aiRateLimiter());

router.get('/insights', aiController.getSalesInsights);
router.get('/lead-scoring', aiController.getScoredLeads);
router.get('/lead-scoring/insights', aiController.getOrganizationScoringInsights);
router.get('/lead-scoring/:leadId', aiController.getLeadPredictiveScore);
router.post('/lead-scoring/:leadId/recalculate', aiController.recalculateLeadScore);

router.post('/leads/:id/score', aiController.scoreLead);
router.post('/leads/:id/summary', aiController.summarizeLead);
router.post('/leads/:id/next-action', aiController.suggestNextAction);
router.post('/leads/:id/email-draft', aiController.generateEmailDraft);
router.post('/copilot/chat', aiController.copilotChat);
router.post('/copilot/conversations', aiController.createConversation);
router.get('/copilot/conversations', aiController.getConversations);
router.get('/copilot/conversations/:id', aiController.getConversationById);
router.delete('/copilot/conversations/:id', aiController.deleteConversation);


module.exports = router;
