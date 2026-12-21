const RevenueForecast = require('../models/RevenueForecast');
const revenueForecastService = require('../services/revenueForecastService');

exports.getOverview = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const data = await revenueForecastService.getOverview(organizationId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getMonthly = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const data = await revenueForecastService.getMonthly(organizationId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getQuarterly = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const data = await revenueForecastService.getQuarterly(organizationId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getScenarios = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const data = await revenueForecastService.getScenarios(organizationId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getTrends = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const data = await revenueForecastService.getTrends(organizationId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getAccuracy = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const data = await revenueForecastService.getAccuracy(organizationId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.generateForecast = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const userId = req.user.id;
    const data = await revenueForecastService.generateForecast(organizationId, userId, req.body);
    res.status(201).json({ success: true, message: 'Revenue forecast snapshot generated successfully', data });
  } catch (error) {
    next(error);
  }
};

exports.getHistoryById = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const { id } = req.params;
    const data = await revenueForecastService.getHistoryById(organizationId, id);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

exports.getRevenueInsights = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const data = await revenueForecastService.getRevenueInsights(organizationId, req.query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};
