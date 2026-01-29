/**
 * Users & Authentication API Routes
 * POST /api/users/register - Register new user
 * POST /api/users/login - Login user
 * GET /api/users/:id/stats - Get user statistics
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { User, Submission } = require('../models');
const { generateToken, authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const logger = require('../utils/logger');
const Joi = require('joi');

/**
 * Validation schemas
 */
const registerSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

/**
 * POST /api/users/register
 * Register new user
 */
router.post('/register', authLimiter, async (req, res) => {
  try {
    // Validate input
    const { error, value } = registerSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        message: error.details[0].message,
      });
    }
    
    const { username, email, password } = value;
    
    // Check if user exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });
    
    if (existingUser) {
      return res.status(409).json({
        error: 'Conflict',
        message: 'User with this email or username already exists',
      });
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Create user
    const user = new User({
      user_id: `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      username,
      email,
      password_hash: passwordHash,
      progress: {
        problems_solved: 0,
        problems_attempted: 0,
        acceptance_rate: 0,
        current_streak: 0,
        max_streak: 0,
        by_difficulty: {
          easy: 0,
          medium: 0,
          hard: 0,
        },
      },
    });
    
    await user.save();
    
    logger.info('New user registered', { userId: user.user_id, email });
    
    // Generate token
    const token = generateToken(user.user_id, user.email);
    
    res.status(201).json({
      user: {
        user_id: user.user_id,
        username: user.username,
        email: user.email,
      },
      token,
    });
    
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to register user',
    });
  }
});

/**
 * POST /api/users/login
 * Login user
 */
router.post('/login', authLimiter, async (req, res) => {
  try {
    // Validate input
    const { error, value } = loginSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        error: 'Validation Error',
        message: error.details[0].message,
      });
    }
    
    const { email, password } = value;
    
    // Find user
    const user = await User.findOne({ email }).select('+password_hash');
    
    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password',
      });
    }
    
    // Verify password
    const validPassword = await bcrypt.compare(password, user.password_hash);
    
    if (!validPassword) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Invalid email or password',
      });
    }
    
    logger.info('User logged in', { userId: user.user_id, email });
    
    // Generate token
    const token = generateToken(user.user_id, user.email);
    
    res.json({
      user: {
        user_id: user.user_id,
        username: user.username,
        email: user.email,
      },
      token,
    });
    
  } catch (error) {
    logger.error('Login error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to login',
    });
  }
});

/**
 * GET /api/users/:id/stats
 * Get user statistics
 */
router.get('/:id/stats', async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findOne({ user_id: id })
      .select('username progress')
      .lean();
    
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found',
      });
    }
    
    // Get recent submissions
    const recentSubmissions = await Submission.find({ user_id: id })
      .select('problem_id verdict submitted_at')
      .sort({ submitted_at: -1 })
      .limit(10)
      .lean();
    
    // Get language distribution
    const languageStats = await Submission.aggregate([
      { $match: { user_id: id, verdict: 'AC' } },
      {
        $group: {
          _id: '$language',
          count: { $sum: 1 },
        },
      },
    ]);
    
    res.json({
      username: user.username,
      progress: user.progress,
      recent_submissions: recentSubmissions,
      language_stats: languageStats,
    });
    
  } catch (error) {
    logger.error('Error fetching user stats:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch user statistics',
    });
  }
});

/**
 * GET /api/users/me
 * Get current user profile
 */
router.get('/me', authenticate, async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.user.userId })
      .select('-password_hash')
      .lean();
    
    if (!user) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'User not found',
      });
    }
    
    res.json(user);
    
  } catch (error) {
    logger.error('Error fetching user profile:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to fetch profile',
    });
  }
});

module.exports = router;
