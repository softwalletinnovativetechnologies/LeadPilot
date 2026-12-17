const Subscription = require('../models/Subscription');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const PaymentHistory = require('../models/PaymentHistory');
const InvoiceRecord = require('../models/InvoiceRecord');
const WebhookEvent = require('../models/WebhookEvent');
const Organization = require('../models/Organization');
const razorpayService = require('../services/razorpayService');

exports.seedDefaultPlans = async () => {
  const plans = [
    {
      name: 'STARTER',
      displayName: 'Starter Plan',
      price: 999,
      interval: 'monthly',
      features: ['Limited team members', 'Limited leads', 'Basic CRM', 'Basic reports'],
      limits: { maxUsers: 3, maxLeads: 200, storageLimitMB: 1024 },
      isActive: true
    },
    {
      name: 'GROWTH',
      displayName: 'Growth Plan',
      price: 2999,
      interval: 'monthly',
      features: ['Higher user limits', 'Higher lead limits', 'Sales pipeline', 'Advanced reporting', 'Proposal management'],
      limits: { maxUsers: 15, maxLeads: 2500, storageLimitMB: 5120 },
      isActive: true
    },
    {
      name: 'PROFESSIONAL',
      displayName: 'Professional Plan',
      price: 7999,
      interval: 'monthly',
      features: ['Higher configurable limits', 'Advanced analytics', 'Automation', 'Priority support', 'Advanced team management'],
      limits: { maxUsers: 50, maxLeads: 15000, storageLimitMB: 20480 },
      isActive: true
    }
  ];

  for (const p of plans) {
    const existing = await SubscriptionPlan.findOne({ name: p.name });
    if (!existing) {
      await SubscriptionPlan.create(p);
    } else {
      existing.displayName = p.displayName;
      existing.price = p.price;
      existing.features = p.features;
      existing.limits = p.limits;
      await existing.save();
    }
  }
};

exports.getPlans = async (req, res, next) => {
  try {
    await exports.seedDefaultPlans();
    const plans = await SubscriptionPlan.find({ isActive: true }).sort({ price: 1 });
    res.status(200).json({ success: true, count: plans.length, data: plans });
  } catch (error) {
    next(error);
  }
};

exports.getCurrentSubscription = async (req, res, next) => {
  try {
    let subscription = await Subscription.findOne({ organizationId: req.organizationId }).populate('planId');
    if (!subscription) {
      const starter = await SubscriptionPlan.findOne({ name: 'STARTER' });
      if (starter) {
        subscription = await Subscription.create({
          organizationId: req.organizationId,
          planId: starter._id,
          status: 'active',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        });
        subscription = await subscription.populate('planId');
      }
    }
    res.status(200).json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};

exports.createSubscriptionOrder = async (req, res, next) => {
  try {
    const { planId } = req.body;
    if (!planId) return res.status(400).json({ success: false, message: 'Plan ID required' });

    const plan = await SubscriptionPlan.findById(planId);
    if (!plan || !plan.isActive) return res.status(404).json({ success: false, message: 'Plan not found' });

    const amount = plan.price;
    const receipt = `rcpt_${req.organizationId.toString().slice(-6)}_${Date.now().toString().slice(-6)}`;

    const order = await razorpayService.createOrder({
      amount,
      currency: 'INR',
      receipt,
      notes: { organizationId: req.organizationId.toString(), planId: plan._id.toString(), planName: plan.name }
    });

    await PaymentHistory.create({
      organizationId: req.organizationId,
      razorpayOrderId: order.id,
      amount,
      currency: 'INR',
      status: 'created'
    });

    res.status(200).json({
      success: true,
      data: { orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_mockkeyid123', plan }
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyPaymentAndActivate = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, planId } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !planId) {
      return res.status(400).json({ success: false, message: 'Missing parameters' });
    }

    const isValid = razorpayService.verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
    if (!isValid) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
    }

    const plan = await SubscriptionPlan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });

    await PaymentHistory.findOneAndUpdate(
      { razorpayOrderId: razorpay_order_id },
      { razorpayPaymentId: razorpay_payment_id, razorpaySignature: razorpay_signature, status: 'captured', method: 'card/upi' },
      { upsert: true }
    );

    const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    let subscription = await Subscription.findOne({ organizationId: req.organizationId });

    if (subscription) {
      subscription.planId = plan._id;
      subscription.status = 'active';
      subscription.currentPeriodStart = new Date();
      subscription.currentPeriodEnd = periodEnd;
      subscription.razorpayOrderId = razorpay_order_id;
      await subscription.save();
    } else {
      subscription = await Subscription.create({
        organizationId: req.organizationId,
        planId: plan._id,
        status: 'active',
        currentPeriodStart: new Date(),
        currentPeriodEnd: periodEnd,
        razorpayOrderId: razorpay_order_id
      });
    }

    await Organization.findByIdAndUpdate(req.organizationId, { subscriptionPlan: plan.name.toLowerCase() });

    res.status(200).json({ success: true, message: 'Payment verified and subscription activated', data: subscription });
  } catch (error) {
    next(error);
  }
};

exports.handleWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = JSON.stringify(req.body);
    if (!razorpayService.verifyWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature' });
    }

    const event = req.body;
    const eventId = event.event_id || event.id || `evt_${Date.now()}`;
    const existingEvent = await WebhookEvent.findOne({ eventId });
    if (existingEvent) {
      return res.status(200).json({ success: true, message: 'Webhook event already processed (idempotent)' });
    }

    await WebhookEvent.create({ eventId, eventType: event.event || 'unknown', payload: event });
    const notes = event.payload?.payment?.entity?.notes || event.payload?.subscription?.entity?.notes || {};
    const organizationId = notes.organizationId;

    if (event.event === 'payment.captured' && organizationId) {
      const planId = notes.planId;
      if (planId) {
        const plan = await SubscriptionPlan.findById(planId);
        if (plan) {
          const periodEnd = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
          await Subscription.findOneAndUpdate(
            { organizationId },
            { planId: plan._id, status: 'active', currentPeriodStart: new Date(), currentPeriodEnd: periodEnd },
            { upsert: true }
          );
          await Organization.findByIdAndUpdate(organizationId, { subscriptionPlan: plan.name.toLowerCase() });
        }
      }
    } else if (event.event === 'payment.failed' && organizationId) {
      const sub = await Subscription.findOne({ organizationId });
      if (sub) {
        sub.status = 'past_due';
        sub.gracePeriodEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        await sub.save();
      }
    }

    res.status(200).json({ success: true, received: true });
  } catch (error) {
    next(error);
  }
};

exports.getBillingHistory = async (req, res, next) => {
  try {
    const payments = await PaymentHistory.find({ organizationId: req.organizationId }).sort({ createdAt: -1 });
    const invoices = await InvoiceRecord.find({ organizationId: req.organizationId }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: { payments, invoices } });
  } catch (error) {
    next(error);
  }
};

exports.superAdminGetAllSubscriptions = async (req, res, next) => {
  try {
    const subscriptions = await Subscription.find({}).populate('organizationId', 'name slug isActive').populate('planId');
    const plans = await SubscriptionPlan.find({});
    const payments = await PaymentHistory.find({}).sort({ createdAt: -1 }).limit(50);
    res.status(200).json({ success: true, data: { subscriptions, plans, payments } });
  } catch (error) {
    next(error);
  }
};

exports.superAdminUpdatePlan = async (req, res, next) => {
  try {
    const { displayName, price, limits, features, isActive } = req.body;
    const plan = await SubscriptionPlan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });

    if (displayName) plan.displayName = displayName;
    if (price !== undefined) plan.price = price;
    if (limits) plan.limits = { ...plan.limits, ...limits };
    if (features) plan.features = features;
    if (isActive !== undefined) plan.isActive = isActive;

    await plan.save();
    res.status(200).json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
};

exports.superAdminUpdateSubscriptionStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['active', 'suspended', 'canceled', 'past_due'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const subscription = await Subscription.findOne({ organizationId: req.params.organizationId });
    if (!subscription) return res.status(404).json({ success: false, message: 'Subscription not found' });

    subscription.status = status;
    await subscription.save();
    res.status(200).json({ success: true, data: subscription });
  } catch (error) {
    next(error);
  }
};
