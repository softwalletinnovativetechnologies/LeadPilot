const Lead = require('../models/Lead');
const PipelineConfig = require('../models/PipelineConfig');
const User = require('../models/User');

async function getOrCreatePipelineConfig(organizationId) {
  try {
    let config = await PipelineConfig.findOne({ organizationId });
    if (!config) {
      config = await PipelineConfig.findOneAndUpdate(
        { organizationId },
        {
          $setOnInsert: {
            organizationId,
            stages: PipelineConfig.getDefaultStages()
          }
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }
    return config;
  } catch (error) {
    if (error.code === 11000) {
      return await PipelineConfig.findOne({ organizationId });
    }
    throw error;
  }
}

exports.getPipeline = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const config = await getOrCreatePipelineConfig(organizationId);
    const query = { organizationId };

    if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
      query.$or = [
        { assignedSalesRepresentative: req.user.id },
        { assignedTo: req.user.id },
        { assignedSalesRepresentative: null, assignedTo: null }
      ];
    }

    const salesRepFilter = req.query.salesRep || req.query.assignedSalesRepresentative || req.query.assignedTo;
    if (salesRepFilter) {
      query.$and = query.$and || [];
      query.$and.push({ $or: [{ assignedSalesRepresentative: salesRepFilter }, { assignedTo: salesRepFilter }] });
    }

    if (req.query.priority) {
      query.priority = req.query.priority;
    }

    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      const searchOr = [
        { name: searchRegex },
        { email: searchRegex },
        { companyName: searchRegex },
        { company: searchRegex },
        { phone: searchRegex }
      ];
      if (query.$or) {
        query.$and = query.$and || [];
        query.$and.push({ $or: query.$or });
        query.$and.push({ $or: searchOr });
        delete query.$or;
      } else {
        query.$or = searchOr;
      }
    }

    const leads = await Lead.find(query)
      .populate('assignedSalesRepresentative', 'name email avatar')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .sort({ updatedAt: -1 });

    const stagesMap = {};
    config.stages.forEach(stage => {
      stagesMap[stage.key] = {
        ...stage.toObject(),
        leads: [],
        totalValue: 0,
        weightedValue: 0,
        count: 0
      };
    });

    let totalPipelineValue = 0;
    let wonRevenue = 0;
    let lostDealValue = 0;
    let weightedPipelineValue = 0;
    let totalDeals = leads.length;
    let wonDealsCount = 0;
    let lostDealsCount = 0;
    const uniqueDealIds = new Set();

    leads.forEach(lead => {
      const dealIdStr = lead._id.toString();
      if (uniqueDealIds.has(dealIdStr)) return;
      uniqueDealIds.add(dealIdStr);

      const stageKey = lead.leadStatus || 'new';
      const dealValue = lead.expectedDealValue || lead.value || 0;
      const stageConfig = config.stages.find(s => s.key === stageKey);
      const probability = lead.probability !== undefined ? lead.probability : (stageConfig ? stageConfig.probability : 10);
      const weighted = dealValue * (probability / 100);

      if (stageKey !== 'lost') {
        totalPipelineValue += dealValue;
      }

      if (stageKey === 'won') {
        wonRevenue += dealValue;
        wonDealsCount++;
      } else if (stageKey === 'lost') {
        lostDealValue += dealValue;
        lostDealsCount++;
      } else {
        weightedPipelineValue += weighted;
      }

      if (stagesMap[stageKey]) {
        stagesMap[stageKey].leads.push(lead);
        stagesMap[stageKey].totalValue += dealValue;
        stagesMap[stageKey].weightedValue += weighted;
        stagesMap[stageKey].count += 1;
      } else {
        if (!stagesMap['new']) {
          stagesMap['new'] = { key: 'new', label: 'New', order: 1, probability: 10, leads: [], totalValue: 0, weightedValue: 0, count: 0 };
        }
        stagesMap['new'].leads.push(lead);
        stagesMap['new'].totalValue += dealValue;
        stagesMap['new'].weightedValue += weighted;
        stagesMap['new'].count += 1;
      }
    });

    const expectedRevenue = wonRevenue + weightedPipelineValue;
    const conversionRate = totalDeals > 0 ? Number(((wonDealsCount / totalDeals) * 100).toFixed(2)) : 0;

    res.status(200).json({
      success: true,
      data: {
        stages: config.stages.map(s => ({
          ...s.toObject(),
          ...(stagesMap[s.key] || { leads: [], totalValue: 0, weightedValue: 0, count: 0 })
        })),
        metrics: {
          totalPipelineValue,
          wonRevenue,
          lostDealValue,
          weightedPipelineValue,
          expectedRevenue,
          conversionRate,
          totalDeals: uniqueDealIds.size,
          wonDealsCount,
          lostDealsCount
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.moveLeadStage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { stage, probability, expectedDealValue, expectedClosingDate, wonReason, lostReason } = req.body;

    if (!stage) {
      return res.status(400).json({ success: false, message: 'Target stage is required' });
    }

    const organizationId = req.organizationId;
    const config = await getOrCreatePipelineConfig(organizationId);
    const targetStageConfig = config.stages.find(s => s.key === stage);

    if (!targetStageConfig) {
      return res.status(400).json({ success: false, message: `Invalid pipeline stage: ${stage}` });
    }

    let lead = await Lead.findOne({ _id: id, organizationId });
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found in your organization' });
    }

    if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
      const assignedId = lead.assignedSalesRepresentative?.toString() || lead.assignedTo?.toString();
      if (assignedId && assignedId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not authorized to modify this deal' });
      }
    }

    const oldStage = lead.leadStatus || 'new';
    if (oldStage !== stage) {
      lead.activityHistory.push({
        action: 'STAGE_CHANGED',
        details: `Stage moved from ${oldStage.toUpperCase()} to ${stage.toUpperCase()} by ${req.user.name}`,
        performedBy: req.user.id,
        timestamp: new Date()
      });
    }

    lead.leadStatus = stage;
    lead.status = stage;

    if (probability !== undefined) {
      lead.probability = Number(probability);
    } else {
      lead.probability = targetStageConfig.probability;
    }

    if (expectedDealValue !== undefined) {
      lead.expectedDealValue = Number(expectedDealValue);
      lead.value = Number(expectedDealValue);
    }

    if (expectedClosingDate !== undefined) {
      lead.expectedClosingDate = expectedClosingDate ? new Date(expectedClosingDate) : null;
    }

    if (stage === 'won') {
      lead.isConverted = true;
      lead.convertedAt = new Date();
      if (wonReason) lead.wonReason = wonReason;
    } else if (stage === 'lost') {
      if (lostReason) lead.lostReason = lostReason;
    }

    lead.activityHistory.push({
      action: 'DEAL_UPDATED',
      details: `Deal updated by ${req.user.name}`,
      performedBy: req.user.id,
      timestamp: new Date()
    });

    await lead.save();

    const updatedLead = await Lead.findById(lead._id)
      .populate('assignedSalesRepresentative', 'name email avatar')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(200).json({
      success: true,
      message: `Lead successfully moved to ${targetStageConfig.label}`,
      data: updatedLead
    });
  } catch (error) {
    next(error);
  }
};

exports.updatePipelineConfig = async (req, res, next) => {
  try {
    const { stages } = req.body;
    if (!stages || !Array.isArray(stages)) {
      return res.status(400).json({ success: false, message: 'Please provide an array of pipeline stages' });
    }

    const organizationId = req.organizationId;
    let config = await PipelineConfig.findOne({ organizationId });
    if (!config) {
      config = new PipelineConfig({ organizationId, stages });
    } else {
      config.stages = stages;
    }

    await config.save();

    res.status(200).json({
      success: true,
      message: 'Pipeline configuration updated successfully',
      data: config
    });
  } catch (error) {
    next(error);
  }
};


exports.getPipelineMetrics = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const config = await getOrCreatePipelineConfig(organizationId);

    const query = { organizationId };
    if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
      query.$or = [
        { assignedSalesRepresentative: req.user.id },
        { assignedTo: req.user.id },
        { assignedSalesRepresentative: null, assignedTo: null }
      ];
    }

    const leads = await Lead.find(query);

    let totalPipelineValue = 0;
    let wonRevenue = 0;
    let lostDealValue = 0;
    let weightedPipelineValue = 0;
    const stageBreakdown = {};

    config.stages.forEach(s => {
      stageBreakdown[s.key] = { label: s.label, count: 0, value: 0, weightedValue: 0 };
    });

    const uniqueIds = new Set();
    leads.forEach(lead => {
      const idStr = lead._id.toString();
      if (uniqueIds.has(idStr)) return;
      uniqueIds.add(idStr);

      const stage = lead.leadStatus || 'new';
      const val = lead.expectedDealValue || lead.value || 0;
      const stageConf = config.stages.find(s => s.key === stage);
      const prob = lead.probability !== undefined ? lead.probability : (stageConf ? stageConf.probability : 10);
      const weighted = val * (prob / 100);

      if (stage !== 'lost') {
        totalPipelineValue += val;
      }
      if (stage === 'won') {
        wonRevenue += val;
      } else if (stage === 'lost') {
        lostDealValue += val;
      } else {
        weightedPipelineValue += weighted;
      }

      if (!stageBreakdown[stage]) {
        stageBreakdown[stage] = { label: stage, count: 0, value: 0, weightedValue: 0 };
      }
      stageBreakdown[stage].count += 1;
      stageBreakdown[stage].value += val;
      stageBreakdown[stage].weightedValue += weighted;
    });

    const expectedRevenue = wonRevenue + weightedPipelineValue;
    const totalDeals = uniqueIds.size;
    const wonCount = stageBreakdown['won']?.count || 0;
    const conversionRate = totalDeals > 0 ? Number(((wonCount / totalDeals) * 100).toFixed(2)) : 0;

    res.status(200).json({
      success: true,
      data: {
        totalPipelineValue,
        wonRevenue,
        lostDealValue,
        weightedPipelineValue,
        expectedRevenue,
        conversionRate,
        totalDeals,
        stageBreakdown
      }
    });
  } catch (error) {
    next(error);
  }
};

