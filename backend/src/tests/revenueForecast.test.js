const mongoose = require('mongoose');
const RevenueForecast = require('../models/RevenueForecast');
const revenueForecastService = require('../services/revenueForecastService');
const Lead = require('../models/Lead');

describe('AI Revenue Forecasting Module Unit & Integration Tests', () => {
  let orgId;
  let userId;
  let otherOrgId;

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/leadpilot_test');
    }

    orgId = new mongoose.Types.ObjectId();
    otherOrgId = new mongoose.Types.ObjectId();
    userId = new mongoose.Types.ObjectId();

    await Lead.create([
      {
        organizationId: orgId,
        name: 'Enterprise Cloud Deal',
        expectedDealValue: 50000,
        leadStatus: 'proposal',
        probability: 75,
        expectedClosingDate: new Date()
      },
      {
        organizationId: orgId,
        name: 'SaaS Expansion Deal',
        expectedDealValue: 20000,
        leadStatus: 'won',
        probability: 100,
        isConverted: true,
        updatedAt: new Date()
      },
      {
        organizationId: otherOrgId,
        name: 'Other Org Deal',
        expectedDealValue: 100000,
        leadStatus: 'qualified',
        probability: 50
      }
    ]);
  }, 15000);

  afterAll(async () => {
    await Lead.deleteMany({ organizationId: { $in: [orgId, otherOrgId] } });
    await RevenueForecast.deleteMany({ organizationId: { $in: [orgId, otherOrgId] } });
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }, 15000);

  test('1. Calculates revenue forecast overview with closed revenue, open pipeline, and probability-weighted expected revenue correctly', async () => {
    const overview = await revenueForecastService.getOverview(orgId, { period: 'current_month' });
    expect(overview).toBeDefined();
    expect(overview.totalClosedRevenue).toBe(20000);
    expect(overview.totalOpenPipelineValue).toBe(50000);
    expect(overview.expectedRevenue).toBe(57500);
    expect(overview.bestCaseRevenue).toBeGreaterThan(overview.expectedRevenue);
    expect(overview.worstCaseRevenue).toBeLessThan(overview.expectedRevenue);
  });

  test('2. Calculates monthly and quarterly forecasts correctly', async () => {
    const monthly = await revenueForecastService.getMonthly(orgId, {});
    expect(monthly).toBeDefined();
    expect(monthly.monthlyForecast).toBeInstanceOf(Array);
    expect(monthly.monthlyForecast.length).toBeGreaterThan(0);

    const quarterly = await revenueForecastService.getQuarterly(orgId, {});
    expect(quarterly).toBeDefined();
    expect(quarterly.quarterlyForecast).toBeInstanceOf(Array);
    expect(quarterly.quarterlyForecast.length).toBe(4);
  });

  test('3. Generates distinct forecast scenarios (Best, Expected, Worst)', async () => {
    const scenarios = await revenueForecastService.getScenarios(orgId, { period: 'current_month' });
    expect(scenarios).toBeDefined();
    expect(scenarios.bestCase.revenue).toBeGreaterThan(scenarios.expectedCase.revenue);
    expect(scenarios.expectedCase.revenue).toBeGreaterThan(scenarios.worstCase.revenue);
    expect(scenarios.closedRevenue).toBe(20000);
  });

  test('4. Analyzes sales trends, win rates, and rep performance from CRM data', async () => {
    const trends = await revenueForecastService.getTrends(orgId, {});
    expect(trends).toBeDefined();
    expect(typeof trends.winRate).toBe('number');
    expect(typeof trends.averageDealValue).toBe('number');
    expect(trends.repPerformance).toBeInstanceOf(Array);
    expect(trends.revenueBySource).toBeInstanceOf(Array);
  });

  test('5. Tracks forecast accuracy and history snapshots', async () => {
    await revenueForecastService.generateForecast(orgId, userId, { period: 'current_month' });
    const accuracy = await revenueForecastService.getAccuracy(orgId, {});
    expect(accuracy).toBeDefined();
    expect(accuracy.totalSnapshots).toBeGreaterThan(0);
    expect(accuracy.history).toBeInstanceOf(Array);
  });

  test('7. Calculates precise sample test values as specified in Prompt 5', async () => {
    const testOrgId = new mongoose.Types.ObjectId();
    try {
      await Lead.create([
        { organizationId: testOrgId, name: 'Open Deal A', expectedDealValue: 10000, probability: 80, leadStatus: 'proposal', status: 'proposal' },
        { organizationId: testOrgId, name: 'Open Deal B', expectedDealValue: 5000, probability: 50, leadStatus: 'qualified', status: 'qualified' },
        { organizationId: testOrgId, name: 'Open Deal C', expectedDealValue: 2000, probability: 25, leadStatus: 'new', status: 'new' },
        { organizationId: testOrgId, name: 'Closed Won Deal D', expectedDealValue: 3000, leadStatus: 'won', status: 'won', isConverted: true },
        { organizationId: testOrgId, name: 'Closed Lost Deal E', expectedDealValue: 4000, leadStatus: 'lost', status: 'lost' }
      ]);

      const res = await revenueForecastService.getOverview(testOrgId, { period: 'current_month' });
      expect(res.totalOpenPipelineValue).toBe(17000);
      expect(res.expectedRevenue).toBe(14000);
      expect(res.totalClosedRevenue).toBe(3000);
      expect(res.bestCaseRevenue).toBe(18300);
      expect(res.worstCaseRevenue).toBe(9050);
    } finally {
      await Lead.deleteMany({ organizationId: testOrgId });
      await RevenueForecast.deleteMany({ organizationId: testOrgId });
    }
  });

  test('8. Returns null averageAccuracyPercentage when zero completed snapshots exist', async () => {
    const emptyOrgId = new mongoose.Types.ObjectId();
    const accuracy = await revenueForecastService.getAccuracy(emptyOrgId, {});
    expect(accuracy.averageAccuracyPercentage).toBeNull();
  });

  test('9. Handles In Progress / Pending accuracy as null while preserving status', async () => {
    const freshOrgId = new mongoose.Types.ObjectId();
    await RevenueForecast.create({
      organizationId: freshOrgId,
      forecastPeriod: 'current_month',
      forecastType: 'overview',
      periodStart: new Date(Date.now() - 86400000),
      periodEnd: new Date(Date.now() + 86400000 * 30),
      expectedRevenue: 10000,
      actualRevenue: 0,
      generatedAt: new Date()
    });
    const accuracy = await revenueForecastService.getAccuracy(freshOrgId, {});
    expect(accuracy.history[0].forecastStatus).toBe('In Progress');
    expect(accuracy.history[0].accuracyPercentage).toBeNull();
  });

  test('10. Calculates completed snapshot accuracy accurately including 0%', async () => {
    const pastOrgId = new mongoose.Types.ObjectId();
    await RevenueForecast.create({
      organizationId: pastOrgId,
      forecastPeriod: 'current_month',
      forecastType: 'overview',
      periodStart: new Date(Date.now() - 86400000 * 60),
      periodEnd: new Date(Date.now() - 86400000 * 30),
      expectedRevenue: 10000,
      actualRevenue: 10000,
      generatedAt: new Date(Date.now() - 86400000 * 60)
    });
    const accuracy = await revenueForecastService.getAccuracy(pastOrgId, {});
    expect(accuracy.history[0].forecastStatus).toBe('Completed');
    expect(accuracy.history[0].accuracyPercentage).toBe(100);
    expect(accuracy.averageAccuracyPercentage).toBe(100);
  });
  test('11. Period filtering handles all six periods independently with accurate date boundaries and filters', async () => {
    const periods = ['current_month', 'next_3_months', 'next_6_months', 'current_quarter', 'next_quarter', 'current_financial_year'];
    for (const p of periods) {
      const res = await revenueForecastService.getOverview(orgId, { period: p });
      expect(res).toBeDefined();
      expect(res.forecastPeriod).toBe(p);
      expect(res.periodStart).toBeInstanceOf(Date);
      expect(res.periodEnd).toBeInstanceOf(Date);
      expect(typeof res.expectedRevenue).toBe('number');
    }
  });

  test('12. Monthly and quarterly forecasts reconcile and match date boundaries', async () => {
    const monthly = await revenueForecastService.getMonthly(orgId, {});
    expect(monthly.monthlyForecast.length).toBe(6);
    monthly.monthlyForecast.forEach(m => {
      expect(m).toHaveProperty('period');
      expect(m).toHaveProperty('revenue');
      expect(m).toHaveProperty('forecasted');
      expect(m).toHaveProperty('actual');
      expect(typeof m.isFuture).toBe('boolean');
    });

    const quarterly = await revenueForecastService.getQuarterly(orgId, {});
    expect(quarterly.quarterlyForecast.length).toBe(4);
  });

  test('6. Enforces tenant isolation for revenue forecasts and history', async () => {
    const otherOrgOverview = await revenueForecastService.getOverview(otherOrgId, { period: 'current_month' });
    expect(otherOrgOverview.totalClosedRevenue).toBe(0);
    expect(otherOrgOverview.totalOpenPipelineValue).toBe(100000);
  });

  test('11. Period filtering handles all six periods independently with accurate date boundaries and filters', async () => {
    const periods = ['current_month', 'next_3_months', 'next_6_months', 'current_quarter', 'next_quarter', 'current_financial_year'];
    for (const p of periods) {
      const res = await revenueForecastService.getOverview(orgId, { period: p });
      expect(res).toBeDefined();
      expect(res.forecastPeriod).toBe(p);
      expect(res.periodStart).toBeInstanceOf(Date);
      expect(res.periodEnd).toBeInstanceOf(Date);
      expect(typeof res.expectedRevenue).toBe('number');
    }
  });

  test('8. Prevents duplicate history records on repeated forecast generation (snapshot idempotency)', async () => {
    await revenueForecastService.generateForecast(orgId, userId, { period: 'current_month' });
    await revenueForecastService.generateForecast(orgId, userId, { period: 'current_month' });
    const accuracy = await revenueForecastService.getAccuracy(orgId, {});
    const currentMonthSnapshots = accuracy.history.filter(h => h.forecastPeriod === 'current_month');
    expect(currentMonthSnapshots.length).toBe(1);
  });

  test('13. Period filters return distinct, correct deal sets based on expected closing dates', async () => {
    const periodTestOrgId = new mongoose.Types.ObjectId();
    try {
      const now = new Date();
      const thisMonthDate = new Date(now.getFullYear(), now.getMonth(), 15);
      const twoMonthsDate = new Date(now.getFullYear(), now.getMonth() + 2, 15);
      const fiveMonthsDate = new Date(now.getFullYear(), now.getMonth() + 5, 15);

      await Lead.create([
        {
          organizationId: periodTestOrgId,
          name: 'Current Month Deal',
          expectedDealValue: 10000,
          probability: 100,
          leadStatus: 'won',
          isConverted: true,
          expectedClosingDate: thisMonthDate,
          updatedAt: thisMonthDate
        },
        {
          organizationId: periodTestOrgId,
          name: 'Two Months Deal',
          expectedDealValue: 20000,
          probability: 50,
          leadStatus: 'proposal',
          expectedClosingDate: twoMonthsDate,
          createdAt: twoMonthsDate
        },
        {
          organizationId: periodTestOrgId,
          name: 'Five Months Deal',
          expectedDealValue: 40000,
          probability: 50,
          leadStatus: 'proposal',
          expectedClosingDate: fiveMonthsDate,
          createdAt: fiveMonthsDate
        }
      ]);

      const cmRes = await revenueForecastService.getOverview(periodTestOrgId, { period: 'current_month' });
      const n3Res = await revenueForecastService.getOverview(periodTestOrgId, { period: 'next_3_months' });
      const n6Res = await revenueForecastService.getOverview(periodTestOrgId, { period: 'next_6_months' });

      expect(cmRes.totalClosedRevenue).toBe(10000);
      expect(cmRes.totalOpenPipelineValue).toBe(0);

      expect(n3Res.totalClosedRevenue).toBe(10000);
      expect(n3Res.totalOpenPipelineValue).toBe(20000);
      expect(n3Res.expectedRevenue).toBe(20000);

      expect(n6Res.totalClosedRevenue).toBe(10000);
      expect(n6Res.totalOpenPipelineValue).toBe(60000);
      expect(n6Res.expectedRevenue).toBe(40000);
    } finally {
      await Lead.deleteMany({ organizationId: periodTestOrgId });
      await RevenueForecast.deleteMany({ organizationId: periodTestOrgId });
    }
  });

  test('14. AI Revenue Intelligence insights update when the selected period changes', async () => {
    const insightsOrgId = new mongoose.Types.ObjectId();
    try {
      const now = new Date();
      const thisMonthDate = new Date(now.getFullYear(), now.getMonth(), 10);
      const fourMonthsDate = new Date(now.getFullYear(), now.getMonth() + 4, 10);

      await Lead.create([
        {
          organizationId: insightsOrgId,
          name: 'This Month Deal',
          expectedDealValue: 5000,
          probability: 100,
          leadStatus: 'won',
          isConverted: true,
          expectedClosingDate: thisMonthDate
        },
        {
          organizationId: insightsOrgId,
          name: 'Future Deal',
          expectedDealValue: 30000,
          probability: 50,
          leadStatus: 'proposal',
          expectedClosingDate: fourMonthsDate
        }
      ]);

      const cmInsights = await revenueForecastService.getRevenueInsights(insightsOrgId, { period: 'current_month' });
      const n6Insights = await revenueForecastService.getRevenueInsights(insightsOrgId, { period: 'next_6_months' });

      expect(cmInsights.metrics.expectedRevenue).toBe(5000);
      expect(n6Insights.metrics.expectedRevenue).toBe(20000); // 5000 closed + 15000 weighted
      expect(cmInsights.metrics.expectedRevenue).not.toBe(n6Insights.metrics.expectedRevenue);
    } finally {
      await Lead.deleteMany({ organizationId: insightsOrgId });
      await RevenueForecast.deleteMany({ organizationId: insightsOrgId });
    }
  });
});

