/**
 * ADMIN ROUTES
 * 
 * Endpoints for admin operations:
 * - Scrape problems from LeetCode
 * - Manually add/edit/delete problems
 * - Manage users
 * - View system stats
 */

const express = require('express');
const router = express.Router();
const { Problem, User, Submission } = require('../models');
const LeetCodeScraper = require('../scraper/leetcode-scraper');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

// ============================================================================
// ADMIN MIDDLEWARE
// ============================================================================

/**
 * Check if user is admin
 */
const isAdmin = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (!user || user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin privileges required.'
      });
    }
    
    next();
  } catch (error) {
    logger.error('Admin check failed:', error);
    res.status(500).json({
      success: false,
      message: 'Authorization check failed'
    });
  }
};

// Apply auth middleware to all admin routes
router.use(authenticate);
router.use(isAdmin);

// ============================================================================
// SCRAPER ENDPOINTS
// ============================================================================

/**
 * POST /api/admin/scrape
 * Trigger problem scraping from LeetCode
 * 
 * Body:
 *   count: number - How many problems to scrape (default: 10)
 *   forceRefresh: boolean - Re-scrape existing problems (default: false)
 *   problemSlugs: string[] - Specific problems to scrape (optional)
 */
router.post('/scrape', async (req, res) => {
  try {
    const { count = 10, forceRefresh = false, problemSlugs } = req.body;
    
    // Validate count
    if (count > 100) {
      return res.status(400).json({
        success: false,
        message: 'Cannot scrape more than 100 problems at once'
      });
    }
    
    logger.info('Starting scrape session', {
      admin: req.user.userId,
      count,
      forceRefresh
    });
    
    // Initialize scraper
    const scraper = new LeetCodeScraper();
    
    // Run scraper
    const results = await scraper.scrapeProblems({
      count,
      forceRefresh,
      problemSlugs
    });
    
    res.json({
      success: true,
      message: `Scraped ${results.succeeded} problems successfully`,
      data: results
    });
    
  } catch (error) {
    logger.error('Scrape endpoint failed:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to scrape problems',
      error: error.message
    });
  }
});

/**
 * GET /api/admin/scraper/status
 * Get scraper configuration and stats
 */
router.get('/scraper/status', async (req, res) => {
  try {
    const totalProblems = await Problem.countDocuments();
    const scrapedProblems = await Problem.countDocuments({
      'source.origin': 'leetcode'
    });
    const manualProblems = await Problem.countDocuments({
      'source.origin': { $ne: 'leetcode' }
    });
    
    res.json({
      success: true,
      data: {
        total_problems: totalProblems,
        scraped_problems: scrapedProblems,
        manual_problems: manualProblems,
        scraper_config: {
          delay_ms: 2000,
          max_problems_per_session: 100
        }
      }
    });
    
  } catch (error) {
    logger.error('Failed to get scraper status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve scraper status'
    });
  }
});

// ============================================================================
// PROBLEM MANAGEMENT
// ============================================================================

/**
 * POST /api/admin/problems
 * Manually create a new problem
 */
router.post('/problems', async (req, res) => {
  try {
    const problemData = {
      ...req.body,
      source: {
        origin: 'manual',
        created_by: req.user.userId,
        created_at: new Date()
      }
    };
    
    const problem = new Problem(problemData);
    await problem.save();
    
    logger.info('Problem created manually', {
      admin: req.user.userId,
      problem_id: problem.problem_id,
      title: problem.title
    });
    
    res.status(201).json({
      success: true,
      message: 'Problem created successfully',
      data: problem
    });
    
  } catch (error) {
    logger.error('Failed to create problem:', error);
    res.status(400).json({
      success: false,
      message: 'Failed to create problem',
      error: error.message
    });
  }
});

/**
 * PUT /api/admin/problems/:id
 * Update an existing problem
 */
router.put('/problems/:id', async (req, res) => {
  try {
    const problem = await Problem.findOneAndUpdate(
      { problem_id: req.params.id },
      {
        ...req.body,
        'source.last_modified_by': req.user.userId,
        'source.last_modified_at': new Date()
      },
      {
        new: true,
        runValidators: true
      }
    );
    
    if (!problem) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found'
      });
    }
    
    logger.info('Problem updated', {
      admin: req.user.userId,
      problem_id: problem.problem_id
    });
    
    res.json({
      success: true,
      message: 'Problem updated successfully',
      data: problem
    });
    
  } catch (error) {
    logger.error('Failed to update problem:', error);
    res.status(400).json({
      success: false,
      message: 'Failed to update problem',
      error: error.message
    });
  }
});

/**
 * DELETE /api/admin/problems/:id
 * Delete a problem
 */
router.delete('/problems/:id', async (req, res) => {
  try {
    const problem = await Problem.findOneAndDelete({
      problem_id: req.params.id
    });
    
    if (!problem) {
      return res.status(404).json({
        success: false,
        message: 'Problem not found'
      });
    }
    
    logger.warn('Problem deleted', {
      admin: req.user.userId,
      problem_id: problem.problem_id,
      title: problem.title
    });
    
    res.json({
      success: true,
      message: 'Problem deleted successfully'
    });
    
  } catch (error) {
    logger.error('Failed to delete problem:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete problem'
    });
  }
});

// ============================================================================
// USER MANAGEMENT
// ============================================================================

/**
 * GET /api/admin/users
 * Get all users with pagination
 */
router.get('/users', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;
    
    const [users, total] = await Promise.all([
      User.find()
        .select('-password')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments()
    ]);
    
    res.json({
      success: true,
      data: {
        users,
        pagination: {
          current_page: page,
          total_pages: Math.ceil(total / limit),
          total_users: total,
          per_page: limit
        }
      }
    });
    
  } catch (error) {
    logger.error('Failed to fetch users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

/**
 * PUT /api/admin/users/:id/role
 * Update user role
 */
router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be "user" or "admin"'
      });
    }
    
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    logger.info('User role updated', {
      admin: req.user.userId,
      target_user: user._id,
      new_role: role
    });
    
    res.json({
      success: true,
      message: `User role updated to ${role}`,
      data: user
    });
    
  } catch (error) {
    logger.error('Failed to update user role:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update user role'
    });
  }
});

/**
 * DELETE /api/admin/users/:id
 * Delete a user
 */
router.delete('/users/:id', async (req, res) => {
  try {
    // Prevent admin from deleting themselves
    if (req.params.id === req.user.userId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account'
      });
    }
    
    const user = await User.findByIdAndDelete(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    logger.warn('User deleted', {
      admin: req.user.userId,
      deleted_user: user._id,
      username: user.username
    });
    
    res.json({
      success: true,
      message: 'User deleted successfully'
    });
    
  } catch (error) {
    logger.error('Failed to delete user:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete user'
    });
  }
});

// ============================================================================
// SYSTEM STATS
// ============================================================================

/**
 * GET /api/admin/stats
 * Get overall system statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const [
      totalUsers,
      totalProblems,
      totalSubmissions,
      recentUsers,
      problemsByDifficulty
    ] = await Promise.all([
      User.countDocuments(),
      Problem.countDocuments(),
      Submission.countDocuments(),
      User.countDocuments({
        created_at: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }),
      Problem.aggregate([
        {
          $group: {
            _id: '$difficulty',
            count: { $sum: 1 }
          }
        }
      ])
    ]);
    
    const difficultyMap = problemsByDifficulty.reduce((acc, item) => {
      acc[item._id] = item.count;
      return acc;
    }, {});
    
    res.json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          new_this_week: recentUsers
        },
        problems: {
          total: totalProblems,
          by_difficulty: {
            easy: difficultyMap.easy || 0,
            medium: difficultyMap.medium || 0,
            hard: difficultyMap.hard || 0
          }
        },
        submissions: {
          total: totalSubmissions
        }
      }
    });
    
  } catch (error) {
    logger.error('Failed to fetch stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics'
    });
  }
});

module.exports = router;
