const Proposal = require('../models/Proposal');
const ProposalActivity = require('../models/ProposalActivity');
const Lead = require('../models/Lead');
const Organization = require('../models/Organization');
const crypto = require('crypto');
const PDFDocument = require('pdfkit');

const calculateProposalTotals = (items = []) => {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;

  const calculatedItems = items.map(item => {
    const unitPrice = Number(item.unitPrice) || 0;
    const quantity = Number(item.quantity) || 1;
    const grossItemTotal = unitPrice * quantity;

    let itemDiscount = 0;
    const discountValue = Number(item.discountValue) || 0;
    if (item.discountType === 'fixed') {
      itemDiscount = discountValue;
    } else {
      itemDiscount = (grossItemTotal * discountValue) / 100;
    }
    itemDiscount = Math.max(0, Math.min(itemDiscount, grossItemTotal));

    const itemSubtotal = grossItemTotal - itemDiscount;
    const taxRate = Number(item.taxRate) || 0;
    const itemTaxAmount = (itemSubtotal * taxRate) / 100;
    const itemTotal = itemSubtotal + itemTaxAmount;

    subtotal += itemSubtotal;
    totalDiscount += itemDiscount;
    totalTax += itemTaxAmount;

    return {
      ...item,
      subtotal: Number(itemSubtotal.toFixed(2)),
      taxAmount: Number(itemTaxAmount.toFixed(2)),
      total: Number(itemTotal.toFixed(2))
    };
  });

  const finalAmount = subtotal + totalTax;

  return {
    items: calculatedItems,
    subtotal: Number(subtotal.toFixed(2)),
    totalDiscount: Number(totalDiscount.toFixed(2)),
    totalTax: Number(totalTax.toFixed(2)),
    finalAmount: Number(finalAmount.toFixed(2))
  };
};

const createProposal = async (req, res, next) => {
  try {
    const { title, proposalNumber, linkTo, leadId, customerId, items, validityDate, termsAndConditions } = req.body;
    const organizationId = req.organizationId;

    if (!title || !validityDate || !items || !items.length) {
      return res.status(400).json({ success: false, message: 'Please provide title, validity date, and items' });
    }

    if (leadId) {
      const lead = await Lead.findOne({ _id: leadId, organizationId });
      if (!lead) return res.status(400).json({ success: false, message: 'Lead not found' });
    }

    let propNum = proposalNumber;
    if (!propNum) {
      const count = await Proposal.countDocuments({ organizationId });
      propNum = `PROP-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
    }

    const calculated = calculateProposalTotals(items);
    const publicToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const proposal = await Proposal.create({
      organizationId,
      proposalNumber: propNum,
      title,
      linkTo: linkTo || 'Lead',
      leadId: leadId || null,
      customerId: customerId || null,
      items: calculated.items,
      subtotal: calculated.subtotal,
      totalDiscount: calculated.totalDiscount,
      totalTax: calculated.totalTax,
      finalAmount: calculated.finalAmount,
      validityDate,
      termsAndConditions: termsAndConditions || 'Standard terms apply.',
      status: 'Draft',
      publicToken,
      tokenExpiresAt,
      createdBy: req.user._id
    });

    await ProposalActivity.create({
      organizationId,
      proposalId: proposal._id,
      action: 'CREATED',
      details: `Proposal ${proposal.proposalNumber} created`,
      performedBy: req.user._id
    });

    res.status(201).json({ success: true, data: proposal });
  } catch (error) {
    next(error);
  }
};

const getProposals = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const { status, leadId, search } = req.query;
    let query = { organizationId };
    if (status) query.status = status;
    if (leadId) query.leadId = leadId;
    if (search) {
      query.$or = [
        { proposalNumber: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } }
      ];
    }
    const proposals = await Proposal.find(query).populate('leadId', 'name companyName email phone').sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: proposals.length, data: proposals });
  } catch (error) {
    next(error);
  }
};

const getProposalById = async (req, res, next) => {
  try {
    const proposal = await Proposal.findOne({ _id: req.params.id, organizationId: req.organizationId })
      .populate('leadId', 'name companyName email phone address')
      .populate('createdBy', 'name email')
      .populate('parentProposalId', 'proposalNumber version');

    if (!proposal) return res.status(404).json({ success: false, message: 'Proposal not found' });

    const activities = await ProposalActivity.find({ proposalId: proposal._id, organizationId: req.organizationId })
      .populate('performedBy', 'name email')
      .sort({ timestamp: -1 });

    res.status(200).json({ success: true, data: { proposal, activities } });
  } catch (error) {
    next(error);
  }
};


const updateProposal = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    let proposal = await Proposal.findOne({ _id: req.params.id, organizationId });
    if (!proposal) return res.status(404).json({ success: false, message: 'Proposal not found' });

    if (proposal.status === 'Accepted' || proposal.status === 'Rejected') {
      return res.status(400).json({ success: false, message: 'Cannot edit accepted or rejected proposals. Create a new version.' });
    }

    const { title, leadId, customerId, items, validityDate, termsAndConditions, status } = req.body;
    if (title) proposal.title = title;
    if (leadId !== undefined) proposal.leadId = leadId;
    if (customerId !== undefined) proposal.customerId = customerId;
    if (validityDate) proposal.validityDate = validityDate;
    if (termsAndConditions !== undefined) proposal.termsAndConditions = termsAndConditions;
    if (status) proposal.status = status;

    if (items && Array.isArray(items)) {
      const calculated = calculateProposalTotals(items);
      proposal.items = calculated.items;
      proposal.subtotal = calculated.subtotal;
      proposal.totalDiscount = calculated.totalDiscount;
      proposal.totalTax = calculated.totalTax;
      proposal.finalAmount = calculated.finalAmount;
    }

    await proposal.save();

    await ProposalActivity.create({
      organizationId,
      proposalId: proposal._id,
      action: 'UPDATED',
      details: `Proposal updated by ${req.user.name}`,
      performedBy: req.user._id
    });

    res.status(200).json({ success: true, data: proposal });
  } catch (error) {
    next(error);
  }
};

const createProposalVersion = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const sourceProposal = await Proposal.findOne({ _id: req.params.id, organizationId });
    if (!sourceProposal) return res.status(404).json({ success: false, message: 'Source proposal not found' });

    const newVersionNum = sourceProposal.version + 1;
    const newProposalNumber = `${sourceProposal.proposalNumber.split('-v')[0]}-v${newVersionNum}`;
    const publicToken = crypto.randomBytes(32).toString('hex');
    const tokenExpiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    const newProposal = await Proposal.create({
      organizationId,
      proposalNumber: newProposalNumber,
      title: `${sourceProposal.title} (v${newVersionNum})`,
      version: newVersionNum,
      parentProposalId: sourceProposal._id,
      linkTo: sourceProposal.linkTo,
      leadId: sourceProposal.leadId,
      customerId: sourceProposal.customerId,
      items: sourceProposal.items,
      subtotal: sourceProposal.subtotal,
      totalDiscount: sourceProposal.totalDiscount,
      totalTax: sourceProposal.totalTax,
      finalAmount: sourceProposal.finalAmount,
      validityDate: sourceProposal.validityDate,
      termsAndConditions: sourceProposal.termsAndConditions,
      status: 'Draft',
      publicToken,
      tokenExpiresAt,
      createdBy: req.user._id
    });

    await ProposalActivity.create({
      organizationId,
      proposalId: newProposal._id,
      action: 'VERSION_CREATED',
      details: `Created version v${newVersionNum}`,
      performedBy: req.user._id
    });

    res.status(201).json({ success: true, data: newProposal });
  } catch (error) {
    next(error);
  }
};

const sendProposal = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const proposal = await Proposal.findOne({ _id: req.params.id, organizationId });
    if (!proposal) return res.status(404).json({ success: false, message: 'Proposal not found' });

    proposal.status = 'Sent';
    proposal.sentAt = new Date();
    await proposal.save();

    await ProposalActivity.create({
      organizationId,
      proposalId: proposal._id,
      action: 'SENT',
      details: `Proposal sent to client`,
      performedBy: req.user._id
    });

    res.status(200).json({ success: true, data: proposal, message: 'Proposal marked as sent' });
  } catch (error) {
    next(error);
  }
};

const generateProposalPDF = async (req, res, next) => {
  try {
    const organizationId = req.organizationId;
    const proposal = await Proposal.findOne({ _id: req.params.id, organizationId })
      .populate('leadId', 'name companyName email phone address')
      .populate('createdBy', 'name email');

    if (!proposal) return res.status(404).json({ success: false, message: 'Proposal not found' });

    const organization = await Organization.findById(organizationId);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Proposal-${proposal.proposalNumber}.pdf`);

    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    doc.pipe(res);

    doc.fontSize(22).fillColor('#1E3A8A').text(organization?.name || 'LeadPilot', { align: 'left' });
    doc.fontSize(10).fillColor('#6B7280').text(organization?.address || '', { align: 'left' });

    doc.moveDown();
    doc.fontSize(18).fillColor('#111827').text('PROPOSAL / QUOTATION', { align: 'right' });
    doc.fontSize(10).fillColor('#4B5563');
    doc.text(`Proposal #: ${proposal.proposalNumber}`, { align: 'right' });
    doc.text(`Date: ${new Date(proposal.createdAt).toLocaleDateString()}`, { align: 'right' });
    doc.text(`Valid Until: ${new Date(proposal.validityDate).toLocaleDateString()}`, { align: 'right' });

    doc.moveDown(2);
    doc.fontSize(12).fillColor('#1E3A8A').text('PREPARED FOR:');
    doc.fontSize(10).fillColor('#111827');
    doc.text(`Name: ${proposal.leadId?.name || proposal.customerId || 'Client'}`);
    if (proposal.leadId?.companyName) doc.text(`Company: ${proposal.leadId.companyName}`);
    doc.text(`Email: ${proposal.leadId?.email || 'N/A'}`);

    doc.moveDown(2);
    doc.fontSize(14).fillColor('#1F2937').text(`Subject: ${proposal.title}`);
    doc.moveDown();

    const tableTop = doc.y;
    doc.rect(50, tableTop, 495, 20).fill('#F3F4F6');
    doc.fontSize(10).fillColor('#374151');
    doc.text('Description', 60, tableTop + 5, { width: 220 });
    doc.text('Qty', 290, tableTop + 5, { width: 40, align: 'right' });
    doc.text('Unit Price', 340, tableTop + 5, { width: 70, align: 'right' });
    doc.text('Discount', 420, tableTop + 5, { width: 50, align: 'right' });
    doc.text('Total', 480, tableTop + 5, { width: 60, align: 'right' });

    let currentY = tableTop + 25;
    proposal.items.forEach((item) => {
      doc.fontSize(9).fillColor('#111827');
      doc.text(item.name, 60, currentY, { width: 220 });
      doc.text(String(item.quantity), 290, currentY, { width: 40, align: 'right' });
      doc.text(`$${item.unitPrice.toFixed(2)}`, 340, currentY, { width: 70, align: 'right' });
      doc.text(`${item.discountValue}${item.discountType === 'fixed' ? '$' : '%'}`, 420, currentY, { width: 50, align: 'right' });
      doc.text(`$${item.total.toFixed(2)}`, 480, currentY, { width: 60, align: 'right' });
      currentY += 20;
    });

    doc.moveTo(50, currentY).lineTo(545, currentY).stroke('#E5E7EB');
    currentY += 10;

    const rightAlignX = 400;
    doc.fontSize(10).fillColor('#374151');
    doc.text('Subtotal:', rightAlignX, currentY, { width: 90, align: 'right' });
    doc.text(`$${proposal.subtotal.toFixed(2)}`, 490, currentY, { width: 60, align: 'right' });
    currentY += 18;

    if (proposal.totalDiscount > 0) {
      doc.text('Total Discount:', rightAlignX, currentY, { width: 90, align: 'right' });
      doc.text(`-$${proposal.totalDiscount.toFixed(2)}`, 490, currentY, { width: 60, align: 'right' });
      currentY += 18;
    }

    doc.text('Tax / VAT:', rightAlignX, currentY, { width: 90, align: 'right' });
    doc.text(`$${proposal.totalTax.toFixed(2)}`, 490, currentY, { width: 60, align: 'right' });
    currentY += 22;

    doc.fontSize(12).fillColor('#1E3A8A');
    doc.text('Final Amount:', rightAlignX, currentY, { width: 90, align: 'right' });
    doc.text(`$${proposal.finalAmount.toFixed(2)}`, 480, currentY, { width: 70, align: 'right' });

    currentY += 40;
    doc.fontSize(11).fillColor('#1F2937').text('Terms & Conditions:', 50, currentY);
    doc.fontSize(9).fillColor('#6B7280').text(proposal.termsAndConditions || '', 50, currentY + 15, { width: 495 });

    doc.end();
  } catch (error) {
    next(error);
  }
};

const getPublicProposal = async (req, res, next) => {
  try {
    const { token } = req.params;
    const proposal = await Proposal.findOne({ publicToken: token })
      .populate('organizationId', 'name email address phone')
      .populate('leadId', 'name companyName email phone');

    if (!proposal) return res.status(404).json({ success: false, message: 'Proposal link invalid or not found' });

    if (proposal.tokenExpiresAt && new Date() > new Date(proposal.tokenExpiresAt)) {
      proposal.status = 'Expired';
      await proposal.save();
      return res.status(410).json({ success: false, message: 'This proposal link has expired.' });
    }

    if (proposal.status === 'Sent') {
      proposal.status = 'Viewed';
      await proposal.save();
      await ProposalActivity.create({
        organizationId: proposal.organizationId._id,
        proposalId: proposal._id,
        action: 'VIEWED_BY_CLIENT',
        details: `Proposal viewed by client`,
        ipAddress: req.ip,
        userAgent: req.get('user-agent')
      });
    }

    const sanitizedData = {
      _id: proposal._id,
      proposalNumber: proposal.proposalNumber,
      title: proposal.title,
      version: proposal.version,
      items: proposal.items,
      subtotal: proposal.subtotal,
      totalDiscount: proposal.totalDiscount,
      totalTax: proposal.totalTax,
      finalAmount: proposal.finalAmount,
      validityDate: proposal.validityDate,
      termsAndConditions: proposal.termsAndConditions,
      status: proposal.status,
      sentAt: proposal.sentAt,
      acceptedAt: proposal.acceptedAt,
      rejectedAt: proposal.rejectedAt,
      organization: {
        name: proposal.organizationId.name,
        email: proposal.organizationId.email,
        phone: proposal.organizationId.phone,
        address: proposal.organizationId.address
      },
      client: proposal.leadId ? {
        name: proposal.leadId.name,
        companyName: proposal.leadId.companyName
      } : null
    };

    res.status(200).json({ success: true, data: sanitizedData });
  } catch (error) {
    next(error);
  }
};

const acceptPublicProposal = async (req, res, next) => {
  try {
    const { token } = req.params;
    const proposal = await Proposal.findOne({ publicToken: token });
    if (!proposal) return res.status(404).json({ success: false, message: 'Proposal not found' });

    if (proposal.tokenExpiresAt && new Date() > new Date(proposal.tokenExpiresAt)) {
      proposal.status = 'Expired';
      await proposal.save();
      return res.status(410).json({ success: false, message: 'Proposal expired' });
    }

    proposal.status = 'Accepted';
    proposal.acceptedAt = new Date();
    await proposal.save();

    await ProposalActivity.create({
      organizationId: proposal.organizationId,
      proposalId: proposal._id,
      action: 'ACCEPTED',
      details: 'Proposal accepted by client',
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    if (proposal.leadId) {
      const lead = await Lead.findById(proposal.leadId);
      if (lead) {
        lead.leadStatus = 'won';
        lead.isConverted = true;
        lead.convertedAt = new Date();
        await lead.save();
      }
    }

    res.status(200).json({ success: true, message: 'Proposal accepted successfully', data: { status: 'Accepted' } });
  } catch (error) {
    next(error);
  }
};

const rejectPublicProposal = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { reason } = req.body;
    const proposal = await Proposal.findOne({ publicToken: token });
    if (!proposal) return res.status(404).json({ success: false, message: 'Proposal not found' });

    if (proposal.tokenExpiresAt && new Date() > new Date(proposal.tokenExpiresAt)) {
      proposal.status = 'Expired';
      await proposal.save();
      return res.status(410).json({ success: false, message: 'Proposal expired' });
    }

    proposal.status = 'Rejected';
    proposal.rejectedAt = new Date();
    await proposal.save();

    await ProposalActivity.create({
      organizationId: proposal.organizationId,
      proposalId: proposal._id,
      action: 'REJECTED',
      details: `Proposal rejected. Reason: ${reason || 'N/A'}`,
      ipAddress: req.ip,
      userAgent: req.get('user-agent')
    });

    if (proposal.leadId) {
      const lead = await Lead.findById(proposal.leadId);
      if (lead) {
        lead.leadStatus = 'lost';
        lead.lostReason = reason || 'Proposal rejected';
        await lead.save();
      }
    }

    res.status(200).json({ success: true, message: 'Proposal rejected', data: { status: 'Rejected' } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProposal,
  getProposals,
  getProposalById,
  updateProposal,
  createProposalVersion,
  sendProposal,
  generateProposalPDF,
  getPublicProposal,
  acceptPublicProposal,
  rejectPublicProposal
};
