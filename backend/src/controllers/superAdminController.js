const Organization = require('../models/Organization');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const PaymentHistory = require('../models/PaymentHistory');
const InvoiceRecord = require('../models/InvoiceRecord');
const AuditLog = require('../models/AuditLog');
const Lead = require('../models/Lead');
const Proposal = require('../models/Proposal');
const Task = require('../models/Task');

const logAdminAction = async (req, action, targetType, targetId, details) => {
  try {
    await AuditLog.create({
      adminId: req.user?._id,
      adminEmail: req.user?.email || 'system@leadpilot.com',
      action,
      targetType,
      targetId: targetId || null,
      details: details || {},
      ipAddress: req.ip || req.headers['x-forwarded-for'] || ''
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};

exports.getPlatformOverview = async (req, res, next) => {
  try {
    const totalOrganizations = await Organization.countDocuments();
    const activeOrganizations = await Organization.countDocuments({ isActive: true });
    const suspendedOrganizations = await Organization.countDocuments({ isActive: false });

    const totalUsers = await User.countDocuments();
    const activeSubscriptions = await Subscription.countDocuments({ status: 'active' });
    const expiredSubscriptions = await Subscription.countDocuments({ status: { $in: ['canceled', 'past_due', 'suspended'] } });

    const payments = await PaymentHistory.find({ status: 'captured' });
    const totalPlatformRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);

    const activeSubsWithPlans = await Subscription.find({ status: 'active' }).populate('planId');
    const monthlyRecurringRevenue = activeSubsWithPlans.reduce((sum, sub) => {
      const planPrice = sub.planId?.price || 0;
      const interval = sub.planId?.interval || 'monthly';
      return sum + (interval === 'annual' ? planPrice / 12 : planPrice);
    }, 0);

    const plans = await SubscriptionPlan.find({});
    const planDistribution = [];
    for (const plan of plans) {
      const count = await Subscription.countDocuments({ planId: plan._id, status: 'active' });
      planDistribution.push({ planName: plan.name, displayName: plan.displayName, count, price: plan.price });
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const newOrganizationRegistrations = await Organization.countDocuments({ createdAt: { $gte: thirtyDaysAgo } });
    const recentAuditLogs = await AuditLog.find({}).sort({ createdAt: -1 }).limit(10);

    res.status(200).json({
      success: true,
      data: {
        totalOrganizations, activeOrganizations, suspendedOrganizations,
        totalUsers, activeSubscriptions, expiredSubscriptions,
        totalPlatformRevenue, monthlyRecurringRevenue: Math.round(monthlyRecurringRevenue),
        planDistribution, newOrganizationRegistrations, recentAuditLogs
      }
    });
  } catch (error) { next(error); }
};

exports.getPlatformAnalytics = async (req, res, next) => {
  try {
    const monthlyRevenue = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const start = new Date(d.getFullYear(), d.getMonth(), 1);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const monthPayments = await PaymentHistory.find({ status: 'captured', createdAt: { $gte: start, $lte: end } });
      const rev = monthPayments.reduce((s, p) => s + (p.amount || 0), 0);
      monthlyRevenue.push({ month: `${start.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`, revenue: rev });
    }

    const organizationGrowth = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const count = await Organization.countDocuments({ createdAt: { $lte: end } });
      organizationGrowth.push({ month: `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`, organizations: count });
    }

    const subscriptionGrowth = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
      const count = await Subscription.countDocuments({ status: 'active', createdAt: { $lte: end } });
      subscriptionGrowth.push({ month: `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`, subscriptions: count });
    }

    const plans = await SubscriptionPlan.find({});
    const planDistribution = [];
    for (const plan of plans) {
      const count = await Subscription.countDocuments({ planId: plan._id, status: 'active' });
      planDistribution.push({ name: plan.displayName || plan.name, value: count });
    }

    const platformUsage = [
      { name: 'Leads', count: await Lead.countDocuments() },
      { name: 'Proposals', count: await Proposal.countDocuments() },
      { name: 'Tasks', count: await Task.countDocuments() },
      { name: 'Users', count: await User.countDocuments() },
      { name: 'Organizations', count: await Organization.countDocuments() }
    ];

    res.status(200).json({ success: true, data: { monthlyRevenue, organizationGrowth, subscriptionGrowth, planDistribution, platformUsage } });
  } catch (error) { next(error); }
};


exports.getOrganizations = async (req, res, next) => {
  try {
    const { search, status, plan, page = 1, limit = 20 } = req.query;
    const query = {};
    if (search) {
      query.$or = [{ name: { $regex: search, $options: 'i' } }, { slug: { $regex: search, $options: 'i' } }];
    }
    if (status !== undefined && status !== '') {
      query.isActive = status === 'true' || status === 'active';
    }
    if (plan) {
      query.subscriptionPlan = { $regex: new RegExp(`^${plan}$`, 'i') };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const organizations = await Organization.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
    const total = await Organization.countDocuments(query);

    const enrichedOrgs = [];
    for (const org of organizations) {
      const userCount = await User.countDocuments({ organizationId: org._id });
      const subscription = await Subscription.findOne({ organizationId: org._id }).populate('planId');
      const leadCount = await Lead.countDocuments({ organizationId: org._id });
      enrichedOrgs.push({ ...org.toObject(), userCount, leadCount, subscription: subscription || null });
    }

    res.status(200).json({ success: true, count: enrichedOrgs.length, total, pages: Math.ceil(total / parseInt(limit)), currentPage: parseInt(page), data: enrichedOrgs });
  } catch (error) { next(error); }
};

exports.getOrganizationDetails = async (req, res, next) => {
  try {
    const orgId = req.params.id;
    const organization = await Organization.findById(orgId);
    if (!organization) return res.status(404).json({ success: false, message: 'Organization not found' });

    const users = await User.find({ organizationId: orgId }).select('-password');
    const subscription = await Subscription.findOne({ organizationId: orgId }).populate('planId');
    const paymentHistory = await PaymentHistory.find({ organizationId: orgId }).sort({ createdAt: -1 });
    const invoiceRecords = await InvoiceRecord.find({ organizationId: orgId }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        organization, users, subscription: subscription || null, paymentHistory, invoiceRecords,
        usage: { leadCount: await Lead.countDocuments({ organizationId: orgId }), proposalCount: await Proposal.countDocuments({ organizationId: orgId }), taskCount: await Task.countDocuments({ organizationId: orgId }), userCount: users.length }
      }
    });
  } catch (error) { next(error); }
};

exports.updateOrganizationStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const orgId = req.params.id;
    const organization = await Organization.findById(orgId);
    if (!organization) return res.status(404).json({ success: false, message: 'Organization not found' });

    organization.isActive = isActive;
    await organization.save();
    await logAdminAction(req, isActive ? 'ACTIVATE_ORGANIZATION' : 'SUSPEND_ORGANIZATION', 'Organization', orgId, { organizationName: organization.name, isActive });

    res.status(200).json({ success: true, message: `Organization successfully ${isActive ? 'activated' : 'suspended'}`, data: organization });
  } catch (error) { next(error); }
};

exports.getGlobalUsers = async (req, res, next) => {
  try {
    const { search, role, status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (search) {
      query.$or = [{ name: { $regex: search, $options: 'i' } }, { email: { $regex: search, $options: 'i' } }];
    }
    if (role) query.role = role;
    if (status !== undefined && status !== '') query.isActive = status === 'true' || status === 'active';

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const users = await User.find(query).select('-password').populate('organizationId', 'name slug isActive').sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
    const total = await User.countDocuments(query);

    res.status(200).json({ success: true, count: users.length, total, pages: Math.ceil(total / parseInt(limit)), currentPage: parseInt(page), data: users });
  } catch (error) { next(error); }
};

exports.getUserDetails = async (req, res, next) => {
  try {
    const userId = req.params.id;
    const user = await User.findById(userId).select('-password').populate('organizationId');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    const orgMembers = user.organizationId ? await User.find({ organizationId: user.organizationId._id }).select('name email role isActive') : [];

    res.status(200).json({ success: true, data: { user, organizationMembership: user.organizationId || null, organizationPeers: orgMembers } });
  } catch (error) { next(error); }
};

exports.updateUserStatus = async (req, res, next) => {
  try {
    const { isActive, role } = req.body;
    const userId = req.params.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (isActive !== undefined) user.isActive = isActive;
    if (role) user.role = role;
    await user.save();
    await logAdminAction(req, 'UPDATE_USER_ACCOUNT', 'User', userId, { userEmail: user.email, isActive: user.isActive, role: user.role });

    res.status(200).json({ success: true, message: 'User account status updated successfully', data: user });
  } catch (error) { next(error); }
};

exports.getAllSubscriptions = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({}).populate('organizationId', 'name slug isActive').populate('planId').sort({ createdAt: -1 });
    const plans = await SubscriptionPlan.find({}).sort({ price: 1 });
    const paymentHistory = await PaymentHistory.find({}).populate('organizationId', 'name slug').sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, data: { subscriptions, plans, paymentHistory } });
  } catch (error) { next(error); }
};

exports.createSubscriptionPlan = async (req, res, next) => {
  try {
    const { name, displayName, price, interval, features, limits, isActive } = req.body;
    const plan = await SubscriptionPlan.create({
      name, displayName, price, interval: interval || 'monthly',
      features: features || [],
      limits: limits || { maxUsers: 5, maxLeads: 500, storageLimitMB: 1024 },
      isActive: isActive !== undefined ? isActive : true
    });
    await logAdminAction(req, 'CREATE_SUBSCRIPTION_PLAN', 'SubscriptionPlan', plan._id, { name: plan.name, price: plan.price });
    res.status(201).json({ success: true, message: 'Subscription plan created successfully', data: plan });
  } catch (error) { next(error); }
};

exports.updateSubscriptionPlan = async (req, res, next) => {
  try {
    const planId = req.params.id;
    const { displayName, price, interval, features, limits, isActive } = req.body;
    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });

    if (displayName) plan.displayName = displayName;
    if (price !== undefined) plan.price = price;
    if (interval) plan.interval = interval;
    if (features) plan.features = features;
    if (limits) plan.limits = { ...plan.limits, ...limits };
    if (isActive !== undefined) plan.isActive = isActive;
    await plan.save();

    await logAdminAction(req, 'UPDATE_SUBSCRIPTION_PLAN', 'SubscriptionPlan', planId, { name: plan.name, price: plan.price, limits: plan.limits });
    res.status(200).json({ success: true, message: 'Subscription plan updated successfully', data: plan });
  } catch (error) { next(error); }
};

exports.updateOrganizationSubscriptionStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const orgId = req.params.organizationId;
    let subscription = await Subscription.findOne({ organizationId: orgId });
    if (!subscription) return res.status(404).json({ success: false, message: 'Subscription not found for organization' });

    subscription.status = status;
    await subscription.save();
    await logAdminAction(req, 'UPDATE_SUBSCRIPTION_STATUS', 'Subscription', subscription._id, { organizationId: orgId, status });

    res.status(200).json({ success: true, message: `Subscription status updated to ${status}`, data: subscription });
  } catch (error) { next(error); }
};

exports.getBillingOverview = async (req, res, next) => {
  try {
    const payments = await PaymentHistory.find({}).populate('organizationId', 'name slug').sort({ createdAt: -1 });
    const invoices = await InvoiceRecord.find({}).populate('organizationId', 'name slug').sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { payments, invoices } });
  } catch (error) { next(error); }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, action } = req.query;
    const query = {};
    if (action) query.action = { $regex: action, $options: 'i' };

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const logs = await AuditLog.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));
    const total = await AuditLog.countDocuments(query);
    res.status(200).json({ success: true, count: logs.length, total, data: logs });
  } catch (error) { next(error); }
};

