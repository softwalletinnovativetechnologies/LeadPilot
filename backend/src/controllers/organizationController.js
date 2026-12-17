const Organization = require('../models/Organization');
const User = require('../models/User');
const Invitation = require('../models/Invitation');
const crypto = require('crypto');

// @desc    Get organization profile
// @route   GET /api/v1/organizations/profile
// @access  Private (Org Member / Admin)
exports.getOrganizationProfile = async (req, res, next) => {
  try {
    const organization = await Organization.findById(req.organizationId);
    if (!organization) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }
    res.status(200).json({ success: true, organization });
  } catch (error) {
    next(error);
  }
};

// @desc    Update organization settings
// @route   PUT /api/v1/organizations/settings
// @access  Private (ORG_ADMIN or SUPER_ADMIN)
exports.updateOrganizationSettings = async (req, res, next) => {
  try {
    const { name, subscriptionPlan, settings, isActive } = req.body;
    const organization = await Organization.findById(req.organizationId);
    if (!organization) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }

    if (name) organization.name = name;
    if (subscriptionPlan) organization.subscriptionPlan = subscriptionPlan;
    if (settings) {
      organization.settings = { ...organization.settings, ...settings };
    }
    if (isActive !== undefined && req.user.role === 'SUPER_ADMIN') {
      organization.isActive = isActive;
    }

    await organization.save();
    res.status(200).json({ success: true, organization });
  } catch (error) {
    next(error);
  }
};

// @desc    Get organization members
// @route   GET /api/v1/organizations/members
// @access  Private
exports.getMembers = async (req, res, next) => {
  try {
    const members = await User.find({ organizationId: req.organizationId }).select('-password');
    res.status(200).json({ success: true, count: members.length, members });
  } catch (error) {
    next(error);
  }
};

// @desc    Invite team member
// @route   POST /api/v1/organizations/invite
// @access  Private (ORG_ADMIN / SALES_MANAGER)
exports.inviteMember = async (req, res, next) => {
  try {
    const { email, role } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: 'Email is required for invitation' });
    }

    const existingUser = await User.findOne({ email, organizationId: req.organizationId });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User is already a member of this organization' });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const invitation = await Invitation.create({
      email,
      organizationId: req.organizationId,
      role: role || 'SALES_REP',
      token,
      expiresAt,
      invitedBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: 'Invitation created successfully',
      invitationToken: token // returned for dev/testing ease
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Accept invitation
// @route   POST /api/v1/organizations/accept-invitation
// @access  Public
exports.acceptInvitation = async (req, res, next) => {
  try {
    const { token, name, password } = req.body;
    if (!token || !name || !password) {
      return res.status(400).json({ success: false, message: 'Please provide token, name and password' });
    }

    const invitation = await Invitation.findOne({ token, status: 'pending' });
    if (!invitation || invitation.expiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired invitation token' });
    }

    let user = await User.findOne({ email: invitation.email });
    if (user) {
      return res.status(400).json({ success: false, message: 'User already exists with this email. Please login.' });
    }

    user = await User.create({
      name,
      email: invitation.email,
      password,
      organizationId: invitation.organizationId,
      role: invitation.role
    });

    invitation.status = 'accepted';
    await invitation.save();

    res.status(201).json({
      success: true,
      message: 'Invitation accepted successfully. You can now login.',
      user: { id: user._id, email: user.email, role: user.role }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove organization member
// @route   DELETE /api/v1/organizations/members/:id
// @access  Private (ORG_ADMIN)
exports.removeMember = async (req, res, next) => {
  try {
    const memberId = req.params.id;
    if (memberId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot remove yourself from organization' });
    }

    const member = await User.findOne({ _id: memberId, organizationId: req.organizationId });
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in your organization' });
    }

    await User.findByIdAndDelete(memberId);
    res.status(200).json({ success: true, message: 'Member removed successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Change member role
// @route   PUT /api/v1/organizations/members/:id/role
// @access  Private (ORG_ADMIN)
exports.changeMemberRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const memberId = req.params.id;
    const validRoles = ['ORG_ADMIN', 'SALES_MANAGER', 'SALES_REP', 'VIEWER'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role specified' });
    }

    const member = await User.findOne({ _id: memberId, organizationId: req.organizationId });
    if (!member) {
      return res.status(404).json({ success: false, message: 'Member not found in your organization' });
    }

    member.role = role;
    await member.save();

    res.status(200).json({ success: true, message: 'Member role updated successfully', member });
  } catch (error) {
    next(error);
  }
};

// @desc    Organization status management (activate/deactivate)
// @route   PUT /api/v1/organizations/:id/status
// @access  Private (SUPER_ADMIN)
exports.updateOrganizationStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const orgId = req.params.id;
    const organization = await Organization.findById(orgId);
    if (!organization) {
      return res.status(404).json({ success: false, message: 'Organization not found' });
    }

    organization.isActive = isActive;
    await organization.save();

    res.status(200).json({ success: true, message: 'Organization status updated', organization });
  } catch (error) {
    next(error);
  }
};
