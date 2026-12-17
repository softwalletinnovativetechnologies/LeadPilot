const Organization = require('../models/Organization');
const Subscription = require('../models/Subscription');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const User = require('../models/User');
const Lead = require('../models/Lead');

const checkSubscriptionStatus = async (req, res, next) => {
  try {
    if (!req.organizationId) {
      return res.status(401).json({ success: false, message: 'Organization scope missing for subscription check' });
    }

    const organization = await Organization.findById(req.organizationId);
    if (!organization) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }

    if (!organization.isActive) {
      return res.status(403).json({ success: false, message: 'Organization account is suspended or inactive' });
    }

    const subscription = await Subscription.findOne({ organizationId: req.organizationId }).populate('planId');
    if (!subscription) {
      req.subscription = { status: 'active', plan: { name: 'STARTER', limits: { maxUsers: 3, maxLeads: 200 } } };
      return next();
    }

    const now = new Date();
    if (subscription.currentPeriodEnd && subscription.currentPeriodEnd < now) {
      const gracePeriodEnd = subscription.gracePeriodEnd || new Date(subscription.currentPeriodEnd.getTime() + 7 * 24 * 60 * 60 * 1000);
      if (now <= gracePeriodEnd) {
        subscription.status = 'past_due';
        await subscription.save();
      } else {
        subscription.status = 'canceled';
        await subscription.save();
        return res.status(403).json({
          success: false,
          code: 'SUBSCRIPTION_EXPIRED',
          message: 'Your organization subscription has expired and grace period has ended. Please renew or upgrade.'
        });
      }
    }

    if (subscription.status === 'suspended' || subscription.status === 'canceled') {
      return res.status(403).json({
        success: false,
        code: 'SUBSCRIPTION_INACTIVE',
        message: `Your organization subscription is ${subscription.status}.`
      });
    }

    req.subscription = subscription;
    req.plan = subscription.planId;
    next();
  } catch (error) {
    next(error);
  }
};

const checkUserLimit = async (req, res, next) => {
  try {
    if (!req.organizationId) return next();
    const sub = await Subscription.findOne({ organizationId: req.organizationId }).populate('planId');
    const plan = sub?.planId;
    const maxUsers = plan?.limits?.maxUsers || 3;

    const currentUserCount = await User.countDocuments({ organizationId: req.organizationId, isActive: true });
    if (currentUserCount >= maxUsers) {
      return res.status(403).json({
        success: false,
        code: 'USER_LIMIT_REACHED',
        message: `User limit of ${maxUsers} reached for your plan. Please upgrade to add more members.`
      });
    }
    next();
  } catch (error) {
    next(error);
  }
};

const checkLeadLimit = async (req, res, next) => {
  try {
    if (!req.organizationId) return next();
    const sub = await Subscription.findOne({ organizationId: req.organizationId }).populate('planId');
    const plan = sub?.planId;
    const maxLeads = plan?.limits?.maxLeads || 200;

    const currentLeadCount = await Lead.countDocuments({ organizationId: req.organizationId });
    if (currentLeadCount >= maxLeads) {
      return res.status(403).json({
        success: false,
        code: 'LEAD_LIMIT_REACHED',
        message: `Lead limit of ${maxLeads} reached for your plan. Please upgrade to add more leads.`
      });
    }
    next();
  } catch (error) {
    next(error);
  }
};

const checkFeatureAccess = (requiredFeature) => {
  return async (req, res, next) => {
    try {
      if (!req.organizationId) return next();
      const sub = await Subscription.findOne({ organizationId: req.organizationId }).populate('planId');
      const plan = sub?.planId;

      if (req.user?.role === 'SUPER_ADMIN') return next();
      if (plan?.name === 'PROFESSIONAL' || plan?.name === 'enterprise') return next();

      const planName = plan?.name || 'STARTER';
      const featureTierMap = {
        'basic_crm': ['STARTER', 'GROWTH', 'PROFESSIONAL'],
        'basic_reports': ['STARTER', 'GROWTH', 'PROFESSIONAL'],
        'sales_pipeline': ['GROWTH', 'PROFESSIONAL'],
        'advanced_reporting': ['GROWTH', 'PROFESSIONAL'],
        'proposal_management': ['GROWTH', 'PROFESSIONAL'],
        'advanced_analytics': ['PROFESSIONAL'],
        'automation': ['PROFESSIONAL'],
        'priority_support': ['PROFESSIONAL'],
        'advanced_team_management': ['PROFESSIONAL']
      };

      const allowedPlans = featureTierMap[requiredFeature] || ['PROFESSIONAL'];
      if (allowedPlans.includes(planName)) {
        return next();
      }

      return res.status(403).json({
        success: false,
        code: 'FEATURE_NOT_IN_PLAN',
        message: `Feature '${requiredFeature}' is not available on your current plan (${plan?.displayName || planName}). Please upgrade.`
      });
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  checkSubscriptionStatus,
  checkUserLimit,
  checkLeadLimit,
  checkFeatureAccess
};
