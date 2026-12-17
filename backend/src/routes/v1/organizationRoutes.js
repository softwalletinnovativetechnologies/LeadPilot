const express = require('express');
const router = express.Router();
const orgController = require('../../controllers/organizationController');
const { protect, authorize } = require('../../middleware/auth');
const { checkSubscriptionStatus, checkUserLimit } = require('../../middleware/saasEnforcement');

router.get('/profile', protect, checkSubscriptionStatus, orgController.getOrganizationProfile);
router.put('/settings', protect, checkSubscriptionStatus, authorize('ORG_ADMIN', 'SUPER_ADMIN'), orgController.updateOrganizationSettings);
router.get('/members', protect, checkSubscriptionStatus, orgController.getMembers);
router.post('/invite', protect, checkSubscriptionStatus, authorize('ORG_ADMIN', 'SALES_MANAGER'), checkUserLimit, orgController.inviteMember);
router.post('/accept-invitation', orgController.acceptInvitation);
router.delete('/members/:id', protect, checkSubscriptionStatus, authorize('ORG_ADMIN'), orgController.removeMember);
router.put('/members/:id/role', protect, checkSubscriptionStatus, authorize('ORG_ADMIN'), orgController.changeMemberRole);
router.put('/:id/status', protect, authorize('SUPER_ADMIN'), orgController.updateOrganizationStatus);

module.exports = router;

