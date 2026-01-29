/**
 * JWT Authentication Middleware
 */

const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';

/**
 * Generate JWT token for user
 */
function generateToken(userId, email) {
  return jwt.sign(
    { userId, email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

/**
 * Verify JWT token
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

/**
 * Authentication middleware
 * Extracts and verifies JWT from Authorization header
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Missing or invalid authorization header',
    });
  }
  
  const token = authHeader.substring(7); // Remove 'Bearer '
  const decoded = verifyToken(token);
  
  if (!decoded) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired token',
    });
  }
  
  // Attach user info to request
  req.user = {
    userId: decoded.userId,
    email: decoded.email,
  };
  
  next();
}

/**
 * Optional authentication
 * Attaches user if token present, but doesn't require it
 */
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7);
    const decoded = verifyToken(token);
    
    if (decoded) {
      req.user = {
        userId: decoded.userId,
        email: decoded.email,
      };
    }
  }
  
  next();
}

/**
 * Admin authorization middleware
 * Requires authentication first, checks if user has admin role
 */
function authorizeAdmin(req, res, next) {
  if (!req.user) {
    logger.warn('[Auth] Admin authorization attempted without authentication');
    return res.status(401).json({ 
      success: false, 
      message: 'Authentication required' 
    });
  }

  // Check if user has admin role
  // For now, we'll check if email contains 'admin' or matches specific admin emails
  // In production, this should check a proper role field in the database
  const isAdmin = req.user.email && (
    req.user.email.includes('admin') || 
    req.user.email === process.env.ADMIN_EMAIL
  );

  if (!isAdmin) {
    logger.warn('[Auth] Unauthorized admin access attempt', {
      userId: req.user.userId,
      email: req.user.email
    });
    return res.status(403).json({ 
      success: false, 
      message: 'Admin privileges required' 
    });
  }

  logger.info('[Auth] Admin authorization successful', {
    userId: req.user.userId,
    email: req.user.email
  });

  next();
}

module.exports = {
  generateToken,
  verifyToken,
  authenticate,
  optionalAuth,
  authorizeAdmin,
};
