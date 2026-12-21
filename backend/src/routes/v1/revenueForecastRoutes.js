const express = require('express');
const router = express.Router();
const revenueForecastController = require('../../controllers/revenueForecastController');
const { protect, authorize } = require('../../middleware/auth');

router.use(protect);

router.get('/overview', revenueForecastController.getOverview);
router.get('/monthly', revenueForecastController.getMonthly);
router.get('/quarterly', revenueForecastController.getQuarterly);
router.get('/scenarios', revenueForecastController.getScenarios);
router.get('/trends', revenueForecastController.getTrends);
router.get('/accuracy', revenueForecastController.getAccuracy);
router.get('/insights', revenueForecastController.getRevenueInsights);

router.post('/generate', authorize('SUPER_ADMIN', 'ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'), revenueForecastController.generateForecast);
router.get('/history/:id', revenueForecastController.getHistoryById);

module.exports = router;
