/**
 * PROFILE & USER API ROUTES
 * 
 * Endpoints for user profiles, stats, and public information
 */

const express = require('express');
const router = express.Router();
const { User, Submission, Problem, Activity } = require('../models');
const { authenticate, optionalAuth } = require('../middleware/auth');
const logger = require('../utils/logger');

// ============================================================================
// PUBLIC ENDPOINTS
// ============================================================================

/**
 * GET /api/profile/:username
 * Get public user profile
 */
router.get('/:username', async (req, res) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({ username })
      .select('-password_hash -login_attempts')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get rank
    const rank = await User.countDocuments({
      'progress.total_solved': { $gt: user.progress.total_solved }
    }) + 1;

    // Get recent submissions
    const recentSubmissions = await Submission.find({ user_id: user._id })
      .sort({ created_at: -1 })
      .limit(10)
      .select('problem_id verdict language created_at')
      .lean();

    // Get recent activities
    const recentActivities = await Activity.find({ 
      user_id: user._id,
      is_public: true
    })
      .sort({ created_at: -1 })
      .limit(20)
      .lean();

    res.json({
      success: true,
      data: {
        user: {
          ...user,
          rank
        },
        recent_submissions: recentSubmissions,
        recent_activities: recentActivities
      }
    });

  } catch (error) {
    logger.error('[Profile API] Failed to get profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user profile',
      error: error.message
    });
  }
});

/**
 * GET /api/profile/:username/stats
 * Get detailed user statistics
 */
router.get('/:username/stats', async (req, res) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({ username })
      .select('progress stats gamification social')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Calculate difficulty breakdown
    const difficultyStats = {
      easy: user.progress.easy_solved,
      medium: user.progress.medium_solved,
      hard: user.progress.hard_solved
    };

    // Calculate category breakdown
    const categoryStats = {};
    if (user.progress.by_category) {
      for (const [category, stats] of user.progress.by_category.entries()) {
        categoryStats[category] = stats;
      }
    }

    // Get language usage
    const languageStats = await Submission.aggregate([
      { $match: { user_id: user._id } },
      { $group: { _id: '$language', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Get submission trends (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const submissionTrends = await Submission.aggregate([
      { 
        $match: { 
          user_id: user._id,
          created_at: { $gte: thirtyDaysAgo }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
          count: { $sum: 1 },
          accepted: {
            $sum: { $cond: [{ $eq: ['$verdict', 'ACCEPTED'] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        difficulty: difficultyStats,
        categories: categoryStats,
        languages: languageStats,
        trends: submissionTrends,
        gamification: user.gamification,
        social: {
          follower_count: user.social?.follower_count || 0,
          following_count: user.social?.following_count || 0,
          reputation: user.social?.reputation || 0
        },
        stats: user.stats
      }
    });

  } catch (error) {
    logger.error('[Profile API] Failed to get stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get user statistics',
      error: error.message
    });
  }
});

/**
 * GET /api/profile/:username/solved
 * Get list of solved problems
 */
router.get('/:username/solved', async (req, res) => {
  try {
    const { username } = req.params;
    const { page = 1, limit = 50, difficulty, tags } = req.query;

    const user = await User.findOne({ username }).select('_id solved_problems').lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get problem IDs
    const problemIds = user.solved_problems.map(p => p.problem_id);

    // Build query
    const query = { problem_id: { $in: problemIds } };
    if (difficulty) {
      query.difficulty = difficulty.toLowerCase();
    }
    if (tags) {
      query.tags = { $in: tags.split(',') };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const problems = await Problem.find(query)
      .select('problem_id title difficulty tags company_tags patterns')
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Problem.countDocuments(query);

    res.json({
      success: true,
      data: {
        problems,
        pagination: {
          total,
          page: parseInt(page),
          limit: parseInt(limit),
          pages: Math.ceil(total / parseInt(limit))
        }
      }
    });

  } catch (error) {
    logger.error('[Profile API] Failed to get solved problems:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get solved problems',
      error: error.message
    });
  }
});

// ============================================================================
// AUTHENTICATED ENDPOINTS
// ============================================================================

/**
 * PUT /api/profile
 * Update own profile
 */
router.put('/', authenticate, async (req, res) => {
  try {
    const { full_name, bio, avatar_url, target_companies, target_role, social_links } = req.body;

    const user = await User.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Update profile fields
    if (full_name !== undefined) user.profile.full_name = full_name;
    if (bio !== undefined) user.profile.bio = bio;
    if (avatar_url !== undefined) user.profile.avatar_url = avatar_url;
    if (target_companies !== undefined) user.profile.target_companies = target_companies;
    if (target_role !== undefined) user.profile.target_role = target_role;
    
    if (social_links) {
      user.social.social_links = {
        ...user.social.social_links,
        ...social_links
      };
    }

    await user.save();

    logger.info(`[Profile API] Profile updated for user: ${user.username}`);

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        profile: user.profile,
        social_links: user.social.social_links
      }
    });

  } catch (error) {
    logger.error('[Profile API] Failed to update profile:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message
    });
  }
});

/**
 * GET /api/profile/:username/badges
 * Get user badges
 */
router.get('/:username/badges', async (req, res) => {
  try {
    const { username } = req.params;

    const user = await User.findOne({ username })
      .select('gamification.badges')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const badges = user.gamification?.badges || [];
    
    // Sort by rarity and earned date
    const rarityOrder = { legendary: 4, epic: 3, rare: 2, common: 1 };
    badges.sort((a, b) => {
      if (rarityOrder[b.rarity] !== rarityOrder[a.rarity]) {
        return rarityOrder[b.rarity] - rarityOrder[a.rarity];
      }
      return new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime();
    });

    res.json({
      success: true,
      data: {
        badges,
        total_count: badges.length,
        by_rarity: {
          legendary: badges.filter(b => b.rarity === 'legendary').length,
          epic: badges.filter(b => b.rarity === 'epic').length,
          rare: badges.filter(b => b.rarity === 'rare').length,
          common: badges.filter(b => b.rarity === 'common').length
        }
      }
    });

  } catch (error) {
    logger.error('[Profile API] Failed to get badges:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get badges',
      error: error.message
    });
  }
});

module.exports = router;
