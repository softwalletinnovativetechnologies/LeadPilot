const express = require('express');
const router = express.Router();
const pipelineController = require('../../controllers/pipelineController');
const { protect, authorize } = require('../../middleware/auth');

router.use(protect);

router.get('/', pipelineController.getPipeline);
router.get('/metrics', pipelineController.getPipelineMetrics);
router.put('/config', authorize('SUPER_ADMIN', 'ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), pipelineController.updatePipelineConfig);
router.put('/leads/:id/stage', pipelineController.moveLeadStage);

module.exports = router;
