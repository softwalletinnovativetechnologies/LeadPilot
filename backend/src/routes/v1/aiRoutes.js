const express = require('express');
const router = express.Router();
const aiController = require('../../controllers/aiController');
const { protect } = require('../../middleware/auth');
const { checkSubscriptionStatus } = require('../../middleware/saasEnforcement');

router.use(protect);
router.use(checkSubscriptionStatus);

router.get('/insights', aiController.getSalesInsights);
router.post('/leads/:id/score', aiController.scoreLead);
router.post('/leads/:id/summary', aiController.summarizeLead);
router.post('/leads/:id/next-action', aiController.suggestNextAction);
router.post('/leads/:id/email-draft', aiController.generateEmailDraft);

module.exports = router;
