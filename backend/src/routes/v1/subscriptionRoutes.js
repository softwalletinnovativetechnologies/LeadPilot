const express = require('express');
const router = express.Router();
const subscriptionController = require('../../controllers/subscriptionController');
const { protect, authorize } = require('../../middleware/auth');
const { checkSubscriptionStatus } = require('../../middleware/saasEnforcement');

// Public webhook route (signature verified inside controller)
router.post('/webhook', subscriptionController.handleWebhook);

// Public plans listing
router.get('/plans', subscriptionController.getPlans);

// Protected routes requiring authentication & subscription status check
router.use(protect);
router.use(checkSubscriptionStatus);

router.get('/', subscriptionController.getCurrentSubscription);
router.post('/create-order', subscriptionController.createSubscriptionOrder);
router.post('/verify-payment', subscriptionController.verifyPaymentAndActivate);
router.get('/billing', subscriptionController.getBillingHistory);

// Super Admin routes
router.get('/admin/all', authorize('SUPER_ADMIN'), subscriptionController.superAdminGetAllSubscriptions);
router.put('/admin/plans/:id', authorize('SUPER_ADMIN'), subscriptionController.superAdminUpdatePlan);
router.patch('/admin/:organizationId/status', authorize('SUPER_ADMIN'), subscriptionController.superAdminUpdateSubscriptionStatus);

module.exports = router;

