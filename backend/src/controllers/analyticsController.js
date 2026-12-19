const mongoose = require('mongoose');
const Lead = require('../models/Lead');
const Proposal = require('../models/Proposal');
const Task = require('../models/Task');
const User = require('../models/User');
const PipelineConfig = require('../models/PipelineConfig');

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

function buildFilterQuery(req) {
  const organizationId = req.organizationId;
  const query = { organizationId };

  if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
    query.$or = [
      { assignedSalesRepresentative: req.user.id },
      { assignedTo: req.user.id },
      { assignedSalesRepresentative: null, assignedTo: null }
    ];
  }

  const salesRep = req.query.salesRep || req.query.assignedSalesRepresentative || req.query.assignedTo;
  if (salesRep && mongoose.Types.ObjectId.isValid(salesRep)) {
    const repId = new mongoose.Types.ObjectId(salesRep);
    if (query.$or) {
      query.$and = [{ $or: query.$or }, { $or: [{ assignedSalesRepresentative: repId }, { assignedTo: repId }] }];
      delete query.$or;
    } else {
      query.$or = [{ assignedSalesRepresentative: repId }, { assignedTo: repId }];
    }
  }

  const leadSource = req.query.leadSource || req.query.source;
  if (leadSource) {
    query.leadSource = leadSource;
  }

  const stage = req.query.pipelineStage || req.query.stage || req.query.leadStatus;
  if (stage) {
    query.leadStatus = stage;
  }

  const { startDate, endDate } = req.query;
  if (startDate || endDate) {
    query.createdAt = {};
    if (startDate) query.createdAt.$gte = new Date(startDate);
    if (endDate) query.createdAt.$lte = new Date(endDate);
  }

  return query;
}

exports.getAnalyticsKPIs = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const baseQuery = buildFilterQuery(req);

    const totalLeads = await Lead.countDocuments(baseQuery);
    const newLeads = await Lead.countDocuments({ ...baseQuery, $or: [{ leadStatus: 'new' }, { status: 'new' }] });
    const qualifiedLeads = await Lead.countDocuments({
      ...baseQuery,
      $or: [{ leadStatus: 'qualified' }, { status: 'qualified' }, { probability: { $gte: 40 } }]
    });
    const convertedLeads = await Lead.countDocuments({
      ...baseQuery,
      $or: [{ isConverted: true }, { leadStatus: 'won' }]
    });
    const conversionPercentage = totalLeads > 0 ? Number(((convertedLeads / totalLeads) * 100).toFixed(2)) : 0;

    const pipelineLeads = await Lead.find({ ...baseQuery, leadStatus: { $ne: 'lost' } }).select('expectedDealValue value probability leadStatus');
    let totalPipelineValue = 0;
    let wonRevenue = 0;
    const uniqueDealIds = new Set();

    pipelineLeads.forEach(lead => {
      const idStr = lead._id.toString();
      if (uniqueDealIds.has(idStr)) return;
      uniqueDealIds.add(idStr);

      const val = lead.expectedDealValue || lead.value || 0;
      if (lead.leadStatus === 'won' || lead.isConverted) {
        wonRevenue += val;
      } else if (lead.leadStatus !== 'lost') {
        totalPipelineValue += val;
      }
    });

    const acceptedProposals = await Proposal.find({ organizationId, status: 'Accepted' });
    let proposalWonRevenue = 0;
    acceptedProposals.forEach(prop => { proposalWonRevenue += prop.finalAmount || 0; });
    const finalWonRevenue = Math.max(wonRevenue, proposalWonRevenue);

    const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const monthlyLeadsWon = await Lead.find({
      organizationId,
      $or: [{ leadStatus: 'won' }, { isConverted: true }],
      updatedAt: { $gte: startOfMonth }
    }).select('expectedDealValue value');
    
    let monthlyRevenue = 0;
    monthlyLeadsWon.forEach(l => { monthlyRevenue += l.expectedDealValue || l.value || 0; });

    const pendingProposals = await Proposal.countDocuments({ organizationId, status: { $in: ['Draft', 'Sent', 'Viewed'] } });
    const now = new Date();
    const overdueTasks = await Task.countDocuments({ organizationId, status: { $nin: ['completed', 'cancelled'] }, dueDate: { $lt: now } });

    res.status(200).json({
      success: true,
      data: {
        totalLeads,
        newLeads,
        qualifiedLeads,
        convertedLeads,
        conversionPercentage,
        totalPipelineValue,
        wonRevenue: finalWonRevenue,
        monthlyRevenue,
        pendingProposals,
        overdueTasks
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getAnalyticsCharts = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const baseQuery = buildFilterQuery(req);
    const config = await getOrCreatePipelineConfig(organizationId);

    const leadGenAggregation = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
          totalValue: { $sum: { $ifNull: ['$expectedDealValue', '$value', 0] } }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthNames = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyLeadGen = leadGenAggregation.map(item => ({
      name: `${monthNames[item._id.month]} ${item._id.year}`,
      leads: item.count,
      value: item.totalValue
    }));

    const revenueAggregation = await Lead.aggregate([
      {
        $match: {
          organizationId: new mongoose.Types.ObjectId(organizationId),
          $or: [{ leadStatus: 'won' }, { isConverted: true }]
        }
      },
      {
        $group: {
          _id: { year: { $year: '$updatedAt' }, month: { $month: '$updatedAt' } },
          revenue: { $sum: { $ifNull: ['$expectedDealValue', '$value', 0] } }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthlyRevenue = revenueAggregation.map(item => ({
      name: `${monthNames[item._id.month]} ${item._id.year}`,
      revenue: item.revenue
    }));

    const sourceAggregation = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: { $ifNull: ['$leadSource', '$source', 'website'] },
          count: { $sum: 1 },
          value: { $sum: { $ifNull: ['$expectedDealValue', '$value', 0] } }
        }
      }
    ]);

    const leadSourceDistribution = sourceAggregation.map(item => ({
      source: item._id,
      count: item.count,
      value: item.value
    }));

    const allLeads = await Lead.find(baseQuery);
    const funnelMap = {};
    config.stages.forEach(s => {
      funnelMap[s.key] = { stage: s.label, key: s.key, count: 0, value: 0 };
    });

    allLeads.forEach(lead => {
      const st = lead.leadStatus || 'new';
      const val = lead.expectedDealValue || lead.value || 0;
      if (!funnelMap[st]) {
        funnelMap[st] = { stage: st, key: st, count: 0, value: 0 };
      }
      funnelMap[st].count += 1;
      funnelMap[st].value += val;
    });

    const leadConversionFunnel = config.stages.map(s => funnelMap[s.key] || { stage: s.label, key: s.key, count: 0, value: 0 });
    const salesPipelineDistribution = leadConversionFunnel;

    let totalPipelineValue = 0;
    allLeads.forEach(l => {
      if (l.leadStatus !== 'won' && l.leadStatus !== 'lost') {
        totalPipelineValue += (l.expectedDealValue || l.value || 0);
      }
    });

    const repAggregation = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: { $ifNull: ['$assignedSalesRepresentative', '$assignedTo'] },
          totalLeads: { $sum: 1 },
          wonDeals: {
            $sum: {
              $cond: [{ $in: ['$leadStatus', ['won']] }, 1, 0]
            }
          },
          totalRevenue: {
            $sum: {
              $cond: [{ $in: ['$leadStatus', ['won']] }, { $ifNull: ['$expectedDealValue', '$value', 0] }, 0]
            }
          },
          pipelineValue: { $sum: { $ifNull: ['$expectedDealValue', '$value', 0] } }
        }
      }
    ]);

    const repIds = repAggregation.map(r => r._id).filter(id => id);
    const users = await User.find({ _id: { $in: repIds } }).select('name email');
    const userMap = {};
    users.forEach(u => { userMap[u._id.toString()] = u.name; });

    const salesRepPerformance = repAggregation.map(item => ({
      repId: item._id,
      name: item._id ? (userMap[item._id.toString()] || 'Sales Rep') : 'Unassigned',
      totalLeads: item.totalLeads,
      wonDeals: item.wonDeals,
      totalRevenue: item.totalRevenue,
      pipelineValue: item.pipelineValue,
      conversionRate: item.totalLeads > 0 ? Number(((item.wonDeals / item.totalLeads) * 100).toFixed(2)) : 0
    }));

    let wonDealsCount = 0;
    let lostDealsCount = 0;
    let wonDealsValue = 0;
    let lostDealsValue = 0;

    allLeads.forEach(l => {
      const val = l.expectedDealValue || l.value || 0;
      if (l.leadStatus === 'won' || l.isConverted) {
        wonDealsCount++;
        wonDealsValue += val;
      } else if (l.leadStatus === 'lost') {
        lostDealsCount++;
        lostDealsValue += val;
      }
    });

    const wonVersusLostDeals = [
      { name: 'Won', count: wonDealsCount, value: wonDealsValue },
      { name: 'Lost', count: lostDealsCount, value: lostDealsValue }
    ];

    const revenueForecasting = [
      { month: 'Current Month', projectedRevenue: monthlyRevenue[monthlyRevenue.length - 1]?.revenue || 0, weightedPipeline: totalPipelineValue * 0.4 },
      { month: 'Next Month (+1)', projectedRevenue: (monthlyRevenue[monthlyRevenue.length - 1]?.revenue || 0) * 1.15, weightedPipeline: totalPipelineValue * 0.35 },
      { month: 'In 2 Months (+2)', projectedRevenue: (monthlyRevenue[monthlyRevenue.length - 1]?.revenue || 0) * 1.3, weightedPipeline: totalPipelineValue * 0.25 }
    ];

    res.status(200).json({
      success: true,
      data: {
        monthlyLeadGen,
        monthlyRevenue,
        leadSourceDistribution,
        leadConversionFunnel,
        salesPipelineDistribution,
        salesRepPerformance,
        wonVersusLostDeals,
        revenueForecasting
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.downloadReport = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const { reportType = 'leads', format = 'csv' } = req.query;
    const baseQuery = buildFilterQuery(req);

    if (reportType === 'leads') {
      const leads = await Lead.find(baseQuery)
        .populate('assignedSalesRepresentative', 'name email')
        .sort({ createdAt: -1 });

      if (format === 'csv') {
        const header = 'Lead ID,Name,Company,Email,Phone,Status,Source,Priority,Expected Value,Assigned Rep,Created Date\n';
        const rows = leads.map(l => {
          const rep = l.assignedSalesRepresentative?.name || 'Unassigned';
          const comp = l.companyName || l.company || '';
          return `"${l._id}","${l.name}","${comp}","${l.email || ''}","${l.phone || ''}","${l.leadStatus || ''}","${l.leadSource || ''}","${l.priority || ''}","${l.expectedDealValue || l.value || 0}","${rep}","${l.createdAt.toISOString()}"`;
        }).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=lead_report.csv');
        return res.status(200).send(header + rows);
      }
      return res.status(200).json({ success: true, count: leads.length, data: leads });
    }

    if (reportType === 'revenue') {
      const wonLeads = await Lead.find({ ...baseQuery, $or: [{ leadStatus: 'won' }, { isConverted: true }] })
        .populate('assignedSalesRepresentative', 'name email')
        .sort({ updatedAt: -1 });

      if (format === 'csv') {
        const header = 'Lead ID,Name,Company,Won Revenue,Assigned Rep,Won Date\n';
        const rows = wonLeads.map(l => {
          const rep = l.assignedSalesRepresentative?.name || 'Unassigned';
          const comp = l.companyName || l.company || '';
          return `"${l._id}","${l.name}","${comp}","${l.expectedDealValue || l.value || 0}","${rep}","${l.updatedAt.toISOString()}"`;
        }).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=revenue_report.csv');
        return res.status(200).send(header + rows);
      }
      return res.status(200).json({ success: true, count: wonLeads.length, data: wonLeads });
    }

    if (reportType === 'pipeline') {
      const pipelineLeads = await Lead.find({ ...baseQuery, leadStatus: { $nin: ['won', 'lost'] } })
        .populate('assignedSalesRepresentative', 'name email')
        .sort({ expectedDealValue: -1 });

      if (format === 'csv') {
        const header = 'Lead ID,Name,Company,Stage,Probability,Expected Value,Assigned Rep\n';
        const rows = pipelineLeads.map(l => {
          const rep = l.assignedSalesRepresentative?.name || 'Unassigned';
          const comp = l.companyName || l.company || '';
          return `"${l._id}","${l.name}","${comp}","${l.leadStatus}","${l.probability || 0}%","${l.expectedDealValue || l.value || 0}","${rep}"`;
        }).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=pipeline_report.csv');
        return res.status(200).send(header + rows);
      }
      return res.status(200).json({ success: true, count: pipelineLeads.length, data: pipelineLeads });
    }

    if (reportType === 'tasks') {
      const tasks = await Task.find({ organizationId })
        .populate('assignedTo', 'name email')
        .populate('relatedLead', 'name companyName')
        .sort({ dueDate: 1 });

      if (format === 'csv') {
        const header = 'Task ID,Title,Type,Status,Priority,Due Date,Assigned User,Related Lead\n';
        const rows = tasks.map(t => {
          const assignee = t.assignedTo?.name || 'Unassigned';
          const leadName = t.relatedLead?.name || '';
          return `"${t._id}","${t.title}","${t.taskType}","${t.status}","${t.priority}","${t.dueDate ? t.dueDate.toISOString() : ''}","${assignee}","${leadName}"`;
        }).join('\n');

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=revenue_report.csv');
        return res.status(200).send(header + rows);
      }
      return res.status(200).json({ success: true, count: tasks.length, data: tasks });
    }

    const salesReps = await User.find({ organizationId, role: { $in: ['SALES_REP', 'sales_manager', 'ORG_ADMIN', 'sales_rep', 'manager', 'admin'] } });
    const performanceData = [];
    for (const rep of salesReps) {
      const leadCount = await Lead.countDocuments({ organizationId, $or: [{ assignedSalesRepresentative: rep._id }, { assignedTo: rep._id }] });
      const wonCount = await Lead.countDocuments({ organizationId, $or: [{ assignedSalesRepresentative: rep._id }, { assignedTo: rep._id }], leadStatus: 'won' });
      performanceData.push({
        repId: rep._id,
        name: rep.name,
        email: rep.email,
        role: rep.role,
        assignedLeads: leadCount,
        wonDeals: wonCount,
        conversionRate: leadCount > 0 ? Number(((wonCount / leadCount) * 100).toFixed(2)) : 0
      });
    }

    if (format === 'csv') {
      const header = 'Rep ID,Name,Email,Role,Assigned Leads,Won Deals,Conversion Rate\n';
      const rows = performanceData.map(p => {
        return `"${p.repId}","${p.name}","${p.email}","${p.role}","${p.assignedLeads}","${p.wonDeals}","${p.conversionRate}%"`;
      }).join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=sales_performance_report.csv');
      return res.status(200).send(header + rows);
    }

    res.status(200).json({ success: true, data: performanceData });
  } catch (error) {
    next(error);
  }
};
