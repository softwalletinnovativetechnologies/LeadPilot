const express = require('express');
const router = express.Router();
const leadController = require('../../controllers/leadController');
const { protect, authorize } = require('../../middleware/auth');
const { checkSubscriptionStatus, checkLeadLimit } = require('../../middleware/saasEnforcement');

router.use(protect);
router.use(checkSubscriptionStatus);

router.get('/sources', leadController.getLeadSources);
router.get('/export', leadController.exportLeads);
router.post('/import', checkLeadLimit, leadController.importLeads);

router
  .route('/')
  .get(leadController.getLeads)
  .post(checkLeadLimit, leadController.createLead);

router.put('/:id/assign', authorize('SUPER_ADMIN', 'ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), leadController.assignLead);
router.post('/:id/notes', leadController.addNote);

router
  .route('/:id')
  .get(leadController.getLead)
  .put(leadController.updateLead)
  .delete(leadController.deleteLead);

module.exports = router;



