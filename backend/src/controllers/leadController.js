const { triggerWorkflows } = require('../services/workflowExecutionEngine');

const Lead = require('../models/Lead');
const User = require('../models/User');

const normalizeEmail = (email) => (email ? email.trim().toLowerCase() : '');
const normalizePhone = (phone) => (phone ? phone.replace(/\D/g, '') : '');

exports.getLeads = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const startIndex = (page - 1) * limit;

    const query = { organizationId: req.organizationId };

    if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
      query.$or = [
        { assignedSalesRepresentative: req.user.id },
        { assignedTo: req.user.id },
        { assignedSalesRepresentative: null, assignedTo: null }
      ];
    }

    const statusFilter = req.query.leadStatus || req.query.status;
    if (statusFilter) {
      query.$and = query.$and || [];
      query.$and.push({ $or: [{ leadStatus: statusFilter }, { status: statusFilter }] });
    }

    const sourceFilter = req.query.leadSource || req.query.source;
    if (sourceFilter) {
      query.$and = query.$and || [];
      query.$and.push({ $or: [{ leadSource: sourceFilter }, { source: sourceFilter }] });
    }

    if (req.query.priority) {
      query.priority = req.query.priority;
    }

    const ownerFilter = req.query.owner || req.query.assignedSalesRepresentative || req.query.assignedTo;
    if (ownerFilter) {
      query.$and = query.$and || [];
      query.$and.push({ $or: [{ assignedSalesRepresentative: ownerFilter }, { assignedTo: ownerFilter }] });
    }

    if (req.query.startDate || req.query.endDate || req.query.date) {
      query.createdAt = {};
      if (req.query.startDate) query.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) query.createdAt.$lte = new Date(req.query.endDate);
      if (req.query.date) {
        const start = new Date(req.query.date);
        start.setHours(0, 0, 0, 0);
        const end = new Date(req.query.date);
        end.setHours(23, 59, 59, 999);
        query.createdAt = { $gte: start, $lte: end };
      }
    }

    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      const searchOr = [
        { name: searchRegex },
        { email: searchRegex },
        { normalizedEmail: searchRegex },
        { companyName: searchRegex },
        { company: searchRegex },
        { phone: searchRegex },
        { normalizedPhone: searchRegex }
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

    let sortObj = { createdAt: -1 };
    if (req.query.sortBy) {
      const sortField = req.query.sortBy;
      const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;
      if (sortField === 'name') sortObj = { name: sortOrder };
      else if (sortField === 'expectedDealValue' || sortField === 'value') sortObj = { expectedDealValue: sortOrder, value: sortOrder };
      else if (sortField === 'createdAt') sortObj = { createdAt: sortOrder };
      else if (sortField === 'priority') sortObj = { priority: sortOrder };
    }

    const total = await Lead.countDocuments(query);
    const leads = await Lead.find(query)
      .populate('assignedSalesRepresentative', 'name email avatar')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .sort(sortObj)
      .skip(startIndex)
      .limit(limit);

    res.status(200).json({
      success: true,
      count: leads.length,
      pagination: { total, page, pages: Math.ceil(total / limit) || 1, limit },
      data: leads
    });
  } catch (error) {
    next(error);
  }
};

exports.getLead = async (req, res, next) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, organizationId: req.organizationId })
      .populate('assignedSalesRepresentative', 'name email avatar')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('notes.createdBy', 'name email avatar')
      .populate('activityHistory.performedBy', 'name email');

    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
      const assignedId = lead.assignedSalesRepresentative?._id?.toString() || lead.assignedTo?._id?.toString() || lead.assignedSalesRepresentative?.toString() || lead.assignedTo?.toString();
      if (assignedId && assignedId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied to this lead record' });
      }
    }

    res.status(200).json({ success: true, data: lead });
  } catch (error) {
    next(error);
  }
};

exports.getLeadSources = async (req, res, next) => {
  try {
    const defaultSources = [
      { id: 'website', name: 'Website' },
      { id: 'referral', name: 'Referral' },
      { id: 'linkedin', name: 'LinkedIn' },
      { id: 'cold_outreach', name: 'Cold Outreach' },
      { id: 'advertisement', name: 'Advertisement' },
      { id: 'event', name: 'Event' },
      { id: 'partner', name: 'Partner' },
      { id: 'other', name: 'Other' }
    ];
    res.status(200).json({ success: true, data: defaultSources });
  } catch (error) {
    next(error);
  }
};

exports.exportLeads = async (req, res, next) => {
  try {
    const query = { organizationId: req.organizationId };
    if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
      query.$or = [{ assignedSalesRepresentative: req.user.id }, { assignedTo: req.user.id }];
    }
    const statusFilter = req.query.leadStatus || req.query.status;
    if (statusFilter) query.leadStatus = statusFilter;
    const sourceFilter = req.query.leadSource || req.query.source;
    if (sourceFilter) query.leadSource = sourceFilter;
    if (req.query.priority) query.priority = req.query.priority;

    const leads = await Lead.find(query)
      .populate('assignedSalesRepresentative', 'name email')
      .populate('assignedTo', 'name email')
      .sort({ createdAt: -1 });

    const format = req.query.format || 'json';
    if (format === 'csv') {
      let csvHeader = 'ID,Name,Company,Email,Phone,Status,Source,Priority,Expected Deal Value,Assigned Rep,Created At\n';
      let csvRows = leads.map(l => {
        const repName = l.assignedSalesRepresentative?.name || l.assignedTo?.name || 'Unassigned';
        const comp = l.companyName || l.company || '';
        return `"${l._id}","${l.name}","${comp}","${l.email || ''}","${l.phone || ''}","${l.leadStatus || l.status}","${l.leadSource || l.source}","${l.priority || 'medium'}","${l.expectedDealValue || l.value || 0}","${repName}","${l.createdAt.toISOString()}"`;
      }).join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=leads_export.csv');
      return res.status(200).send(csvHeader + csvRows);
    }

    res.status(200).json({ success: true, count: leads.length, data: leads });
  } catch (error) {
    next(error);
  }
};

exports.importLeads = async (req, res, next) => {
  try {
    const { leads: rawLeads } = req.body;
    if (!rawLeads || !Array.isArray(rawLeads) || rawLeads.length === 0) {
      return res.status(400).json({ success: false, message: 'Please provide an array of leads to import' });
    }

    let successCount = 0;
    let failureCount = 0;
    const successRecords = [];
    const failureRecords = [];

    for (let i = 0; i < rawLeads.length; i++) {
      const item = rawLeads[i];
      const name = item.name || item.leadName;
      const email = item.email;
      const phone = item.phone;
      const company = item.companyName || item.company;

      if (!name) {
        failureCount++;
        failureRecords.push({ row: i + 1, item, error: 'Lead name is required' });
        continue;
      }

      const nEmail = normalizeEmail(email);
      const nPhone = normalizePhone(phone);

      let duplicateMatch = null;
      if (nEmail || nPhone) {
        const dupQuery = { organizationId: req.organizationId, $or: [] };
        if (nEmail) dupQuery.$or.push({ normalizedEmail: nEmail });
        if (nPhone) dupQuery.$or.push({ normalizedPhone: nPhone });
        duplicateMatch = await Lead.findOne(dupQuery);
      }

      if (duplicateMatch) {
        failureCount++;
        failureRecords.push({
          row: i + 1,
          item,
          error: 'Duplicate lead found with matching email or phone in organization'
        });
        continue;
      }

      try {
        const newLead = await Lead.create({
          organizationId: req.organizationId,
          name,
          companyName: company || '',
          company: company || '',
          email: email || '',
          normalizedEmail: nEmail,
          phone: phone || '',
          normalizedPhone: nPhone,
          alternatePhone: item.alternatePhone || '',
          website: item.website || '',
          industry: item.industry || '',
          designation: item.designation || '',
          leadSource: item.leadSource || item.source || 'website',
          source: item.leadSource || item.source || 'website',
          leadStatus: item.leadStatus || item.status || 'new',
          status: item.leadStatus || item.status || 'new',
          interestedProductService: item.interestedProductService || '',
          expectedDealValue: parseFloat(item.expectedDealValue || item.value || 0),
          value: parseFloat(item.expectedDealValue || item.value || 0),
          priority: item.priority || 'medium',
          assignedSalesRepresentative: req.user.id,
          assignedTo: req.user.id,
          tags: item.tags ? (Array.isArray(item.tags) ? item.tags : item.tags.split(',').map(t => t.trim())) : [],
          createdBy: req.user.id,
          activityHistory: [{
            action: 'IMPORTED',
            details: `Imported via bulk import by ${req.user.name}`,
            performedBy: req.user.id,
            timestamp: new Date()
          }]
        });
        successCount++;
        successRecords.push({ row: i + 1, id: newLead._id, name: newLead.name });
      } catch (err) {
        failureCount++;
        failureRecords.push({ row: i + 1, item, error: err.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `Import completed. Success: ${successCount}, Failures: ${failureCount}`,
      report: {
        totalProcessed: rawLeads.length,
        successCount,
        failureCount,
        successRecords,
        failureRecords
      }
    });
  } catch (error) {
    next(error);
  }
};
exports.createLead = async (req, res, next) => {
  let createdLeadId = null;
  try {
    const {
      name, companyName, company, email, phone, alternatePhone, website, industry, designation,
      leadSource, source, leadStatus, status, interestedProductService, expectedDealValue, value,
      probability, expectedClosingDate, priority, assignedSalesRepresentative, assignedTo, tags, address, notes
    } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: 'Lead name is required' });
    }

    // Validate expectedDealValue
    const rawValue = expectedDealValue !== undefined ? expectedDealValue : value;
    let finalValue = 0;
    if (rawValue !== undefined && rawValue !== null && rawValue !== '') {
      finalValue = Number(rawValue);
      if (isNaN(finalValue) || finalValue < 0) {
        return res.status(400).json({ success: false, message: 'Expected deal value must be a valid non-negative number' });
      }
    }

    // Validate probability
    let finalProbability = 10;
    if (probability !== undefined && probability !== null && probability !== '') {
      finalProbability = Number(probability);
      if (isNaN(finalProbability) || finalProbability < 0 || finalProbability > 100) {
        return res.status(400).json({ success: false, message: 'Probability must be a number between 0 and 100' });
      }
    }

    // Validate expectedClosingDate
    let finalClosingDate = null;
    if (expectedClosingDate !== undefined && expectedClosingDate !== null && expectedClosingDate !== '') {
      const parsedDate = new Date(expectedClosingDate);
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({ success: false, message: 'Expected closing date must be a valid date' });
      }
      finalClosingDate = parsedDate;
    }

    // Validate assignedSalesRepresentative / assignedTo organization scoping
    const assigneeInput = assignedSalesRepresentative || assignedTo;
    let finalAssigned = req.user.id;
    if (assigneeInput) {
      const assigneeUser = await User.findOne({ _id: assigneeInput, organizationId: req.organizationId });
      if (!assigneeUser) {
        return res.status(400).json({ success: false, message: 'Assigned sales representative does not exist or does not belong to your organization' });
      }
      finalAssigned = assigneeUser._id;
    }

    const nEmail = normalizeEmail(email);
    const nPhone = normalizePhone(phone);

    let duplicateMatch = null;
    if (nEmail || nPhone) {
      const duplicateQuery = { organizationId: req.organizationId, $or: [] };
      if (nEmail) duplicateQuery.$or.push({ normalizedEmail: nEmail });
      if (nPhone) duplicateQuery.$or.push({ normalizedPhone: nPhone });
      duplicateMatch = await Lead.findOne(duplicateQuery);
    }

    if (duplicateMatch && !req.body.forceCreate) {
      return res.status(409).json({
        success: false,
        isDuplicate: true,
        message: 'Duplicate lead detected with matching email or phone number in this organization.',
        existingLead: {
          id: duplicateMatch._id,
          name: duplicateMatch.name,
          email: duplicateMatch.email,
          phone: duplicateMatch.phone,
          companyName: duplicateMatch.companyName || duplicateMatch.company,
          createdAt: duplicateMatch.createdAt
        }
      });
    }

    const finalCompany = companyName || company || '';
    const finalStatus = leadStatus || status || 'new';
    const finalSource = leadSource || source || 'website';

    const leadData = {
      organizationId: req.organizationId,
      name,
      companyName: finalCompany,
      company: finalCompany,
      email,
      normalizedEmail: nEmail,
      phone,
      normalizedPhone: nPhone,
      alternatePhone,
      website,
      industry,
      designation,
      leadSource: finalSource,
      source: finalSource,
      leadStatus: finalStatus,
      status: finalStatus,
      interestedProductService,
      expectedDealValue: finalValue,
      value: finalValue,
      probability: finalProbability,
      expectedClosingDate: finalClosingDate,
      priority: priority || 'medium',
      assignedSalesRepresentative: finalAssigned,
      assignedTo: finalAssigned,
      tags: tags || [],
      address: address || {},
      createdBy: req.user.id,
      activityHistory: [{
        action: 'CREATED',
        details: `Lead created by ${req.user.name}`,
        performedBy: req.user.id,
        timestamp: new Date()
      }]
    };

    if (notes && Array.isArray(notes) && notes.length > 0) {
      leadData.notes = notes.map(n => ({
        content: typeof n === 'string' ? n : n.content,
        createdBy: req.user.id,
        createdAt: new Date()
      }));
    } else if (req.body.initialNote) {
      leadData.notes = [{
        content: req.body.initialNote,
        createdBy: req.user.id,
        createdAt: new Date()
      }];
    }

    const lead = await Lead.create(leadData);
    createdLeadId = lead._id;

    // Trigger workflows for Lead Created
    try {
      await triggerWorkflows('LEAD_CREATED', req.organizationId, lead._id);
    } catch (workflowErr) {
      console.error('Workflow execution error for LEAD_CREATED:', workflowErr);
    }

    const populatedLead = await Lead.findById(lead._id)
      .populate('assignedSalesRepresentative', 'name email avatar')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email');

    res.status(201).json({ success: true, message: 'Lead created successfully', data: populatedLead });
  } catch (error) {
    next(error);
  }
};


exports.updateLead = async (req, res, next) => {
  try {
    let lead = await Lead.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    if (['SALES_REP', 'sales_rep'].includes(req.user.role)) {
      const assignedId = lead.assignedSalesRepresentative?.toString() || lead.assignedTo?.toString();
      if (assignedId && assignedId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Not authorized to modify this lead' });
      }
    }

    const updates = req.body;
    if (updates.name !== undefined) lead.name = updates.name;
    if (updates.companyName !== undefined || updates.company !== undefined) {
      const comp = updates.companyName || updates.company;
      lead.companyName = comp;
      lead.company = comp;
    }
    if (updates.email !== undefined) {
      lead.email = updates.email;
      lead.normalizedEmail = normalizeEmail(updates.email);
    }
    if (updates.phone !== undefined) {
      lead.phone = updates.phone;
      lead.normalizedPhone = normalizePhone(updates.phone);
    }
    if (updates.alternatePhone !== undefined) lead.alternatePhone = updates.alternatePhone;
    if (updates.website !== undefined) lead.website = updates.website;
    if (updates.industry !== undefined) lead.industry = updates.industry;
    if (updates.designation !== undefined) lead.designation = updates.designation;
    if (updates.leadSource !== undefined || updates.source !== undefined) {
      const src = updates.leadSource || updates.source;
      lead.leadSource = src;
      lead.source = src;
    }
    if (updates.leadStatus !== undefined || updates.status !== undefined) {
      const st = updates.leadStatus || updates.status;
      if (st !== lead.leadStatus) {
        lead.activityHistory.push({
          action: 'STATUS_CHANGED',
          details: `Status changed from ${lead.leadStatus} to ${st} by ${req.user.name}`,
          performedBy: req.user.id,
          timestamp: new Date()
        });
      }
      lead.leadStatus = st;
      lead.status = st;
      if (['won', 'contacted', 'qualified'].includes(st)) {
        lead.lastContactedDate = new Date();
      }
    }
    if (updates.interestedProductService !== undefined) lead.interestedProductService = updates.interestedProductService;
    if (updates.expectedDealValue !== undefined || updates.value !== undefined) {
      const val = updates.expectedDealValue !== undefined ? updates.expectedDealValue : updates.value;
      lead.expectedDealValue = val;
      lead.value = val;
    }
    if (updates.probability !== undefined) {
      const prob = Number(updates.probability);
      if (isNaN(prob) || prob < 0 || prob > 100) {
        return res.status(400).json({ success: false, message: 'Probability must be a number between 0 and 100' });
      }
      lead.probability = prob;
    }
    if (updates.expectedClosingDate !== undefined) {
      if (updates.expectedClosingDate === null || updates.expectedClosingDate === '') {
        lead.expectedClosingDate = null;
      } else {
        const parsedDate = new Date(updates.expectedClosingDate);
        if (isNaN(parsedDate.getTime())) {
          return res.status(400).json({ success: false, message: 'Expected closing date must be a valid date' });
        }
        lead.expectedClosingDate = parsedDate;
      }
    }
    if (updates.priority !== undefined) lead.priority = updates.priority;

    const newAssignee = updates.assignedSalesRepresentative || updates.assignedTo;
    if (newAssignee) {
      const assigneeUser = await User.findOne({ _id: newAssignee, organizationId: req.organizationId });
      if (!assigneeUser) {
        return res.status(400).json({ success: false, message: 'Assigned user does not belong to this organization' });
      }
      const oldAssignee = lead.assignedSalesRepresentative?.toString() || lead.assignedTo?.toString();
      if (oldAssignee !== newAssignee.toString()) {
        lead.activityHistory.push({
          action: 'ASSIGNED',
          details: `Lead assigned to ${assigneeUser.name} by ${req.user.name}`,
          performedBy: req.user.id,
          timestamp: new Date()
        });
      }
      lead.assignedSalesRepresentative = newAssignee;
      lead.assignedTo = newAssignee;
    }

    if (updates.tags !== undefined) lead.tags = updates.tags;
    if (updates.address !== undefined) lead.address = { ...lead.address, ...updates.address };
    if (updates.lastContactedDate !== undefined) lead.lastContactedDate = new Date(updates.lastContactedDate);

    lead.activityHistory.push({
      action: 'UPDATED',
      details: `Lead updated by ${req.user.name}`,
      performedBy: req.user.id,
      timestamp: new Date()
    });


    // Trigger workflow events based on update type
    try {
      await triggerWorkflows('LEAD_UPDATED', req.organizationId, lead._id);
      if (updates.leadStatus || updates.status) {
        await triggerWorkflows('LEAD_STAGE_CHANGED', req.organizationId, lead._id);
      }
      if (updates.assignedSalesRepresentative || updates.assignedTo) {
        await triggerWorkflows('LEAD_ASSIGNED', req.organizationId, lead._id);
      }
      if (updates.priority) {
        await triggerWorkflows('LEAD_SCORE_CHANGED', req.organizationId, lead._id);
      }
    } catch (workflowErr) {
      console.error('Workflow execution error for lead update:', workflowErr);
    }

    await lead.save();
    lead = await Lead.findById(lead._id)
      .populate('assignedSalesRepresentative', 'name email avatar')
      .populate('assignedTo', 'name email avatar')
      .populate('createdBy', 'name email')
      .populate('notes.createdBy', 'name email avatar');

    res.status(200).json({ success: true, message: 'Lead updated successfully', data: lead });
  } catch (error) {
    next(error);
  }
};

exports.deleteLead = async (req, res, next) => {
  try {
    const lead = await Lead.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    const allowedRoles = ['SUPER_ADMIN', 'ORG_ADMIN', 'SALES_MANAGER', 'owner', 'admin', 'manager'];
    if (!allowedRoles.includes(req.user.role) && lead.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this lead' });
    }
    await Lead.findByIdAndDelete(lead._id);
    res.status(200).json({ success: true, message: 'Lead deleted successfully' });
  } catch (error) {
    next(error);
  }
};

exports.assignLead = async (req, res, next) => {
  try {
    const { assignedSalesRepresentative, assignedTo } = req.body;
    const assigneeId = assignedSalesRepresentative || assignedTo;
    if (!assigneeId) {
      return res.status(400).json({ success: false, message: 'Assigned sales representative ID is required' });
    }
    const assigneeUser = await User.findOne({ _id: assigneeId, organizationId: req.organizationId });
    if (!assigneeUser) {
      return res.status(404).json({ success: false, message: 'Sales representative not found in your organization' });
    }
    const lead = await Lead.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    lead.assignedSalesRepresentative = assigneeId;
    lead.assignedTo = assigneeId;
    lead.activityHistory.push({
      action: 'ASSIGNED',
      details: `Lead assigned/reassigned to ${assigneeUser.name} by ${req.user.name}`,
      performedBy: req.user.id,
      timestamp: new Date()
    });
    await lead.save();
    const updatedLead = await Lead.findById(lead._id)
      .populate('assignedSalesRepresentative', 'name email avatar')
      .populate('assignedTo', 'name email avatar');

    res.status(200).json({ success: true, message: `Lead successfully assigned to ${assigneeUser.name}`, data: updatedLead });
  } catch (error) {
    next(error);
  }
};

exports.addNote = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ success: false, message: 'Note content is required' });
    }
    const lead = await Lead.findOne({ _id: req.params.id, organizationId: req.organizationId });
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    lead.notes.push({ content, createdBy: req.user.id, createdAt: new Date() });
    lead.activityHistory.push({
      action: 'NOTE_ADDED',
      details: `Note added by ${req.user.name}`,
      performedBy: req.user.id,
      timestamp: new Date()
    });
    await lead.save();
    const updatedLead = await Lead.findById(lead._id).populate('notes.createdBy', 'name email avatar');
    res.status(201).json({ success: true, message: 'Note added successfully', data: updatedLead.notes });
  } catch (error) {
    next(error);
  }
};

