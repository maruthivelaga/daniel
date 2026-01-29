/**
 * Rate Limiting Middleware
 * Prevents abuse by limiting request frequency
 */

const rateLimit = require('express-rate-limit');
const logger = require('../utils/logger');

/**
 * General API rate limiter
 * 100 requests per 15 minutes per IP
 */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,
  message: {
    error: 'Too Many Requests',
    message: 'Too many requests from this IP, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
    });
    
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Too many requests, please try again later',
    });
  },
});

/**
 * Submission rate limiter
 * 5 submissions per minute per user
 */
const submissionLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  message: {
    error: 'Too Many Submissions',
    message: 'Maximum 5 submissions per minute. Please wait before submitting again.',
  },
  keyGenerator: (req) => {
    // Use userId if authenticated, otherwise IP
    return req.user?.userId || req.ip;
  },
  handler: (req, res) => {
    logger.warn('Submission rate limit exceeded', {
      userId: req.user?.userId,
      ip: req.ip,
    });
    
    res.status(429).json({
      error: 'Too Many Submissions',
      message: 'Maximum 5 submissions per minute. Please wait before submitting again.',
    });
  },
});

/**
 * Test code rate limiter
 * 10 tests per minute per user
 */
const testLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: {
    error: 'Too Many Test Requests',
    message: 'Maximum 10 test runs per minute. Please wait before testing again.',
  },
  keyGenerator: (req) => {
    return req.user?.userId || req.ip;
  },
});

/**
 * Auth rate limiter (login/register)
 * 5 attempts per 15 minutes per IP
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: {
    error: 'Too Many Login Attempts',
    message: 'Too many authentication attempts, please try again later',
  },
});

module.exports = {
  apiLimiter,
  submissionLimiter,
  testLimiter,
  authLimiter,
};
