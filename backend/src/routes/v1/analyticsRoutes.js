const express = require('express');
const router = express.Router();
const analyticsController = require('../../controllers/analyticsController');
const { protect, authorize } = require('../../middleware/auth');

router.use(protect);

router.get('/kpis', analyticsController.getAnalyticsKPIs);
router.get('/charts', analyticsController.getAnalyticsCharts);
router.get('/reports', analyticsController.downloadReport);

module.exports = router;
