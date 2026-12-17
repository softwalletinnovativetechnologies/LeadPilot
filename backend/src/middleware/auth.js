const jwt = require('jsonwebtoken');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkeyleadpilot123456';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '15m';
const REFRESH_SECRET = process.env.REFRESH_SECRET || 'supersecretrefreshkeyleadpilot123456';

const generateAccessToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, { expiresIn: JWT_EXPIRE });
};

const generateRefreshToken = async (userId) => {
  const token = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  await RefreshToken.create({ token, userId, expiresAt });
  return token;
};

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);

      req.user = await User.findById(decoded.id).select('-password');
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'User not found for this token' });
      }

      if (!req.user.isActive) {
        return res.status(401).json({ success: false, message: 'User account is deactivated' });
      }

      // Enforce multi-tenant organizationId derivation from authenticated session
      req.organizationId = req.user.organizationId;

      next();
    } catch (error) {
      console.error(error);
      return res.status(401).json({ success: false, message: 'Not authorized, token failed or expired' });
    }
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    // Super Admin platform-level access override or role match
    if (req.user.role === 'SUPER_ADMIN' || roles.includes(req.user.role)) {
      return next();
    }

    // Map legacy roles if needed
    const roleMapping = {
      'owner': 'ORG_ADMIN',
      'admin': 'ORG_ADMIN',
      'manager': 'SALES_MANAGER',
      'sales_rep': 'SALES_REP'
    };

    const normalizedRole = roleMapping[req.user.role] || req.user.role;
    if (roles.includes(normalizedRole)) {
      return next();
    }

    return res.status(403).json({
      success: false,
      message: `User role '${req.user.role}' is not authorized to access this route`
    });
  };
};

module.exports = { protect, authorize, generateAccessToken, generateRefreshToken };

