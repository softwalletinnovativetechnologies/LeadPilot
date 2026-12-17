const express = require('express');
const router = express.Router();
const superAdminController = require('../../controllers/superAdminController');
const { protect, authorize } = require('../../middleware/auth');

// All Super Admin platform routes enforce server-side protection & SUPER_ADMIN role authorization
router.use(protect);
router.use(authorize('SUPER_ADMIN'));

router.get('/overview', superAdminController.getPlatformOverview);
router.get('/analytics', superAdminController.getPlatformAnalytics);

router.get('/organizations', superAdminController.getOrganizations);
router.get('/organizations/:id', superAdminController.getOrganizationDetails);
router.put('/organizations/:id/status', superAdminController.updateOrganizationStatus);

router.get('/users', superAdminController.getGlobalUsers);
router.get('/users/:id', superAdminController.getUserDetails);
router.put('/users/:id/status', superAdminController.updateUserStatus);

router.get('/subscriptions', superAdminController.getAllSubscriptions);
router.post('/plans', superAdminController.createSubscriptionPlan);
router.put('/plans/:id', superAdminController.updateSubscriptionPlan);
router.put('/subscriptions/:organizationId/status', superAdminController.updateOrganizationSubscriptionStatus);

router.get('/billing', superAdminController.getBillingOverview);
router.get('/audit-logs', superAdminController.getAuditLogs);

module.exports = router;
